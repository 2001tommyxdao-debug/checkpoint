/**
 * The national park hikes dataset.
 *
 * One JSON file per park, researched and adversarially verified offline
 * (see scripts/README-national-parks.md), loaded on demand. Same shape of
 * idea as src/data/places: our own notes rather than a live API, so no
 * per-call bill, no rate limit, no staleness surprise — every hike carries
 * an evidence string and every file carries a checkedOn date.
 *
 * Unlike the places dataset, trail facts (distance, elevation, time) are
 * numeric by nature, so this schema does not carry the places dataset's
 * "no digits in why" rule — that rule existed to stop stale marketing
 * claims from leaking into evergreen prose, not to ban facts.
 */

export type Hike = {
  name: string;
  trailhead: string;
  distanceMiles: number;
  /** out-and-back doubles the one-way distance; loop and point-to-point don't. */
  type: "out-and-back" | "loop" | "point-to-point";
  difficulty: "easy" | "moderate" | "strenuous";
  elevationGainFeet: number;
  estimatedTimeHours: number;
  why: string;
  importantToKnow: string;
  evidence: string;
};

export type NationalPark = {
  park: string;
  states: string[];
  checkedOn: string;
  overview: string;
  importantToKnow: string[];
  hikes: Hike[];
  thin: string[];
  dropped_note: string;
};

const LOADERS: Record<string, () => Promise<{ default: NationalPark }>> = {
  "acadia national park": () => import("./acadia.json") as unknown as Promise<{ default: NationalPark }>,
  "arches national park": () => import("./arches.json") as unknown as Promise<{ default: NationalPark }>,
  "big bend national park": () => import("./big-bend.json") as unknown as Promise<{ default: NationalPark }>,
  "bryce canyon national park": () => import("./bryce-canyon.json") as unknown as Promise<{ default: NationalPark }>,
  "canyonlands national park": () => import("./canyonlands.json") as unknown as Promise<{ default: NationalPark }>,
  "death valley national park": () => import("./death-valley.json") as unknown as Promise<{ default: NationalPark }>,
  "everglades national park": () => import("./everglades.json") as unknown as Promise<{ default: NationalPark }>,
  "glacier national park": () => import("./glacier.json") as unknown as Promise<{ default: NationalPark }>,
  "grand canyon national park": () => import("./grand-canyon.json") as unknown as Promise<{ default: NationalPark }>,
  "grand teton national park": () => import("./grand-teton.json") as unknown as Promise<{ default: NationalPark }>,
  "great smoky mountains national park": () => import("./great-smoky-mountains.json") as unknown as Promise<{ default: NationalPark }>,
  "joshua tree national park": () => import("./joshua-tree.json") as unknown as Promise<{ default: NationalPark }>,
  "kings canyon national park": () => import("./kings-canyon.json") as unknown as Promise<{ default: NationalPark }>,
  "mount rainier national park": () => import("./mount-rainier.json") as unknown as Promise<{ default: NationalPark }>,
  "olympic national park": () => import("./olympic.json") as unknown as Promise<{ default: NationalPark }>,
  "redwood national and state parks": () => import("./redwood-national-and-state-parks.json") as unknown as Promise<{ default: NationalPark }>,
  "rocky mountain national park": () => import("./rocky-mountain.json") as unknown as Promise<{ default: NationalPark }>,
  "sequoia national park": () => import("./sequoia.json") as unknown as Promise<{ default: NationalPark }>,
  "shenandoah national park": () => import("./shenandoah.json") as unknown as Promise<{ default: NationalPark }>,
  "yellowstone national park": () => import("./yellowstone.json") as unknown as Promise<{ default: NationalPark }>,
  "yosemite national park": () => import("./yosemite.json") as unknown as Promise<{ default: NationalPark }>,
  "zion national park": () => import("./zion.json") as unknown as Promise<{ default: NationalPark }>,
};

export async function loadNationalPark(park: string): Promise<NationalPark | null> {
  const key = park.toLowerCase();
  const loader = LOADERS[key];
  if (!loader) return null;
  const mod = await loader();
  return mod.default;
}

export function monthsOld(checkedOn: string): number {
  const then = new Date(checkedOn).getTime();
  const now = Date.now();
  return Math.max(0, Math.round((now - then) / (1000 * 60 * 60 * 24 * 30)));
}
