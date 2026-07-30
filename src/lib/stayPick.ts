import type { CityHotels, Hotel } from "../data/hotels/registry";
import { isVagueArea, sameArea } from "./dayPlan";

/**
 * Which hotels to put in front of someone, and why those.
 *
 * The stay card used to show one invented property at an invented nightly rate.
 * There is now a real dataset, and it carries an `area` for every hotel, which
 * is the part that matters: the places data carries an `area` too, so a hotel
 * can be recommended because it sits where this traveller's days actually are.
 * No booking site can do that, because none of them know the itinerary.
 *
 * Nothing here invents a price. The dataset says budget, mid or luxury and that
 * is what gets shown. A nightly figure would be a number nobody checked.
 */

export type StayPick = Hotel & {
  /** True when this sits in a part of town the composed days already visit. */
  nearYourDays: boolean;
  /** The day-plan area it matched, for the line under the name. */
  matchedArea?: string;
};

/** Brief budget slider: 0 shoestring, 1 comfortable, 2 treat yourself. */
export function bandForBudget(budget: number | undefined): Hotel["priceBand"] {
  if (budget === 0) return "budget";
  if (budget === 2) return "luxury";
  return "mid";
}

/**
 * Bands either side of the asked-for one, nearest first. A city with two
 * budget hotels should still fill a shortlist rather than show a stub, and
 * stepping one band out is a smaller lie than showing nothing.
 */
function bandFallback(band: Hotel["priceBand"]): Hotel["priceBand"][] {
  if (band === "budget") return ["budget", "mid", "luxury"];
  if (band === "luxury") return ["luxury", "mid", "budget"];
  return ["mid", "budget", "luxury"];
}

export function pickStays(
  data: CityHotels,
  opts: {
    /** 0, 1 or 2 from the brief. */
    budget?: number;
    /** Areas the composed itinerary actually spends time in. */
    dayAreas?: string[];
    limit?: number;
  } = {},
): StayPick[] {
  const band = bandForBudget(opts.budget);
  const areas = (opts.dayAreas ?? []).filter(Boolean);
  const limit = opts.limit ?? 3;

  const scored = data.hotels.map((h) => {
    // A placeholder area cannot support a proximity claim, so it never earns
    // one. Roughly a quarter of the hotel records say only "city centre".
    const match = isVagueArea(h.area) ? undefined : areas.find((a) => sameArea(a, h.area));
    // Band is the strong signal, proximity the tie-breaker. Someone who said
    // shoestring does not want a palace next to their walking route.
    const bandRank = bandFallback(band).indexOf(h.priceBand);
    return {
      h,
      bandRank: bandRank === -1 ? 9 : bandRank,
      near: !!match,
      matchedArea: match,
    };
  });

  scored.sort(
    (a, b) => a.bandRank - b.bandRank || Number(b.near) - Number(a.near) || 0,
  );

  // One per area where possible: three hotels on the same street is one
  // recommendation wearing three hats.
  const out: StayPick[] = [];
  const usedAreas: string[] = [];
  for (const pass of [true, false]) {
    for (const s of scored) {
      if (out.length >= limit) break;
      if (out.some((o) => o.name === s.h.name)) continue;
      const clash = !isVagueArea(s.h.area) && usedAreas.some((a) => sameArea(a, s.h.area));
      if (pass && clash) continue;
      out.push({ ...s.h, nearYourDays: s.near, matchedArea: s.matchedArea });
      usedAreas.push(s.h.area);
    }
  }
  return out.slice(0, limit);
}

export const BAND_LABEL: Record<Hotel["priceBand"], string> = {
  budget: "Budget",
  mid: "Mid-range",
  luxury: "Splurge",
};
