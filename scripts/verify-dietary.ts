#!/usr/bin/env bun
/**
 * The profile's food line has to survive all the way to the plate. This runs
 * the real resolver, in the real off-mode path, and checks that a menu, its
 * grocery list, and the meter all agree about what is being cooked.
 *
 * The question it exists to answer: if someone types "vegetarian", do they
 * still get handed chicken?
 *
 * Run with bun:  bun run scripts/verify-dietary.ts
 * Or without:    npx esbuild scripts/verify-dietary.ts --bundle --platform=node \
 *                  --format=esm --alias:@=./src --outfile=/tmp/vd.mjs && node /tmp/vd.mjs
 */

import { KITS } from "../src/data/kits";
import { resolveDeliverable } from "../src/lib/deliverables";
import { parseAvoidances, recipeConflicts, avoidanceLabels } from "../src/lib/dietary";
import { KITCHEN_RECIPES } from "../src/data/kitchenRecipes";
import type { Approved } from "../src/types";

const line = (s = "") => console.log(s);
let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  line(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? "  " + detail : ""}`);
}

const kitchen = KITS.kitchen;

function runKitchen(aboutMe: string, menuTag = "AUTOPILOT") {
  const answers = { cookNights: ["MON", "TUE", "WED", "THU", "FRI"] };
  const steps = kitchen.steps as any[];
  const approved: Approved[] = steps
    .filter((s) => s.type !== "choice")
    .map((s) => {
      const opt = s.label === "Menu" ? s.options.find((o: any) => o.tag === menuTag) ?? s.options[0] : s.options[0];
      return { step: s.label, agent: s.agent, o: opt };
    });
  const S = { kit: "kitchen", answers, profile: [], prefs: {}, saved: [], aboutMe };
  const menuApp = approved.find((a) => a.step === "Menu")!;
  const runApp = approved.find((a) => a.step === "The run")!;
  return {
    menu: resolveDeliverable(menuApp, approved, "kitchen", S),
    list: resolveDeliverable(runApp, approved, "kitchen", S),
    meter: kitchen.meter(approved, S),
  };
}

/* ------------------------------------------------------------------ */
line("=== 1. PARSING THE LINE ===");
{
  const cases: [string, string[]][] = [
    ["Vegetarian, bad left knee, no car", ["vegetarian"]],
    ["vegan", ["vegan"]],
    ["I have a nut allergy", ["no nuts"]],
    ["no pork please, and gluten free", ["no pork", "no gluten"]],
    ["Two kids, we live in a walk-up", []],
    ["", []],
  ];
  for (const [text, expect] of cases) {
    const got = parseAvoidances(text).map((a) => a.label);
    line(`  "${text}" -> [${got.join(", ")}]`);
    check(`parses "${text.slice(0, 28)}"`, JSON.stringify(got) === JSON.stringify(expect), `expected [${expect.join(", ")}]`);
  }
  // Vegan already implies vegetarian; naming both back would be noise.
  check("vegan does not also report vegetarian", !parseAvoidances("vegan").some((a) => a.id === "vegetarian"));
}

/* ------------------------------------------------------------------ */
line();
line("=== 2. A VEGETARIAN IS NOT HANDED CHICKEN ===");
{
  const base = runKitchen("");
  const veg = runKitchen("Vegetarian, bad left knee, no car");
  const baseDishes = (base.menu?.menu ?? []).filter((m: any) => m.recipe).map((m: any) => m.recipe.dish);
  const vegDishes = (veg.menu?.menu ?? []).filter((m: any) => m.recipe).map((m: any) => m.recipe.dish);

  line("  before:");
  for (const d of baseDishes) line(`    ${d}`);
  line("  after:");
  for (const d of vegDishes) line(`    ${d}`);

  check("the unfiltered week has meat in it", baseDishes.some((d) => /chicken|salmon|sausage/i.test(d)));
  check("the filtered week has none", !vegDishes.some((d) => /chicken|salmon|sausage|beef|pork/i.test(d)));
  check("something actually got dropped", vegDishes.length < baseDishes.length);

  const avoid = parseAvoidances("vegetarian");
  const all = KITCHEN_RECIPES["AUTOPILOT"];
  const survivors = all.filter((r) => recipeConflicts(r, avoid).length === 0);
  check(
    "no surviving recipe lists a meat ingredient",
    survivors.every((r) => !/\bchicken\b|\bsalmon\b|\bsausage\b/i.test(r.ingredients.join(" "))),
  );
}

/* ------------------------------------------------------------------ */
line();
line("=== 3. THE GROCERY LIST FOLLOWS THE MENU ===");
{
  const veg = runKitchen("Vegetarian");
  const vegDishes = new Set((veg.menu?.menu ?? []).filter((m: any) => m.recipe).map((m: any) => m.recipe.dish));
  const groups = veg.list?.ingredientGroups ?? [];
  const items = groups.flatMap((g: any) => g.items);
  line(`  groups: ${groups.map((g: any) => `${g.heading}(${g.items.length})`).join(" ")}`);

  const meaty = items.filter((it: any) => /chicken thigh|salmon fillet|sausage/i.test(it.text));
  for (const m of meaty) line(`    LEFTOVER: ${m.text}`);
  check("no dropped dish's shopping survives", meaty.length === 0, `${meaty.length} items`);

  const orphan = items.filter((it: any) =>
    it.meals.some((m: string) => KITCHEN_RECIPES["AUTOPILOT"].some((r) => r.dish === m) && !vegDishes.has(m)),
  );
  check("no item points at a dinner that is not happening", orphan.length === 0, `${orphan.length} orphans`);
  check("the list is not empty", items.length > 0);
}

/* ------------------------------------------------------------------ */
line();
line("=== 4. THE METER AND THE NOTE AGREE ===");
{
  const veg = runKitchen("Vegetarian");
  const dinners = (veg.menu?.menu ?? []).filter((m: any) => m.recipe && !m.isBatch).length;
  line(`  meter: ${veg.meter.right}`);
  line(`  note:  ${veg.menu?.note}`);
  const claimed = parseInt(String(veg.meter.right).match(/^(\d+)/)?.[1] ?? "-1", 10);
  check("the meter counts only what is on the menu", claimed === dinners, `meter ${claimed} vs menu ${dinners}`);
  check("the note names the constraint", /vegetarian/i.test(veg.menu?.note ?? ""));
  check(
    "the note refuses to claim an allergen check",
    /not an allergen check/i.test(veg.menu?.note ?? ""),
  );
}

/* ------------------------------------------------------------------ */
line();
line("=== 5. NO FOOD NOTE CHANGES NOTHING ===");
{
  const plain = runKitchen("");
  const unrelated = runKitchen("Two kids, we live in a walk-up, no car");
  check(
    "a non-food line leaves the menu alone",
    JSON.stringify(plain.menu) === JSON.stringify(unrelated.menu),
  );
  check("and adds no note", !/profile says/i.test(unrelated.menu?.note ?? ""));
  check("labels helper renders nothing for none", avoidanceLabels([]) === "");
}

/* ------------------------------------------------------------------ */
line();
line("=== 6. WHEN NOTHING FITS, IT SAYS SO ===");
{
  // The recipe library cannot currently feed a vegan on several menus. That is
  // a real content gap. What must never happen is an empty week rendered as a
  // week, so every zero-dish combination is checked for an honest refusal.
  let empties = 0;
  for (const tag of Object.keys(KITCHEN_RECIPES)) {
    for (const note of ["vegan", "vegetarian", "no nuts", "gluten free", "no dairy", "no pork"]) {
      const r = runKitchen(note, tag);
      const dishes = (r.menu?.menu ?? []).filter((m: any) => m.recipe).length;
      if (!r.menu || !r.list) {
        failures++;
        line(`  ${tag} / ${note}: NULL DELIVERABLE`);
        continue;
      }
      const flag = dishes === 0 ? "  <- nothing fits" : "";
      line(`  ${tag.padEnd(10)} ${note.padEnd(12)} -> ${dishes} dishes${flag}`);
      if (dishes === 0) {
        empties++;
        const saysSo = /there is no week to hand you/i.test(r.menu.note ?? "");
        const meterSaysSo = /NO MENU FITS/i.test(String(r.meter.right));
        if (!saysSo || !meterSaysSo) {
          failures++;
          line(`       FAIL: rendered an empty week silently. note="${r.menu.note}" meter="${r.meter.right}"`);
        }
      }
    }
  }
  line(`  combinations with nothing left: ${empties}`);
  check("every empty result explains itself on the menu and the meter", failures === 0);
  check("the empty case is real and worth fixing with recipes", empties > 0);
}

line();
line(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
