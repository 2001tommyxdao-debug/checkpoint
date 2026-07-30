/**
 * The city places dataset.
 *
 * One JSON file per city, researched and adversarially verified offline
 * (see scripts/README-places.md), loaded on demand. Dynamic import means
 * Vite code-splits each city, so a hundred cities cost the visitor
 * nothing until they ask for one.
 *
 * This replaces the live-API path for things to do. It is not a cache of
 * someone else's data: it is our own notes, so there is no per-call bill,
 * no rate limit, no caching prohibition and no attribution obligation.
 * The tradeoff is staleness, which is why every entry carries a
 * durability grade and every file carries a checkedOn date.
 */

import type { Activity } from "../travelActivities";
import { partyPrefersKidFriendly, styleHits } from "../travelStyles";

export type PlaceEntry = {
  name: string;
  kind:
    | "restaurant" | "bar" | "cafe" | "market" | "sight" | "museum" | "park"
    | "trail" | "viewpoint" | "experience" | "shop" | "neighbourhood" | "day-trip";
  area: string;
  why: string;
  tag: string;
  styles: string[];
  hobbies: string[];
  /**
   * How likely this is to still be true in two years.
   *   institution: a market, a park, a trail, a whole neighbourhood, a
   *               hundred-year-old shop. Cannot really go away.
   *   stable:     an established business with a long track record.
   *   fragile:    good, but young or tiny or chef-dependent. First to be
   *               re-checked, and demoted once the file gets old.
   */
  durability: "institution" | "stable" | "fragile";
  priceBand: "free" | "cheap" | "mid" | "splurge";
  timeOfDay: "morning" | "afternoon" | "evening" | "late" | "any";
  durationHours: number;
  bookAhead: boolean;
  /** What confirmed this place exists, and roughly when. Not shown to the user. */
  evidence: string;
  /** Shown first to someone with no stated preference. */
  opener?: boolean;
};

export type CityPlaces = {
  city: string;
  country: string;
  /** YYYY-MM-DD. Rendered in the panel so the reader can judge the age. */
  checkedOn: string;
  entries: PlaceEntry[];
  coverage?: Record<string, Record<string, number>>;
  thin?: string[];
};

/**
 * Cities with a researched file. Keys are lowercased city names as the
 * brief writes them. Adding a city means adding its JSON and one line
 * here, nothing else.
 */
const LOADERS: Record<string, () => Promise<{ default: CityPlaces }>> = {
  "atlanta": () => import("./atlanta.json") as unknown as Promise<{ default: CityPlaces }>,
  "austin": () => import("./austin.json") as unknown as Promise<{ default: CityPlaces }>,
  "bali": () => import("./bali.json") as unknown as Promise<{ default: CityPlaces }>,
  "bangkok": () => import("./bangkok.json") as unknown as Promise<{ default: CityPlaces }>,
  "barcelona": () => import("./barcelona.json") as unknown as Promise<{ default: CityPlaces }>,
  "beijing": () => import("./beijing.json") as unknown as Promise<{ default: CityPlaces }>,
  "boston": () => import("./boston.json") as unknown as Promise<{ default: CityPlaces }>,
  "busan": () => import("./busan.json") as unknown as Promise<{ default: CityPlaces }>,
  "chicago": () => import("./chicago.json") as unknown as Promise<{ default: CityPlaces }>,
  "da nang": () => import("./da-nang.json") as unknown as Promise<{ default: CityPlaces }>,
  "dallas": () => import("./dallas.json") as unknown as Promise<{ default: CityPlaces }>,
  "denver": () => import("./denver.json") as unknown as Promise<{ default: CityPlaces }>,
  "hanoi": () => import("./hanoi.json") as unknown as Promise<{ default: CityPlaces }>,
  "ho chi minh city": () => import("./ho-chi-minh-city.json") as unknown as Promise<{ default: CityPlaces }>,
  "honolulu": () => import("./honolulu.json") as unknown as Promise<{ default: CityPlaces }>,
  "houston": () => import("./houston.json") as unknown as Promise<{ default: CityPlaces }>,
  "kansas city": () => import("./kansas-city.json") as unknown as Promise<{ default: CityPlaces }>,
  "kyoto": () => import("./kyoto.json") as unknown as Promise<{ default: CityPlaces }>,
  "las vegas": () => import("./las-vegas.json") as unknown as Promise<{ default: CityPlaces }>,
  "lisbon": () => import("./lisbon.json") as unknown as Promise<{ default: CityPlaces }>,
  "london": () => import("./london.json") as unknown as Promise<{ default: CityPlaces }>,
  "los angeles": () => import("./los-angeles.json") as unknown as Promise<{ default: CityPlaces }>,
  "mexico city": () => import("./mexico-city.json") as unknown as Promise<{ default: CityPlaces }>,
  "miami": () => import("./miami.json") as unknown as Promise<{ default: CityPlaces }>,
  "minneapolis": () => import("./minneapolis.json") as unknown as Promise<{ default: CityPlaces }>,
  "nashville": () => import("./nashville.json") as unknown as Promise<{ default: CityPlaces }>,
  "new orleans": () => import("./new-orleans.json") as unknown as Promise<{ default: CityPlaces }>,
  "new york": () => import("./new-york.json") as unknown as Promise<{ default: CityPlaces }>,
  "osaka": () => import("./osaka.json") as unknown as Promise<{ default: CityPlaces }>,
  "paris": () => import("./paris.json") as unknown as Promise<{ default: CityPlaces }>,
  "phoenix": () => import("./phoenix.json") as unknown as Promise<{ default: CityPlaces }>,
  "portland": () => import("./portland.json") as unknown as Promise<{ default: CityPlaces }>,
  "rome": () => import("./rome.json") as unknown as Promise<{ default: CityPlaces }>,
  "san antonio": () => import("./san-antonio.json") as unknown as Promise<{ default: CityPlaces }>,
  "san diego": () => import("./san-diego.json") as unknown as Promise<{ default: CityPlaces }>,
  "san francisco": () => import("./san-francisco.json") as unknown as Promise<{ default: CityPlaces }>,
  "seattle": () => import("./seattle.json") as unknown as Promise<{ default: CityPlaces }>,
  "seoul": () => import("./seoul.json") as unknown as Promise<{ default: CityPlaces }>,
  "shanghai": () => import("./shanghai.json") as unknown as Promise<{ default: CityPlaces }>,
  "tokyo": () => import("./tokyo.json") as unknown as Promise<{ default: CityPlaces }>,
  "washington, d.c.": () => import("./washington-dc.json") as unknown as Promise<{ default: CityPlaces }>,
};

const cache = new Map<string, CityPlaces | null>();

export function hasCityPlaces(city: string): boolean {
  return Object.prototype.hasOwnProperty.call(LOADERS, String(city ?? "").trim().toLowerCase());
}

/** Loaded once per city per session. Never throws; a missing file resolves to null. */
export async function loadCityPlaces(city: string): Promise<CityPlaces | null> {
  const key = String(city ?? "").trim().toLowerCase();
  if (cache.has(key)) return cache.get(key) ?? null;
  const loader = LOADERS[key];
  if (!loader) {
    cache.set(key, null);
    return null;
  }
  try {
    const mod = await loader();
    const data = (mod as any).default ?? (mod as any);
    cache.set(key, data);
    return data;
  } catch {
    cache.set(key, null);
    return null;
  }
}

/** How stale a file is, in whole months. Used to demote fragile entries. */
export function monthsOld(checkedOn: string, now = new Date()): number {
  const then = new Date(checkedOn + "T00:00:00");
  if (Number.isNaN(then.getTime())) return 0;
  return Math.max(0, (now.getFullYear() - then.getFullYear()) * 12 + (now.getMonth() - then.getMonth()));
}

const DURABILITY_SCORE: Record<PlaceEntry["durability"], number> = {
  institution: 2,
  stable: 1,
  fragile: 0,
};

/**
 * Pick the shortlist for one brief.
 *
 * Three things matter, in order: does it match what they said they like,
 * is it likely to still be there, and is the list varied. The last one is
 * the reason for the kind cap: six restaurants is not a day, it is a
 * feeding schedule.
 */
export type RankOpts = {
  styles?: string[];
  profile?: string[];
  /** Who is on the trip: "Just me" | "Two of us" | "With kids" | "A group". */
  party?: string;
  limit?: number;
  now?: Date;
};

export type RankedPlace = { e: PlaceEntry; score: number; i: number; styleHits: number };

/**
 * Every entry, scored against the brief and sorted, with the entry itself
 * intact. `selectPlaces` narrows this to a flat shortlist for the panel;
 * the day composer needs the whole record, because `timeOfDay`,
 * `durationHours` and `kind` are exactly what it sequences on.
 */
export function rankPlaces(data: CityPlaces, opts: RankOpts = {}): RankedPlace[] {
  const styles = opts.styles ?? [];
  const hobbies = opts.profile ?? [];
  const kidFriendly = partyPrefersKidFriendly(opts.party);
  const age = monthsOld(data.checkedOn, opts.now);

  const scored = data.entries.map((e, i) => {
    // Chips match on kind, price band and hobbies rather than on a stored
    // style label, so a sharper chip set did not require re-tagging any
    // entry. Legacy labels on older saved plans still resolve.
    const hits = styleHits(e, styles);
    let score = hits * 3;
    const styleHitCount = hits;
    for (const h of e.hobbies) if (hobbies.includes(h)) score += 2;
    // Kids on the trip: a late bar is not a wrong answer, it is the wrong
    // question, so push those down rather than filtering them out.
    if (kidFriendly) {
      if (e.styles.includes("With kids")) score += 3;
      if (e.timeOfDay === "late" || e.kind === "bar") score -= 4;
    }
    score += DURABILITY_SCORE[e.durability] ?? 0;
    if (e.opener) score += 1;
    // A file more than a year old stops recommending the fragile entries
    // first, because those are the ones that quietly closed.
    if (age >= 12 && e.durability === "fragile") score -= 3;
    if (age >= 24 && e.durability === "stable") score -= 1;
    return { e, score, i, styleHits: styleHitCount };
  });

  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  return scored;
}

export function selectPlaces(data: CityPlaces, opts: RankOpts = {}): Activity[] {
  const styles = opts.styles ?? [];
  const hobbies = opts.profile ?? [];
  const limit = opts.limit ?? 6;
  const scored = rankPlaces(data, opts);

  /**
   * Variety, but never at the expense of the brief.
   *
   * Someone who asked for nightlife wants a fourth bar before they want a
   * cathedral. So the kind cap is generous for entries that actually match
   * a chosen style, and tight for the backfill that follows. Without the
   * split, a two-per-kind rule pushed unrelated entries into a specific
   * brief as soon as the matching kinds ran out.
   */
  const picked: typeof scored = [];
  // A Set beside the array. Each pass below asks "have I taken this already"
  // once per candidate, and an array membership test made that quadratic. It
  // did not matter at fifty entries a city; the files now carry a hundred.
  const inPicked = new Set<(typeof scored)[number]>();
  const kindCount = new Map<string, number>();
  const take = (cand: (typeof scored)[number], cap: number) => {
    if (picked.length >= limit) return;
    if (inPicked.has(cand)) return;
    const n = kindCount.get(cand.e.kind) ?? 0;
    if (n >= cap) return;
    kindCount.set(cand.e.kind, n + 1);
    picked.push(cand);
    inPicked.add(cand);
  };

  const asked = styles.length > 0 || hobbies.length > 0;
  if (asked) {
    // Four, not three. A chip like "Sit-down meals" maps to a single kind,
    // so a three-per-kind cap silently capped the whole brief at three
    // matches even when the city had eight. Four fills the list while
    // still leaving two slots so the answer is not six of one thing.
    for (const cand of scored) if (cand.styleHits > 0) take(cand, 4);
    // Then anything else that matched on hobby alone.
    for (const cand of scored) if (cand.styleHits === 0 && cand.score > 2 && !inPicked.has(cand)) take(cand, 2);
  }
  for (const cand of scored) if (!inPicked.has(cand)) take(cand, 2);
  // Last resort: fill past the variety cap rather than return a short list.
  for (const cand of scored) {
    if (picked.length >= limit) break;
    if (!inPicked.has(cand)) { picked.push(cand); inPicked.add(cand); }
  }

  return picked.map(({ e }) => ({
    name: e.name,
    area: e.area,
    why: e.why,
    tag: e.tag,
    tags: e.hobbies,
    styles: e.styles,
  }));
}
