import type { IngredientGroup, Recipe } from "../types";

/**
 * All Kitchen recipes, keyed by menu tag. Order matters: the first entry of
 * ONE POT is the Sunday braise (isBatch scheduling), everything else assigns
 * to the user's chosen cook nights in Monday-first order.
 */

type MenuRecipe = Recipe & { isBatch?: boolean };

export const KITCHEN_RECIPES: Record<string, MenuRecipe[]> = {
  AUTOPILOT: [
    {
      dish: "Sheet-pan chicken thighs with lemon and potatoes",
      minutes: 50,
      serves: 2,
      ingredients: [
        "4 bone-in, skin-on chicken thighs (about 1.5 pounds)",
        "1 pound small Yukon Gold potatoes cut into 3/4 inch pieces",
        "3 tablespoons olive oil",
        "1 lemon, half for the toss and half for the table",
        "1 teaspoon kosher salt",
        "A few grinds of pepper",
      ],
      method: [
        "Heat the oven to 425F and pat the thighs very dry with paper towels.",
        "Toss the potatoes and thighs in a bowl with the oil, salt, pepper, and a tablespoon of lemon juice.",
        "Spread everything on a half sheet pan, chicken skin side up, potatoes cut side down, with visible pan showing between pieces. If it looks crowded, use a second pan.",
        "Roast 30 to 40 minutes without flipping the chicken, tossing just the potatoes once at the halfway mark so their pale sides hit the hot pan.",
        "If the chicken is done first, move it to a plate and give the potatoes 5 to 10 more minutes alone.",
        "Squeeze the fresh lemon half over everything right before serving; end-of-cook lemon tastes bright where roasted lemon goes quiet.",
      ],
      doneWhen:
        "The thermometer reads at least 165F in the thickest part away from the bone, and thighs are happiest riding to 175F or beyond. The skin is deep golden and crackles when tapped with a fork, the meat has shrunk back from the bone end, and a fork slides into the potatoes with no push-back, their cut sides deep brown and a little crusty.",
      oneMistake:
        "Cutting the potatoes too big, which guarantees raw centers when the chicken is done. Three quarters of an inch is the number.",
      whereFrom:
        "Chicken roasted with lemon and potatoes is a Greek family classic, where the pan juices soaking into the potatoes are considered the best part. The American sheet-pan version keeps that idea but trades the deep dish for a flat pan so the skin and potato edges brown instead of stewing.",
      teachingLines: [
        { step: 1, text: "Pat meat dry until the paper towel comes away nearly clean, since a wet surface steams gray where a dry one browns." },
        { step: 3, text: "Leave visible pan between pieces, because food that touches steams and food with room browns." },
      ],
    },
    {
      dish: "Miso salmon with rice and cucumber",
      minutes: 60,
      serves: 2,
      ingredients: [
        "2 skin-on salmon fillets, 5 to 6 ounces each, under 1 inch thick",
        "Marinade: 2 tablespoons white miso",
        "1 tablespoon sake (or dry sherry, or water plus a pinch of sugar)",
        "1 tablespoon mirin",
        "1 tablespoon soy sauce",
        "1/4 teaspoon toasted sesame oil",
        "3/4 cup (150g) Japanese short-grain rice",
        "7/8 cup (200ml) water",
        "2 Persian cucumbers (about 150g)",
        "1/2 teaspoon kosher salt for the cucumbers",
        "2 tablespoons unseasoned rice vinegar",
        "1 tablespoon sugar",
        "A small pinch of salt and a few drops of soy sauce for the dressing",
        "Toasted sesame seeds",
        "1/2 tablespoon dried wakame, optional",
      ],
      method: [
        "Stir the marinade smooth, coat the salmon, and refrigerate 1 to 3 hours. Not overnight; thin fillets turn salty and mushy.",
        "Rinse the rice in two or three cycles of swish, rub, and drain until the water runs almost clear, then soak it in its measured cooking water 20 to 30 minutes, until the grains turn chalky white.",
        "Bring the rice to a boil, then drop to the lowest heat, seal the lid, and cook 12 to 13 minutes without peeking. Off the heat, rest 10 minutes with the lid on, then fluff with a gentle cut-and-fold.",
        "While the rice soaks, slice the cucumbers into rounds thin enough to almost see through, salt them, wait 5 minutes, then squeeze them firmly until they go from stiff to limp and glossy. Whisk the dressing until the sugar fully dissolves, toss, and chill.",
        "Wipe every bit of excess marinade off the salmon with your fingers or a paper towel. This step decides the dish, because miso and sugar burn fast.",
        "Set the rack so the fish sits 6 to 9 inches below the broiler, lay the fillets skin side down on a foil-lined pan, and broil on high 8 to 12 minutes without flipping, starting to check at 8. If the top browns before the inside is done, move the pan lower or finish in a 400F oven for a few minutes.",
      ],
      doneWhen:
        "The salmon reads 125 to 130F in the thickest part, the surface is a deep lacquered brown, and the fish flakes along its natural lines when you press gently with a fork, with the very center still slightly rosy. White beads on the surface mean pull it now. The official government number is 145F and fully opaque, and that is always your call. The rice shows little steam craters and no standing water, and each grain is glossy and clings in chopstick-friendly clumps.",
      oneMistake:
        "Leaving the marinade slathered on under the broiler. It blackens in minutes and tastes bitter, and the flavor has already gone into the fish.",
      whereFrom:
        "This descends from misozuke, the centuries-old Japanese practice of curing fish in miso, most famously Kyoto's saikyo yaki, and the restaurant version everyone knows is Nobu's miso black cod. The cucumber side is sunomono, vinegared things, the traditional tart counterpoint that resets your palate against sweet glazed fish and plain rice.",
      teachingLines: [
        { step: 6, text: "A cheap instant-read thermometer settles doneness better than color ever will, since juices can run clear on underdone chicken and pink on done chicken." },
      ],
    },
    {
      dish: "Chicken salad wraps from leftover thighs",
      minutes: 10,
      serves: 2,
      ingredients: [
        "2 cups chopped cooked chicken (2 leftover roast thighs)",
        "1/3 cup mayonnaise",
        "1 celery stalk, finely chopped",
        "1 teaspoon lemon juice or Dijon mustard",
        "1/4 teaspoon salt",
        "2 large flour tortillas or 4 lettuce cups",
        "A handful of lettuce",
        "Optional for crunch: chopped apple, grapes, or toasted nuts",
      ],
      method: [
        "On sheet-pan night, roast 2 extra thighs on purpose; they share the pan and cost little.",
        "Refrigerate the extras within 2 hours of cooking, covered, and use them within 3 to 4 days.",
        "Pull the meat off the bones and chop it small and even, so the wrap holds together.",
        "Stir the chicken with the mayonnaise, celery, lemon or mustard, salt, and pepper.",
        "Pile into the tortillas with lettuce, roll tightly, and slice in half.",
      ],
      doneWhen:
        "Nothing to cook, so the cues are safety and texture. The chicken already hit 165F on roasting night and is inside its 3 to 4 day window. The salad looks creamy and holds together on a spoon; if it slumps and pools liquid, it needs less mayo or drier chicken.",
      oneMistake:
        "Using breast leftovers and blaming the recipe when it turns out dry. Refrigerated thigh meat stays moist, and it is the whole reason this pattern works.",
      whereFrom:
        "Chicken salad is American deli and lunch-counter food going back well over a century, always built on already-cooked chicken. The cook-once-eat-twice habit behind it is the oldest meal-planning move there is.",
    },
    {
      dish: "One-pan sausage, white beans and greens",
      minutes: 35,
      serves: 2,
      ingredients: [
        "3 to 4 links Italian sausage (about 3/4 pound)",
        "One 15 ounce can cannellini beans",
        "Half a bunch of kale (about half a pound), stemmed and chopped",
        "1/2 cup chicken broth",
        "1 tablespoon olive oil",
        "Half a lemon",
        "Parmesan for serving",
      ],
      method: [
        "Prick the sausages a few times with a fork and brown them in the oil over medium heat, about 5 minutes, turning to color all sides. Set aside; they will not be cooked through yet, and that is fine.",
        "In the same pan, cook the kale with a pinch of salt and a splash of broth, covered, until wilted and tender, 10 to 15 minutes.",
        "For a creamy sauce the tested way, blend about 1/2 cup of the beans with the broth into a puree and stir it in, then add the rest of the beans whole. The simpler route is drained, rinsed beans warmed through with a splash of the can liquid for body.",
        "Nestle the sausages back in, cover, and simmer about 10 minutes.",
        "Finish with the lemon juice and grated Parmesan.",
      ],
      doneWhen:
        "The sausage reads 160F inside, the federal number for sausage. The casing is deeply browned, the link feels firm when squeezed with tongs instead of squishy, and juices from a pierced link are backup only. The kale is glossy, dark green, and fork-tender; the beans are warmed and creamy, not boiled until split.",
      oneMistake:
        "Serving the sausage the moment it looks brown outside. Browning takes 5 minutes but 160F inside takes another 10, so the covered simmer is not optional.",
      whereFrom:
        "This is Tuscan home cooking at heart; Tuscans are nicknamed mangiafagioli, the bean eaters, and sausage simmered with white beans and dark greens is one of their oldest comfort dishes. Canned cannellini make the weeknight version honest rather than a compromise, since the beans just need warming and seasoning.",
      teachingLines: [
        { step: 1, text: "Wait until the oil shimmers like heat haze, and listen for an immediate sizzle when the food lands, because a silent pan was not ready." },
        { step: 4, text: "Pull meat a few degrees before its target, because it keeps climbing 3 to 5 degrees while it rests." },
      ],
    },
    {
      dish: "Big-batch pesto pasta",
      minutes: 25,
      serves: 2,
      ingredients: [
        "6 ounces dried pasta such as rigatoni or pappardelle",
        "4 liters of water with 1 tablespoon table salt",
        "1 cup reserved pasta cooking water",
        "Your pesto, homemade in a big batch or a good store-bought jar (exact blend ratio pending our research pass)",
        "Extra grated Parmesan to finish",
      ],
      method: [
        "Bring the water to a full rolling boil, the kind with big constant bubbles that do not calm when stirred, and salt it until it tastes like seawater.",
        "Cook the pasta, and before draining, scoop out a cup of the starchy cooking water. Never rinse.",
        "Put a generous few spoonfuls of pesto in a warm bowl, off any heat. Pesto is a raw sauce; heat dulls it and seizes the cheese.",
        "Add the drained pasta and a splash of the reserved water, and toss until the sauce turns glossy and clings to every piece instead of pooling.",
        "Finish with grated Parmesan added off the heat, loosening with more pasta water as needed.",
        "Refrigerate leftover pesto in a covered container within 2 hours and use within 3 to 4 days, or freeze it on day one.",
      ],
      doneWhen:
        "The pasta bites tender with a slight pleasant chew and no chalky core, and the sauce coats each piece with a light gloss. If it looks greasy or claggy, another splash of pasta water off the heat brings it back together.",
      oneMistake:
        "Draining every drop of pasta water. The starchy water is the glue that turns a paste into a sauce that clings, in pesto exactly as in butter and sage.",
      whereFrom:
        "Pesto belongs to Liguria, the same coastal region that gave us focaccia, where basil sauce is pounded cold and never cooked. The technique lesson travels everywhere in Italian cooking: cheese and delicate sauces meet the pasta off the heat, married with a spoonful of the cooking water.",
      teachingLines: [
        { step: 5, text: "When a dish tastes flat even though it is salty enough, it is usually asking for a squeeze of lemon or a teaspoon of vinegar added at the end, off the heat." },
      ],
    },
  ],

  "ONE POT": [
    {
      dish: "The Sunday chuck braise, and three dinners from one pot",
      minutes: 270,
      serves: 6,
      isBatch: true,
      ingredients: [
        "One 3 to 3.5 pound boneless chuck roast",
        "1 tablespoon kosher salt",
        "2 tablespoons neutral oil",
        "2 yellow onions",
        "4 carrots",
        "2 celery stalks",
        "3 garlic cloves",
        "2 tablespoons tomato paste",
        "1 cup dry red wine (or more stock)",
        "About 2 cups low sodium beef or chicken stock",
        "2 bay leaves",
        "A few thyme sprigs",
      ],
      method: [
        "Pat the roast very dry and salt it generously, the night before if you can. Split it into two chunks along the natural seam of fat so it cooks faster and seasons deeper.",
        "Heat the oil in a Dutch oven over medium high until it shimmers and a corner of the meat sizzles hard on contact, then brown the beef on all sides, 8 to 10 minutes, to a deep brown crust, not gray. Set aside.",
        "Soften the onions, carrots, and celery in the same pot until the onions turn golden at the edges, then stir in the tomato paste and garlic until the paste darkens from bright red to brick.",
        "Pour in the wine and scrape the pot bottom with a wooden spoon while it bubbles until the stuck brown bits release and the liquid turns glossy and dark, then simmer a few minutes until it no longer smells sharply of alcohol.",
        "Add stock so the liquid comes about halfway up the meat, never covering it, plus the bay and thyme. Bring to a bare simmer, cover, and move to a 275 to 300F oven for 3 to 4 hours; the surface should show only a lazy bubble every second or two.",
        "When a fork slides in like it is poking room temperature butter, rest the whole pot off the heat for an hour with the meat in its liquid. Serve a third tonight, sliced, with the pot vegetables and a ladle of the liquid.",
        "Portion the rest into two containers, 10 to 12 ounces of meat plus 0.5 to 1 cup of liquid each, meat always submerged. Refrigerate within 2 hours; next day the fat lifts off as a firm white cap and the liquid sets into a soft jelly, which is the sign of a braise done right.",
        "Use the fridge portions within 3 to 4 days, or freeze one on Sunday night if your week runs long.",
      ],
      doneWhen:
        "The Sunday roast reads roughly 195 to 210F and, more importantly, a fork slides in and out with almost no resistance and a chunk pulls apart with a gentle twist. If the fork meets a rubbery push-back, it needs another 30 to 45 minutes, not a shrug. Reheated portions come back to a real simmer, 165F, with steam rising.",
      oneMistake:
        "Pulling the roast when the thermometer says beef is \"done.\" Chuck is safe at 145F but horrible there; tough meat almost always means cook longer.",
      whereFrom:
        "Braising takes its name from the French braises, the hot coals once piled under and over a sealed pot, and boeuf bourguignon and daube are this dish's ancestors. American pot roast is the immigrant descendant that became Sunday dinner, and French cooks have always known the second secret here: a braise genuinely improves overnight.",
      followOns: [
        {
          label: "Dinner two, shredded beef ragu",
          body:
            "Pull one cold portion into strands, warm 1 tablespoon olive oil with 1 minced garlic clove for 30 seconds, add the jellied liquid and one 14 ounce can crushed tomatoes, simmer 10 minutes until a dragged spoon leaves a brief trail, stir in the beef for 5 gentle minutes until steaming and 165F, and toss with 6 ounces cooked pasta and a splash of pasta water. Finish with Parmesan.",
        },
        {
          label: "Dinner three, crispy beef tacos",
          body:
            "Shred the last portion, moisten with a few spoonfuls of liquid, and spread in a single layer in a hot oiled skillet. Leave it alone 2 to 3 minutes until the sound shifts from wet sizzle to a drier crackle and the underside is deep brown and crisp; flip once, heat fully to 165F, squeeze lime over, and pile into 6 warm corn tortillas with quick pickled red onion, cilantro, and 2 ounces crumbled cotija or feta.",
        },
      ],
      teachingLines: [
        { step: 1, text: "Salt your meat either 40 minutes ahead or the moment it hits the pan, because the awkward middle is the only wrong time." },
      ],
    },
    {
      dish: "Braised short ribs over creamy polenta",
      minutes: 25,
      serves: 2,
      ingredients: [
        "1/3 of the braised ribs from Sunday, on the bone",
        "1 cup of the strained braising liquid",
        "1 cup coarse polenta",
        "4 cups water",
        "1 teaspoon salt",
        "2 tablespoons butter",
        "2 oz parmesan, grated",
        "1/4 cup heavy cream",
      ],
      method: [
        "Warm the ribs and their liquid in a covered pot over low heat, about 15 minutes.",
        "In a second pot, bring the water and salt to a boil. Whisk in the polenta in a slow stream.",
        "Drop the heat to low and stir every couple minutes for 20 minutes.",
        "Whisk in the butter, parmesan, and cream at the end.",
        "Spoon the polenta into bowls, top with the ribs and a ladle of the sauce.",
      ],
      doneWhen:
        "Polenta is thick enough to hold the spoon standing for a beat, ribs are steaming through and pull off the bone.",
    },
    {
      dish: "Sheet-pan chicken thighs with roasted broccoli",
      minutes: 35,
      serves: 2,
      ingredients: [
        "4 bone-in skin-on chicken thighs, about 1.5 lb",
        "2 heads broccoli, cut into large florets",
        "3 tablespoons olive oil",
        "3 garlic cloves, smashed",
        "1 teaspoon dried oregano",
        "Salt and pepper",
        "Lemon wedges to finish",
      ],
      method: [
        "Heat the oven to 425 F.",
        "Toss the broccoli with 1 tablespoon oil, the garlic, and a good pinch of salt on a sheet pan.",
        "Pat the chicken dry, rub with the remaining oil, oregano, salt, and pepper. Place skin-up beside the broccoli.",
        "Roast 28 to 32 minutes, undisturbed. The broccoli will char at the tips.",
        "Serve with lemon wedges to squeeze at the table.",
      ],
      doneWhen:
        "Chicken is 165 F at the bone, juices clear, broccoli tips are dark and crisp.",
    },
    {
      dish: "Short-rib ragu over pappardelle",
      minutes: 30,
      serves: 2,
      ingredients: [
        "1/3 of the braised ribs, shredded off the bone",
        "1.5 cups of the braising liquid",
        "8 oz pappardelle",
        "2 tablespoons butter",
        "1 oz parmesan, grated, plus more to serve",
        "Small handful parsley, chopped",
      ],
      method: [
        "Bring a large pot of salted water to a hard boil.",
        "Warm the shredded ribs in the braising liquid over medium in a wide skillet.",
        "Cook the pappardelle 1 minute short of the package time. Reserve 1/2 cup pasta water.",
        "Drain the pasta into the ragu, add the butter and parmesan, and toss with tongs until the sauce coats every strand. Loosen with pasta water as needed.",
        "Finish with parsley and more parmesan.",
      ],
      doneWhen:
        "Sauce clings to the pasta, the plate looks glossy not soupy. If it pools, keep tossing over the heat.",
    },
    {
      dish: "Grain bowls with roasted vegetables and a spoon of the braise",
      minutes: 35,
      serves: 2,
      ingredients: [
        "1 cup farro",
        "1 zucchini, diced",
        "1/2 red onion, wedged",
        "1 cup cherry tomatoes",
        "2 tablespoons olive oil",
        "Salt and pepper",
        "1/2 cup of the shredded braise plus a spoon of the liquid",
        "Handful arugula or spinach",
      ],
      method: [
        "Heat the oven to 425 F.",
        "Simmer the farro in salted water for 25 minutes until tender with a bite. Drain.",
        "Toss the vegetables with oil, salt, and pepper on a sheet pan. Roast 20 minutes tossing once.",
        "Build bowls: farro on the bottom, vegetables and greens next, a spoon of the warmed braise on top.",
      ],
      doneWhen:
        "Farro chews with a slight resistance, vegetables have color at the edges, braise is steaming.",
    },
    {
      dish: "French dip sandwiches on soft rolls with the braising liquid",
      minutes: 20,
      serves: 2,
      ingredients: [
        "Remaining shredded ribs, about 1 cup",
        "1.5 cups of the braising liquid, warmed for dipping",
        "2 soft sub rolls",
        "2 tablespoons butter, soft",
        "1 tablespoon whole grain mustard",
      ],
      method: [
        "Heat the oven to 400 F. Split the rolls, butter the insides, and toast on a sheet pan for 5 minutes.",
        "Warm the meat in a small pot with a couple spoons of the liquid.",
        "Spread mustard on the top halves, pile in the meat, close the sandwiches.",
        "Pour the remaining warm liquid into small bowls for dipping.",
      ],
      doneWhen:
        "Rolls are golden at the edges, meat is hot through, dipping liquid is bright and beefy.",
    },
  ],

  BOOKENDS: [
    {
      dish: "Tuna and white bean salad with red onion and lemon",
      minutes: 10,
      serves: 2,
      ingredients: [
        "1 can tuna in olive oil, 5 oz, drained lightly",
        "1 can white beans, 15 oz, rinsed",
        "1/4 red onion, sliced thin, soaked in cold water 5 minutes",
        "Juice of 1 lemon",
        "3 tablespoons olive oil",
        "Handful parsley, chopped",
        "Salt and pepper",
      ],
      method: [
        "Drain the onion and pat dry.",
        "Combine the beans, tuna in chunks, onion, and parsley in a bowl.",
        "Dress with lemon and oil, fold gently so the tuna keeps its shape.",
        "Taste, season, let it sit 5 minutes before eating.",
      ],
      doneWhen:
        "Beans have taken on the lemon, onion is mellowed but still crisp, no dry spots in the bowl.",
    },
    {
      dish: "Chicken tinga tacos from a rotisserie bird",
      minutes: 15,
      serves: 2,
      ingredients: [
        "Half a rotisserie chicken, meat pulled, about 2 cups",
        "4 tomatillos, husked and quartered, or 1 cup canned tomato",
        "1 chipotle in adobo plus 1 teaspoon of the sauce",
        "1 shallot, sliced",
        "1 garlic clove",
        "1 tablespoon olive oil",
        "6 corn tortillas",
        "Crumbled cheese or crema, cilantro to finish",
      ],
      method: [
        "Blend the tomatillos, chipotle, shallot, and garlic to a rough sauce.",
        "Heat the oil in a skillet, pour in the sauce, cook 4 minutes until it darkens.",
        "Fold in the pulled chicken to warm through.",
        "Char the tortillas 20 seconds a side over the gas or in a dry pan.",
        "Fill, top with cheese and cilantro.",
      ],
      doneWhen:
        "Chicken is glossy in the sauce, tortillas are pliable with brown spots, no dry meat in the pan.",
    },
    {
      dish: "One-pot chorizo and chickpea stew with kale",
      minutes: 25,
      serves: 2,
      ingredients: [
        "1/2 lb Spanish chorizo, sliced into coins",
        "1 can chickpeas, 15 oz, drained",
        "1 bunch kale, stems out, leaves torn",
        "2 shallots, sliced",
        "3 garlic cloves, sliced",
        "2 tablespoons olive oil",
        "1 cup chicken stock or water",
        "Salt and pepper",
      ],
      method: [
        "Warm the oil in a deep pot. Brown the chorizo 3 minutes to render the fat.",
        "Add the shallots and garlic, cook 3 minutes until soft.",
        "Add the chickpeas and stock, simmer 5 minutes.",
        "Fold in the kale a handful at a time and cook until it collapses, about 5 more minutes.",
        "Taste for salt. The chorizo may bring enough on its own.",
      ],
      doneWhen:
        "Kale is tender, chorizo has stained the broth deep red, chickpeas are hot through.",
    },
    {
      dish: "Sheet-pan soy-glazed salmon with roast greens",
      minutes: 20,
      serves: 2,
      ingredients: [
        "2 salmon fillets, 6 oz each",
        "2 tablespoons soy sauce",
        "1 tablespoon honey",
        "1 teaspoon rice vinegar",
        "1 head radicchio or 4 cups torn kale",
        "1 tablespoon olive oil",
        "Salt and pepper",
      ],
      method: [
        "Heat the oven to 425 F.",
        "Whisk the soy, honey, and vinegar.",
        "Toss the greens with the oil, salt, and pepper on a sheet pan, push to one side.",
        "Lay the salmon on the pan, brush the glaze on generously.",
        "Roast 10 to 12 minutes, brushing once more halfway.",
      ],
      doneWhen:
        "Salmon flakes with a fork and reads 125 to 130 F, greens are wilted and darkened at the edges.",
    },
    {
      dish: "The date-night Friday: slow roasted duck legs, with the wine line",
      minutes: 150,
      serves: 2,
      ingredients: [
        "2 whole duck legs, about 12 ounces to 1 pound total",
        "About 1 teaspoon kosher salt",
        "1 to 2 tablespoons duck fat or neutral oil",
        "Optional smashed garlic cloves and 2 thyme sprigs",
        "1 pound small potatoes",
        "One head of soft lettuce or a bunch of greens",
        "Vinaigrette: 1 tablespoon Dijon, 1 tablespoon vinegar or lemon juice, 3 tablespoons olive oil",
        "One 750ml bottle of Cotes du Rhone",
      ],
      method: [
        "Pat the legs very dry, prick the skin all over without piercing the meat, salt generously, and let them sit at room temperature 30 to 60 minutes.",
        "Set them skin side up in a small baking dish where they fit snugly, with the fat or oil in the bottom, and put the dish in a 300F oven, no preheat needed. Walk away for 90 minutes to 2 hours while the legs slowly poach in their own fat.",
        "Use the calm to set the table, dress the salad, chill the wine 15 minutes in the fridge (it should feel cool like a cellar wall, not cold like a soda), and clean the counters.",
        "When the fat in the dish is clear and bubbling gently, raise the oven to 375F for a final 15 minutes to crisp the skin. Stagger in the potatoes during the finishing window: they take 30 to 40 minutes and are done when a knife slides through and the cut faces are deep golden and crackly.",
        "Wilt the greens in under 3 minutes, until they slump and turn glossy dark, or just dress the salad.",
        "Rest the duck 10 minutes, warm the plates in the turned-off oven, and pour. Dessert stays store-bought; the win is one impressive centerpiece.",
      ],
      doneWhen:
        "The duck is far past the 165F poultry minimum, deliberately up around 190F where the connective tissue melts. You barely need the thermometer: the meat wiggles loosely on the bone, a fork twists meat off with no resistance, the fat looks clear, and the finished skin is deep golden and gives a faint crackle when tapped with a spoon.",
      variant: {
        label: "Prefer steak?",
        body:
          "One shared bone-in ribeye or strip, 1.5 inches thick and 1.25 to 1.5 pounds, patted dry and salted 45 minutes ahead. Sear in wisps-of-smoke-hot oil, flipping every 30 seconds; after 4 minutes add 3 tablespoons butter, thyme, and shallot, and spoon the foaming butter over. Pull at 120 to 125F for medium rare (USDA's official whole-cut number is 145F with a rest, which lands at medium) and rest 5 to 10 minutes. Steak punishes a two minute timing error; duck forgives a 30 minute nap, so if confidence is low, duck is the safer showoff.",
      },
      aside: {
        label: "The wine line",
        body:
          "Cotes du Rhone is a place, not a grape: the everyday red of France's southern Rhone, Grenache-led, all ripe cherry and a little black pepper, with soft tannin that flatters rich meat. The 2026 sweet spot is 15 to 25 dollars; under about 12 you are gambling, above 30 you are buying a fancier name, not a better Friday. E. Guigal and Famille Perrin are reliable, and a Cotes du Rhone Blanc or Viognier is the white that will not vanish next to duck fat.",
      },
      oneMistake:
        "Rushing with high heat. Duck legs cooked fast like a chicken breast turn chewy; time, not temperature, is what makes them tender. And do not throw out the strained duck fat; it keeps for months in the fridge and makes the best roast potatoes of your life.",
      whereFrom:
        "This is the home version of confit, the old farmhouse technique from Gascony where duck was salted and slow cooked in its own fat to last the winter, which is exactly why it is nearly impossible to overcook. The whole plate is a French bistro menu translated home: one rich centerpiece, potatoes, something sharp and green, one honest bottle.",
      teachingLines: [
        { step: 6, text: "Rest meat about a third of its cooking time, uncovered or loosely draped, so the juices settle into your slices instead of pooling on the board." },
      ],
    },
  ],

  "CHEF MODE": [
    {
      dish: "Handmade tagliatelle with butter, parmesan and sage",
      minutes: 120,
      serves: 2,
      ingredients: [
        "Dough: 200g flour (about 1 2/3 cups all-purpose or 00)",
        "2 large eggs",
        "About 50g extra flour for dusting",
        "To cook: 4 liters water",
        "1 tablespoon table salt",
        "Sauce: 60g butter (4 tablespoons)",
        "8 fresh sage leaves",
        "40g finely grated Parmigiano Reggiano (about 1/2 cup)",
        "60 to 120ml reserved pasta water",
        "Black pepper",
      ],
      method: [
        "Pile the flour on the counter, make a wide crater, crack in the eggs, beat them gently with a fork, and pull flour in from the walls a little at a time. Stop when the dough holds together but still feels slightly tacky; you may not use all the flour, and that is fine.",
        "Knead about 10 minutes: push away with the heel of your hand, fold, quarter turn, repeat. You cannot overwork it, so knead with confidence. It is ready when the surface is smooth and matte like playdough, a fingertip dent springs back slowly, and a pressed thumb comes out clean.",
        "Wrap tightly and rest at room temperature at least 30 minutes, up to 2 hours (fridge after that). If the dough keeps snapping back under the pin later, it just needs 15 more minutes wrapped.",
        "Divide into 3 pieces and roll one at a time with a heavy pin, center outward, lifting the sheet often. Thin enough means you can clearly see the outline of your fingers through it.",
        "Flour the sheet well, roll it into a loose flat cylinder, slice crosswise into ribbons about 6 to 7mm wide, then shake them open and dust the nests.",
        "Boil the water at a full rolling boil, salt it until it tastes like seawater, drop in the ribbons, and stir immediately. Start tasting at 60 seconds; fresh pasta takes 1 to 3 minutes. Scoop out a cup of cooking water before draining.",
        "Meanwhile melt the butter over medium heat; when the foam starts to settle, add the sage leaves for about a minute until fragrant and just crisp, and take the butter to honey-gold specks and a nutty, toasted hazelnut smell, no further.",
        "Off the heat, add a splash of pasta water and swirl until it bubbles creamy, toss in the pasta, then add the Parmesan in two additions off the heat, loosening with more pasta water until every ribbon has a light gloss.",
      ],
      doneWhen:
        "A bitten strand is tender with a slight pleasant chew and no chalky white core or raw flour taste; floating means almost there, not done. The sauce looks glossy and lightly creamy and clings to the ribbons; if it looks greasy and separated, a splash of pasta water off the heat brings it back. Black specks and an acrid smell in the butter mean it burned, and starting over beats pushing through.",
      oneMistake:
        "Dumping in all the flour at once and forcing the dough to take it, which makes a dry dough that cracks under the pin. Add flour gradually, stop early, and fix a dry dough with damp hands, never with water or oil.",
      whereFrom:
        "Tagliatelle belongs to Emilia-Romagna, the region around Bologna where hand-rolled egg pasta is such a point of pride that the chamber of commerce keeps a solid gold replica fixing the correct cooked width at 8mm. Butter and sage is one of northern Italy's oldest sauces, used precisely because it seasons delicate egg pasta without covering it.",
      teachingLines: [
        { step: 1, text: "Read the whole recipe once before you turn anything on, so no marinade or resting time ambushes you at six in the evening." },
      ],
    },
    {
      dish: "Birria with quesabirria tacos and consomme",
      minutes: 240,
      serves: 2,
      ingredients: [
        "1.5 to 2 pounds boneless chuck roast, in 3 to 4 inch chunks",
        "4 dried guajillo chiles",
        "2 dried ancho chiles",
        "1 dried morita or chipotle chile, or 1 to 2 teaspoons canned chipotle in adobo",
        "2 Roma tomatoes",
        "Half a white onion for the sauce, plus another half finely chopped for the tacos",
        "4 garlic cloves",
        "1 tablespoon white or apple cider vinegar",
        "1 teaspoon dried oregano",
        "1/2 teaspoon cumin",
        "1/4 teaspoon cinnamon",
        "2 bay leaves",
        "About 3 cups water or beef stock",
        "Salt",
        "6 corn tortillas",
        "1.5 cups shredded Oaxaca cheese or low moisture mozzarella",
        "A handful of cilantro",
        "1 lime",
      ],
      method: [
        "Stem, tear open, and seed the chiles; the seeds and pale veins add bitterness, not flavor. Toast them a bare 15 to 30 seconds per side until they smell like raisins and warm tobacco, or skip toasting entirely and just simmer them, which is the safe beginner route.",
        "Soften the chiles in hot water 10 to 20 minutes until floppy like wet leather, then blend a full 2 to 3 minutes with the tomatoes, onion, garlic, vinegar, and spices until it pours like a thin milkshake. Strain through a fine mesh strainer; straining is what separates silky from gritty.",
        "Salt the beef and sear it on all sides in a Dutch oven until deeply crusted, then pour over the strained adobo and enough liquid to mostly cover.",
        "Cover and braise at a bare simmer, stovetop or in a 300F oven, 3 to 3.5 hours, lazy occasional bubbles only.",
        "Shred the meat with two forks and return it to the broth. Skim the pooled red-orange fat off the consomme into a bowl; that chile-stained fat is liquid gold for the tacos. Salt the broth by tasting; it needs more than you expect.",
        "Dip one side of each tortilla in the fat and lay it fat side down in a medium-hot skillet; you should hear an immediate gentle sizzle. Scatter cheese over the whole tortilla, pile birria on one half.",
        "When the underside shows deep reddish brown spots and releases easily, 2 to 3 minutes, fold and press gently, then cook 1 to 2 minutes per side until crisp and stained red. Work in batches of 2 to 3.",
        "Serve 3 tacos each with a small cup of consomme topped with onion, cilantro, and lime. Refrigerate leftovers together in a shallow container within 2 hours, use within 3 to 4 days, and reheat to a real simmer, 165F.",
      ],
      doneWhen:
        "A fork pushed into the largest chunk and twisted meets no resistance, the fibers pull into long strands, and the chunk starts to collapse under its own weight; that texture arrives around 200 to 210F internal, far past any safety line. Rubbery bounce means 30 more minutes. The consomme is brick red, glossy, and lightly coats a spoon. Taco tortillas are ready to flip when crisp and lacy at the edges, and the crispy cheese leaks are a feature, not a mistake.",
      oneMistake:
        "Boiling instead of simmering. A hard boil makes chuck tight and stringy before the collagen has melted; keep the surface at a lazy bubble and give it the full 3 hours.",
      whereFrom:
        "Birria began in Jalisco, Mexico as a pit-cooked way to make tough goat delicious, and the soupy consomme style most Americans know traces to Tijuana, where taquero Guadalupe Zarate added extra liquid to beef birria around 1950. Quesabirria, the cheese-filled griddled taco with broth for dipping, is a young cross-border dish, which is freeing: there is no orthodoxy to get wrong.",
      teachingLines: [
        { step: 1, text: "Measure and chop everything before the heat goes on, because garlic burns in the 45 seconds it takes to mince the next thing." },
      ],
    },
    {
      dish: "Rosemary focaccia",
      minutes: 45,
      serves: 4,
      isBatch: true,
      ingredients: [
        "300g (about 2 1/3 cups) all-purpose flour",
        "270g (a scant 1 1/4 cups) lukewarm water",
        "1 1/4 teaspoons active dry yeast",
        "1 teaspoon honey",
        "2 teaspoons Diamond Crystal kosher salt, or 1 teaspoon fine salt",
        "About 4 tablespoons olive oil total",
        "A small pat of butter for the pan",
        "Leaves from 2 rosemary sprigs",
        "A pinch of flaky salt",
      ],
      method: [
        "Stir the yeast and honey into water that feels like warm bath water on your wrist, 105 to 115F, never hot. Wait about 5 minutes until it looks foamy like the head on a beer; no foam means dead yeast, so start over.",
        "Stir in the flour and salt until no dry flour remains. The dough will look shaggy, sticky, and too wet to knead. That is correct; do not add more flour.",
        "Drizzle a spoonful of oil over, turn to coat, cover, and refrigerate 8 to 24 hours, until doubled with a bubble-covered surface. Same-day fallback: 3 to 4 hours on the counter instead.",
        "Smear a 9 by 13 inch metal pan with the butter, then 2 tablespoons of oil. Pour in the dough, tuck the edges under into a rough ball, and let it rise uncovered until an oiled fingertip poke fills back in slowly, leaving a small dimple. From the fridge this takes 1.5 to 4.5 hours; do not rush it.",
        "Oil your fingers and dimple hard, pressing straight down to the pan floor all over, like aggressively playing the piano. Big bubbles rising are a good sign.",
        "Drizzle 1 to 2 tablespoons of oil into the dimples, scatter the rosemary and flaky salt, and bake at 450F on a middle rack, 20 to 30 minutes.",
        "Store leftovers in a bag at room temperature; the fridge stales focaccia fast.",
      ],
      doneWhen:
        "The top is puffed and deep golden brown all over, not pale blond, the edges have pulled slightly from the pan and are audibly sizzling in the oil, and a lifted corner shows a golden, crisp underside, not soft and white. If the top wins the race, a few minutes on the lowest rack fixes the bottom.",
      oneMistake:
        "Panicking at the wet dough and adding flour. High hydration, around 90 percent here, is exactly what makes the airy holes.",
      whereFrom:
        "Focaccia comes from Liguria, around Genoa, where fugassa has meant this bread since at least the 13th century, the name tracing to the Latin word for hearth. In Genoa it is everyday food from breakfast onward, and the local secret worth knowing is the salamoia: bakers there pour a salt brine right into the dimples, which is Samin Nosrat's version and a lovely upgrade once this one feels easy.",
    },
    {
      dish: "Charcuterie plate with the focaccia",
      minutes: 15,
      serves: 2,
      ingredients: [
        "Half the rosemary focaccia above, cut into wedges or split for open sandwiching",
        "A couple of cheeses and one or two cured meats from the deli counter (quantities pending research)",
        "Something sharp and acidic, such as cornichons, olives, or a spoonful of the quick pickled onion from taco night",
        "Good olive oil for dipping",
        "The remaining Cotes du Rhone if Friday left any",
      ],
      method: [
        "Take the cheeses and meats out of the fridge about 30 minutes ahead so they lose their chill; cold mutes flavor the way it mutes wine.",
        "Warm or refresh the focaccia briefly in the oven if it is a day old; it was stored at room temperature in a bag, which is why it is still good.",
        "Arrange everything on one board with the focaccia wedges as the anchor and the pickled, briny things scattered between the rich ones. The acid is doing real work against the fat, not decorating.",
        "Pour a little olive oil into a dish for dipping, and serve.",
        "When you are done grazing, get the perishables back into the fridge; the 2 hour room-temperature limit from USDA applies to a board just as it does to a pot.",
      ],
      doneWhen:
        "There is no cooking, so the cue is the clock: everything perishable has been out less than 2 hours, and 1 hour if the room is above 90F. The plate is right when every rich bite has a sharp neighbor within reach.",
      oneMistake:
        "Letting the board sit out all evening. Graze, then refrigerate; food left out past 2 hours does not reliably look or smell different, which is exactly why the clock, not your nose, is the rule.",
      whereFrom:
        "In Genoa focaccia is all-day food sold by the slab and eaten with whatever is around, so a board built on focaccia is simply eating the way its home region does. The register is bistro and aperitivo rather than dinner party: generous, unfussy, and built from things you bought rather than cooked.",
    },
  ],
};

/**
 * Meal-tagged ingredient data per menu tag. Each ingredient carries the list
 * of dish short-names that use it, so BY AISLE and BY MEAL views project the
 * same data. Dish short-names below match the dish string in KITCHEN_RECIPES
 * up to a keyword, so the resolver can index by full dish name at render time.
 */

export const KITCHEN_INGREDIENTS: Record<string, IngredientGroup[]> = {
  AUTOPILOT: [
    {
      heading: "PRODUCE",
      items: [
        { text: "1 lb small Yukon Gold potatoes", meals: ["Sheet-pan chicken thighs with lemon and potatoes"] },
        { text: "3 lemons", meals: ["Sheet-pan chicken thighs with lemon and potatoes", "Chicken salad wraps from leftover thighs", "One-pan sausage, white beans and greens"] },
        { text: "2 Persian cucumbers", meals: ["Miso salmon with rice and cucumber"] },
        { text: "1 celery stalk", meals: ["Chicken salad wraps from leftover thighs"] },
        { text: "Half a bunch of kale, about 1/2 lb", meals: ["One-pan sausage, white beans and greens"] },
        { text: "Handful of lettuce", meals: ["Chicken salad wraps from leftover thighs"] },
      ],
    },
    {
      heading: "MEAT AND FISH",
      items: [
        { text: "6 bone-in, skin-on chicken thighs, about 2.25 lb (4 for dinner + 2 extra for leftovers)", meals: ["Sheet-pan chicken thighs with lemon and potatoes", "Chicken salad wraps from leftover thighs"] },
        { text: "2 skin-on salmon fillets, 5 to 6 oz each", meals: ["Miso salmon with rice and cucumber"] },
        { text: "3 to 4 links Italian sausage, about 3/4 lb", meals: ["One-pan sausage, white beans and greens"] },
      ],
    },
    {
      heading: "DAIRY",
      items: [
        { text: "Parmesan, small block", meals: ["Big-batch pesto pasta", "One-pan sausage, white beans and greens"] },
        { text: "Mayonnaise, small jar", meals: ["Chicken salad wraps from leftover thighs"] },
      ],
    },
    {
      heading: "DRY GOODS",
      items: [
        { text: "6 oz dried pasta, rigatoni or pappardelle", meals: ["Big-batch pesto pasta"] },
        { text: "1 jar basil pesto", meals: ["Big-batch pesto pasta"] },
        { text: "150 g Japanese short-grain rice", meals: ["Miso salmon with rice and cucumber"] },
        { text: "1 can cannellini beans, 15 oz", meals: ["One-pan sausage, white beans and greens"] },
        { text: "1/2 cup chicken broth", meals: ["One-pan sausage, white beans and greens"] },
        { text: "White miso paste, small tub", meals: ["Miso salmon with rice and cucumber"] },
        { text: "Mirin, small bottle", meals: ["Miso salmon with rice and cucumber"] },
        { text: "Sake, dry sherry, or skip", meals: ["Miso salmon with rice and cucumber"] },
        { text: "Unseasoned rice vinegar", meals: ["Miso salmon with rice and cucumber"] },
        { text: "Toasted sesame seeds", meals: ["Miso salmon with rice and cucumber"] },
        { text: "Dried wakame, optional", meals: ["Miso salmon with rice and cucumber"] },
        { text: "Dijon mustard, if you are out", meals: ["Chicken salad wraps from leftover thighs"] },
        { text: "2 large flour tortillas, or 4 lettuce cups", meals: ["Chicken salad wraps from leftover thighs"] },
      ],
    },
  ],

  "ONE POT": [
    {
      heading: "PRODUCE",
      items: [
        { text: "2 yellow onions", meals: ["Red wine short-rib braise"] },
        { text: "6 carrots", meals: ["Red wine short-rib braise"] },
        { text: "1 bunch celery", meals: ["Red wine short-rib braise"] },
        { text: "2 heads broccoli", meals: ["Sheet-pan chicken thighs with roasted broccoli"] },
        { text: "1 red onion", meals: ["Grain bowls with roasted vegetables and a spoon of the braise"] },
        { text: "1 zucchini", meals: ["Grain bowls with roasted vegetables and a spoon of the braise"] },
        { text: "1 cup cherry tomatoes", meals: ["Grain bowls with roasted vegetables and a spoon of the braise"] },
        { text: "1 head garlic", meals: ["Red wine short-rib braise", "Sheet-pan chicken thighs with roasted broccoli"] },
        { text: "1 bunch parsley", meals: ["Short-rib ragu over pappardelle"] },
        { text: "Small bunch fresh thyme", meals: ["Red wine short-rib braise"] },
        { text: "1 lemon", meals: ["Sheet-pan chicken thighs with roasted broccoli"] },
        { text: "Handful arugula or spinach", meals: ["Grain bowls with roasted vegetables and a spoon of the braise"] },
      ],
    },
    {
      heading: "MEAT AND FISH",
      items: [
        { text: "3 lb bone-in beef short ribs", meals: ["Red wine short-rib braise", "Braised short ribs over creamy polenta", "Short-rib ragu over pappardelle", "Grain bowls with roasted vegetables and a spoon of the braise", "French dip sandwiches on soft rolls with the braising liquid"] },
        { text: "2 lb bone-in chicken thighs", meals: ["Sheet-pan chicken thighs with roasted broccoli"] },
      ],
    },
    {
      heading: "DAIRY",
      items: [
        { text: "1/2 cup heavy cream", meals: ["Braised short ribs over creamy polenta"] },
        { text: "4 oz parmesan, block", meals: ["Braised short ribs over creamy polenta", "Short-rib ragu over pappardelle"] },
        { text: "1 stick unsalted butter", meals: ["Braised short ribs over creamy polenta", "Short-rib ragu over pappardelle", "French dip sandwiches on soft rolls with the braising liquid"] },
      ],
    },
    {
      heading: "DRY GOODS",
      items: [
        { text: "1 bottle dry red wine, 750 ml", meals: ["Red wine short-rib braise"] },
        { text: "1 quart beef stock", meals: ["Red wine short-rib braise"] },
        { text: "1 lb polenta, coarse", meals: ["Braised short ribs over creamy polenta"] },
        { text: "8 oz pappardelle", meals: ["Short-rib ragu over pappardelle"] },
        { text: "1 cup farro", meals: ["Grain bowls with roasted vegetables and a spoon of the braise"] },
        { text: "2 soft sub rolls", meals: ["French dip sandwiches on soft rolls with the braising liquid"] },
        { text: "Whole grain mustard", meals: ["French dip sandwiches on soft rolls with the braising liquid"] },
        { text: "3 bay leaves", meals: ["Red wine short-rib braise"] },
        { text: "Dried oregano", meals: ["Sheet-pan chicken thighs with roasted broccoli"] },
      ],
    },
  ],

  BOOKENDS: [
    {
      heading: "PRODUCE",
      items: [
        { text: "1 red onion", meals: ["Tuna and white bean salad with red onion and lemon"] },
        { text: "1 head radicchio", meals: ["Slow-roasted duck legs with wilted radicchio", "Sheet-pan soy-glazed salmon with roast greens"] },
        { text: "4 tomatillos", meals: ["Chicken tinga tacos from a rotisserie bird"] },
        { text: "1 bunch cilantro", meals: ["Chicken tinga tacos from a rotisserie bird"] },
        { text: "1 bunch kale", meals: ["One-pot chorizo and chickpea stew with kale"] },
        { text: "3 shallots", meals: ["Chicken tinga tacos from a rotisserie bird", "One-pot chorizo and chickpea stew with kale"] },
        { text: "1 head garlic", meals: ["Chicken tinga tacos from a rotisserie bird", "One-pot chorizo and chickpea stew with kale"] },
        { text: "2 lemons", meals: ["Tuna and white bean salad with red onion and lemon"] },
        { text: "1 bunch parsley", meals: ["Tuna and white bean salad with red onion and lemon"] },
        { text: "2 sprigs thyme", meals: ["Slow-roasted duck legs with wilted radicchio"] },
      ],
    },
    {
      heading: "MEAT AND FISH",
      items: [
        { text: "2 duck legs", meals: ["Slow-roasted duck legs with wilted radicchio"] },
        { text: "1 rotisserie chicken", meals: ["Chicken tinga tacos from a rotisserie bird"] },
        { text: "2 salmon fillets, 6 oz each", meals: ["Sheet-pan soy-glazed salmon with roast greens"] },
        { text: "1/2 lb Spanish chorizo", meals: ["One-pot chorizo and chickpea stew with kale"] },
      ],
    },
    {
      heading: "DAIRY",
      items: [
        { text: "Crumbled cheese or crema, small tub", meals: ["Chicken tinga tacos from a rotisserie bird"] },
      ],
    },
    {
      heading: "DRY GOODS",
      items: [
        { text: "1 can tuna in olive oil, 5 oz", meals: ["Tuna and white bean salad with red onion and lemon"] },
        { text: "1 can white beans, 15 oz", meals: ["Tuna and white bean salad with red onion and lemon"] },
        { text: "1 can chickpeas, 15 oz", meals: ["One-pot chorizo and chickpea stew with kale"] },
        { text: "1 pack corn tortillas, 12 count", meals: ["Chicken tinga tacos from a rotisserie bird"] },
        { text: "1 chipotle in adobo, small can", meals: ["Chicken tinga tacos from a rotisserie bird"] },
        { text: "Soy sauce, if you are out", meals: ["Sheet-pan soy-glazed salmon with roast greens"] },
        { text: "Honey, small jar", meals: ["Sheet-pan soy-glazed salmon with roast greens"] },
        { text: "1 bottle Cotes du Rhone", meals: ["Slow-roasted duck legs with wilted radicchio"] },
      ],
    },
  ],

  "CHEF MODE": [
    {
      heading: "PRODUCE",
      items: [
        { text: "1 white onion", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "2 Roma tomatoes", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "1 bunch cilantro", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "2 limes", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "1 head garlic", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "1 small bunch rosemary", meals: ["Rosemary focaccia"] },
        { text: "1 small bunch sage", meals: ["Handmade tagliatelle with butter, parmesan and sage"] },
      ],
    },
    {
      heading: "MEAT AND FISH",
      items: [
        { text: "1.5 to 2 lb boneless chuck roast", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "A couple of cured meats such as salumi or prosciutto (quantities pending research)", meals: ["Charcuterie plate with the focaccia"] },
      ],
    },
    {
      heading: "DAIRY",
      items: [
        { text: "2 large eggs, room temp", meals: ["Handmade tagliatelle with butter, parmesan and sage"] },
        { text: "1 stick unsalted butter", meals: ["Handmade tagliatelle with butter, parmesan and sage", "Rosemary focaccia"] },
        { text: "4 oz Parmigiano Reggiano, block", meals: ["Handmade tagliatelle with butter, parmesan and sage"] },
        { text: "1.5 cups shredded Oaxaca or low-moisture mozzarella", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "A couple of cheeses from the deli counter (quantities pending research)", meals: ["Charcuterie plate with the focaccia"] },
      ],
    },
    {
      heading: "DRY GOODS",
      items: [
        { text: "300 g all-purpose flour", meals: ["Rosemary focaccia"] },
        { text: "200 g 00 flour or all-purpose", meals: ["Handmade tagliatelle with butter, parmesan and sage"] },
        { text: "Active dry yeast, small packet", meals: ["Rosemary focaccia"] },
        { text: "Honey, small jar", meals: ["Rosemary focaccia"] },
        { text: "4 dried guajillo chiles", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "2 dried ancho chiles", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "1 dried morita or chipotle chile, or canned chipotle in adobo", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "Dried oregano", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "Ground cumin", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "Ground cinnamon", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "2 bay leaves", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "White or apple cider vinegar", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "1 pack corn tortillas, 12 count", meals: ["Birria with quesabirria tacos and consomme"] },
        { text: "Flaky sea salt", meals: ["Rosemary focaccia"] },
        { text: "Cornichons or briny olives", meals: ["Charcuterie plate with the focaccia"] },
        { text: "Extra-virgin olive oil for dipping", meals: ["Charcuterie plate with the focaccia", "Rosemary focaccia"] },
        { text: "Kosher salt, if you are out", meals: ["Rosemary focaccia", "Handmade tagliatelle with butter, parmesan and sage"] },
      ],
    },
  ],
};

export const KITCHEN_TWELVE_STAPLES = [
  "Extra-virgin olive oil, 500 ml",
  "Kosher salt, 1 lb box",
  "Black peppercorns, small",
  "Soy sauce, 500 ml",
  "Rice vinegar",
  "Dijon mustard",
  "Canned whole tomatoes, two 28 oz",
  "Dried pasta, one long and one short",
  "White rice, 2 lb",
  "Canned beans, three: chickpea, black, cannellini",
  "Yellow onions, three",
  "One head of garlic",
];

export const KITCHEN_ORDERED_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
export type KitchenDay = (typeof KITCHEN_ORDERED_DAYS)[number];

/** Short label for a dish, used in ingredient meal-tag chips. */
export function shortMealLabel(dish: string): string {
  const first = dish.split(/[:,]/)[0].trim();
  const words = first.split(/\s+/).slice(0, 3).join(" ");
  return words;
}