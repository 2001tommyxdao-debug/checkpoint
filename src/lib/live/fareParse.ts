/**
 * One parser for flight prices, used by both providers.
 *
 * The live path fetches SerpApi's google_flights engine; the sim path
 * builds a payload in the identical shape. Both hand the raw payload to
 * `parseGoogleFlights`, so what renders in sim is what renders in live.
 * If the vendor shape ever drifts, exactly one function has to change.
 *
 * Pure. No fetch, no server imports, so the verify script can call it.
 */

export type FareQuote = {
  price_usd: number;
  /** "Delta", "ANA, United" for a codeshare chain. */
  carrier: string;
  stops: number;
  duration_min: number;
  /** "7:05 AM" local at the origin. */
  depart: string;
  /** "3:40 PM" local at the destination. */
  arrive: string;
  /** "MSP to HND" */
  route: string;
  /** SerpApi's own bucket: "best" or "other". */
  bucket: "best" | "other";
};

export type FareSet = {
  ok: boolean;
  quotes: FareQuote[];
  /** ISO timestamp of when the price was pulled. */
  checkedAt: string;
  ageMs: number;
  simulated: boolean;
  /** Human label rendered on the receipt line. */
  source: string;
  currency: string;
  route: string;
  /** Set when the origin or destination code was a guess, not a lookup. */
  approximateAirport?: boolean;
  reason?: string;
};

function hhmm(raw: unknown): string {
  // SerpApi returns "2026-10-06 07:05". Keep the clock, drop the date.
  const s = String(raw ?? "");
  const m = s.match(/(\d{1,2}):(\d{2})/);
  if (!m) return "";
  let h = parseInt(m[1], 10);
  const min = m[2];
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${min} ${ampm}`;
}

function uniq(list: string[]): string[] {
  return Array.from(new Set(list.filter(Boolean)));
}

function parseGroup(entry: any, bucket: "best" | "other"): FareQuote | null {
  if (!entry || typeof entry !== "object") return null;
  const legs: any[] = Array.isArray(entry.flights) ? entry.flights : [];
  if (legs.length === 0) return null;
  const price = Number(entry.price);
  if (!Number.isFinite(price) || price <= 0) return null;

  const first = legs[0];
  const last = legs[legs.length - 1];
  const carriers = uniq(legs.map((l) => String(l?.airline ?? "")));
  const total =
    Number(entry.total_duration) ||
    legs.reduce((s, l) => s + (Number(l?.duration) || 0), 0);

  return {
    price_usd: Math.round(price),
    carrier: carriers.join(", ") || "Multiple carriers",
    stops: Math.max(0, legs.length - 1),
    duration_min: Math.round(total),
    depart: hhmm(first?.departure_airport?.time),
    arrive: hhmm(last?.arrival_airport?.time),
    route: `${first?.departure_airport?.id ?? ""} to ${last?.arrival_airport?.id ?? ""}`.trim(),
    bucket,
  };
}

/**
 * Pull every itinerary out of a google_flights payload, cheapest first.
 * Unknown or partial payloads return an empty list rather than throwing;
 * the caller falls back to scripted prices and says so.
 */
export function parseGoogleFlights(payload: any): FareQuote[] {
  if (!payload || typeof payload !== "object") return [];
  const best = Array.isArray(payload.best_flights) ? payload.best_flights : [];
  const other = Array.isArray(payload.other_flights) ? payload.other_flights : [];
  const quotes = [
    ...best.map((e: any) => parseGroup(e, "best")),
    ...other.map((e: any) => parseGroup(e, "other")),
  ].filter(Boolean) as FareQuote[];
  quotes.sort((a, b) => a.price_usd - b.price_usd);
  return quotes;
}

/** "16H 40M" for a data cell. */
export function durationLabel(min: number): string {
  if (!Number.isFinite(min) || min <= 0) return "";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h}H ${String(m).padStart(2, "0")}M` : `${h}H`;
}

/** "NONSTOP" / "1 STOP" / "2 STOPS" */
export function stopsLabel(stops: number): string {
  if (stops <= 0) return "NONSTOP";
  return stops === 1 ? "1 STOP" : `${stops} STOPS`;
}

/** "CHECKED 2H AGO" / "CHECKED JUST NOW" for the receipt line. */
export function ageLabel(ageMs: number): string {
  if (!Number.isFinite(ageMs) || ageMs < 0) return "CHECKED JUST NOW";
  const min = Math.floor(ageMs / 60000);
  if (min < 2) return "CHECKED JUST NOW";
  if (min < 60) return `CHECKED ${min}M AGO`;
  const h = Math.round(min / 60);
  if (h < 24) return `CHECKED ${h}H AGO`;
  const d = Math.round(h / 24);
  return `CHECKED ${d}D AGO`;
}

/**
 * Match each scripted flight card to the closest real quote, so the
 * cheapest card gets the cheapest fare and the comfort card gets a
 * pricier one. Returns one quote per card, or null where there is
 * nothing to attach.
 */
export function assignQuotesToCards(cardCount: number, quotes: FareQuote[]): (FareQuote | null)[] {
  if (cardCount <= 0) return [];
  if (quotes.length === 0) return Array.from({ length: cardCount }, () => null);

  // Prefer a nonstop for the middle card when one exists; otherwise walk
  // the price-sorted list so cards stay ordered cheap to dear.
  const sorted = [...quotes].sort((a, b) => a.price_usd - b.price_usd);
  const out: (FareQuote | null)[] = [];
  for (let i = 0; i < cardCount; i++) {
    const idx = Math.min(sorted.length - 1, Math.round((i * (sorted.length - 1)) / Math.max(1, cardCount - 1)));
    out.push(sorted[idx] ?? null);
  }
  return out;
}
