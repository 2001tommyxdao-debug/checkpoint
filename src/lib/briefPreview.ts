import { KITS } from "../data/kits";
import { hasCityPlaces } from "../data/places/registry";
import { resolveTrip } from "./tripDates";

/**
 * What the brief is about to produce, said before the user commits to it.
 *
 * The brief already arrives fully pre-filled, so the work is done and the
 * button was still asking for a leap of faith: "Put them to work" says nothing
 * about what comes back. Naming the outcome turns the tap from a gamble into a
 * confirmation, which is the whole point of shipping defaults in the first
 * place.
 *
 * Every number here is counted from data we hold. Nothing is rounded up for
 * effect and nothing is invented: if we cannot count it, the line is shorter
 * rather than vaguer. A preview that overstates is worse than no preview,
 * because it is the first promise the kit makes.
 */

export type BriefPreview = {
  /** The button label. Always a real action, never a tease. */
  cta: string;
  /** One quiet line under it, or null when we cannot say anything true. */
  detail: string | null;
};

const DEFAULT: BriefPreview = { cta: "Put them to work", detail: null };

export function briefPreview(kitKey: string | null, answers: any): BriefPreview {
  if (!kitKey) return DEFAULT;

  try {
    if (kitKey === "travel") {
      const trip = resolveTrip(answers);
      const legs = trip.legs;
      if (!legs.length) return DEFAULT;
      const cities = legs.map((l) => l.city);
      const where =
        cities.length === 1
          ? cities[0]
          : cities.length === 2
            ? `${cities[0]} and ${cities[1]}`
            : `${cities[0]} and ${cities.length - 1} more`;
      const days = trip.totalDays;
      // Only claim researched cities. A city we have no file for still gets a
      // plan, it just gets a shape, and saying "notes on" would be a lie.
      const researched = cities.filter((c) => hasCityPlaces(c));
      const detail =
        researched.length === cities.length
          ? `Own notes on ${researched.length === 1 ? "it" : "all of them"}`
          : researched.length > 0
            ? `Own notes on ${researched.length} of ${cities.length}`
            : "No notes on these yet, so expect a shape";
      return { cta: `Plan ${days} ${days === 1 ? "day" : "days"} in ${where}`, detail };
    }

    if (kitKey === "kitchen") {
      const nights = Array.isArray(answers?.cookNights) ? answers.cookNights.length : 5;
      return {
        cta: `Plan ${nights} ${nights === 1 ? "dinner" : "dinners"}`,
        detail: "Recipes and one shopping list",
      };
    }

    if (kitKey === "fitness") {
      const days = [3, 4, 5][answers?.days ?? 0] ?? 4;
      return { cta: `Build a ${days}-day week`, detail: "Four weeks, on your calendar" };
    }

    // Everything else: name the deliverable count, which the kit already knows.
    const kit = KITS[kitKey];
    const steps = Array.isArray(kit?.steps) ? kit.steps.length : 0;
    if (steps > 0) {
      return { cta: "Put them to work", detail: `${steps} decisions, then it is yours` };
    }
  } catch {
    // A preview is a courtesy. It must never be the reason a brief cannot be
    // submitted, so any failure falls back to the plain label.
  }
  return DEFAULT;
}
