/**
 * What you're into, and who's coming.
 *
 * These used to be one control with six broad chips: Food first, Nature,
 * Museums, Nightlife, With a friend, With kids. Two problems with that.
 *
 * First, it mixed two different questions. "With a friend" and "With
 * kids" are not styles, they are who is on the trip, and folding them in
 * meant a chip row where selecting two things could not be read as one
 * preference.
 *
 * Second, the interest chips were too coarse to change an answer.
 * "Nature" covered a bench in a park and a six-hour ridge scramble.
 * "Food first" covered a street cart and a tasting menu. A chip that
 * matches half the dataset is not a filter.
 *
 * The chips below match on `kind`, `priceBand` and `hobbies`, which every
 * researched entry already carries, so nothing had to be re-tagged. Each
 * chip also lists the old labels it replaces, so plans saved before this
 * still score correctly.
 */

import type { PlaceEntry } from "./places/registry";

export type StyleChip = {
  id: string;
  label: string;
  /** Predicate over a researched entry. */
  match: (e: Pick<PlaceEntry, "kind" | "priceBand" | "hobbies" | "styles" | "timeOfDay">) => boolean;
  /** Chip labels from before this revamp that mean roughly this. */
  legacy: string[];
};

export const STYLE_CHIPS: StyleChip[] = [
  {
    id: "sitdown",
    label: "Sit-down meals",
    match: (e) =>
      (e.kind === "restaurant" || e.kind === "cafe") &&
      (e.priceBand === "mid" || e.priceBand === "splurge"),
    legacy: ["Food first"],
  },
  {
    id: "street",
    label: "Street food and markets",
    match: (e) =>
      e.kind === "market" ||
      ((e.kind === "restaurant" || e.kind === "cafe") && (e.priceBand === "cheap" || e.priceBand === "free")),
    legacy: ["Food first"],
  },
  {
    id: "bars",
    label: "Bars and live music",
    match: (e) => e.kind === "bar" || e.hobbies.includes("music"),
    legacy: ["Nightlife"],
  },
  {
    id: "museums",
    label: "Museums and galleries",
    match: (e) => e.kind === "museum" || e.hobbies.includes("museums"),
    legacy: ["Museums"],
  },
  {
    id: "oldtown",
    label: "Old town and architecture",
    match: (e) => e.kind === "sight" || e.kind === "neighbourhood" || e.kind === "shop",
    legacy: ["Museums"],
  },
  {
    id: "parks",
    label: "Parks and gardens",
    match: (e) => e.kind === "park",
    legacy: ["Nature"],
  },
  {
    id: "hiking",
    label: "Hiking and viewpoints",
    match: (e) => e.kind === "trail" || e.kind === "viewpoint" || e.hobbies.includes("hike"),
    legacy: ["Nature"],
  },
  {
    id: "daytrips",
    label: "Day trips out",
    match: (e) => e.kind === "day-trip",
    legacy: [],
  },
];

export const STYLE_LABELS = STYLE_CHIPS.map((c) => c.label);

/** Who is on the trip. A separate question, because it always was one. */
export const PARTY_OPTIONS = ["Just me", "Two of us", "With kids", "A group"];

/**
 * How much of the trip is still ours to plan. Two answers, deliberately: the
 * moment this becomes a checklist of what you have booked, it stops being a
 * question anyone answers.
 *
 * `SCOPE_DAYS` is load-bearing rather than cosmetic. It drops the flight and
 * stay steps from the run, so nobody is quoted a price for a room they already
 * booked, and it tells the calendar you have your own place, which is the
 * difference between keeping and clearing a week of cook nights.
 */
export const SCOPE_FULL = "The whole trip";
export const SCOPE_DAYS = "Just the days";
export const SCOPE_OPTIONS = [SCOPE_FULL, SCOPE_DAYS];

/** True when the traveller told us they sorted their own flights and place. */
export function hasOwnArrangements(answers: Record<string, any> | null | undefined): boolean {
  return answers?.scope === SCOPE_DAYS;
}

/**
 * Does this entry match a chosen chip label? Handles both the current
 * labels and the pre-revamp ones stored on older plans and on the
 * generic fallback lists.
 */
export function entryMatchesStyle(
  e: Pick<PlaceEntry, "kind" | "priceBand" | "hobbies" | "styles" | "timeOfDay">,
  chosen: string,
): boolean {
  const chip = STYLE_CHIPS.find((c) => c.label === chosen);
  if (chip) return chip.match(e);
  // A legacy label: match any entry tagged with it, or any current chip
  // that replaced it.
  if (Array.isArray(e.styles) && e.styles.includes(chosen)) return true;
  const viaLegacy = STYLE_CHIPS.filter((c) => c.legacy.includes(chosen));
  return viaLegacy.some((c) => c.match(e));
}

/** How many of the chosen chips this entry satisfies. */
export function styleHits(
  e: Pick<PlaceEntry, "kind" | "priceBand" | "hobbies" | "styles" | "timeOfDay">,
  chosen: string[] | undefined,
): number {
  if (!Array.isArray(chosen) || !chosen.length) return 0;
  let n = 0;
  for (const c of chosen) if (entryMatchesStyle(e, c)) n++;
  return n;
}

/** Kids on the trip narrows what is appropriate; the rest are context, not filters. */
export function partyPrefersKidFriendly(party: unknown): boolean {
  return party === "With kids";
}
