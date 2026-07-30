import type { Deliverable } from "../types";

/* Kitchen menu and ingredient data moved to `src/data/kitchenRecipes.ts`;
   deliverables.ts assembles the menu deliverable dynamically per cook-night
   selection. This file keeps the balance rows and the Get Moving content. */

/* ============================================================
   KITCHEN — balance rows.
   ============================================================ */
export const KITCHEN_BALANCE_ROWS_BY_TAG: Record<string, Deliverable> = {
  "AS IS": {
    kind: "rows",
    label: "WHAT CHANGED",
    rows: [
      ["No changes", "The menu is already balanced enough for a normal week"],
      ["No rules added", "The plan is dinner, not a diet"],
    ],
  },
  "QUIET UPGRADE": {
    kind: "rows",
    label: "WHAT CHANGED",
    rows: [
      ["Swap: buttered toast for two eggs at breakfast", "Protein anchors the day so lunch is not the first real meal"],
      ["Swap: fries for roast carrots at Thursday's dinner", "You said you would eat them; June believes you"],
      ["Anchor: a tub of Greek yogurt in the fridge", "The default snack when a plan slips"],
    ],
    note: "Two swaps and one anchor. Nobody at the table will notice, which is the point.",
  },
  SYNCED: {
    kind: "rows",
    label: "THE ONE RULE",
    rows: [
      ["The rule", "Bigger plate on training days, normal plate on rest days. Nothing else changes."],
      ["Protein anchor", "A palm-sized portion at every meal, training day or not"],
      ["No apps", "No weighing, no logging, no tracking"],
    ],
    note: "One sentence on the fridge is the whole plan.",
  },
};

/* Kitchen aisle-order ingredients and the twelve-staple pantry list live in
   `src/data/kitchenRecipes.ts`. */

/* ============================================================
   GET MOVING — program schedules per tag.
   ============================================================ */
export const FITNESS_PROGRAM_BY_TAG: Record<string, Deliverable> = {
  "START HERE": {
    kind: "schedule",
    label: "THE PROGRAM",
    rows: [
      ["MON", "Walk-run: 5 min easy warm-up, 8 x (1 min brisk / 90 sec easy), 5 min cool-down"],
      ["WED", "Bodyweight circuit: 4 rounds of squats x 12, push-ups x 8, bent rows with a jug x 12, plank 30 sec"],
      ["SAT", "Walk-run: 5 min easy, 6 x (2 min brisk / 90 sec easy), 5 min easy"],
    ],
    note: "Add 30 seconds to the brisk interval each week. Weeks 3 and 4 add a fourth session only if a day cooperates.",
  },
  STRENGTH: {
    kind: "schedule",
    label: "THE PROGRAM",
    rows: [
      ["MON", "Squat 3x5, Bench 3x5, Barbell row 3x8"],
      ["WED", "Squat 3x5, Overhead press 3x5, Deadlift 1x5"],
      ["FRI", "Squat 3x5, Bench 3x5, Chin-ups 3 x max reps"],
    ],
    note: "Add 5 lb to squat every session, 5 lb to bench and press every week. If a lift stalls twice in a row, deload it 10 percent and climb back up.",
  },
  OUTSIDE: {
    kind: "schedule",
    label: "THE PROGRAM",
    rows: [
      ["TUE", "Home circuit, 25 min: squats x 15, push-ups x 10, rows x 12, plank 45 sec. Four rounds."],
      ["THU", "Same home circuit, tighter rest between rounds"],
      ["SAT", "Long trail day at {LOC}: 90 to 120 minutes at conversation pace"],
    ],
    note: "Weeks 3 and 4 add a Wednesday hill walk of 30 minutes. Photos on the trail day are the reward, not the point.",
  },
  "THE PUSH": {
    kind: "schedule",
    label: "THE PROGRAM, SIX WEEKS",
    rows: [
      ["WK 1", "Mon Squat 3x5 / Bench 3x5. Tue Deadlift 1x5 / Row 3x8. Thu Squat 3x5 / Press 3x5. Fri Deadlift 1x5 / Chin-ups 3xmax."],
      ["WK 2", "Same lifts, +5 lb across the board"],
      ["WK 3", "Same lifts, +5 lb again. Add one AMRAP set on the last set of each lift."],
      ["WK 4", "Deload. 3x3 at 70 percent of Week 3 loads. Focus on speed, not weight."],
      ["WK 5", "Back to Week 3 loads, then +5 lb"],
      ["WK 6", "Test day. One heavy triple per lift, log it. That number is your new starting point."],
    ],
    note: "The deload week is the plan working, not the plan failing. Skip it and the program stops working around week eight.",
  },
};

/* ============================================================
   GET MOVING — fuel deliverables. Rows for the simple two,
   full recipes for the batch-cook Sunday.
   ============================================================ */
export const FITNESS_FUEL_BY_TAG: Record<string, Deliverable> = {
  "NO THINK": {
    kind: "rows",
    label: "THE DEFAULTS",
    rows: [
      ["Breakfast, every day", "Two eggs, one slice of toast with butter, one piece of fruit"],
      ["Lunch, every day", "Big salad with a can of tuna or white beans, olive oil and lemon"],
      ["MON dinner", "Sheet-pan chicken thighs with roasted vegetables"],
      ["TUE dinner", "Rice bowls with rotisserie chicken and a soft-boiled egg"],
      ["WED dinner", "Pasta with jarred red sauce, kale, and grated cheese"],
      ["THU dinner", "Salmon and roast broccoli, one pan"],
      ["FRI dinner", "Whatever is in the fridge, on toast, one glass of wine"],
    ],
    note: "Seven decisions removed from your week. Decision fatigue is the diet killer, so June removed the decisions.",
  },
  "FUEL UP": {
    kind: "rows",
    label: "THE RULE",
    rows: [
      ["The rule", "Bigger plate on training days, normal plate on rest days. Nothing else changes."],
      ["Breakfast", "Two eggs, one slice of toast, one piece of fruit"],
      ["Lunch", "Chicken or tofu bowl with rice and greens, palm of protein"],
      ["Training-day dinner", "Add a fist of rice or potato to whatever you would eat anyway"],
      ["Rest-day dinner", "Same plate, no extra starch"],
      ["Snack", "Greek yogurt or a small handful of nuts"],
    ],
    note: "No apps, no weighing, no logging. Protein anchors every meal; that is the only thing to track.",
  },
  "COOK MODE": {
    kind: "recipes",
    label: "THE BATCH-COOK, SUNDAY",
    sections: [
      {
        heading: "LEMON-OREGANO SHREDDED CHICKEN",
        items: [
          "SERVES 2 for one lunch, with the batch math for a full week of boxes. About 35 minutes, plus a 1 to 2 hour marinade.",
          "INGREDIENTS: 2 chicken breasts (1 to 1.25 lb total), 1/4 cup olive oil, juice of 1 lemon plus 1 more for serving, 3 garlic cloves grated, 1 teaspoon dried oregano, 1 teaspoon salt, black pepper.",
          "Whisk the oil, lemon juice, garlic, oregano, salt, and pepper. Add the chicken breasts, turn to coat, and marinate 1 to 2 hours in the fridge; more than 4 hours and the acid starts breaking down the surface into a chalky texture.",
          "Take the breasts out about 20 minutes before cooking so they lose their fridge chill; cold meat browns unevenly.",
          "Cook hot and fast: sear 5 to 6 minutes on the first side without moving to build a crust, then flip and cook 4 to 5 minutes more until an instant-read thermometer says 160F at the thickest part. Pull them; they will climb to a safe 165F while resting.",
          "Rest on a cutting board 5 to 10 minutes, then pull into rough shreds with two forks or your fingers.",
          "Toss the shreds with any resting juices and a fresh squeeze of lemon; that final acid is what wakes it up in a lunch box the next day.",
          "Fridge up to 4 days in a shallow container, freezer up to 4 months.",
          "DONE WHEN: internal temperature hits 160F, the largest breast has firm resistance under the finger rather than jiggle, and the shreds pull apart in long fibers rather than crumbling.",
          "ONE MISTAKE TO SKIP: Cooking past 165F pulled temperature. Chicken breast dries out fast above 165F because at that heat the muscle fibers squeeze water out of the meat.",
          "WHERE THIS COMES FROM: Lemon, garlic, oregano, olive oil is the marinade running from Greek souvlaki through Italian pollo al limone across the eastern Mediterranean. This recipe is the Serious Eats and NYT Cooking-informed home version, sized for weekday lunches rather than a party platter.",
        ],
      },
      {
        heading: "FARRO WITH ROASTED VEGETABLES",
        items: [
          "SERVES 4 as a side or the base of 4 grain-bowl lunches. About 45 minutes, mostly hands-off.",
          "INGREDIENTS: 1 cup pearled or semi-pearled farro, 1 small red onion, 1 medium zucchini, 1 red bell pepper, 1 pint cherry tomatoes, 3 tablespoons olive oil, salt, black pepper, juice of half a lemon.",
          "Heat the oven to 425F. Cut the onion, zucchini, and bell pepper into rough half-inch pieces; leave the cherry tomatoes whole so they burst rather than shrivel.",
          "Toss the vegetables with 2 tablespoons of the oil and a generous pinch of salt on a sheet pan, spread them in one layer with visible pan between pieces, and roast 25 to 30 minutes without stirring, until the edges are blackened in spots.",
          "Meanwhile, rinse the farro, cover it with 3 cups salted water, bring to a boil, and simmer uncovered 20 to 25 minutes until it chews with a slight resistance, then drain any leftover water.",
          "Fold the still-warm vegetables into the warm farro along with the remaining tablespoon of oil and the lemon juice.",
          "Cool, then portion into containers; the grains stay pleasant for 4 days and reheat well.",
          "DONE WHEN: farro is tender with a distinct chew like al dente pasta, vegetables are collapsed and caramelized at the edges rather than pale, and the sheet pan smells sweet and slightly burnt rather than raw.",
          "ONE MISTAKE TO SKIP: Crowding the sheet pan. Vegetables piled together steam gray; give them a single layer with visible pan between pieces so the water can leave.",
          "WHERE THIS COMES FROM: Farro is one of the oldest cultivated wheats, staple of Roman and Etruscan diets, and the roasted-vegetable-with-grain plate is a Tuscan and Umbrian everyday format. The high, dry sheet-pan roast owes more to Kenji Lopez-Alt's Serious Eats method than to any strict tradition.",
        ],
      },
      {
        heading: "HERBY YOGURT SAUCE",
        items: [
          "MAKES about 1.5 cups, enough to sauce every serving of chicken and farro above. About 10 minutes.",
          "INGREDIENTS: 1 cup full-fat Greek yogurt, 1 small garlic clove grated on a rasp, juice of half a lemon, 2 tablespoons olive oil, 2 tablespoons chopped fresh dill, 2 tablespoons chopped fresh parsley, 2 tablespoons chopped fresh mint or chives, 1/2 teaspoon salt.",
          "Whisk the yogurt, garlic, lemon juice, oil, and salt together in a bowl until glossy and pourable.",
          "Stir in the herbs at the end so they stay bright green rather than bruising into the acid.",
          "Taste and adjust: more salt if it tastes flat, more lemon if it tastes heavy.",
          "Store in a small jar in the fridge up to 3 to 4 days; spoon over each lunch bowl at eating time rather than tossing it in early, since the herbs wilt fast in the acid.",
          "DONE WHEN: sauce coats the back of a spoon and drips off slowly, tastes brightly tart rather than floury, and the herbs are still visibly green rather than khaki.",
          "ONE MISTAKE TO SKIP: Chopping the garlic instead of grating it. Coarse pieces bite hot and raw against the yogurt; a rasp turns the garlic into a paste that disappears into the sauce.",
          "WHERE THIS COMES FROM: Yogurt-and-herb sauces run from Turkish cacik through Greek tzatziki to Levantine labneh with herbs. This unstrained version is the everyday home style, informed by Samin Nosrat's chapter on Acid: the salt, fat, and lemon are the load-bearing parts, and the herbs are the paint.",
        ],
      },
    ],
    note: "Sunday batch: five lunches boxed, sauce jarred separately so the herbs stay bright. Chicken, farro, and yogurt sauce keep 3 to 4 days in the fridge.",
  },
};
