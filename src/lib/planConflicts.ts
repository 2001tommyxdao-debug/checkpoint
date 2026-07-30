import type { PlanEvent, SavedPlan } from "../types";
import { addDays, isoDate, resolveTrip } from "./tripDates";
import { hasOwnArrangements } from "../data/travelStyles";

/**
 * The engines talk to each other here.
 *
 * Every kit except Travel schedules against next Monday and knows nothing
 * about the others, so a four week training block and a trip to London land
 * on the same Tuesday and the calendar tells you to board a plane and squat
 * at the same hour. Nothing in the app used to notice.
 *
 * A trip is the one thing that is not negotiable once it is booked, so it
 * wins: it defines a window, and every other kit's events inside that window
 * are adapted or dropped. This runs at read time, over the whole saved set,
 * so the order the plans were made in does not matter and a trip booked after
 * a training block still moves it.
 *
 * Nothing here mutates a stored event. The reconciliation is derived, so
 * changing the trip re-derives it and deleting the trip restores the
 * original schedule untouched.
 */

export type AwayWindow = {
  planId: string;
  city: string;
  /** Inclusive ISO bounds of the whole trip. */
  start: string;
  end: string;
  /** The outbound and return days, when the user is in transit. */
  transit: Set<string>;
  /**
   * The traveller booked their own place, so assume a kitchen and leave the
   * cook nights alone. Comes from one question in the brief rather than a
   * checklist of what they have arranged.
   */
  ownPlace: boolean;
};

/** Kits whose work is a laptop and a phone, so a hotel does not stop them. */
const DESK_KITS = new Set(["career", "money", "papertrail", "hustle"]);

export function awayWindows(plans: SavedPlan[]): AwayWindow[] {
  const out: AwayWindow[] = [];
  for (const p of plans) {
    if (p.kitKey !== "travel") continue;
    const trip = resolveTrip(p.answers);
    // A trip with no departure date cannot collide with anything, because it
    // does not claim any days yet.
    if (!trip.start || trip.flexible) continue;
    const end = trip.end ?? addDays(trip.start, trip.totalDays - 1);
    out.push({
      planId: p.id,
      city: trip.legs[0]?.city ?? p.dest ?? "your trip",
      start: isoDate(trip.start),
      end: isoDate(end),
      transit: new Set([isoDate(trip.start), isoDate(end)]),
      ownPlace: hasOwnArrangements(p.answers),
    });
  }
  return out;
}

/**
 * The trips the user opted out of. Only an explicit "ignored" counts: a trip
 * they answered with "keep it" is answered, not exempt, and must stay adapted.
 */
export function ignoredTripIds(
  choices: Record<string, "kept" | "ignored"> | undefined | null,
): Set<string> {
  return new Set(
    Object.entries(choices ?? {})
      .filter(([, v]) => v === "ignored")
      .map(([k]) => k),
  );
}

function windowFor(date: string, windows: AwayWindow[]): AwayWindow | null {
  for (const w of windows) if (date >= w.start && date <= w.end) return w;
  return null;
}

export type Adaptation = {
  /** The trip that caused it, so the prompt can be answered per trip. */
  tripId: string;
  kit: string;
  city: string;
  /** What happened to it, for the line the calendar shows. */
  effect: "moved" | "dropped";
  title: string;
};

export type Reconciled<T extends PlanEvent> = {
  events: T[];
  adaptations: Adaptation[];
};

/**
 * Rewrites one event against the trip it collides with. Returns null when the
 * event should not happen at all while the user is away.
 */
function adapt<T extends PlanEvent>(ev: T, w: AwayWindow): T | null {
  const inTransit = w.transit.has(ev.date);

  if (ev.kit === "fitness") {
    if (inTransit) {
      return {
        ...ev,
        title: "Mobility: travel day",
        duration: 0.5,
        desc:
          `Travel day for ${w.city}, so the session moves out of the gym. ` +
          `Twenty minutes of hips, hamstrings, and thoracic rotation, in the ` +
          `terminal or in the seat. The strength block picks back up when you land.`,
      };
    }
    return {
      ...ev,
      title: `${ev.title} (hotel version)`,
      desc:
        `${ev.desc} You are in ${w.city} this week, so run it with what the ` +
        `hotel has: dumbbells, bands, or bodyweight, and add a set to make up ` +
        `for the load you cannot get.`,
    };
  }

  // A home kitchen is the one thing a hotel cannot fake, so the cook nights
  // and the grocery run do not survive the trip. Unless the traveller said
  // they booked their own place, in which case there is a kitchen and the
  // week stands.
  if (ev.kit === "kitchen") {
    if (!w.ownPlace) return null;
    if (inTransit) return null;
    return {
      ...ev,
      desc: `${ev.desc} Cooking this one in ${w.city}. Shop for it there.`,
    };
  }

  // Desk work travels, except on the days spent getting there.
  if (DESK_KITS.has(ev.kit)) {
    if (inTransit) return null;
    return {
      ...ev,
      desc: `${ev.desc} You are in ${w.city}, so check the time difference before you send.`,
    };
  }

  return inTransit ? null : ev;
}

export function reconcile<T extends PlanEvent>(
  events: T[],
  windows: AwayWindow[],
  /** Trip plan ids the user told us to leave alone. Build with `ignoredTripIds`. */
  ignored?: Set<string>,
): Reconciled<T> {
  const active = ignored?.size ? windows.filter((w) => !ignored.has(w.planId)) : windows;
  if (!active.length) return { events, adaptations: [] };
  const out: T[] = [];
  const adaptations: Adaptation[] = [];
  for (const ev of events) {
    // The trip is the fixed point. It never yields to anything.
    if (ev.kit === "travel") {
      out.push(ev);
      continue;
    }
    const w = windowFor(ev.date, active);
    if (!w) {
      out.push(ev);
      continue;
    }
    const next = adapt(ev, w);
    if (!next) {
      adaptations.push({ tripId: w.planId, kit: ev.kit, city: w.city, effect: "dropped", title: ev.title });
      continue;
    }
    adaptations.push({ tripId: w.planId, kit: ev.kit, city: w.city, effect: "moved", title: ev.title });
    out.push(next);
  }
  return { events: out, adaptations };
}

export type TripPrompt = {
  tripId: string;
  city: string;
  /** Plain sentence naming what this trip did to the rest of the calendar. */
  summary: string;
  /** Cook nights this trip cleared. Drives the welcome-back nudge. */
  cookNightsCleared: number;
  /** The day after they land, for a menu that starts when they are home. */
  backOn: string | null;
};

/**
 * The one trip worth asking about right now: the first that changed something
 * and has not been answered yet. Returns null when there is nothing to say,
 * which is the normal case and must stay silent.
 */
export function pendingTripPrompt(
  adaptations: Adaptation[],
  windows: AwayWindow[],
  answered: Record<string, unknown>,
): TripPrompt | null {
  const unanswered = adaptations.filter((a) => !answered[a.tripId]);
  if (!unanswered.length) return null;
  const tripId = unanswered[0].tripId;
  const mine = unanswered.filter((a) => a.tripId === tripId);
  const w = windows.find((x) => x.planId === tripId);
  const city = mine[0].city;
  const moved = mine.filter((a) => a.effect === "moved").length;
  const dropped = mine.length - moved;
  const bits: string[] = [];
  if (moved) bits.push(`${moved} ${moved === 1 ? "was rewritten" : "were rewritten"}`);
  if (dropped) bits.push(`${dropped} cleared`);
  return {
    tripId,
    city,
    summary: `Your ${city} trip overlaps ${mine.length} thing${mine.length === 1 ? "" : "s"} already on your calendar, so ${bits.join(" and ")}.`,
    cookNightsCleared: mine.filter((a) => a.kit === "kitchen" && a.effect === "dropped").length,
    backOn: w ? isoDate(addDays(new Date(w.end + "T00:00:00"), 1)) : null,
  };
}

/** One sentence for the calendar, or null when nothing collided. */
export function adaptationLine(adaptations: Adaptation[]): string | null {
  if (!adaptations.length) return null;
  const city = adaptations[0].city;
  const moved = adaptations.filter((a) => a.effect === "moved").length;
  const dropped = adaptations.length - moved;
  const bits: string[] = [];
  if (moved) bits.push(`${moved} ${moved === 1 ? "event" : "events"} rewritten`);
  if (dropped) bits.push(`${dropped} cleared`);
  return `${bits.join(", ")} around your ${city} trip.`;
}
