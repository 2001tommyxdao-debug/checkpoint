/**
 * Flight prices for the Travel kit's Flights step.
 *
 * Before this, fares were constants in `src/data/travel.ts` plus an
 * origin offset, and `travel-search.functions.ts` (the SerpApi caller)
 * was never wired to a card. This is the seam that actually feeds the
 * step:
 *
 *   off  -> nothing. The caller keeps the scripted numbers and the card
 *           keeps saying "est.".
 *   sim  -> a replicated google_flights payload, parsed by the same
 *           parser as live, stamped simulated.
 *   live -> SerpApi google_flights, cached in `travel_cache`, hourly TTL,
 *           parsed by the same parser.
 *
 * Never throws to the client. Any failure returns ok:false with a reason
 * and the Flights step falls back to scripted prices, labelled honestly.
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { FareSet } from "./fareParse";

const Input = z.object({
  from: z.string().min(1).max(80),
  to: z.string().min(1).max(80),
  /** YYYY-MM-DD. Omitted when the brief says the dates are flexible. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  mode: z.enum(["off", "sim", "live"]).optional(),
});

const TTL_MS = 60 * 60 * 1000;
const inflight = new Map<string, Promise<void>>();

function cacheKey(from: string, to: string, date: string, ret: string): string {
  return ["flight", from, to, date, ret].join("|");
}

/**
 * When the brief is flexible we still need a date to price against.
 * Six weeks out is the honest default: far enough to be a normal
 * advance-purchase fare, near enough to be a real one. The card says so.
 */
function fallbackDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 42);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function fetchSerpApi(
  key: string,
  cacheK: string,
  fromCode: string,
  toCode: string,
  date: string,
  ret: string,
): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const params = new URLSearchParams({
    engine: "google_flights",
    api_key: key,
    departure_id: fromCode,
    arrival_id: toCode,
    outbound_date: date,
    return_date: ret,
    currency: "USD",
    hl: "en",
  });
  const res = await fetch("https://serpapi.com/search.json?" + params.toString());
  if (!res.ok) return;
  const payload = await res.json();
  await supabaseAdmin.from("travel_cache").upsert({
    cache_key: cacheK,
    kind: "flight",
    query: { from: fromCode, to: toCode, date, returnDate: ret } as any,
    payload,
    checked_at: new Date().toISOString(),
  });
}

export const fetchFares = createServerFn({ method: "POST" })
  .inputValidator((data) => Input.parse(data))
  .handler(async ({ data }): Promise<FareSet> => {
    const mode = data.mode ?? "off";
    const { airportFor } = await import("@/data/airports");
    const { parseGoogleFlights } = await import("./fareParse");

    const from = airportFor(data.from);
    const to = airportFor(data.to);
    const date = data.date ?? fallbackDate();
    const ret = data.returnDate ?? date;
    const route = `${from.code} to ${to.code}`;
    const approximateAirport = !from.exact || !to.exact;

    const empty = (reason: string): FareSet => ({
      ok: false,
      quotes: [],
      checkedAt: new Date().toISOString(),
      ageMs: 0,
      simulated: mode === "sim",
      source: "",
      currency: "USD",
      route,
      approximateAirport,
      reason,
    });

    if (mode === "off") return empty("off");

    const { checkEntitlement, recordCostSample } = await import("./entitlement.server");
    const ent = await checkEntitlement({ mode });
    if (!ent.verified_allowed) return empty(ent.reason);

    if (mode === "sim") {
      // Replicated vendor payload, parsed by the live parser. The age is
      // deterministic per route so the receipt line is stable in captures.
      const { simGoogleFlightsPayload } = await import("./providers/sim/serpapi-flights.server");
      const payload = simGoogleFlightsPayload(data.from, data.to, date);
      const quotes = parseGoogleFlights(payload);
      let h = 0;
      const seed = `${from.code}|${to.code}`;
      for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
      const ageMs = (1 + (h % 5)) * 3600_000;
      void recordCostSample({ kit: "travel", serpapiLookups: 1, simulated: true });
      return {
        ok: quotes.length > 0,
        quotes,
        checkedAt: new Date(Date.now() - ageMs).toISOString(),
        ageMs,
        simulated: true,
        source: "Google Flights via SerpApi",
        currency: "USD",
        route,
        approximateAirport,
        reason: quotes.length ? undefined : "no_quotes",
      };
    }

    // live
    const key = process.env.SERPAPI_API_KEY;
    if (!key) return empty("no_key");
    if (!from.exact || !to.exact) {
      // A guessed IATA code prices the wrong airport with full confidence.
      // Refuse rather than mislead; the card falls back to the estimate.
      return empty("unknown_airport");
    }

    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const k = cacheKey(from.code, to.code, date, ret);
      const { data: existing } = await supabaseAdmin
        .from("travel_cache")
        .select("*")
        .eq("cache_key", k)
        .maybeSingle();

      const now = Date.now();
      if (existing) {
        const age = now - new Date(existing.checked_at).getTime();
        if (age > TTL_MS && !inflight.has(k)) {
          const p = fetchSerpApi(key, k, from.code, to.code, date, ret).finally(() => inflight.delete(k));
          void recordCostSample({ kit: "travel", serpapiLookups: 1 });
          inflight.set(k, p);
        }
        const quotes = parseGoogleFlights(existing.payload);
        return {
          ok: quotes.length > 0,
          quotes,
          checkedAt: existing.checked_at,
          ageMs: age,
          simulated: false,
          source: "Google Flights via SerpApi",
          currency: "USD",
          route,
          reason: quotes.length ? undefined : "no_quotes",
        };
      }

      let p = inflight.get(k);
      if (!p) {
        p = fetchSerpApi(key, k, from.code, to.code, date, ret).finally(() => inflight.delete(k));
        void recordCostSample({ kit: "travel", serpapiLookups: 1 });
        inflight.set(k, p);
      }
      await p;
      const { data: fresh } = await supabaseAdmin
        .from("travel_cache")
        .select("*")
        .eq("cache_key", k)
        .maybeSingle();
      if (!fresh) return empty("not_found");
      const quotes = parseGoogleFlights(fresh.payload);
      return {
        ok: quotes.length > 0,
        quotes,
        checkedAt: fresh.checked_at,
        ageMs: 0,
        simulated: false,
        source: "Google Flights via SerpApi",
        currency: "USD",
        route,
        reason: quotes.length ? undefined : "no_quotes",
      };
    } catch {
      return empty("lookup_failed");
    }
  });
