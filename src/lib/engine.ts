import { ORIGINS, TRAVEL_DATA } from "../data/travel";
import { HOBBIES } from "../data/agents";
import { KITS } from "../data/kits";
import { monthLabel, resolveTrip } from "./tripDates";
import type { CardOption, Step } from "../types";

type StateShape = {
  kit: string | null;
  answers: Record<string, any>;
  profile: string[];
  prefs: Record<string, [number, number]>;
};

const LOC_MAP: Record<string, string> = {
  "Twin Cities": "Afton or the Minnehaha gorge",
  Chicago: "the Palos trails or the lakefront",
  Denver: "Green Mountain or Chautauqua",
  "Somewhere else": "the best trailhead within 30 minutes of you",
};

function briefHas(S: StateShape, id: string): boolean {
  if (!S.kit || S.kit === "__custom") return false;
  const kit = KITS[S.kit];
  if (!kit || !Array.isArray(kit.brief)) return false;
  return kit.brief.some((q: any) => q.id === id);
}

/**
 * {WHEN} used to come from a four-option slider. It now comes from the
 * dates the user actually picked: the departure month, or the honest
 * "flexible" when they have not chosen a date. Kits that still carry the
 * old `when` slider keep working.
 */
function whenLabel(S: StateShape): string | null {
  if (briefHas(S, "dates")) {
    const trip = resolveTrip(S.answers);
    return trip.start ? monthLabel(trip.start) : "FLEXIBLE";
  }
  if (briefHas(S, "when")) {
    return ["SEPTEMBER", "OCTOBER", "SPRING", "FLEXIBLE"][S.answers.when ?? 1];
  }
  return null;
}

export function subText(t: string, S: StateShape): string {
  if (!t) return t;
  let out = t;

  const originCity = S.answers.from || "Minneapolis";
  // Curated origin: 3-letter code. Free-typed origin: uppercased name.
  const og = ORIGINS[originCity] || String(originCity).toUpperCase();
  out = out.replace(/\{OG\}/g, og);

  const destCity = S.answers?.dest;
  if (destCity && destCity !== "Surprise me") {
    out = out.replace(/\{DEST\}/g, String(destCity));
  }

  const when = whenLabel(S);
  if (when) out = out.replace(/\{WHEN\}/g, when);

  const base = S.answers.base as string | undefined;
  const loc = base && LOC_MAP[base] ? LOC_MAP[base] : "a trail near you";
  out = out.replace(/\{LOC\}/g, loc);

  for (const d of Object.keys(TRAVEL_DATA)) {
    const off = TRAVEL_DATA[d].offsets[og] || 0;
    const price = "$" + (TRAVEL_DATA[d].flights[0].base + off).toLocaleString();
    out = out.replace(new RegExp(`\\{P_${d}\\}`, "g"), price);
  }

  return out;
}

const HOBBY_LABEL_UPPER: Record<string, string> = Object.fromEntries(
  HOBBIES.map((h) => [h.id, h.label.toUpperCase()])
);

export function overlap(tags: string[] | undefined, profile: string[]): number {
  if (!tags || !tags.length || !profile.length) return 0;
  let n = 0;
  for (const t of tags) if (profile.includes(t)) n++;
  return n;
}

export function matchLabel(option: CardOption, profile: string[]): string | null {
  if (!option.tags || !option.tags.length) return null;
  for (const t of option.tags) {
    if (profile.includes(t)) return HOBBY_LABEL_UPPER[t] || t.toUpperCase();
  }
  return null;
}

export function openingIndex(step: Step, S: StateShape): number {
  const options = step.options || [];
  if (!options.length) return 0;
  const pref = S.prefs[step.agent];
  // Explicit deterministic default: with an empty profile AND no trained
  // pref AND no kit-specific brief bias below, the score is uniformly 0
  // across options, and the strict `score > bestScore` tie-break below
  // holds bestIdx at 0. In other words, kit authors: put the intended
  // cold-start card at index 0. Never falls out of the maths by accident.
  const isTravel = S.kit === "travel";
  const budget = S.answers.budget;

  let bestIdx = 0;
  let bestScore = -Infinity;

  for (let i = 0; i < options.length; i++) {
    const o = options[i];
    let score = overlap(o.tags, S.profile) * 10;

    if (isTravel) {
      if (budget === 0 && o.a < 40) score += 3;
      else if (budget === 2 && o.a > 60) score += 3;
      else if (budget === 1 && o.a >= 25 && o.a <= 75) score += 2;
    }

    if (pref) {
      const d = Math.hypot(o.a - pref[0], o.b - pref[1]);
      score += (1 - d / 142) * 6;
    }

    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function nearestOption(
  step: Step,
  a: number,
  b: number,
  exclude: number
): number {
  const options = step.options || [];
  let bestIdx = exclude;
  let bestD = Infinity;
  for (let i = 0; i < options.length; i++) {
    if (i === exclude) continue;
    const o = options[i];
    const d = Math.hypot(o.a - a, o.b - b);
    if (d < bestD) {
      bestD = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}