import type { Recipe } from "../types";

/**
 * Reads the one line the user wrote about themselves and turns the food part
 * of it into something the Kitchen kit can actually act on.
 *
 * This exists because asking a question and then ignoring the answer is worse
 * than never asking. The profile line reaches the model in live mode, but the
 * scripted path is what production runs, and a user who types "vegetarian" and
 * is then handed chicken thighs has learned the app does not listen.
 *
 * Deliberately conservative on two counts:
 *
 * - It only claims to *match terms*. It is a keyword pass over an ingredient
 *   list, not an allergen audit, and every surface that shows it says so. It
 *   must never be described to the user as making a dish safe.
 * - It only ever removes dishes. It never substitutes an ingredient or rewrites
 *   a method, because a recipe with one line swapped is a recipe nobody tested.
 */

export type Avoidance = {
  id: string;
  /** How the user's constraint is named back to them. */
  label: string;
  /** Phrases in the user's own line that turn this on. */
  triggers: string[];
  /** Ingredient substrings that count as a hit. */
  terms: string[];
};

const MEAT = [
  "chicken", "beef", "pork", "lamb", "duck", "sausage", "bacon", "pancetta",
  "prosciutto", "chuck", "short rib", "steak", "salami", "chorizo", "ham",
  "turkey", "veal", "guanciale", "mortadella", "coppa", "birria", "brisket",
];
const SEAFOOD = ["salmon", "tuna", "cod", "shrimp", "prawn", "anchovy", "fish sauce", "scallop", "mussel", "clam", "crab", "lobster", "squid", "oyster"];
const DAIRY = ["butter", "milk", "cream", "cheese", "parmesan", "yogurt", "mozzarella", "ricotta", "mascarpone", "creme fraiche", "pecorino", "gruyere", "feta"];
const GLUTEN = ["flour", "bread", "pasta", "tagliatelle", "pappardelle", "focaccia", "roll", "tortilla", "panko", "breadcrumb", "couscous", "farro", "soy sauce", "noodle", "bun", "cracker"];
const NUTS = ["almond", "walnut", "pecan", "cashew", "pistachio", "hazelnut", "peanut", "pine nut", "nut"];

export const AVOIDANCES: Avoidance[] = [
  {
    id: "vegan",
    label: "vegan",
    triggers: ["vegan"],
    terms: [...MEAT, ...SEAFOOD, ...DAIRY, "egg", "honey"],
  },
  {
    id: "vegetarian",
    label: "vegetarian",
    triggers: ["vegetarian", "veggie", "no meat", "don't eat meat", "dont eat meat"],
    terms: [...MEAT, ...SEAFOOD],
  },
  {
    id: "pescatarian",
    label: "pescatarian",
    triggers: ["pescatarian", "pescetarian"],
    terms: MEAT,
  },
  {
    id: "nofish",
    label: "no seafood",
    triggers: ["no fish", "no seafood", "shellfish", "fish allergy", "allergic to fish", "allergic to shellfish"],
    terms: SEAFOOD,
  },
  {
    id: "nopork",
    label: "no pork",
    triggers: ["no pork", "halal", "kosher", "don't eat pork", "dont eat pork"],
    terms: ["pork", "bacon", "pancetta", "prosciutto", "sausage", "ham", "chorizo", "guanciale", "salami", "mortadella", "coppa"],
  },
  {
    id: "nonuts",
    label: "no nuts",
    triggers: ["no nuts", "nut allergy", "allergic to nuts", "nut-free", "nut free", "peanut"],
    terms: NUTS,
  },
  {
    id: "nodairy",
    label: "no dairy",
    triggers: ["no dairy", "dairy free", "dairy-free", "lactose", "allergic to dairy"],
    terms: DAIRY,
  },
  {
    id: "nogluten",
    label: "no gluten",
    triggers: ["no gluten", "gluten free", "gluten-free", "celiac", "coeliac", "no wheat"],
    terms: GLUTEN,
  },
];

/** Which constraints the user's line switches on. Empty when it says nothing about food. */
export function parseAvoidances(text: string | null | undefined): Avoidance[] {
  if (!text) return [];
  const t = text.toLowerCase();
  const hits = AVOIDANCES.filter((a) => a.triggers.some((trig) => t.includes(trig)));
  // Vegan already covers vegetarian, and vegetarian already covers pescatarian.
  // Keeping both would name the same constraint twice back to the user.
  if (hits.some((h) => h.id === "vegan")) {
    return hits.filter((h) => h.id !== "vegetarian" && h.id !== "pescatarian");
  }
  if (hits.some((h) => h.id === "vegetarian")) {
    return hits.filter((h) => h.id !== "pescatarian" && h.id !== "nofish");
  }
  return hits;
}

function hitsIn(haystack: string, terms: string[]): boolean {
  return terms.some((term) => haystack.includes(term));
}

/** The constraints this recipe runs into, by label. Empty means it survives. */
export function recipeConflicts(recipe: Recipe, avoidances: Avoidance[]): string[] {
  if (!avoidances.length) return [];
  const hay = [recipe.dish, ...recipe.ingredients].join(" ").toLowerCase();
  return avoidances.filter((a) => hitsIn(hay, a.terms)).map((a) => a.label);
}

export function avoidanceLabels(avoidances: Avoidance[]): string {
  const labels = avoidances.map((a) => a.label);
  if (labels.length <= 1) return labels[0] ?? "";
  return labels.slice(0, -1).join(", ") + " and " + labels[labels.length - 1];
}

/**
 * The line shown wherever food was filtered. It says what was applied, what it
 * cost, and that a keyword pass is not an allergen check. Never soften this
 * into a safety claim.
 */
export function dietaryNote(avoidances: Avoidance[], droppedCount: number): string | null {
  if (!avoidances.length) return null;
  const what = avoidanceLabels(avoidances);
  const dropped =
    droppedCount === 0
      ? "Nothing on this menu clashed with it."
      : `${droppedCount} ${droppedCount === 1 ? "dish is" : "dishes are"} off the menu because of it.`;
  return `Your profile says ${what}. ${dropped} This is a match on ingredient names, not an allergen check, so read the labels on anything you are seriously allergic to.`;
}
