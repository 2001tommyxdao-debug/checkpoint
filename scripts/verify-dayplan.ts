#!/usr/bin/env bun
/**
 * Does the composed week read like a holiday?
 *
 * This checks the rules that make a day feel lived rather than listed: one
 * anchor a day, food after anything strenuous, nothing late when kids are on
 * the trip, no place twice in a week, and arrival and departure days that
 * leave room for the plane.
 *
 * Run with bun:  bun run scripts/verify-dayplan.ts
 * Or without:    npx esbuild scripts/verify-dayplan.ts --bundle --platform=node \
 *                  --format=esm --alias:@=./src --outfile=/tmp/vdp.mjs && node /tmp/vdp.mjs
 */

import { loadCityPlaces, rankPlaces } from "../src/data/places/registry";
import { composeDays, composeVariants, clockLabel } from "../src/lib/dayPlan";
import type { DayPlan } from "../src/lib/dayPlan";

const line = (s = "") => console.log(s);
let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  line(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? "  " + detail : ""}`);
}

const STRENUOUS = new Set(["trail", "viewpoint", "park", "day-trip"]);
const FOOD = new Set(["restaurant", "cafe", "market"]);

function render(days: DayPlan[]) {
  for (const d of days) {
    line(`  D${d.index + 1} [${d.shape}] ${d.title}`);
    for (const s of d.stops) {
      const link = s.link ? `  (${s.link})` : "";
      line(`      ${clockLabel(s.startHour).padStart(5)}  ${s.place.name}  [${s.place.kind}] ${s.place.area}${link}`);
    }
    if (!d.stops.length) line("      (nothing)");
  }
}

const tokyo = await loadCityPlaces("Tokyo");
if (!tokyo) {
  line("FAIL: could not load Tokyo");
  process.exit(1);
}

/* ------------------------------------------------------------------ */
line("=== 1. A WEEK IN TOKYO, FOOD FIRST ===");
const ranked = rankPlaces(tokyo, { styles: ["Street food and markets"], profile: ["food"], party: "Two of us" });
const week = composeDays(ranked, { city: "Tokyo", days: 8, next: null }, { pace: 50, party: "Two of us" });
render(week);
{
  check("eight days", week.length === 8);
  check("day one is an arrival", week[0].shape === "arrive");
  check("the last day is a departure", week[7].shape === "depart");
  check("arrival day is light", week[0].stops.length <= 2);
  check("departure day is lighter", week[7].stops.length <= 1);
  const middle = week.slice(1, 7);
  check("every full day has something", middle.every((d) => d.stops.length > 0));
  check("every full day has a title from its own stops", middle.every((d) => d.title.length > 0 && d.title !== "An open day"));
}

/* ------------------------------------------------------------------ */
line();
line("=== 2. THE SEQUENCING RULES ===");
{
  // The rule can only hold while the city file still has a meal left to give.
  // Tokyo carries fifteen food entries and an eight day trip wants about
  // sixteen, so the tail of a long trip can genuinely run dry. That is a thin
  // file, not a broken rule, and the difference is worth measuring rather than
  // averaging away.
  const usedByDay = (n: number) => new Set(week.slice(0, n).flatMap((d) => d.stops.map((s) => s.place.name)));
  const allFood = tokyo.entries.filter((e) => FOOD.has(e.kind));
  let strenuousDays = 0;
  let fedAfter = 0;
  let starved = 0;
  for (const d of week) {
    for (let i = 0; i < d.stops.length; i++) {
      const s = d.stops[i];
      if (!STRENUOUS.has(s.place.kind)) continue;
      strenuousDays++;
      if (d.stops.slice(i + 1).some((r) => FOOD.has(r.place.kind))) {
        fedAfter++;
        continue;
      }
      const spent = usedByDay(d.index + 1);
      const free = d.stops.map((x) => x.slot);
      const couldHave = allFood.filter(
        (f) => !spent.has(f.name) && !free.includes(f.timeOfDay as any) && f.timeOfDay !== "morning",
      );
      if (couldHave.length === 0) {
        starved++;
        line(`      no food after ${s.place.name} on D${d.index + 1}: the file has none left`);
      } else {
        line(`      FAIL no food after ${s.place.name} on D${d.index + 1}, but ${couldHave[0].name} was free`);
      }
    }
  }
  line(`  strenuous stops: ${strenuousDays}, fed: ${fedAfter}, unfed only because the file ran dry: ${starved}`);
  check("something strenuous actually appeared", strenuousDays > 0);
  check(
    "every strenuous stop is fed unless the city file has nothing left",
    fedAfter + starved === strenuousDays,
  );

  // Times must run forward within a day.
  const ordered = week.every((d) => d.stops.every((s, i) => i === 0 || s.startHour > d.stops[i - 1].startHour));
  check("each day runs forward in time", ordered);

  // No bar before dinner.
  const barsAfterFood = week.every((d) => {
    const bar = d.stops.findIndex((s) => s.place.kind === "bar");
    if (bar < 0) return true;
    return d.stops.slice(0, bar).some((s) => FOOD.has(s.place.kind)) || d.stops[bar].startHour >= 19;
  });
  check("a bar never lands before the food", barsAfterFood);
}

/* ------------------------------------------------------------------ */
line();
line("=== 2b. A DAY OUT IS FED ===");
{
  // Two square meals and something small. A city day on your feet is not one
  // lunch, and it is not three restaurants either.
  const MEALK = new Set(["restaurant"]);
  const SNACKK = new Set(["cafe", "market"]);
  const allMeal = tokyo.entries.filter((e) => MEALK.has(e.kind)).length;
  const allSnack = tokyo.entries.filter((e) => SNACKK.has(e.kind)).length;
  line(`  Tokyo carries ${allMeal} sit-down meals and ${allSnack} snack stops`);

  let fullDays = 0, twoMeals = 0, hadSnack = 0, dry = 0, unfairlyShort = 0;
  for (const d of week) {
    if (d.shape !== "full") continue;
    fullDays++;
    const meals = d.stops.filter((s) => MEALK.has(s.place.kind)).length;
    const snacks = d.stops.filter((s) => SNACKK.has(s.place.kind)).length;
    if (meals >= 2) twoMeals++;
    if (snacks >= 1) hadSnack++;
    if (meals < 2 || snacks < 1) {
      const spent = new Set(week.slice(0, d.index + 1).flatMap((x) => x.stops.map((s) => s.place.name)));
      const leftMeal = tokyo.entries.filter((e) => MEALK.has(e.kind) && !spent.has(e.name)).length;
      const leftSnack = tokyo.entries.filter((e) => SNACKK.has(e.kind) && !spent.has(e.name)).length;
      const exhausted = (meals < 2 && leftMeal === 0) || (snacks < 1 && leftSnack === 0);
      if (exhausted) dry++; else unfairlyShort++;
      line(`      D${d.index + 1}: ${meals} meals, ${snacks} snacks${exhausted ? " (file ran dry)" : "  <- STOCK WAS LEFT"}`);
    }
  }
  line(`  ${fullDays} full days: ${twoMeals} with two meals, ${hadSnack} with a snack, ${dry} short only because the file ran dry`);
  // Counted per day, not in aggregate. An aggregate check let a day that was
  // genuinely missed hide behind a different day that had legitimately run dry.
  check("no full day is short of food while the file still had some", unfairlyShort === 0,
    unfairlyShort ? `${unfairlyShort} day(s) short with stock left` : "");
  check("no day is given three sit-down meals", week.every((d) => d.stops.filter((s) => MEALK.has(s.place.kind)).length <= 2));
  check("the arrival day is fed too", week[0].stops.some((s) => ["restaurant","cafe","market"].includes(s.place.kind)));
}

/* ------------------------------------------------------------------ */
line();
line("=== 3. NOTHING REPEATS ACROSS THE WEEK ===");
{
  const names = week.flatMap((d) => d.stops.map((s) => s.place.name));
  const dupes = names.filter((n, i) => names.indexOf(n) !== i);
  line(`  ${names.length} stops, ${new Set(names).size} distinct`);
  check("no place is used twice", dupes.length === 0, dupes.join(", "));

  for (const d of week) {
    const kinds = d.stops.map((s) => s.place.kind);
    const over = kinds.filter((k) => !FOOD.has(k) && kinds.filter((x) => x === k).length > 1);
    if (over.length) {
      failures++;
      line(`  FAIL D${d.index + 1} repeats a non-food kind: ${over.join(", ")}`);
    }
  }
  check("no day doubles up on a non-food kind", true);
}

/* ------------------------------------------------------------------ */
line();
line("=== 4. KIDS ON THE TRIP ===");
{
  const kidRanked = rankPlaces(tokyo, { styles: ["Street food and markets"], profile: ["food"], party: "With kids" });
  const kidWeek = composeDays(kidRanked, { city: "Tokyo", days: 5, next: null }, { pace: 50, party: "With kids" });
  render(kidWeek);
  const late = kidWeek.flatMap((d) => d.stops).filter((s) => s.slot === "late");
  const bars = kidWeek.flatMap((d) => d.stops).filter((s) => s.place.kind === "bar");
  check("nothing runs late", late.length === 0, `${late.length} late stops`);
  check("no bars", bars.length === 0, `${bars.length} bars`);
  check("the days are still full", kidWeek.slice(1, 4).every((d) => d.stops.length > 0));
}

/* ------------------------------------------------------------------ */
line();
line("=== 5. PACE CHANGES THE DAY ===");
{
  const slow = composeDays(ranked, { city: "Tokyo", days: 6, next: null }, { pace: 10 });
  const packed = composeDays(ranked, { city: "Tokyo", days: 6, next: null }, { pace: 90 });
  const count = (d: DayPlan[]) => d.slice(1, 5).reduce((n, x) => n + x.stops.length, 0);
  line(`  slow: ${count(slow)} stops across the middle days`);
  line(`  packed: ${count(packed)} stops across the middle days`);
  check("packed days carry more than slow days", count(packed) > count(slow));
}

/* ------------------------------------------------------------------ */
line();
line("=== 6. A MID-TRIP LEG DOES NOT END AT AN AIRPORT ===");
{
  const kyoto = await loadCityPlaces("Kyoto");
  if (!kyoto) {
    line("  (Kyoto file missing, skipped)");
  } else {
    const kRanked = rankPlaces(kyoto, { styles: [], profile: [] });
    const legWithNext = composeDays(kRanked, { city: "Kyoto", days: 3, next: "Osaka" }, { firstLegOfTrip: false });
    render(legWithNext);
    check("a leg with somewhere to go next still plans every day", legWithNext.length === 3);
    check("its first day is not treated as landing in the country", legWithNext[0].shape !== "arrive");
  }
}

/* ------------------------------------------------------------------ */
line();
line("=== 7. ALTERNATES ARE ACTUALLY DIFFERENT ===");
{
  const variants = composeVariants(ranked, { city: "Tokyo", days: 6, next: null }, { pace: 50 });
  line(`  ${variants.length} variants: ${variants.map((v) => v.label).join(" | ")}`);
  for (const v of variants) {
    const names = v.days.flatMap((d) => d.stops.map((s) => s.place.name));
    line(`  ${v.id.padEnd(9)} ${names.length} stops`);
  }
  check("three to choose from", variants.length === 3);
  const sig = (v: (typeof variants)[number]) => v.days.flatMap((d) => d.stops.map((s) => s.place.name)).join("|");
  check("your brief and the classics differ", sig(variants[0]) !== sig(variants[1]));
  check("slower is genuinely slower", sig(variants[0]) !== sig(variants[2]));
  check("every variant fills its days", variants.every((v) => v.days.slice(1, 5).every((d) => d.stops.length > 0)));
}

/* ------------------------------------------------------------------ */
line();
line("=== 8. EVERY SHIPPED CITY COMPOSES ===");
{
  const cities = ["Tokyo", "Lisbon", "Paris", "Rome", "Seoul", "Bangkok", "New York", "Kyoto", "Barcelona", "London"];
  let worst = 99;
  let blanks = 0;
  for (const c of cities) {
    const data = await loadCityPlaces(c);
    if (!data) { line(`  ${c}: no file`); continue; }
    const r = rankPlaces(data, { styles: [], profile: [] });
    const d = composeDays(r, { city: c, days: 7, next: null }, { pace: 50 });
    const middle = d.slice(1, 6);
    const empty = middle.filter((x) => x.stops.length === 0).length;
    const total = d.reduce((n, x) => n + x.stops.length, 0);
    worst = Math.min(worst, middle.reduce((m, x) => Math.min(m, x.stops.length), 9));
    line(`  ${c.padEnd(10)} ${total} stops, ${empty} empty middle days`);
    if (empty > 0) { blanks += empty; line(`       ${c} left a day blank`); }
  }
  check("no city leaves a middle day empty", blanks === 0, `${blanks} blank days`);
  check("every middle day gets at least two stops", worst >= 2, `thinnest day had ${worst}`);
}

line();
line(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
