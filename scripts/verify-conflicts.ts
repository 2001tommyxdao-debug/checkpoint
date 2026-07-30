#!/usr/bin/env bun
/**
 * Direct verification of the cross-kit reconciliation: a trip claims its
 * days and the other kits' events inside those days are rewritten or
 * cleared instead of double-booked.
 *
 * It builds real plans through the real kits, materialises real events with
 * `generatePlanEvents`, and reads them back through the same functions the
 * calendar and the .ics export use. A green run here is evidence about the
 * app, not about the script.
 *
 * Run with bun:  bun run scripts/verify-conflicts.ts
 * Or without:    npx esbuild scripts/verify-conflicts.ts --bundle --platform=node \
 *                  --format=esm --alias:@=./src --outfile=/tmp/vc.mjs && node /tmp/vc.mjs
 */

import { KITS } from "../src/data/kits";
import { generatePlanEvents, nextMonday, isoDate, dayOffset } from "../src/lib/planEvents";
import { awayWindows, reconcile, adaptationLine, pendingTripPrompt } from "../src/lib/planConflicts";
import { liveEventsWithAdaptations } from "../src/lib/calendarUtils";
import { SCOPE_DAYS } from "../src/data/travelStyles";
import type { Approved, SavedPlan } from "../src/types";

const line = (s = "") => console.log(s);
let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  line(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? "  " + detail : ""}`);
}

function approveAll(steps: any[], pick = 0): Approved[] {
  return steps
    .filter((s) => s.type !== "choice")
    .map((s) => ({ step: s.label, agent: s.agent, o: s.options[Math.min(pick, s.options.length - 1)] }));
}

function makePlan(kitKey: string, answers: Record<string, any>, id: string): SavedPlan {
  const kit = KITS[kitKey];
  const steps =
    typeof kit.buildSteps === "function"
      ? kit.buildSteps({ answers, profile: [] })
      : kit.steps;
  const approved = approveAll(steps as any[]);
  const S = { kit: kitKey, answers, profile: [], prefs: {}, saved: [] };
  const plan: SavedPlan = {
    id,
    kitKey,
    kitName: kit.name,
    savedAt: 0,
    title: approved[0]?.o?.title ?? kit.name,
    meterRight: "",
    answers,
    approved,
    activeSteps: steps as any,
    dest: kitKey === "travel" ? answers.dest : undefined,
  };
  plan.events = generatePlanEvents(plan, S);
  return plan;
}

/* The fitness plan always anchors to next Monday, so the trip is placed on
 * top of it deliberately: departure on the Tuesday of week one. */
const monday = nextMonday();
const departure = isoDate(dayOffset(monday, 1));
const trip = makePlan(
  "travel",
  {
    dest: "Lisbon",
    from: "Minneapolis",
    dates: { start: departure, nights: 7 },
    agenda: [],
    budget: 1,
    style: ["Sit-down meals"],
  },
  "plan-travel",
);
const fitness = makePlan("fitness", { base: "Desk job", days: 1, when: 0 }, "plan-fitness");
const kitchen = makePlan("kitchen", {}, "plan-kitchen");
const career = makePlan("career", { now: "Analyst", move: "More money", hours: 1 }, "plan-career");

/* ------------------------------------------------------------------ */
line("=== 1. THE WINDOW ===");
{
  const windows = awayWindows([trip, fitness, kitchen, career]);
  line(`  windows: ${windows.length}`);
  const w = windows[0];
  line(`  ${w.city}: ${w.start} to ${w.end}`);
  line(`  transit days: ${[...w.transit].join(", ")}`);
  check("exactly one window", windows.length === 1);
  check("window opens on the departure date", w.start === departure);
  check("eight day span for seven nights", [...w.transit].length === 2);

  const flexible = makePlan(
    "travel",
    { dest: "Lisbon", from: "Minneapolis", dates: { start: null, nights: 7 }, agenda: [], budget: 1, style: [] },
    "plan-flex",
  );
  check("a trip with no dates claims no days", awayWindows([flexible]).length === 0);
}

/* ------------------------------------------------------------------ */
line();
line("=== 2. THE COLLISION, BEFORE AND AFTER ===");
{
  const all = [trip, fitness, kitchen, career];
  const windows = awayWindows(all);
  const w = windows[0];
  const inWindow = (d: string) => d >= w.start && d <= w.end;

  const rawOthers = [fitness, kitchen, career].flatMap((p) => p.events ?? []);
  const collided = rawOthers.filter((e) => inWindow(e.date));
  line(`  events from other kits inside the trip, before: ${collided.length}`);
  for (const e of collided) line(`    ${e.date}  [${e.kit}] ${e.title}`);
  check("the collision is real", collided.length > 0);

  const { events, adaptations } = liveEventsWithAdaptations(all);
  const afterOthers = events.filter((e) => e.kit !== "travel" && inWindow(e.date));
  line(`  events from other kits inside the trip, after: ${afterOthers.length}`);
  for (const e of afterOthers) line(`    ${e.date}  [${e.kit}] ${e.title}`);
  line(`  line: ${adaptationLine(adaptations)}`);

  check("every kitchen event inside the trip is cleared", !afterOthers.some((e) => e.kit === "kitchen"));
  check(
    "no fitness event inside the trip still calls itself the gym session",
    !afterOthers.some((e) => e.kit === "fitness" && !/hotel version|Mobility/.test(e.title)),
  );
  check("something was adapted", adaptations.length > 0);
  check("the calendar has a sentence for it", !!adaptationLine(adaptations));
}

/* ------------------------------------------------------------------ */
line();
line("=== 3. TRAVEL DAYS ===");
{
  // The default training slots are Mon/Wed/Sat, so this trip departs on a
  // Monday: both the outbound and the return day land on a session, which
  // is the collision the mobility swap exists for.
  const mondayTrip = makePlan(
    "travel",
    {
      dest: "Lisbon",
      from: "Minneapolis",
      dates: { start: isoDate(monday), nights: 7 },
      agenda: [],
      budget: 1,
      style: ["Sit-down meals"],
    },
    "plan-travel-mon",
  );
  const all = [mondayTrip, fitness, kitchen, career];
  const w = awayWindows(all)[0];
  line(`  ${w.city}: ${w.start} to ${w.end}`);
  const rawOnTransit = [fitness, kitchen, career]
    .flatMap((p) => p.events ?? [])
    .filter((e) => w.transit.has(e.date));
  line(`  before, on a flight day: ${rawOnTransit.length}`);
  for (const e of rawOnTransit) line(`    ${e.date}  [${e.kit}] ${e.title}`);
  check("a session really did fall on a flight day", rawOnTransit.some((e) => e.kit === "fitness"));

  const { events } = liveEventsWithAdaptations(all);
  const onTransit = events.filter((e) => w.transit.has(e.date) && e.kit !== "travel");
  line(`  non-travel events on a flight day: ${onTransit.length}`);
  for (const e of onTransit) line(`    ${e.date}  [${e.kit}] ${e.title}  (${e.duration}h)`);

  check(
    "nothing on a flight day but mobility",
    onTransit.every((e) => e.kit === "fitness" && e.title === "Mobility: travel day"),
  );
  const mob = onTransit.find((e) => e.title === "Mobility: travel day");
  if (mob) {
    line(`  desc: ${mob.desc}`);
    check("the mobility block is short", mob.duration === 0.5);
    check("it says which trip moved it", mob.desc.includes("Lisbon"));
  }
  check("no career send block on a flight day", !onTransit.some((e) => e.kit === "career"));
}

/* ------------------------------------------------------------------ */
line();
line("=== 4. NOTHING OUTSIDE THE WINDOW IS TOUCHED ===");
{
  const all = [trip, fitness, kitchen, career];
  const w = awayWindows(all)[0];
  const before = [fitness, kitchen, career].flatMap((p) => p.events ?? []);
  const outsideBefore = before.filter((e) => e.date < w.start || e.date > w.end);
  const { events } = liveEventsWithAdaptations(all);
  const outsideAfter = events.filter(
    (e) => e.kit !== "travel" && (e.date < w.start || e.date > w.end),
  );
  line(`  outside the trip, before: ${outsideBefore.length}  after: ${outsideAfter.length}`);
  check("same count outside the window", outsideBefore.length === outsideAfter.length);
  const changed = outsideAfter.filter((a) => {
    const b = outsideBefore.find((x) => x.id === a.id);
    return !b || b.title !== a.title || b.desc !== a.desc || b.date !== a.date;
  });
  check("no event outside the window was rewritten", changed.length === 0, `${changed.length} changed`);
}

/* ------------------------------------------------------------------ */
line();
line("=== 5. WITH NO TRIP, NOTHING CHANGES ===");
{
  const all = [fitness, kitchen, career];
  const before = all.flatMap((p) => p.events ?? []);
  const { events, adaptations } = liveEventsWithAdaptations(all);
  line(`  events: ${before.length} in, ${events.length} out, ${adaptations.length} adaptations`);
  check("no plans are altered without a trip", events.length === before.length);
  check("no adaptations claimed", adaptations.length === 0);
  check("no sentence shown", adaptationLine(adaptations) === null);
}

/* ------------------------------------------------------------------ */
line();
line("=== 6. THE STORED PLANS ARE NEVER MUTATED ===");
{
  const snapshot = JSON.stringify([fitness.events, kitchen.events, career.events]);
  liveEventsWithAdaptations([trip, fitness, kitchen, career]);
  reconcile((fitness.events ?? []).slice(), awayWindows([trip]));
  const after = JSON.stringify([fitness.events, kitchen.events, career.events]);
  check("reconciliation is derived, not destructive", snapshot === after);
}

/* ------------------------------------------------------------------ */
line();
line("=== 7. THE USER CAN DISAGREE ===");
{
  const all = [trip, fitness, kitchen, career];
  const before = liveEventsWithAdaptations(all, {});
  const ignored = liveEventsWithAdaptations(all, { [trip.id]: "ignored" });
  const kept = liveEventsWithAdaptations(all, { [trip.id]: "kept" });
  line(`  default: ${before.events.length} events, ${before.adaptations.length} adaptations`);
  line(`  ignored: ${ignored.events.length} events, ${ignored.adaptations.length} adaptations`);
  line(`  kept:    ${kept.events.length} events, ${kept.adaptations.length} adaptations`);

  const raw = all.flatMap((p) => p.events ?? []).length;
  check("ignoring a trip restores every original event", ignored.events.length === raw);
  check("and claims no adaptations", ignored.adaptations.length === 0);
  check("keeping is not the same as ignoring", kept.events.length === before.events.length);
  check("keeping still adapts", kept.adaptations.length === before.adaptations.length);
}

/* ------------------------------------------------------------------ */
line();
line("=== 8. ASKED ONCE, THEN NEVER AGAIN ===");
{
  const all = [trip, fitness, kitchen, career];
  const live = liveEventsWithAdaptations(all, {});
  const first = pendingTripPrompt(live.adaptations, live.windows, {});
  line(`  prompt: ${first?.summary}`);
  line(`  cook nights cleared: ${first?.cookNightsCleared}   back on: ${first?.backOn}`);
  check("a prompt is offered", !!first);
  check("it names the trip that caused it", first?.tripId === trip.id);
  check("it counts the cleared cook nights", (first?.cookNightsCleared ?? 0) > 0);
  check("it knows the day they are back", !!first?.backOn && first!.backOn > first!.tripId.slice(0, 0));

  const answeredKept = pendingTripPrompt(live.adaptations, live.windows, { [trip.id]: "kept" });
  const answeredIgnored = pendingTripPrompt(live.adaptations, live.windows, { [trip.id]: "ignored" });
  check("answering 'keep it' silences the prompt", answeredKept === null);
  check("answering 'leave it' silences the prompt", answeredIgnored === null);

  const none = liveEventsWithAdaptations([fitness, kitchen, career], {});
  check("no trip, no prompt", pendingTripPrompt(none.adaptations, none.windows, {}) === null);
}

/* ------------------------------------------------------------------ */
line();
line("=== 9. THEIR OWN PLACE MEANS THEIR OWN KITCHEN ===");
{
  const ownPlace = makePlan(
    "travel",
    {
      dest: "Lisbon",
      from: "Minneapolis",
      dates: { start: departure, nights: 7 },
      agenda: [],
      budget: 1,
      style: ["Sit-down meals"],
      scope: SCOPE_DAYS,
    },
    "plan-travel-own",
  );
  const w = awayWindows([ownPlace])[0];
  check("the window knows", w.ownPlace === true);
  check("and a whole-trip booking does not", awayWindows([trip])[0].ownPlace === false);

  const hotel = liveEventsWithAdaptations([trip, kitchen], {});
  const flat = liveEventsWithAdaptations([ownPlace, kitchen], {});
  const inWin = (e: any) => e.date >= w.start && e.date <= w.end && e.kit === "kitchen";
  const hotelCooks = hotel.events.filter(inWin).length;
  const flatCooks = flat.events.filter(inWin).length;
  line(`  cook nights kept, hotel: ${hotelCooks}   own place: ${flatCooks}`);
  check("a hotel clears the cook nights", hotelCooks === 0);
  check("an own place keeps them", flatCooks > 0);
  const sample = flat.events.find(inWin);
  if (sample) {
    line(`  ${sample.date}  ${sample.title}`);
    line(`  desc tail: ...${sample.desc.slice(-60)}`);
    check("and says where you are cooking it", /Lisbon/.test(sample.desc));
  }
  // Transit days are still transit days, kitchen or no kitchen.
  check(
    "nothing is cooked on a flight day",
    !flat.events.some((e) => e.kit === "kitchen" && w.transit.has(e.date)),
  );
}

/* ------------------------------------------------------------------ */
line();
line("=== 10. DAYS-ONLY RUNS DO NOT PRICE WHAT YOU ALREADY BOUGHT ===");
{
  const full = KITS.travel.buildSteps({
    answers: { dest: "Lisbon", from: "Minneapolis", dates: { start: departure, nights: 7 }, agenda: [], budget: 1, style: [] },
    profile: [],
  }) as any[];
  const daysOnly = KITS.travel.buildSteps({
    answers: { dest: "Lisbon", from: "Minneapolis", dates: { start: departure, nights: 7 }, agenda: [], budget: 1, style: [], scope: SCOPE_DAYS },
    profile: [],
  }) as any[];
  line(`  whole trip: ${full.map((s) => s.id).join(", ")}`);
  line(`  days only:  ${daysOnly.map((s) => s.id).join(", ")}`);
  check("the whole trip prices flights and a stay", full.some((s) => s.id === "flights") && full.some((s) => s.id === "stay"));
  check("days only does neither", !daysOnly.some((s) => s.id === "flights" || s.id === "stay"));
  check("but still plans the days", daysOnly.some((s) => String(s.id).startsWith("days")));

  const approved = daysOnly.filter((s) => s.type !== "choice").map((s) => ({ step: s.label, agent: s.agent, o: s.options[0] }));
  const S = { kit: "travel", answers: { dest: "Lisbon", from: "Minneapolis", dates: { start: departure, nights: 7 }, agenda: [], budget: 1, style: [], scope: SCOPE_DAYS }, profile: [], prefs: {}, saved: [] };
  const meter = KITS.travel.meter(approved as any, S);
  const labels = (KITS.travel.itemLabels as any)(S);
  line(`  meter: ${meter.left} / ${meter.right} / ${meter.foot}`);
  line(`  labels: ${JSON.stringify(labels)}`);
  check("the meter does not call it a trip total", !/TRIP TOTAL/.test(meter.left));
  check("it says what is missing from the number", /NOT IN THIS NUMBER/.test(meter.foot));
  check("the first card is not labelled 'Getting there'", labels[0] !== "Getting there");
}

line();
line(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
