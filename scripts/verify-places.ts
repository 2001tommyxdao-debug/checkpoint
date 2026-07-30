#!/usr/bin/env bun
/**
 * Validates every researched city file against the rules the app enforces
 * at render time, and shows what a few real briefs would surface.
 *
 * npx esbuild scripts/verify-places.ts --bundle --platform=node --format=esm \
 *   --alias:@=./src --outfile=/tmp/vp.mjs && node /tmp/vp.mjs
 */
import { loadCityPlaces, selectPlaces, monthsOld, type CityPlaces } from "../src/data/places/registry";
import { entryMatchesStyle } from "../src/data/travelStyles";

const CITIES = ["Tokyo", "Lisbon", "Mexico City", "Paris", "Rome", "London", "Barcelona", "New York", "Bangkok", "Hanoi", "Seoul", "Ho Chi Minh City", "Da Nang", "Busan", "Shanghai", "Honolulu", "Los Angeles", "Osaka", "San Francisco", "Seattle", "Kyoto", "Bali", "Las Vegas", "Beijing", "Dallas", "Houston", "Denver", "Chicago", "Minneapolis", "Atlanta", "Miami", "Portland", "Nashville", "Kansas City", "San Antonio", "Austin", "New Orleans", "Boston", "San Diego", "Phoenix", "Washington, D.C."];
const line = (s = "") => console.log(s);
let failures = 0;
const check = (label: string, ok: boolean, detail = "") => {
  if (!ok) failures++;
  line(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? "  " + detail : ""}`);
};

const sentences = (s: string) => (s.trim().match(/[.?]+(?=\s|$)/g) || [""]).length;

for (const city of CITIES) {
  const data = (await loadCityPlaces(city)) as CityPlaces | null;
  line(`=== ${city} ===`);
  if (!data) { check("file loads", false); continue; }
  line(`  ${data.entries.length} entries, checked ${data.checkedOn} (${monthsOld(data.checkedOn)} months old)`);

  check("file loads", true);
  check("no numbers in any why", data.entries.every((e) => !/\d/.test(e.why)),
    data.entries.filter((e) => /\d/.test(e.why)).map((e) => e.name).join(", "));
  check("no em dashes", data.entries.every((e) => !/[—–]/.test(e.why)));
  check("no exclamation marks", data.entries.every((e) => !/!/.test(e.why)));
  check("two sentences maximum", data.entries.every((e) => sentences(e.why) <= 2));
  check("tags fit the card", data.entries.every((e) => e.tag.length <= 14 && e.tag === e.tag.toUpperCase()));
  check("every entry carries evidence", data.entries.every((e) => e.evidence.trim().length > 40));
  check("names are unique", new Set(data.entries.map((e) => e.name.toLowerCase())).size === data.entries.length);
  check("majority are durable", data.entries.filter((e) => e.durability !== "fragile").length / data.entries.length > 0.7,
    `${data.entries.filter((e) => e.durability === "institution").length} institution / ${data.entries.filter((e) => e.durability === "stable").length} stable / ${data.entries.filter((e) => e.durability === "fragile").length} fragile`);

  const briefs: Array<[string, string[], string[]]> = [
    ["no preferences", [], []],
    ["sit-down meals", ["Sit-down meals"], ["food"]],
    ["street food", ["Street food and markets"], []],
    ["hiking", ["Hiking and viewpoints"], ["hike"]],
    ["bars and music", ["Bars and live music"], ["music"]],
    ["museums", ["Museums and galleries"], []],
    ["legacy: Food first", ["Food first"], []],
  ];
  for (const [label, styles, profile] of briefs) {
    const picked = selectPlaces(data, { styles, profile, limit: 6 });
    line(`--- brief: ${label}`);
    if (process.env.VERBOSE) for (const p of picked) line(`   [${p.tag}] ${p.name} (${p.area.split(",")[0]})`);
    check(`${label} fills the list`, picked.length === 6, `${picked.length}`);
    check(`${label} is not all one kind`, new Set(picked.map((p) => p.name)).size === 6);
    if (styles.length) {
      // Match the way selection matches: on kind, price band and hobbies,
      // not on a stored style label. Chips that match very few entries in
      // a city legitimately backfill, so the bar is a majority on brief.
      const byName = new Map(data.entries.map((e) => [e.name, e]));
      const onBrief = picked.filter((p) => {
        const e = byName.get(p.name);
        return e ? styles.some((s) => entryMatchesStyle(e, s)) : false;
      });
      // A strong majority on brief, not all of it: the last slots are
      // deliberately left for variety so a shortlist is never six of one
      // kind. Four of six is the bar.
      const matchable = data.entries.filter((e) => styles.some((s) => entryMatchesStyle(e, s))).length;
      const expected = Math.min(4, matchable, picked.length);
      check(`${label} stays on brief`, onBrief.length >= expected, `${onBrief.length} on brief, ${matchable} available`);
    }
  }

  // The same brief must not return the same six as an unrelated brief.
  const a = selectPlaces(data, { styles: ["Food first"], limit: 6 }).map((p) => p.name);
  const b = selectPlaces(data, { styles: ["Nature"], limit: 6 }).map((p) => p.name);
  const overlap = a.filter((n) => b.includes(n)).length;
  check("different briefs get different lists", overlap <= 2, `${overlap} of 6 shared`);

  // A file two years old should stop leading with fragile entries.
  const aged = selectPlaces(data, { limit: 6, now: new Date(new Date(data.checkedOn).getTime() + 800 * 864e5) });
  check("aged file demotes fragile picks", aged.every((p) => {
    const e = data.entries.find((x) => x.name === p.name)!;
    return e.durability !== "fragile";
  }));
}

line();
line(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
if (failures > 0) process.exit(1);
