/**
 * Trip shape: real dates, real nights, one leg per destination.
 *
 * Before this module the Travel kit hard-coded "8 days" everywhere and
 * anchored the calendar to next Monday. The user picks a departure date
 * and a night count per city; everything downstream (itinerary length,
 * day labels, budget meter, calendar events, .ics) reads from here.
 *
 * Nothing in here throws. A brief with no dates chosen resolves to
 * `start: null` and the old relative behaviour, so a zero-touch run
 * still produces a plan.
 */

export type TripLeg = {
  city: string;
  nights: number;
  /** Days from trip start on which this leg's first day falls. */
  offset: number;
  /** Day count rendered for this leg: nights, plus the travel-home day on the last leg. */
  days: number;
  /** Where the traveller goes next, or null on the last leg. */
  next: string | null;
};

export type Trip = {
  /** Chosen departure date, or null when the brief says flexible. */
  start: Date | null;
  flexible: boolean;
  legs: TripLeg[];
  totalNights: number;
  /** Whole trip length in days: nights + the day you fly home. */
  totalDays: number;
  /** Last day of the trip, or null when flexible. */
  end: Date | null;
};

export const DEFAULT_NIGHTS = 7;
export const MIN_NIGHTS = 1;
export const MAX_NIGHTS = 30;

const MONTHS = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** "2026-10-06" to a local-midnight Date. Returns null on anything unparseable. */
export function parseISODate(s: unknown): Date | null {
  if (typeof s !== "string") return null;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  const d = parseInt(m[3], 10);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  dt.setHours(0, 0, 0, 0);
  return dt;
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  out.setHours(0, 0, 0, 0);
  return out;
}

/** "Tue Oct 6" for the itinerary rail. */
export function shortDate(d: Date): string {
  return `${WEEKDAYS[d.getDay()]} ${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

/** "OCTOBER" for the plan eyebrow. */
export function monthLabel(d: Date): string {
  return MONTHS[d.getMonth()];
}

/** "OCT 6 TO OCT 14" for the plan eyebrow and the trip header. */
export function rangeLabel(start: Date, end: Date): string {
  const a = `${MONTHS_SHORT[start.getMonth()].toUpperCase()} ${start.getDate()}`;
  const b = `${MONTHS_SHORT[end.getMonth()].toUpperCase()} ${end.getDate()}`;
  return `${a} TO ${b}`;
}

export function clampNights(n: unknown): number {
  const v = typeof n === "number" && Number.isFinite(n) ? Math.round(n) : DEFAULT_NIGHTS;
  return Math.max(MIN_NIGHTS, Math.min(MAX_NIGHTS, v));
}

/**
 * The agenda accepts both shapes: the old `string[]` from plans saved
 * before per-city nights existed, and the current `{city, nights}[]`.
 * Old plans keep opening; they just inherit the default night count.
 */
export type AgendaEntry = { city: string; nights: number };

export function normalizeAgenda(raw: unknown, fallbackNights = 3): AgendaEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: AgendaEntry[] = [];
  for (const item of raw) {
    if (typeof item === "string") {
      const city = item.trim();
      if (city) out.push({ city, nights: fallbackNights });
    } else if (item && typeof item === "object") {
      const city = String((item as any).city ?? "").trim();
      if (city) out.push({ city, nights: clampNights((item as any).nights ?? fallbackNights) });
    }
  }
  return out;
}

/**
 * Resolve the whole trip from brief answers. `dest` is the first leg;
 * every agenda city is a leg after it, in the order the user added them.
 * A duplicate of the main destination is dropped rather than visited twice.
 */
export type DatesAnswer = { start: string | null; nights: number };

export const DEFAULT_DATES: DatesAnswer = { start: null, nights: DEFAULT_NIGHTS };

/** The dates control writes one object. Flat keys are still read so plans saved before it exist keep opening. */
export function readDates(answers: Record<string, any> | undefined | null): DatesAnswer {
  const a = answers ?? {};
  const d = a.dates;
  if (d && typeof d === "object") {
    return {
      start: typeof d.start === "string" && d.start ? d.start : null,
      nights: clampNights(d.nights ?? DEFAULT_NIGHTS),
    };
  }
  return {
    start: typeof a.startDate === "string" && a.startDate ? a.startDate : null,
    nights: clampNights(a.nights ?? DEFAULT_NIGHTS),
  };
}

export function resolveTrip(answers: Record<string, any> | undefined | null): Trip {
  const a = answers ?? {};
  const destRaw = a.dest && a.dest !== "Surprise me" ? String(a.dest).trim() : "";
  const dest = destRaw || "Tokyo";
  const chosen = readDates(a);
  const start = chosen.start ? parseISODate(chosen.start) : null;
  const flexible = !start;
  const mainNights = chosen.nights;

  const agenda = normalizeAgenda(a.agenda).filter(
    (e) => e.city.toLowerCase() !== dest.toLowerCase(),
  );

  const raw: { city: string; nights: number }[] = [
    { city: dest, nights: mainNights },
    ...agenda,
  ];

  const legs: TripLeg[] = [];
  let offset = 0;
  raw.forEach((leg, i) => {
    const isLast = i === raw.length - 1;
    legs.push({
      city: leg.city,
      nights: leg.nights,
      offset,
      // Every leg renders one day per night. The last leg gets one more:
      // the day you fly home.
      days: leg.nights + (isLast ? 1 : 0),
      next: isLast ? null : raw[i + 1].city,
    });
    offset += leg.nights;
  });

  const totalNights = raw.reduce((s, l) => s + l.nights, 0);
  const totalDays = totalNights + 1;

  return {
    start: start ?? null,
    flexible: flexible || !start,
    legs,
    totalNights,
    totalDays,
    end: start ? addDays(start, totalDays - 1) : null,
  };
}

/** The date each day of a leg falls on, or null when the brief is flexible. */
export function legDates(trip: Trip, leg: TripLeg): Date[] | null {
  if (!trip.start) return null;
  return Array.from({ length: leg.days }, (_, i) => addDays(trip.start!, leg.offset + i));
}

/**
 * Stretch or trim a scripted day list to the leg's real length.
 *
 * The scripted lists are written as eight days: arrive, six middle days,
 * airport. Keep the bookends honest and work on the middle:
 *  - shorter trip: drop middle days from the back, which are the softest
 *  - longer trip: cycle the middle days back through, then fall back to
 *    open days rather than inventing sights the notes do not have
 *  - a leg you arrive at by train opens with the move, not with landing
 *  - a leg you leave from closes with a last day and a packing line, and
 *    the next leg's first day is the travel day, so no date is claimed
 *    by two cities at once
 */
export function fitDays(template: string[], leg: TripLeg, city: string): string[] {
  const src = template.filter((d) => typeof d === "string" && d.trim().length > 0);
  const n = Math.max(1, leg.days);
  const isFirstLeg = leg.offset === 0;
  if (src.length === 0) {
    return Array.from({ length: n }, (_, i) =>
      i === 0 ? `Arrive in ${city}, settle in near your base` : `An open day in ${city}`,
    );
  }

  const opening = isFirstLeg
    ? src[0]
    : `Travel to ${city}, settle in, easy first evening`;
  const last = src[src.length - 1];
  const middle = src.slice(1, -1);
  const closing = leg.next
    ? `Last day in ${city}. Pack tonight, tomorrow is the move to ${leg.next}.`
    : last;

  const first = opening;
  if (n === 1) return [leg.next ? closing : first];
  if (n === 2) return [first, closing];

  const need = n - 2;
  const body: string[] = [];
  for (let i = 0; i < need; i++) {
    if (i < middle.length) body.push(middle[i]);
    else if (middle.length > 0 && i < middle.length * 2) {
      body.push(`Open day. ${middle[i % middle.length]}`);
    } else {
      body.push("An open day. Repeat whatever earned it earlier in the week.");
    }
  }
  return [first, ...body, closing];
}

/** "8 NIGHTS / 9 DAYS" or, with one city and no agenda, "7 NIGHTS". */
export function nightsLabel(trip: Trip): string {
  return trip.totalNights === 1 ? "1 NIGHT" : `${trip.totalNights} NIGHTS`;
}

/** The eyebrow's date fragment: a real range, a month, or the flexible stamp. */
export function tripDateLabel(trip: Trip): string {
  if (trip.start && trip.end) return rangeLabel(trip.start, trip.end);
  return "DATES FLEXIBLE";
}

/** Today at local midnight; the earliest date the picker accepts. */
export function today(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
