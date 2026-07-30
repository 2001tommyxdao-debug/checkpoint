/**
 * SimActivities: returns the JSON an activity generation comes back with,
 * in the exact shape `travel-activities.functions.ts` validates, so the
 * sim path exercises the real schema check, the real lint, and the real
 * retry chain.
 *
 * It starts from Nadia's curated notes for the city (or the generic
 * shape for a city she has none for), reorders them against the brief,
 * and rewrites the reason line the way the model would. Deterministic per
 * city and brief, and never emits a number, because an activity line has
 * no verified figure behind it.
 */

import type { Activity } from "@/data/travelActivities";

const OPENERS = [
  "This is the one I keep sending friends to.",
  "Locals do this without thinking about it.",
  "Worth the detour, and it stays quiet.",
  "The version of this that tourists miss.",
  "Go early and it belongs to you.",
];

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

function rephrase(why: string, rnd: () => number): string {
  const opener = OPENERS[Math.floor(rnd() * OPENERS.length)];
  const parts = why.split(/(?<=[.?])\s+/);
  const tail = parts.length > 1 ? parts.slice(1).join(" ") : parts[0];
  const out = `${opener} ${tail}`.trim();
  return out.length > 160 ? out.slice(0, 157).trim() + "." : out;
}

export type SimActivityResult = {
  raw: string;
  latency_ms: number;
  usage: { input_tokens: number; cache_read_input_tokens: number; cache_creation_input_tokens: number; output_tokens: number };
};

export async function simActivities(opts: {
  city: string;
  styles: string[];
  profile: string[];
  count: number;
  retry: boolean;
}): Promise<SimActivityResult> {
  const { pickActivities } = await import("@/data/travelActivities");
  const rnd = seededRand(`${opts.city}|${opts.styles.join(",")}|${opts.profile.join(",")}|${opts.retry ? "r" : ""}`);
  const latency = 700 + Math.floor(rnd() * 900);
  await new Promise((r) => setTimeout(r, latency));

  const picked: Activity[] = pickActivities(opts.city, opts.styles, opts.profile, opts.count);
  const activities = picked.map((a) => ({
    name: a.name.slice(0, 64),
    area: a.area.slice(0, 32),
    why: rephrase(a.why, rnd),
    tag: a.tag.toUpperCase().slice(0, 14),
  }));

  const input = 1800;
  const output = 260;
  return {
    raw: JSON.stringify({ activities }),
    latency_ms: latency,
    usage: {
      input_tokens: input,
      cache_read_input_tokens: opts.retry ? Math.floor(input * 0.9) : 0,
      cache_creation_input_tokens: opts.retry ? 0 : Math.floor(input * 0.9),
      output_tokens: output,
    },
  };
}
