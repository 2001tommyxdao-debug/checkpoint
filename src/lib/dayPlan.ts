import type { PlaceEntry, RankedPlace } from "../data/places/registry";
import type { TripLeg } from "./tripDates";

/**
 * Turns a ranked pile of places into days a person could actually live.
 *
 * The old plan had two lists that never met: a rail of one-line prose per day,
 * and a flat "things to do" panel of six places. Nothing said which day
 * anything happened on, so the reader had to do the scheduling themselves,
 * which is the part they came here to avoid.
 *
 * Composition happens in code, not in the model, for the same reason prices
 * do. The researched files already carry `timeOfDay` and `durationHours` for
 * every entry, so a day can be built from facts rather than invented. The
 * model's job is the connective prose, where being wrong is a style problem
 * rather than a factual one.
 *
 * The rules below are the ones that make a day feel like a holiday instead of
 * a task list: one anchor a day, food after anything strenuous, drinks after
 * dinner and not before, and stay in one part of town rather than crossing the
 * city twice.
 */

/**
 * "early" is the coffee-and-a-pastry slot before the day starts. It exists
 * because a full day is three activities plus lunch and dinner, which is
 * every other slot spoken for; without a home of its own the small thing was
 * always the item that got squeezed out.
 *
 * Only snacks are ever placed here. `slotsFor` never returns it, so the
 * general fill cannot reach it.
 */
export type DaySlot = "early" | "morning" | "midday" | "afternoon" | "evening" | "late";

const SLOT_HOUR: Record<DaySlot, number> = {
  early: 8,
  morning: 9.5,
  midday: 12.5,
  afternoon: 14.5,
  evening: 19,
  late: 22,
};

const SLOT_ORDER: DaySlot[] = ["early", "morning", "midday", "afternoon", "evening", "late"];

/** Things that leave you hungry and footsore. */
const STRENUOUS = new Set<PlaceEntry["kind"]>(["trail", "viewpoint", "park", "day-trip"]);
/** Things that feed you. */
const FOOD = new Set<PlaceEntry["kind"]>(["restaurant", "cafe", "market"]);
/** A sit-down meal. Two of these is a day's spine. */
const MEAL = new Set<PlaceEntry["kind"]>(["restaurant"]);
/** Coffee, a pastry, something off a market stall. Not a meal, but not nothing. */
const SNACK = new Set<PlaceEntry["kind"]>(["cafe", "market"]);
/** Things that only make sense once it is dark. */
const NIGHT = new Set<PlaceEntry["kind"]>(["bar"]);
/** Things that fill the middle of a day. */
const ANCHOR = new Set<PlaceEntry["kind"]>([
  "sight", "museum", "trail", "day-trip", "neighbourhood", "experience", "viewpoint", "park", "market",
]);

export type PlannedStop = {
  place: PlaceEntry;
  slot: DaySlot;
  /** 24h decimal, so 12.5 is half past twelve. Rendered, never sent to a model. */
  startHour: number;
  /** Short clause explaining why it sits after the previous stop. */
  link?: string;
};

export type DayPlan = {
  /** 0-based within the leg. */
  index: number;
  city: string;
  /** The shape of the day, which decides how much can go in it. */
  shape: "arrive" | "full" | "depart";
  /** Headline built from what is actually in the day. */
  title: string;
  /** The part of town this day sits in, when the day has one. */
  area: string | null;
  stops: PlannedStop[];
};

export type ComposeOpts = {
  /** 0 = slow, 100 = packed. Comes from the days card's A axis. */
  pace?: number;
  /** Who is on the trip. Kids means nothing late. */
  party?: string;
  /** Leave the first afternoon light. */
  firstLegOfTrip?: boolean;
};

function isKids(party?: string): boolean {
  return String(party ?? "").toLowerCase().includes("kid");
}

/**
 * How many *activities* a day of this shape carries. Meals are not counted,
 * because a slow day is one with less to do, not one with less to eat. When
 * the budget counted stops of any kind, a slow day and a normal day both came
 * out at three and the pace control did nothing you could see.
 */
function stopBudget(shape: DayPlan["shape"], pace: number): number {
  if (shape === "arrive") return 1;
  if (shape === "depart") return 1;
  if (pace >= 70) return 3;
  if (pace <= 35) return 1;
  return 2;
}

/**
 * Two areas count as the same part of town when they share a significant word.
 * There are no coordinates in the dataset, so the free-text `area` is the only
 * proximity signal there is. It is a weak signal, used only to break ties, and
 * never to reject an otherwise good day.
 */
/**
 * Words that name no particular place. Without this list "city centre" shares
 * the token "city" with "City Road, on the Old Street and Shoreditch borders",
 * so a hotel labelled city centre matched a bar three miles away and the panel
 * told the reader it was where their days already were. A false proximity claim
 * is worse than no claim, because the reader books on it.
 */
const GENERIC_AREA_WORDS = new Set([
  "near", "along", "from", "next", "side", "with", "east", "west", "north", "south",
  "city", "centre", "center", "central", "downtown", "district", "area", "town",
  "uptown", "midtown", "quarter", "borders", "street", "road", "avenue",
]);

function areaTokens(area: string): string[] {
  return String(area ?? "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 3 && !GENERIC_AREA_WORDS.has(t));
}

/**
 * True when an area string says nothing locational. These exist in the hotel
 * data as a placeholder and must never be used to claim a hotel is near
 * anything.
 */
export function isVagueArea(area: string): boolean {
  return areaTokens(area).length === 0;
}

export function sameArea(a: string, b: string): boolean {
  const at = areaTokens(a);
  const bt = areaTokens(b);
  return at.some((t) => bt.includes(t));
}

/** The slots an entry is willing to occupy. */
function slotsFor(e: PlaceEntry, kids: boolean): DaySlot[] {
  if (e.timeOfDay === "morning") return ["morning"];
  if (e.timeOfDay === "afternoon") return ["midday", "afternoon"];
  if (e.timeOfDay === "evening") return ["evening"];
  if (e.timeOfDay === "late") return kids ? [] : ["late"];
  // "any" goes wherever its kind belongs.
  if (FOOD.has(e.kind)) return ["midday", "evening"];
  if (NIGHT.has(e.kind)) return kids ? [] : ["evening", "late"];
  return ["morning", "afternoon"];
}

/**
 * Hours a day can absorb, the entry's own duration plus a flat allowance for
 * getting there. There is no distance data, so the allowance is the only brake
 * on a day that crosses the city three times. Without it the composer happily
 * put a far-western mountain trail and an eastern bayside park on one day,
 * which is not a day, it is a dare.
 */
const TRAVEL_ALLOWANCE = 1;
const DAY_HOURS: Record<DayPlan["shape"], number> = { arrive: 5, full: 9, depart: 3 };
/** Anything this long owns the day; only food joins it. */
const CONSUMES_DAY = 5;

function linkFor(prev: PlannedStop | undefined, next: PlaceEntry): string | undefined {
  if (!prev) return undefined;
  if (STRENUOUS.has(prev.place.kind) && FOOD.has(next.kind)) return "food after the walk";
  if (FOOD.has(prev.place.kind) && NIGHT.has(next.kind)) return "a drink after dinner";
  if (prev.place.kind === "museum" && FOOD.has(next.kind)) return "lunch on the way out";
  if (sameArea(prev.place.area, next.area)) return "same part of town";
  return undefined;
}

/** A readable headline built from the day itself, never invented. */
function titleFor(stops: PlannedStop[], shape: DayPlan["shape"], city: string): string {
  if (shape === "arrive" && !stops.length) return `Land in ${city}`;
  if (shape === "depart" && !stops.length) return "Airport, home";
  if (!stops.length) return "An open day";
  const anchor = stops.find((s) => ANCHOR.has(s.place.kind)) ?? stops[0];
  const meal = stops.find((s) => FOOD.has(s.place.kind) && s !== anchor);
  if (shape === "arrive") return `Land, then ${anchor.place.name}`;
  if (shape === "depart") return `${anchor.place.name}, then the airport`;
  if (meal) return `${anchor.place.name}, then ${meal.place.name}`;
  return anchor.place.name;
}

/**
 * Build the days for one leg.
 *
 * `ranked` is consumed, not copied: a place used on day two cannot reappear on
 * day five, because a week that sends you to the same market twice is a week
 * that ran out of ideas.
 */
export function composeDays(
  ranked: RankedPlace[],
  leg: Pick<TripLeg, "city" | "days" | "next">,
  opts: ComposeOpts = {},
): DayPlan[] {
  const kids = isKids(opts.party);
  const pace = typeof opts.pace === "number" ? opts.pace : 50;
  const pool = ranked.map((r) => r.e).filter((e) => slotsFor(e, kids).length > 0);
  const used = new Set<string>();
  const days: DayPlan[] = [];

  for (let i = 0; i < leg.days; i++) {
    const isFirst = i === 0;
    const isLast = i === leg.days - 1;
    // Only the very last leg ends at an airport; an intermediate leg's last
    // day is a travel day to the next city, which is its own kind of light.
    const shape: DayPlan["shape"] =
      isFirst && opts.firstLegOfTrip !== false ? "arrive" : isLast && !leg.next ? "depart" : isLast ? "depart" : "full";
    const budget = stopBudget(shape, pace);
    const stops: PlannedStop[] = [];
    const takenSlots = new Set<DaySlot>();
    const kindsToday = new Map<string, number>();
    let hoursUsed = 0;

    // You have not landed yet on an arrival morning, and on the last morning
    // the airport is the appointment that matters.
    const allowedSlots = (s: DaySlot): boolean => {
      if (shape === "arrive") return s !== "morning" && s !== "early";
      if (shape === "depart") return s === "morning" || s === "early";
      return true;
    };

    const canTake = (e: PlaceEntry, slot: DaySlot): boolean => {
      if (used.has(e.name)) return false;
      if (takenSlots.has(slot)) return false;
      if (!allowedSlots(slot)) return false;
      // Arrival and departure days have no room for a whole-day excursion.
      if (shape !== "full" && e.kind === "day-trip") return false;
      if (shape !== "full" && e.durationHours > 3) return false;
      // A day trip, or anything else long enough to be one, eats the day.
      const owns = stops.some((s) => s.place.kind === "day-trip" || s.place.durationHours >= CONSUMES_DAY);
      if (owns && !FOOD.has(e.kind)) return false;
      if ((e.kind === "day-trip" || e.durationHours >= CONSUMES_DAY) && stops.some((s) => !FOOD.has(s.place.kind))) {
        return false;
      }
      const kindCap = FOOD.has(e.kind) ? 2 : 1;
      if ((kindsToday.get(e.kind) ?? 0) >= kindCap) return false;
      // Meals do not compete with sightseeing for the day's hours, because you
      // eat either way. Counting lunch against the budget was pushing the meal
      // off the end of a long day, which is exactly backwards.
      if (!FOOD.has(e.kind) && hoursUsed + e.durationHours + TRAVEL_ALLOWANCE > DAY_HOURS[shape]) return false;
      return true;
    };

    const place = (e: PlaceEntry, slot: DaySlot) => {
      const prev = stops[stops.length - 1];
      stops.push({ place: e, slot, startHour: SLOT_HOUR[slot], link: linkFor(prev, e) });
      used.add(e.name);
      takenSlots.add(slot);
      kindsToday.set(e.kind, (kindsToday.get(e.kind) ?? 0) + 1);
      if (!FOOD.has(e.kind)) hoursUsed += e.durationHours + TRAVEL_ALLOWANCE;
      // Nobody finishes a climb and goes home hungry. This has to run the
      // moment the walk is placed: waiting until the day is full means the
      // evening slot has already gone to something else.
      if (STRENUOUS.has(e.kind)) claimFoodAfter(slot);
    };

    const claimFoodAfter = (slot: DaySlot) => {
      const after = SLOT_ORDER.filter(
        (s) => SLOT_HOUR[s] > SLOT_HOUR[slot] && !takenSlots.has(s) && allowedSlots(s),
      );
      for (const s of after) {
        const bite = pool.find(
          (e) => FOOD.has(e.kind) && slotsFor(e, kids).includes(s) && canTake(e, s),
        );
        if (bite) {
          place(bite, s);
          return;
        }
      }
    };

    // 1. The anchor. Arrival and departure days do not get one; they get
    //    whatever is easy and close.
    if (shape === "full") {
      // The anchor is what the day is built around, so it has to be a daytime
      // thing. An evening-only entry winning this slot left nowhere for dinner
      // to go, which is how a walk in the hills ended with no meal after it.
      const anchor = pool.find(
        (e) =>
          ANCHOR.has(e.kind) &&
          e.timeOfDay !== "evening" &&
          e.timeOfDay !== "late" &&
          slotsFor(e, kids).some((s) => canTake(e, s)),
      );
      if (anchor) {
        // Prefer a slot that is not a mealtime. An "afternoon" entry is happy
        // at either midday or afternoon, and taking midday quietly cost the
        // day its lunch. Sightseeing yields to eating, not the other way round.
        const want = slotsFor(anchor, kids).filter((s) => canTake(anchor, s));
        const slot =
          want.find((s) => s !== "midday" && s !== "evening") ?? want[0];
        place(anchor, slot);
      }
    }

    // 2. Feed the day properly, before anything discretionary.
    //
    // This runs BEFORE the activity fill on purpose. When it ran after, a
    // city file with plenty of entries filled midday and evening with sights
    // and left no slot for lunch or dinner, so the richer the research got
    // the worse the day ate. You build a day around its meals.
    //
    // A day out on your feet is two square meals and something small in
    // between. Before this a day could finish on a single lunch, which is not
    // a day anybody actually has. Lunch and dinner are sit-down; the third is
    // deliberately a coffee, a pastry or a market stall rather than a third
    // restaurant, because nobody eats three big meals while walking a city.
    if (shape === "full") {
      const mealCount = () => stops.filter((s) => MEAL.has(s.place.kind)).length;
      const snackCount = () => stops.filter((s) => SNACK.has(s.place.kind)).length;

      for (const slot of ["midday", "evening"] as DaySlot[]) {
        if (mealCount() >= 2) break;
        if (takenSlots.has(slot)) continue;
        const meal = pool.find((e) => MEAL.has(e.kind) && canTake(e, slot));
        if (meal) place(meal, slot);
      }

      if (snackCount() === 0) {
        for (const slot of ["early", "afternoon", "morning", "midday"] as DaySlot[]) {
          if (takenSlots.has(slot)) continue;
          const bite = pool.find((e) => SNACK.has(e.kind) && canTake(e, slot));
          if (bite) {
            place(bite, slot);
            break;
          }
        }
      }
    }

    // 3. Fill what is left in slot order, preferring the same part of town.
    const activityCount = () => stops.filter((s) => !FOOD.has(s.place.kind)).length;
    while (activityCount() < budget) {
      const anchorArea = stops[0]?.place.area;
      let best: { e: PlaceEntry; slot: DaySlot; near: boolean } | null = null;
      for (const slot of SLOT_ORDER) {
        if (takenSlots.has(slot)) continue;
        for (const e of pool) {
          if (!slotsFor(e, kids).includes(slot)) continue;
          if (!canTake(e, slot)) continue;
          const near = anchorArea ? sameArea(anchorArea, e.area) : false;
          if (!best || (near && !best.near)) best = { e, slot, near };
          if (near) break;
        }
        if (best?.near) break;
      }
      if (!best) break;
      place(best.e, best.slot);
    }

    // A landing day still gets fed, just once and without ceremony.
    if (shape === "arrive" && !stops.some((s) => FOOD.has(s.place.kind))) {
      for (const slot of ["evening", "afternoon"] as DaySlot[]) {
        if (takenSlots.has(slot)) continue;
        const meal = pool.find((e) => FOOD.has(e.kind) && canTake(e, slot));
        if (meal) {
          place(meal, slot);
          break;
        }
      }
    }

    stops.sort((a, b) => a.startHour - b.startHour);
    days.push({
      index: i,
      city: leg.city,
      shape,
      title: titleFor(stops, shape, leg.city),
      area: stops[0]?.place.area ?? null,
      stops,
    });
  }

  return days;
}

/** 9 becomes "9:00", 12.5 becomes "12:30". */
export function clockLabel(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${h}:${String(m).padStart(2, "0")}`;
}

/**
 * The alternates. Same city, same research, genuinely different weeks: one
 * built on what the brief asked for, one on the things that cannot close, and
 * one that does less per day on purpose.
 */
export type AgendaVariant = {
  id: string;
  label: string;
  blurb: string;
  days: DayPlan[];
};

export function composeVariants(
  ranked: RankedPlace[],
  leg: Pick<TripLeg, "city" | "days" | "next">,
  opts: ComposeOpts = {},
): AgendaVariant[] {
  const byDurability = [...ranked].sort(
    (a, b) =>
      (b.e.durability === "institution" ? 1 : 0) - (a.e.durability === "institution" ? 1 : 0) ||
      b.score - a.score ||
      a.i - b.i,
  );
  return [
    {
      id: "yours",
      label: "Built on your brief",
      blurb: "Weighted to what you said you like.",
      days: composeDays(ranked, leg, opts),
    },
    {
      id: "classics",
      label: "The ones that cannot close",
      blurb: "Institutions first: markets, parks, the old rooms.",
      days: composeDays(byDurability, leg, opts),
    },
    {
      id: "slower",
      label: "Slower days",
      blurb: "One real thing a day, and time to sit down.",
      days: composeDays(ranked, leg, { ...opts, pace: 20 }),
    },
  ];
}
