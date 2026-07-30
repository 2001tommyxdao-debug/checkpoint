#!/usr/bin/env bun
/**
 * Direct verification of the Kitchen depth pass: recipes, cook-night
 * scheduling, calendar event descriptions, and grocery meal tags. Runs
 * against the same data + resolver code that renders in the app.
 */
import { resolveDeliverable, recipeCalendarDesc } from "../src/lib/deliverables";
import { generatePlanEvents } from "../src/lib/planEvents";
import type { Approved, SavedPlan } from "../src/types";

const fakeS = (cookNights: string[]) => ({
  kit: "kitchen",
  answers: { deck: ["Weeknights"], effort: 1, goal: "Just feed us", cookNights },
  profile: [],
  prefs: {},
  saved: [],
});

function approvedFor(menuTag: string): Approved[] {
  const mk = (step: string, tag: string, title: string): Approved => ({
    step,
    agent: "june",
    o: { a: 0, b: 0, tag, tags: [], title, say: "", data: [] },
  });
  return [
    mk("Menu", menuTag, `Menu ${menuTag}`),
    mk("Balance", "AS IS", "Leave it delicious"),
    mk("The run", "ONE STOP", "Single-store list"),
  ];
}

function line(s = "") { console.log(s); }

function renderMenu(menuTag: string, nights: string[], expandDish?: string) {
  line(`--- MENU=${menuTag} · NIGHTS=[${nights.join(",")}]`);
  const S = fakeS(nights);
  const app = approvedFor(menuTag);
  const menu = app[0];
  const d = resolveDeliverable(menu, app, "kitchen", S);
  if (!d?.menu) { line("  (no menu)"); return; }
  for (const md of d.menu) {
    if (!md.recipe) {
      line(`  ${md.day.padEnd(12)} ${md.note ?? ""}`);
      continue;
    }
    line(`  ${md.day.padEnd(12)} ${md.recipe.dish}${md.isBatch ? "  [BATCH]" : ""}`);
  }
  if (expandDish) {
    const target = d.menu.find((m) => m.recipe && m.recipe.dish.toLowerCase().includes(expandDish.toLowerCase()));
    if (target && target.recipe) {
      line("");
      line(`  === EXPANDED: ${target.recipe.dish} ===`);
      line(`  SERVES ${target.recipe.serves} · ${target.recipe.minutes} MIN`);
      line(`  INGREDIENTS:`);
      for (const ing of target.recipe.ingredients) line(`    - ${ing}`);
      line(`  METHOD:`);
      target.recipe.method.forEach((s, i) => line(`    ${i + 1}. ${s}`));
      line(`  DONE WHEN: ${target.recipe.doneWhen}`);
    }
  }
  line("");
}

function renderCalendarEvents(menuTag: string, nights: string[]) {
  line(`--- CALENDAR EVENTS · MENU=${menuTag} · NIGHTS=[${nights.join(",")}]`);
  const S = fakeS(nights);
  const plan: SavedPlan = {
    id: "test-plan",
    kitKey: "kitchen",
    kitName: "Kitchen",
    savedAt: Date.now(),
    title: "Menu week",
    meterRight: "",
    answers: S.answers,
    approved: approvedFor(menuTag),
    activeSteps: null,
  };
  const events = generatePlanEvents(plan, S);
  const dinnerEvents = events.filter((e) => /^Cook: /.test(e.title));
  line(`  Total events: ${events.length}, dinner Cook: events: ${dinnerEvents.length}`);
  for (const e of events) {
    line(`  ${e.date}  ${e.allDay ? "ALLDAY" : `${String(e.hour).padStart(2,"0")}:${String(e.minute).padStart(2,"0")}`}  ${e.title}`);
  }
  line("");
  if (dinnerEvents.length) {
    line(`  === ONE DINNER EVENT DESC (as .ics-sanitized) ===`);
    const raw = dinnerEvents[0].desc;
    const sani = raw.replace(/[,;]/g, " ").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
    line(`  TITLE: ${dinnerEvents[0].title}`);
    line(`  LENGTH: ${raw.length} chars (raw), ${sani.length} chars (sanitized for ICS)`);
    line(`  DESCRIPTION:`);
    line(`    ${sani}`);
  }
  line("");
}

function renderGrocery(menuTag: string) {
  line(`--- GROCERY LIST · MENU=${menuTag} · BY AISLE (with meal tags)`);
  const S = fakeS(["MON","TUE","WED","THU","FRI"]);
  const app = approvedFor(menuTag);
  const run = app[2];
  const d = resolveDeliverable(run, app, "kitchen", S);
  if (!d?.ingredientGroups) return line("  (none)");
  for (const g of d.ingredientGroups) {
    line(`  [${g.heading}]`);
    for (const it of g.items) {
      const tag = it.meals.length >= (d.mealOrder?.length ?? 0) && (d.mealOrder?.length ?? 0) > 0
        ? "ALL WEEK"
        : it.meals.map((m) => m.split(/[:,]/)[0].trim().split(/\s+/).slice(0,3).join(" ")).join(" + ").toUpperCase();
      line(`    ${it.text.padEnd(52)}  ${tag}`);
    }
  }
  line("");
  line(`--- GROCERY LIST · MENU=${menuTag} · BY MEAL`);
  const mealOrder = d.mealOrder ?? [];
  const allItems = d.ingredientGroups.flatMap((g) => g.items);
  for (const dish of mealOrder) {
    line(`  [${dish}]`);
    const items = allItems.filter((it) => it.meals.includes(dish));
    if (!items.length) { line(`    (nothing new; uses items covered under other dishes)`); continue; }
    for (const it of items) line(`    - ${it.text}`);
  }
  line("");
}

line("========================================");
line("KITCHEN DEPTH VERIFICATION");
line("========================================");
line("");

// 1. Expand the birria row in the CHEF MODE project week.
renderMenu("CHEF MODE", ["MON","TUE","WED","THU","FRI"], "birria");

// 2. Deselect Friday in the AUTOPILOT week: four scheduled + unscheduled.
renderMenu("AUTOPILOT", ["MON","TUE","WED","THU"]);

// 3. Calendar events for that same scenario.
renderCalendarEvents("AUTOPILOT", ["MON","TUE","WED","THU"]);

// 4. Grocery list with meal tags + by-meal sort.
renderGrocery("AUTOPILOT");

// 5. Zero-touch default (all 5 weeknights): AUTOPILOT menu.
renderMenu("AUTOPILOT", ["MON","TUE","WED","THU","FRI"]);
renderCalendarEvents("AUTOPILOT", ["MON","TUE","WED","THU","FRI"]);

// 6. ONE POT: SUN batch always lands as cook session; picked weeknights become dinners.
renderMenu("ONE POT", ["MON","TUE","WED","THU","FRI"]);
renderCalendarEvents("ONE POT", ["MON","TUE","WED","THU","FRI"]);