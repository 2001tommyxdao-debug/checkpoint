// SimModel: builds a card-set from the kit's scripted options with
// controlled variation, plausible token usage, and seeded latency.
// Honors the three fault knobs so the retry/fallback chain gets
// exercised for real.

import type { CardRequest, ModelProvider, ModelResult } from "../types";

// Small hand-written pool of in-voice `say` rewrites per agent. Two
// sentences max, plain English, no em/en dashes, no exclaim, no emoji,
// no numbers. Numbers stay only in the scripted `say` we start from so
// sayLint's number check passes; these rewrites never introduce new
// figures.
const SAY_PREFIX: Record<string, string[]> = {
  mai: [
    "The math holds up here.",
    "Cost per hour is the honest lens.",
    "Spend where it earns its keep.",
  ],
  nadia: [
    "This is the one I keep sending friends to.",
    "The neighborhood is the amenity.",
    "It is quiet in the good way.",
  ],
  sam: [
    "This is the calmest way through the paperwork.",
    "The wording is the whole game.",
    "Keep every step short and provable.",
  ],
  marcus: [
    "Lead with the win, then the story.",
    "Recruiters read the first line and stop.",
    "Skip the buzzwords and keep the receipts.",
  ],
  chef: [
    "Anchor the protein, everything else falls in line.",
    "One shop, five nights, zero waste.",
    "Simple beats clever on a Tuesday.",
  ],
  coach: [
    "Build the base, then push the ceiling.",
    "Recovery is where the gains land.",
    "Small wins compound over four weeks.",
  ],
  eve: [
    "One angle, said in a line, is the whole product.",
    "Ship the smallest promise first.",
    "The pitch decides the audience.",
  ],
  gen: [
    "Kick off with plenty of room.",
    "The default answer stays honest here.",
    "Steady beats flashy every time.",
  ],
};

function seededRand(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rephrase(agent: string, original: string, rnd: () => number): string {
  const pool = SAY_PREFIX[agent] || SAY_PREFIX.gen;
  const prefix = pool[Math.floor(rnd() * pool.length)];
  // Swap the opening sentence for one in the agent's voice and keep every
  // sentence after it verbatim, so any figure the say-lint allows survives.
  //
  // This used to take `parts[1]` alone, which silently dropped the third
  // sentence onward. That made simulated copy shorter than the real thing and
  // quietly under-tested both the lint and the layout it has to fit.
  const parts = original.split(/(?<=[.?])\s+/);
  const tail = parts.length > 1 ? parts.slice(1).join(" ") : parts[0];
  const combined = `${prefix} ${tail}`.trim();
  return combined.length > 220 ? combined.slice(0, 218).trim() + "." : combined;
}

function jitterDataRow(row: [string, string], rnd: () => number): [string, string] {
  const [v, l] = row;
  const m = v.match(/^(\D*?)(\d[\d,]*)(.*)$/);
  if (!m) return row;
  const before = m[1] ?? "";
  const num = parseInt(m[2].replace(/,/g, ""), 10);
  const after = m[3] ?? "";
  if (!Number.isFinite(num) || num <= 0) return row;
  // +/- up to 12 percent, honest bound. Never zero out.
  const drift = Math.max(1, Math.round(num * (rnd() * 0.24 - 0.12)));
  const next = Math.max(1, num + drift);
  return [`${before}${next.toLocaleString()}${after}`, l];
}

function injectFault(raw: string, faults: CardRequest["faults"], rnd: () => number): string {
  if (!faults) return raw;
  if (rnd() * 100 < faults.malformed) {
    // Deliberately break JSON so JSON.parse fails downstream.
    return raw.slice(0, Math.floor(raw.length / 2)) + "{{{";
  }
  if (rnd() * 100 < faults.saylint) {
    // Inject an em dash into the first option's say. sayLint catches it.
    try {
      const j = JSON.parse(raw);
      if (j.options?.[0]?.say) {
        j.options[0].say = j.options[0].say.replace(/\.\s/, " — ") + " And another sentence to break the cap.";
        return JSON.stringify(j);
      }
    } catch {
      /* fall through */
    }
  }
  return raw;
}

export function createSimModel(): ModelProvider {
  return {
    async generateCards(req: CardRequest): Promise<ModelResult> {
      const rnd = seededRand(`${req.kit}|${req.stepId}|${req.agent}|${req.errorAppend ?? ""}`);

      // Latency: 900..2400ms, seeded. Honor timeout fault: push past 8s.
      let latency = 900 + Math.floor(rnd() * 1500);
      if (req.faults && rnd() * 100 < req.faults.timeout) latency = 9500;
      await new Promise((r) => setTimeout(r, latency));

      const count = Math.min(4, Math.max(3, req.optionCount));
      const sourceOptions = (req.scriptedOptions ?? []).slice(0, count);

      const options = sourceOptions.map((o: any) => {
        const rephrased = rephrase(req.agent, String(o.say ?? ""), rnd);
        const data: [string, string][] = Array.isArray(o.data) && o.data.length
          ? o.data.slice(0, 3).map((row: any) => (Array.isArray(row) && row.length === 2 ? jitterDataRow([String(row[0]), String(row[1])], rnd) : row))
          : [["--", "planned"], ["--", "steps"], ["--", "notes"]];
        // Pad to exactly 3 rows for schema validation.
        while (data.length < 3) data.push(["--", "note"]);
        return {
          ...o,
          say: rephrased,
          data,
          a: typeof o.a === "number" ? o.a : 50,
          b: typeof o.b === "number" ? o.b : 50,
          tag: String(o.tag ?? "OPTION").slice(0, 14).toUpperCase(),
          title: String(o.title ?? "Option").slice(0, 48),
          tags: Array.isArray(o.tags) ? o.tags : [],
          kind: "option" as const,
        };
      });

      const raw = JSON.stringify({ options });
      const rawWithFault = injectFault(raw, req.faults, rnd);

      // Plausible usage numbers. First call is a miss, later calls hit
      // the cache. We approximate first-call by errorAppend absence
      // (retry attempts flip cache_read on).
      const cacheHit = !!req.errorAppend;
      const input = 2400;
      const output = 350;
      return {
        raw: rawWithFault,
        usage: {
          input_tokens: input,
          cache_read_input_tokens: cacheHit ? Math.floor(input * 0.9) : 0,
          cache_creation_input_tokens: cacheHit ? 0 : Math.floor(input * 0.9),
          output_tokens: output,
        },
        model: req.model,
        latency_ms: latency,
      };
    },
  };
}