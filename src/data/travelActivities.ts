/**
 * Things to do, per city.
 *
 * Nadia's own notes for the three curated cities. Cities she has no notes
 * for get shapes, not invented venue names: a made-up restaurant is worse
 * than an honest category. Nothing here claims hours, prices, or
 * availability. The plan renders the "not checked" line beside every list.
 *
 * In sim and live mode the same shape comes back from Haiku through
 * `travel-activities.functions.ts`; this file is the off-mode source and
 * the fallback whenever a generation fails.
 */

export type Activity = {
  name: string;
  /** Neighbourhood or district, uppercased in the UI. */
  area: string;
  /** One line, Nadia's voice: why this and not the obvious alternative. */
  why: string;
  /** Short mono tag: FREE, BOOK AHEAD, MORNING, EVENING, RAINY DAY, WITH KIDS. */
  tag: string;
  /** Hobby ids for profile matching: food, wine, music, museums, photo, hike. */
  tags?: string[];
  /** Which style chips this suits: "Food first" | "Nature" | "Museums" | "Nightlife" | "With kids". */
  styles?: string[];
};

const TOKYO: Activity[] = [
  {
    name: "Senso-ji before eight in the morning",
    area: "Asakusa",
    why: "The same temple everyone photographs, minus the crowd that makes it unphotographable.",
    tag: "MORNING",
    tags: ["photo", "museums"],
    styles: ["Museums", "With kids"],
  },
  {
    name: "Kappabashi kitchen street",
    area: "Asakusa",
    why: "Six blocks of knife shops and restaurant supply. The one souvenir you will still use in ten years.",
    tag: "FREE TO WALK",
    tags: ["food"],
    styles: ["Food first"],
  },
  {
    name: "Tsukiji outer market, breakfast hours",
    area: "Tsukiji",
    why: "The inner market moved, the outer one stayed, and the tamagoyaki stands are the reason to come.",
    tag: "MORNING",
    tags: ["food"],
    styles: ["Food first", "With kids"],
  },
  {
    name: "A sento bath in the late afternoon",
    area: "Any neighbourhood",
    why: "Public baths are the cheapest good hour in this city and the fastest cure for a walking day.",
    tag: "CHEAP",
    tags: ["spa"],
    styles: [],
  },
  {
    name: "Shimokitazawa vintage racks, then a basement jazz bar",
    area: "Shimokitazawa",
    why: "Two hours of second-hand shops and a room below street level where nobody talks over the set.",
    tag: "EVENING",
    tags: ["music"],
    styles: ["Nightlife"],
  },
  {
    name: "The national museum, Ueno",
    area: "Ueno",
    why: "Skip the blockbuster wing and walk the swords and screens. It empties out after three.",
    tag: "RAINY DAY",
    tags: ["museums"],
    styles: ["Museums"],
  },
  {
    name: "Yanaka cemetery and the temple streets around it",
    area: "Yanaka",
    why: "Old Tokyo on foot, almost no tour groups, and the best coffee stop is on the way out.",
    tag: "FREE",
    tags: ["photo", "hike"],
    styles: ["Nature", "Museums"],
  },
  {
    name: "A depachika picnic in the park",
    area: "Shinjuku or Ginza",
    why: "Department store food halls at closing hour, then eat it outside. Best value dinner in Tokyo.",
    tag: "EVENING",
    tags: ["food"],
    styles: ["Food first", "With kids"],
  },
  {
    name: "Kamakura for the day",
    area: "One hour south",
    why: "Great Buddha, a hiking trail, and the sea in one train ride. Go on the day the weather turns good.",
    tag: "DAY TRIP",
    tags: ["hike", "photo"],
    styles: ["Nature", "With kids"],
  },
  {
    name: "teamLab, booked ahead",
    area: "Toyosu",
    why: "The one thing here that genuinely sells out. Worth it with kids, worth it without.",
    tag: "BOOK AHEAD",
    tags: ["photo", "museums"],
    styles: ["Museums", "With kids"],
  },
];

const LISBON: Activity[] = [
  {
    name: "Tram 28 at the far end of the line",
    area: "Campo de Ourique",
    why: "Board where it starts and you get a seat. Board downtown and you get somebody's elbow.",
    tag: "MORNING",
    tags: ["photo"],
    styles: ["With kids"],
  },
  {
    name: "The tile museum",
    area: "Beato",
    why: "Out of the centre, which is why it is quiet, and it explains every wall you have walked past.",
    tag: "RAINY DAY",
    tags: ["museums"],
    styles: ["Museums"],
  },
  {
    name: "Time out of the market, then the market",
    area: "Cais do Sodre",
    why: "Eat at the old half where the fishmongers still are, not only the food hall everyone photographs.",
    tag: "LUNCH",
    tags: ["food"],
    styles: ["Food first"],
  },
  {
    name: "A miradouro circuit at golden hour",
    area: "Graca and Alfama",
    why: "Four viewpoints, one downhill walk, and the light photographers move to this city for.",
    tag: "FREE",
    tags: ["photo"],
    styles: ["Nature"],
  },
  {
    name: "Cellar fado, after eleven",
    area: "Alfama",
    why: "The early sitting is for tour groups. The late one is where the singing gets serious.",
    tag: "EVENING",
    tags: ["music"],
    styles: ["Nightlife"],
  },
  {
    name: "Pasteis at the source in Belem",
    area: "Belem",
    why: "The queue moves. Stand in it once, then judge every other custard tart for the rest of your life.",
    tag: "MORNING",
    tags: ["food"],
    styles: ["Food first", "With kids"],
  },
  {
    name: "Sintra, early train",
    area: "40 minutes out",
    why: "Palaces before the buses arrive, then a quinta lunch in the hills on the way back.",
    tag: "DAY TRIP",
    tags: ["hike", "photo"],
    styles: ["Nature", "Museums"],
  },
  {
    name: "Cabo da Roca cliff walk",
    area: "Coast",
    why: "The westernmost point of the continent, and the wind makes sure you remember it.",
    tag: "DAY TRIP",
    tags: ["hike"],
    styles: ["Nature"],
  },
  {
    name: "A vinho verde tasting somebody local runs",
    area: "Principe Real",
    why: "Green wine is the house pour here and costs less than the coffee at home.",
    tag: "AFTERNOON",
    tags: ["wine"],
    styles: ["Food first", "Nightlife"],
  },
  {
    name: "Ginjinha at a stand-up bar",
    area: "Baixa",
    why: "One sour cherry shot, two euros, ninety seconds. The most Lisbon thing on this list.",
    tag: "CHEAP",
    tags: ["food"],
    styles: ["Nightlife"],
  },
];

const MEXICO_CITY: Activity[] = [
  {
    name: "The anthropology museum, morning half only",
    area: "Chapultepec",
    why: "It is too big to finish. Do the Mexica and Maya halls and leave while you still like it.",
    tag: "MORNING",
    tags: ["museums"],
    styles: ["Museums", "With kids"],
  },
  {
    name: "Frida's blue house, booked ahead",
    area: "Coyoacan",
    why: "Timed entry sells out days out. The garden is the part people forget to slow down for.",
    tag: "BOOK AHEAD",
    tags: ["museums", "photo"],
    styles: ["Museums"],
  },
  {
    name: "An al pastor crawl through northern Roma",
    area: "Roma Norte",
    why: "Six stops, one taco each, and you will have opinions by the fourth.",
    tag: "EVENING",
    tags: ["food"],
    styles: ["Food first"],
  },
  {
    name: "Mercado lunch, then a pulqueria",
    area: "Roma or Centro",
    why: "Market first for the food, pulqueria after for the room. Neither needs a reservation.",
    tag: "AFTERNOON",
    tags: ["food"],
    styles: ["Food first", "Nightlife"],
  },
  {
    name: "Teotihuacan at opening",
    area: "One hour northeast",
    why: "The buses arrive at ten. Be walking down the avenue before they do.",
    tag: "DAY TRIP",
    tags: ["hike", "photo"],
    styles: ["Nature", "Museums", "With kids"],
  },
  {
    name: "Xochimilco boats, weekday morning",
    area: "Xochimilco",
    why: "On a Sunday it is a party you did not agree to. On a Tuesday it is the canals and a heron.",
    tag: "MORNING",
    tags: ["photo"],
    styles: ["Nature", "With kids"],
  },
  {
    name: "Lucha libre on a Friday",
    area: "Centro",
    why: "Buy the cheap seats. The show is the crowd, and the crowd is up high.",
    tag: "EVENING",
    tags: ["music"],
    styles: ["Nightlife", "With kids"],
  },
  {
    name: "The Palacio murals",
    area: "Centro",
    why: "Twenty minutes, small entry fee, and the best history lesson available in one staircase.",
    tag: "CHEAP",
    tags: ["museums"],
    styles: ["Museums"],
  },
  {
    name: "A morning run or walk under the jacarandas",
    area: "Condesa park loop",
    why: "The altitude is real. This is how you meet it gently on day one instead of day three.",
    tag: "FREE",
    tags: ["hike"],
    styles: ["Nature"],
  },
  {
    name: "Churros at midnight",
    area: "Centro",
    why: "Open late, always a queue, and the chocolate is thick enough to stand a spoon in.",
    tag: "LATE",
    tags: ["food"],
    styles: ["Food first", "With kids"],
  },
];

export const CURATED_ACTIVITIES: Record<string, Activity[]> = {
  Tokyo: TOKYO,
  Lisbon: LISBON,
  "Mexico City": MEXICO_CITY,
};

export function hasCuratedActivities(city: string): boolean {
  return Object.prototype.hasOwnProperty.call(CURATED_ACTIVITIES, city);
}

/**
 * A city Nadia has no notes for gets categories, not names. Every line is
 * a thing you can go and find on arrival; none of it pretends to be a
 * researched pick.
 */
export function buildGenericActivities(city: string): Activity[] {
  return [
    {
      name: "The main market, on a weekday morning",
      area: city,
      why: "Every city has one and it is the fastest read on how people here actually eat.",
      tag: "MORNING",
      tags: ["food"],
      styles: ["Food first", "With kids"],
    },
    {
      name: "The one museum locals name first",
      area: city,
      why: "Ask at your stay rather than the internet. The answer is usually not the biggest building.",
      tag: "RAINY DAY",
      tags: ["museums"],
      styles: ["Museums"],
    },
    {
      name: "A high point at golden hour",
      area: city,
      why: "Hill, tower, or rooftop. It is the cheapest way to understand the shape of a place.",
      tag: "FREE",
      tags: ["photo"],
      styles: ["Nature"],
    },
    {
      name: "One neighbourhood walked end to end",
      area: city,
      why: "Pick the one that looked good from the taxi and give it a whole afternoon.",
      tag: "FREE",
      tags: ["photo"],
      styles: [],
    },
    {
      name: "A day trip on whatever train runs hourly",
      area: "Near " + city,
      why: "The nearby town is usually quieter, cheaper, and the reason people say they liked the region.",
      tag: "DAY TRIP",
      tags: ["hike"],
      styles: ["Nature"],
    },
    {
      name: "The bar or cafe your host actually goes to",
      area: city,
      why: "Ask for theirs, not for a recommendation. Those are different questions and get different answers.",
      tag: "EVENING",
      tags: ["music", "wine"],
      styles: ["Nightlife", "Food first"],
    },
  ];
}

export function activitiesFor(city: string): Activity[] {
  return CURATED_ACTIVITIES[city] ?? buildGenericActivities(city);
}

/**
 * Rank by the style chips the user picked, then by hobby profile, and cap
 * the list. Six is the cap on purpose: a list of thirty is a research
 * project, not a plan.
 */
export function pickActivities(
  city: string,
  styles: string[] | undefined,
  profile: string[] | undefined,
  limit = 6,
): Activity[] {
  const all = activitiesFor(city);
  const chosenStyles = Array.isArray(styles) ? styles : [];
  const hobbies = Array.isArray(profile) ? profile : [];
  const scored = all.map((act, i) => {
    let score = 0;
    for (const s of act.styles ?? []) if (chosenStyles.includes(s)) score += 3;
    for (const t of act.tags ?? []) if (hobbies.includes(t)) score += 2;
    return { act, score, i };
  });
  scored.sort((x, y) => (y.score - x.score) || (x.i - y.i));
  return scored.slice(0, limit).map((s) => s.act);
}
