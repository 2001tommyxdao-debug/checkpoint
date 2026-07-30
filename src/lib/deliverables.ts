import type {
  Approved,
  Deliverable,
  IngredientGroup,
  IngredientItem,
  MenuDay,
  Recipe,
} from "../types";
import { subText } from "./engine";
import { avoidanceLabels, dietaryNote, parseAvoidances, recipeConflicts, type Avoidance } from "./dietary";
import {
  KITCHEN_BALANCE_ROWS_BY_TAG,
  FITNESS_PROGRAM_BY_TAG,
  FITNESS_FUEL_BY_TAG,
} from "../data/kitDeliverables";
import {
  KITCHEN_RECIPES,
  KITCHEN_INGREDIENTS,
  KITCHEN_TWELVE_STAPLES,
  KITCHEN_ORDERED_DAYS,
} from "../data/kitchenRecipes";
import {
  MONEY_ORDER_ROWS_BY_TAG,
  MONEY_LEAKS_LIST_BY_TAG,
  MONEY_ASK_TEXT_BY_TAG,
  PAPERTRAIL_FINEPRINT_TEXT_BY_TAG,
  PAPERTRAIL_SWEEP_LIST_BY_TAG,
  PAPERTRAIL_PUSHBACK_TEXT_BY_TAG,
  CAREER_STORY_ROWS_BY_TAG,
  CAREER_MATERIALS_TEXT_BY_TAG,
  CAREER_PIPELINE_ROWS_BY_TAG,
  HUSTLE_ANGLE_ROWS_BY_TAG,
  HUSTLE_PITCH_TEXT_BY_TAG,
  HUSTLE_LAUNCH_LIST_BY_TAG,
} from "../data/kitDeliverables3";

function subDeliverable(d: Deliverable, S: any): Deliverable {
  const T = (s: string) => subText(s, S);
  return {
    kind: d.kind,
    label: T(d.label),
    body: d.body ? T(d.body) : undefined,
    note: d.note ? T(d.note) : undefined,
    preface: d.preface ? T(d.preface) : undefined,
    coachNote: d.coachNote ? T(d.coachNote) : undefined,
    dataLabel: d.dataLabel,
    sections: d.sections?.map((s) => ({ heading: T(s.heading), items: s.items.map(T) })),
    rows: d.rows?.map(([l, r]) => [T(l), T(r)] as [string, string]),
    menu: d.menu,
    ingredientGroups: d.ingredientGroups,
    mealOrder: d.mealOrder,
  };
}

/**
 * Build the Kitchen menu deliverable. Given a menu tag and the user's chosen
 * cook nights (MON..SUN, defaults to Mon through Fri), assigns recipes in
 * order to the chosen nights, sorted Monday-first. The Sunday batch recipe
 * (ONE POT sunday braise) always lands on SUN as a cook session; if the user
 * picked SUN it takes that slot, otherwise it is added as an extra Sunday
 * cook. Leftover recipes fall into an UNSCHEDULED section that carries no
 * calendar event.
 */
function kitchenMenuFrom(
  menuTag: string,
  cookNights: string[],
  avoidances: Avoidance[] = [],
): Deliverable {
  const all = KITCHEN_RECIPES[menuTag] ?? KITCHEN_RECIPES["AUTOPILOT"];
  // A dish the user cannot eat is not a dish. Dropped, never rewritten: a
  // recipe with one ingredient swapped out is a recipe nobody tested.
  const recipes = all.filter((r) => recipeConflicts(r, avoidances).length === 0);
  const droppedCount = all.length - recipes.length;
  const orderIndex = (d: string) => KITCHEN_ORDERED_DAYS.indexOf(d as any);

  // The recipe library cannot currently feed every constraint: a vegan filter
  // empties several menus outright. An empty week rendered as a week is a lie,
  // and silently handing back nothing is worse than admitting the gap, so this
  // returns the reason instead of a page of blanks.
  if (recipes.length === 0) {
    return {
      kind: "kitchen-menu",
      label: "THE WEEK",
      menu: [
        {
          day: "NONE",
          note: `Every dish on this menu clashes with your note. Pick a different menu, or edit the line in your profile.`,
        },
      ],
      note: `Nothing on the ${menuTag} menu works for ${avoidanceLabels(avoidances)}, so there is no week to hand you. That is a gap in the recipe library, not a judgement about the food you eat, and it is being filled.`,
    };
  }
  const nights = (cookNights.length ? [...cookNights] : ["MON", "TUE", "WED", "THU", "FRI"])
    .filter((d) => orderIndex(d) >= 0)
    .sort((a, b) => orderIndex(a) - orderIndex(b));

  const menu: MenuDay[] = [];
  const remaining = [...recipes];

  // Place the batch cook first, on SUN, whether or not SUN is a chosen night.
  const batchIdx = remaining.findIndex((r) => r.isBatch);
  if (batchIdx >= 0) {
    const [batch] = remaining.splice(batchIdx, 1);
    menu.push({ day: "SUN", recipe: batch, isBatch: true });
  }

  // Distribute remaining dinners to the chosen nights, in Monday-first order.
  const nightsForDinners = nights.filter((n) => !(n === "SUN" && menu.some((m) => m.day === "SUN")));
  const covered: string[] = [];
  for (const night of nightsForDinners) {
    if (!remaining.length) break;
    menu.push({ day: night, recipe: remaining.shift()! });
    covered.push(night);
  }

  // If the chosen menu carries fewer dinners than the user picked nights, fill
  // the uncovered nights with a single honest leftover-night line so the week
  // reads planned rather than abandoned. CHEF MODE only: it is the one menu
  // whose recipe count sits below a standard weeknight schedule.
  if (menuTag === "CHEF MODE") {
    const uncovered = nightsForDinners.filter((n) => !covered.includes(n));
    if (uncovered.length) {
      menu.push({
        day: uncovered.join(" / "),
        // The named-dish version of this line only holds when the menu is
        // intact; a filtered week may not have the birria on it any more.
        note: droppedCount
          ? "Leftover night. What is left from earlier in the week covers it."
          : "Leftover night. The birria and the focaccia are built for it.",
      });
    }
  }

  // Anything left over renders in an UNSCHEDULED bucket, no calendar event.
  for (const r of remaining) {
    menu.push({ day: "UNSCHEDULED", recipe: r });
  }

  // Sort so scheduled days follow Monday-first and unscheduled sits at the end.
  menu.sort((a, b) => {
    // Leftover-night rows (combined day like "THU / FRI") sort by their first token.
    const dayKey = (d: string) => (d === "UNSCHEDULED" ? 99 : orderIndex(d.split(" ")[0]));
    const av = dayKey(a.day);
    const bv = dayKey(b.day);
    return av - bv;
  });

  const diet = dietaryNote(avoidances, droppedCount);
  return {
    kind: "kitchen-menu",
    label: "THE WEEK",
    menu,
    note: ["Every dinner has a full recipe. Tap a night to open it.", diet]
      .filter(Boolean)
      .join(" "),
  };
}

function kitchenListFrom(
  menuTag: string,
  runTag: string,
  avoidances: Avoidance[] = [],
): Deliverable {
  const allGroups = KITCHEN_INGREDIENTS[menuTag] ?? KITCHEN_INGREDIENTS["AUTOPILOT"];
  const allRecipes = KITCHEN_RECIPES[menuTag] ?? KITCHEN_RECIPES["AUTOPILOT"];
  const recipes = allRecipes.filter((r) => recipeConflicts(r, avoidances).length === 0);
  const mealOrder = recipes.map((r) => r.dish);

  // Drop the shopping for dishes that are no longer on the menu. An item used
  // by a surviving dish as well stays, minus the dropped dish's tag, so the
  // BY MEAL view never points at a dinner that is not happening.
  const kept = new Set(mealOrder);
  const groups: IngredientGroup[] = allGroups
    .map((g) => ({
      heading: g.heading,
      items: g.items
        .map((it) => ({
          ...it,
          meals: it.meals.filter((m) => kept.has(m) || !allRecipes.some((r) => r.dish === m)),
        }))
        .filter((it) => it.meals.length > 0),
    }))
    .filter((g) => g.items.length > 0);

  if (runTag === "SPLIT RUN") {
    const produce = groups.find((g) => g.heading === "PRODUCE");
    const staples: IngredientGroup = {
      heading: "STAPLES STOP",
      items: groups
        .filter((g) => g.heading !== "PRODUCE")
        .flatMap((g) => g.items),
    };
    const ingredientGroups: IngredientGroup[] = produce
      ? [{ heading: "PRODUCE STOP", items: produce.items }, staples]
      : [staples];
    return {
      kind: "kitchen-list",
      label: "THE LIST, TWO STOPS",
      ingredientGroups,
      mealOrder,
      note: "Quantities assume two adults. Halve the proteins for one. Salt note: recipes are written in Diamond Crystal kosher volumes; if you use fine sea or table salt, cut the amount roughly in half.",
    };
  }

  if (runTag === "RESTOCK") {
    const staples: IngredientGroup = {
      heading: "THE TWELVE STAPLES",
      items: KITCHEN_TWELVE_STAPLES.map<IngredientItem>((s) => ({ text: s, meals: ["Pantry reset"] })),
    };
    return {
      kind: "kitchen-list",
      label: "THE LIST, AISLE ORDER, WITH PANTRY RESET",
      ingredientGroups: [...groups, staples],
      mealOrder: [...mealOrder, "Pantry reset"],
      note: "Quantities assume two adults. Halve the proteins for one. Salt note: recipes are written in Diamond Crystal kosher volumes; if you use fine sea or table salt, cut the amount roughly in half.",
    };
  }

  return {
    kind: "kitchen-list",
    label: "THE LIST, AISLE ORDER",
    ingredientGroups: groups,
    mealOrder,
    note: "Quantities assume two adults. Halve the proteins for one. Salt note: recipes are written in Diamond Crystal kosher volumes; if you use fine sea or table salt, cut the amount roughly in half.",
  };
}

export function resolveDeliverable(
  a: Approved,
  all: Approved[],
  kitKey: string,
  S: any,
): Deliverable | null {
  if (kitKey === "kitchen") {
    if (a.step === "The run") {
      const menu = all.find((x) => x.step === "Menu");
      if (!menu) return null;
      return subDeliverable(
        kitchenListFrom(menu.o.tag || "AUTOPILOT", a.o.tag || "ONE STOP", parseAvoidances(S?.aboutMe)),
        S,
      );
    }
    if (a.step === "Menu") {
      const cookNights: string[] = Array.isArray(S?.answers?.cookNights)
        ? S.answers.cookNights
        : ["MON", "TUE", "WED", "THU", "FRI"];
      return subDeliverable(
        kitchenMenuFrom(a.o.tag || "AUTOPILOT", cookNights, parseAvoidances(S?.aboutMe)),
        S,
      );
    }
    if (a.step === "Balance") {
      const d = KITCHEN_BALANCE_ROWS_BY_TAG[a.o.tag || ""];
      return d ? subDeliverable(d, S) : null;
    }
  }
  if (kitKey === "fitness") {
    if (a.step === "Program") {
      const d = FITNESS_PROGRAM_BY_TAG[a.o.tag || ""];
      return d ? subDeliverable(d, S) : null;
    }
    if (a.step === "Fuel") {
      const d = FITNESS_FUEL_BY_TAG[a.o.tag || ""];
      return d ? subDeliverable(d, S) : null;
    }
  }
  if (kitKey === "money") {
    const map: Record<string, Record<string, Deliverable>> = {
      "Order": MONEY_ORDER_ROWS_BY_TAG,
      "Leaks": MONEY_LEAKS_LIST_BY_TAG,
      "The ask": MONEY_ASK_TEXT_BY_TAG,
    };
    const d = map[a.step]?.[a.o.tag || ""];
    return d ? subDeliverable(d, S) : null;
  }
  if (kitKey === "papertrail") {
    const map: Record<string, Record<string, Deliverable>> = {
      "Fine print": PAPERTRAIL_FINEPRINT_TEXT_BY_TAG,
      "The sweep": PAPERTRAIL_SWEEP_LIST_BY_TAG,
      "Pushback": PAPERTRAIL_PUSHBACK_TEXT_BY_TAG,
    };
    const d = map[a.step]?.[a.o.tag || ""];
    return d ? subDeliverable(d, S) : null;
  }
  if (kitKey === "career") {
    const map: Record<string, Record<string, Deliverable>> = {
      "Story": CAREER_STORY_ROWS_BY_TAG,
      "Materials": CAREER_MATERIALS_TEXT_BY_TAG,
      "Pipeline": CAREER_PIPELINE_ROWS_BY_TAG,
    };
    const d = map[a.step]?.[a.o.tag || ""];
    if (!d) return null;
    const out = subDeliverable(d, S);
    if (a.step === "Materials" && S?.resume && out.body) {
      const wc = S.resume.wordCount ?? 0;
      const bz = S.resume.buzzwords?.length ?? 0;
      out.body = `Your resume: ${wc} words, ${bz} buzzwords flagged. This deliverable rewrites bullets as outcomes, not duties.\n\n` + out.body;
    }
    return out;
  }
  if (kitKey === "hustle") {
    const map: Record<string, Record<string, Deliverable>> = {
      "Angle": HUSTLE_ANGLE_ROWS_BY_TAG,
      "Pitch": HUSTLE_PITCH_TEXT_BY_TAG,
      "Launch": HUSTLE_LAUNCH_LIST_BY_TAG,
    };
    const d = map[a.step]?.[a.o.tag || ""];
    return d ? subDeliverable(d, S) : null;
  }
  return a.o.deliverable ? subDeliverable(a.o.deliverable, S) : null;
}

export function deliverableSummary(d: Deliverable | null): string {
  if (!d) return "";
  const bits: string[] = [d.label];
  if (d.sections && d.sections.length) {
    bits.push(d.sections.map((s) => `${s.heading}: ${s.items[0] ?? ""}`).slice(0, 6).join(" | "));
  }
  if (d.rows && d.rows.length) {
    bits.push(d.rows.map(([l, r]) => `${l}: ${r}`).slice(0, 6).join(" | "));
  }
  if (d.body) bits.push(d.body.slice(0, 200));
  if (d.menu && d.menu.length) {
    bits.push(
      d.menu
        .map((m) => `${m.day}: ${m.recipe ? m.recipe.dish : m.note ?? ""}`)
        .slice(0, 8)
        .join(" | ")
    );
  }
  if (d.ingredientGroups && d.ingredientGroups.length) {
    bits.push(
      d.ingredientGroups
        .map((g) => `${g.heading} (${g.items.length})`)
        .join(" | "),
    );
  }
  if (d.note) bits.push(d.note);
  return bits.filter(Boolean).join(" ; ");
}

/**
 * Compact recipe description for calendar events. Kept within ~800 chars so
 * .ics readers do not choke and phones can render it without scrolling much.
 */
export function recipeCalendarDesc(recipe: Recipe): string {
  const ing = recipe.ingredients.join("; ");
  const method = recipe.method
    .map((step, i) => `${i + 1}. ${step}`)
    .join(" ");
  const raw = `SERVES ${recipe.serves} · ${recipe.minutes} MIN\nINGREDIENTS: ${ing}\nMETHOD: ${method}\nDONE WHEN: ${recipe.doneWhen}`;
  if (raw.length <= 800) return raw;
  // Truncate the method mid-step if we have to; keep the DONE WHEN cue intact.
  const head = `SERVES ${recipe.serves} · ${recipe.minutes} MIN\nINGREDIENTS: ${ing}\nMETHOD: `;
  const tail = `\nDONE WHEN: ${recipe.doneWhen}`;
  const budget = Math.max(60, 800 - head.length - tail.length - 4);
  const trimmedMethod = method.slice(0, budget).replace(/\s+\S*$/, "") + " ...";
  return `${head}${trimmedMethod}${tail}`;
}