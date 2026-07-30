#!/usr/bin/env bun
/**
 * Direct verification of the Travel pass: dates, per-city nights, live
 * fares, and Nadia's things-to-do list. Runs against the same modules the
 * app renders from, so a green run here is evidence about the app, not
 * about the script.
 *
 * The fare section replicates the vendor call: it builds a SerpApi
 * google_flights payload in the documented shape and feeds it to the same
 * `parseGoogleFlights` the live path uses. The activity section runs the
 * real schema check and the real lint over the generated JSON.
 *
 * Run with bun:  bun run scripts/verify-travel.ts
 * Or without:    npx esbuild scripts/verify-travel.ts --bundle --platform=node \
 *                  --format=esm --alias:@=./src --outfile=/tmp/vt.mjs && node /tmp/vt.mjs
 */

import { KITS } from "../src/data/kits";
import { resolveTrip, fitDays, shortDate, addDays, isoDate } from "../src/lib/tripDates";
import { generatePlanEvents } from "../src/lib/planEvents";
import { simGoogleFlightsPayload } from "../src/lib/live/providers/sim/serpapi-flights.server";
import { parseGoogleFlights, assignQuotesToCards, ageLabel, durationLabel, stopsLabel } from "../src/lib/live/fareParse";
import { simActivities } from "../src/lib/live/providers/sim/activities.server";
import { isValidActivitySet, activityLint } from "../src/lib/live/schema";
import { pickActivities } from "../src/data/travelActivities";
import { airportFor } from "../src/data/airports";
import type { Approved, SavedPlan } from "../src/types";

const line = (s = "") => console.log(s);
let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  line(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? "  " + detail : ""}`);
}

const travel = KITS.travel;

function briefAnswers(over: Record<string, any> = {}) {
  return {
    dest: "Tokyo",
    from: "Minneapolis",
    dates: { start: "2026-10-06", nights: 7 },
    agenda: [],
    budget: 1,
    style: ["Food first"],
    ...over,
  };
}

function runSteps(answers: Record<string, any>) {
  return travel.buildSteps({ answers, profile: [] }) as any[];
}

function approve(steps: any[], pick = 0): Approved[] {
  return steps
    .filter((s) => s.type !== "choice")
    .map((s) => ({ step: s.label, agent: s.agent, o: s.options[Math.min(pick, s.options.length - 1)] }));
}

/* ------------------------------------------------------------------ */
line("=== 1. DATES AND LENGTH ===");
{
  for (const nights of [3, 7, 12]) {
    const answers = briefAnswers({ dates: { start: "2026-10-06", nights } });
    const trip = resolveTrip(answers);
    const steps = runSteps(answers);
    const days = steps.find((s) => s.id === "days")!.options[0].days8 as string[];
    line(`--- ${nights} nights`);
    line(`  eyebrow: ${travel.planEyebrow({ answers })}`);
    line(`  itinerary rows: ${days.length}  first: ${days[0]}`);
    line(`  last: ${days[days.length - 1]}`);
    check(`${nights} nights renders ${nights + 1} days`, days.length === nights + 1, `got ${days.length}`);
    check("trip total days matches", trip.totalDays === nights + 1);
  }

  const flexible = briefAnswers({ dates: { start: null, nights: 5 } });
  line(`--- no date chosen`);
  line(`  eyebrow: ${travel.planEyebrow({ answers: flexible })}`);
  check("flexible dates say so", /DATES FLEXIBLE/.test(travel.planEyebrow({ answers: flexible })));
}

/* ------------------------------------------------------------------ */
line();
line("=== 2. PER-CITY NIGHTS (MULTI-LEG) ===");
{
  const answers = briefAnswers({
    dest: "Tokyo",
    dates: { start: "2026-10-06", nights: 5 },
    agenda: [{ city: "Kyoto", nights: 3 }, { city: "Osaka", nights: 2 }],
  });
  const trip = resolveTrip(answers);
  line(`  legs: ${trip.legs.map((l) => `${l.city} ${l.nights}n @+${l.offset}`).join(" | ")}`);
  line(`  total: ${trip.totalNights} nights, ${trip.totalDays} days`);
  line(`  eyebrow: ${travel.planEyebrow({ answers })}`);
  check("three legs", trip.legs.length === 3);
  check("nights add up", trip.totalNights === 10);

  const steps = runSteps(answers);
  const dayStepIds = steps.filter((s) => String(s.id).startsWith("days")).map((s) => s.id);
  line(`  day steps: ${dayStepIds.join(", ")}`);
  check("one day step per leg", dayStepIds.length === 3);

  for (const s of steps.filter((x) => String(x.id).startsWith("days"))) {
    const o = s.options[0];
    const start = trip.start!;
    line(`--- ${o._city}: ${o._legDays} days from ${shortDate(addDays(start, o._legOffset))}`);
    (o.days8 as string[]).forEach((d: string, i: number) => {
      line(`   ${shortDate(addDays(start, o._legOffset + i))}  ${d}`);
    });
  }
  const legs = steps.filter((x) => String(x.id).startsWith("days")).map((s) => s.options[0]);
  check(
    "only the last leg ends at the airport",
    /airport|home/i.test(legs[2].days8[legs[2].days8.length - 1]) &&
      /Pack tonight/.test(legs[0].days8[legs[0].days8.length - 1]),
    legs[0].days8[legs[0].days8.length - 1],
  );
  // Each city owns its own dates: no day belongs to two legs.
  const spans = legs.map((o: any) => [o._legOffset, o._legOffset + o.days8.length - 1]);
  check(
    "no leg overlaps the next",
    spans.every((s: number[], i: number) => i === 0 || spans[i - 1][1] < s[0]),
    spans.map((s: number[]) => s.join("-")).join(" | "),
  );

  const stay = steps.find((s) => s.id === "stay")!.options[0];
  line(`  stay cost: $${stay.cost} for ${trip.totalNights} nights at $${stay.night}/night`);
  check("rooms billed for every night", stay.cost === stay.night * trip.totalNights);

  const meter = travel.meter(approve(steps), { answers });
  line(`  meter: ${meter.left} | ${meter.right} | ${meter.foot}`);
}

/* ------------------------------------------------------------------ */
line();
line("=== 3. FARES: REPLICATED SERPAPI RUN ===");
{
  for (const [fromCity, toCity] of [["Minneapolis", "Tokyo"], ["Los Angeles", "Lisbon"], ["Chicago", "Mexico City"]]) {
    const date = "2026-10-06";
    const payload = simGoogleFlightsPayload(fromCity, toCity, date);
    const quotes = parseGoogleFlights(payload);
    const from = airportFor(fromCity);
    const to = airportFor(toCity);
    line(`--- ${fromCity} (${from.code}) to ${toCity} (${to.code}) on ${date}`);
    line(`  request: engine=google_flights departure_id=${from.code} arrival_id=${to.code} outbound_date=${date} currency=USD`);
    line(`  payload keys: ${Object.keys(payload).join(", ")}`);
    line(`  best_flights: ${payload.best_flights.length}  other_flights: ${payload.other_flights.length}  price_insights.lowest_price: $${payload.price_insights.lowest_price}`);
    for (const q of quotes) {
      line(`  $${q.price_usd}  ${stopsLabel(q.stops)}  ${q.carrier}  ${durationLabel(q.duration_min)}  departs ${q.depart}  (${q.bucket})`);
    }
    check("parser found quotes", quotes.length >= 2, `${quotes.length}`);
    check("quotes sorted cheapest first", quotes.every((q, i) => i === 0 || quotes[i - 1].price_usd <= q.price_usd));

    // What the card renders after applyFares.
    const steps = runSteps(briefAnswers({ from: fromCity, dest: toCity }));
    const flightCards = steps.find((s) => s.id === "flights")!.options;
    const assigned = assignQuotesToCards(flightCards.length, quotes);
    const stamp = `SIMULATED FARES · ${ageLabel(3 * 3600_000)} · GOOGLE FLIGHTS VIA SERPAPI`;
    line(`  cards after the fare pass:`);
    flightCards.forEach((c: any, i: number) => {
      const q = assigned[i];
      if (!q) { line(`   ${c.tag}: no quote, keeps estimate $${c.cost}`); return; }
      line(`   ${c.tag}: $${q.price_usd.toLocaleString()} ROUND TRIP · ${stopsLabel(q.stops)} ${q.carrier.toUpperCase()} · ${durationLabel(q.duration_min)} departs ${q.depart}`);
    });
    line(`   receipt: ${stamp}`);
    check("every card got a real price", assigned.every((q) => q !== null));
  }

  const unknown = airportFor("zzzquark");
  line(`--- unknown city: code=${unknown.code} exact=${unknown.exact}`);
  check("unknown city is not passed off as a real airport", unknown.exact === false);
}

/* ------------------------------------------------------------------ */
line();
line("=== 4. ACTIVITIES: GENERATED, VALIDATED, LINTED ===");
{
  const cases: Array<[string, string[], string[]]> = [
    ["Tokyo", ["Food first"], ["food"]],
    ["Lisbon", ["Nature", "Nightlife"], ["hike"]],
    ["Mexico City", ["With kids", "Museums"], []],
    ["Rome", ["Food first"], []],
  ];
  for (const [city, styles, profile] of cases) {
    const r = await simActivities({ city, styles, profile, count: 6, retry: false });
    const parsed = JSON.parse(r.raw);
    line(`--- ${city}  styles=[${styles.join(",")}]  latency=${r.latency_ms}ms  tokens_out=${r.usage.output_tokens}`);
    check("schema valid", isValidActivitySet(parsed));
    let lintOk = true;
    for (const a of parsed.activities) {
      const l = activityLint(a);
      if (!l.ok) { lintOk = false; line(`   LINT FAIL: ${l.reason}`); }
      line(`   [${a.tag}] ${a.name} (${a.area})`);
      line(`      ${a.why}`);
    }
    check("lint clean, no invented numbers", lintOk);
  }

  line("--- off-mode fallback (no model call, Nadia's own notes)");
  const fallback = pickActivities("Tokyo", ["Food first"], ["food"], 6);
  fallback.forEach((a) => line(`   [${a.tag}] ${a.name} (${a.area})`));
  check("fallback returns a full list", fallback.length === 6);
  const generic = pickActivities("zzzquark", [], [], 6);
  line("--- city with no notes");
  generic.forEach((a) => line(`   [${a.tag}] ${a.name} (${a.area})`));
  check("no invented venue names for an unknown city", generic.every((a) => !/museum of|the .* hotel/i.test(a.name)));
}

/* ------------------------------------------------------------------ */
line();
line("=== 5. CALENDAR: REAL DATES ===");
{
  const answers = briefAnswers({
    dates: { start: "2026-10-06", nights: 5 },
    agenda: [{ city: "Kyoto", nights: 3 }],
  });
  const steps = runSteps(answers);
  const approved = approve(steps);
  const plan: SavedPlan = {
    id: "verify-travel",
    kitKey: "travel",
    kitName: "Travel",
    savedAt: 0,
    title: "verify",
    meterRight: "",
    answers,
    approved,
    activeSteps: null,
    dest: "Tokyo",
  };
  const events = generatePlanEvents(plan, { kit: "travel", answers, profile: [], prefs: {}, saved: [] });
  for (const e of events) line(`  ${e.date} ${e.allDay ? "all day" : `${e.hour}:00`}  ${e.title}`);
  check("first event is departure day", events[0].date === "2026-10-06");
  const last = events[events.length - 1];
  check(
    "nothing lands outside the trip",
    events.every((e) => e.date >= "2026-10-06" && e.date <= isoDate(addDays(resolveTrip(answers).start!, resolveTrip(answers).totalDays - 1))),
    last.date,
  );
  check("return flight is on the calendar", events.some((e) => /Fly home/.test(e.title)));
  check("check-in is on the calendar", events.some((e) => /Check in/.test(e.title)));
  const d1 = events.find((e) => /D1:/.test(e.title));
  line(`  day-one description: ${d1?.desc.slice(0, 180)}`);

  line("--- flexible dates fall back to next Monday");
  const flexAnswers = briefAnswers({ dates: { start: null, nights: 4 } });
  const flexPlan: SavedPlan = { ...plan, answers: flexAnswers, approved: approve(runSteps(flexAnswers)) };
  const flexEvents = generatePlanEvents(flexPlan, { kit: "travel", answers: flexAnswers, profile: [], prefs: {}, saved: [] });
  line(`  first: ${flexEvents[0].date} ${flexEvents[0].title}`);
  check("flexible still produces events", flexEvents.length > 0);
}

/* ------------------------------------------------------------------ */
line();
line("=== 6. FIT-DAYS EDGE CASES ===");
{
  const template = ["Land, first walk", "Museum", "Market", "Day trip", "Neighbourhood", "Slow day", "Another", "Airport, home"];
  for (const nights of [1, 2, 3, 8, 14]) {
    const leg = { city: "Testville", nights, offset: 0, days: nights + 1, next: null };
    const out = fitDays(template, leg, "Testville");
    line(`  ${nights}n -> ${out.length} rows: ${out[0]} ... ${out[out.length - 1]}`);
    check(`${nights} nights fits`, out.length === nights + 1, `${out.length}`);
  }
  const empty = fitDays([], { city: "Nowhere", nights: 3, offset: 0, days: 4, next: null }, "Nowhere");
  line(`  empty template -> ${empty.length} rows: ${empty.join(" / ")}`);
  check("empty template still yields a plan", empty.length === 4);
}

line();
line(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
if (failures > 0) process.exit(1);
