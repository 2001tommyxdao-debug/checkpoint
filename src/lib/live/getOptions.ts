// The one funnel every card generation goes through. Never throws.
// Mode off, error, or timeout returns step.options (scripted). Sim and
// live modes call the server functions.
//
// Travel gets three extra passes on top of card generation, each of
// which degrades to the scripted card rather than failing the step:
//   flights -> real fare quotes, priced into the card and into DATA_FACTS
//   stay    -> the places verification receipt
//   days    -> Nadia's things-to-do list for that leg's city

import { getMode, getSimFaults } from "../config";
import { generateCards } from "./agent-cards.functions";
import { verifyStays } from "./verify-stays.functions";
import { fetchFares } from "./travel-fares.functions";
import { fetchActivities } from "./travel-activities.functions";
import { ageLabel, durationLabel, stopsLabel, assignQuotesToCards, type FareSet } from "./fareParse";
import { resolveTrip, isoDate, addDays } from "../tripDates";

const TIMEOUT_MS = 12_000;
const FARE_TIMEOUT_MS = 8_000;

function isDaysStep(step: any): boolean {
  const id = String(step?.id ?? "");
  return id === "days" || id.startsWith("days_");
}

/**
 * Counts and flags from an uploaded resume. Deliberately not the text:
 * no bullet, no employer, no name, nothing quotable crosses the wire.
 * Buzzwords are the one exception and they are a fixed dictionary, so
 * they carry no personal information either.
 */
async function resumeFactsFor(S: any): Promise<Record<string, unknown> | undefined> {
  const text = S?.resume?.text;
  if (typeof text !== "string" || text.length < 40) return undefined;
  try {
    const { extractEvidence, integrityAudit } = await import("../resumeScan");
    const ev = extractEvidence(text);
    const integrity = integrityAudit(text);
    return {
      word_count: ev.wordCount,
      bullet_count: ev.bullets.length,
      quantified_bullets: ev.quantifiedBullets.length,
      duty_bullets: ev.dutyBullets.length,
      buzzwords: ev.buzzwordLines.map((b) => b.word),
      sections_found: ev.sections,
      sections_missing: ev.missingSections,
      has_github: ev.hasGithub,
      has_portfolio: ev.hasPortfolio,
      dated_roles: ev.datedRoles,
      integrity_high: integrity.some((f) => f.severity === "high"),
      rubric_complete: false,
    };
  } catch {
    return undefined;
  }
}

/** Ask for fares. Any failure at all resolves to null and the card keeps its estimate. */
async function loadFares(S: any, mode: "sim" | "live"): Promise<FareSet | null> {
  try {
    const trip = resolveTrip(S?.answers);
    const to = trip.legs[0]?.city;
    const from = S?.answers?.from;
    if (!to || !from) return null;
    const date = trip.start ? isoDate(trip.start) : undefined;
    const returnDate = trip.start ? isoDate(addDays(trip.start, trip.totalDays - 1)) : undefined;
    const call = fetchFares({ data: { from: String(from), to: String(to), date, returnDate, mode } });
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), FARE_TIMEOUT_MS));
    const res = (await Promise.race([call, timeout])) as FareSet | null;
    if (!res || !res.ok || !res.quotes.length) return null;
    return res;
  } catch {
    return null;
  }
}

/**
 * Put the real number on the card. The price cell, the two supporting
 * cells, `cost` (which the budget meter sums), and a provenance line the
 * card renders under the option. The model never gets to phrase a price
 * we did not fetch.
 */
function applyFares(options: any[], fares: FareSet): any[] {
  const assigned = assignQuotesToCards(options.length, fares.quotes);
  const stamp = `${fares.simulated ? "SIMULATED FARES · " : ""}${ageLabel(fares.ageMs)} · ${fares.source.toUpperCase()}`;
  return options.map((o, i) => {
    const q = assigned[i];
    if (!q) return { ...o, _fareReceipt: stamp };
    const rows: [string, string][] = [
      [`$${q.price_usd.toLocaleString()}`, "round trip"],
      [stopsLabel(q.stops), q.carrier.toUpperCase()],
      [durationLabel(q.duration_min), q.depart ? `departs ${q.depart}` : "total"],
    ];
    return { ...o, cost: q.price_usd, data: rows, _fareReceipt: stamp };
  });
}

/**
 * Nadia's list for this leg.
 *
 * Failure used to be silent, which meant a user with the mode pill on LIVE
 * and no API key installed saw generic placeholder shapes and had every
 * reason to believe a model had written them. The reason now travels back
 * with the failure so the plan can say what actually happened.
 */
async function loadActivities(step: any, S: any, mode: "sim" | "live") {
  try {
    const city = step?.options?.[0]?._city || S?.answers?.dest;
    if (!city) return { ok: false as const, reason: "no_city" };
    const days = step?.options?.[0]?._legDays ?? 8;
    const call = fetchActivities({
      data: {
        city: String(city),
        styles: Array.isArray(S?.answers?.style) ? S.answers.style : [],
        profile: Array.isArray(S?.profile) ? S.profile : [],
        days,
        budget: typeof S?.answers?.budget === "number" ? S.answers.budget : 1,
        userName: S?.userName ?? null,
        mode,
      },
    });
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), TIMEOUT_MS));
    const res = (await Promise.race([call, timeout])) as any;
    if (!res) return { ok: false as const, reason: "timeout" };
    if (!res.ok) return { ok: false as const, reason: String(res.reason ?? "failed") };
    if (!Array.isArray(res.activities) || !res.activities.length) {
      return { ok: false as const, reason: "empty" };
    }
    return res;
  } catch {
    return { ok: false as const, reason: "threw" };
  }
}

export async function getOptions(step: any, S: any): Promise<any[]> {
  const scripted = Array.isArray(step?.options) ? step.options : [];
  const mode = getMode();
  if (mode === "off") return scripted;
  if (!step || step.type === "choice") return scripted;
  if (!scripted.length) return scripted;

  const faults = mode === "sim" ? getSimFaults() : undefined;
  const isTravel = S?.kit === "travel";
  const isFlightStep = isTravel && step.id === "flights";

  // Fares are fetched before generation so the verified numbers are in
  // DATA_FACTS: the say-lint then accepts a card that mentions the fare
  // and rejects one that invents a different figure.
  const fares = isFlightStep ? await loadFares(S, mode) : null;
  const resumeFacts =
    S?.kit === "career" && step.id === "materials" ? await resumeFactsFor(S) : undefined;

  try {
    const call = generateCards({
      data: {
        kit: S?.kit,
        stepId: step.id,
        stepLabel: step.label,
        stepType: step.type,
        agent: step.agent,
        axisA: step.axisA,
        axisB: step.axisB,
        briefAnswers: S?.answers ?? {},
        profile: S?.profile ?? [],
        prefs: (S?.prefs && S.prefs[step.agent]) || [50, 50],
        userName: S?.userName ?? null,
        aboutMe: typeof S?.aboutMe === "string" ? S.aboutMe.slice(0, 280) : undefined,
        optionCount: Math.min(4, Math.max(3, scripted.length)),
        mode,
        scriptedOptions: fares ? applyFares(scripted, fares) : scripted,
        liveFares: fares ? fares.quotes.map((q) => q.price_usd) : undefined,
        resumeFacts,
        faults,
      },
    });
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), TIMEOUT_MS));
    const result = (await Promise.race([call, timeout])) as any;

    // A generation failure still gets the real prices: the fare pass is
    // independent of the model and should not be thrown away with it.
    let options =
      result && result.ok && Array.isArray(result.options) ? result.options : scripted;
    if (fares) options = applyFares(options, fares);

    // Travel stay verification receipt: after Nadia's stay step, run the
    // places provider, drop any closed stay, and stamp the receipt line on
    // every remaining option so DecisionCard can render it once.
    const isStayStep =
      isTravel &&
      (step.id === "stay" || /stay/i.test(step.id ?? "") || /where you sleep/i.test(step.label ?? ""));
    if (isStayStep && S?.answers?.dest) {
      try {
        const rc = (await verifyStays({ data: { city: String(S.answers.dest), mode } })) as any;
        if (rc?.ok) {
          const closed = new Set<string>(rc.closedNames ?? []);
          const survivors = options.filter((o: any) => !closed.has(o.title));
          const dropped = rc.closedNames?.[0] ?? null;
          const receipt = dropped
            ? `CHECKED ${rc.checked} STAYS, 1 HAD CLOSED, I DROPPED IT`
            : `CHECKED ${rc.checked} STAYS, ALL OPEN`;
          options = (survivors.length ? survivors : options).map((o: any) => ({
            ...o,
            _receipt: receipt,
          }));
        }
      } catch {
        /* receipt is nice-to-have, never fatal */
      }
    }

    // Things to do, attached to every option on the step so the list
    // survives whichever day shape the user approves.
    if (isTravel && isDaysStep(step)) {
      const acts = await loadActivities(step, S, mode);
      if (acts && !acts.ok) {
        // Generation was asked for and did not happen. Carry the reason so
        // the plan can say so rather than passing off the fallback as work.
        options = options.map((o: any) => ({ ...o, _activitiesReason: acts.reason }));
      }
      if (acts && acts.ok) {
        options = options.map((o: any, i: number) => ({
          ...o,
          // Card generation can reorder or reword; the leg carriage and the
          // day list come from the scripted option at the same index.
          _city: o._city ?? scripted[i]?._city,
          _legIndex: o._legIndex ?? scripted[i]?._legIndex,
          _legOffset: o._legOffset ?? scripted[i]?._legOffset,
          _legDays: o._legDays ?? scripted[i]?._legDays,
          _legNights: o._legNights ?? scripted[i]?._legNights,
          days8: Array.isArray(o.days8) ? o.days8 : scripted[i]?.days8,
          _activities: acts.activities,
          _activitiesSource: acts.simulated ? "sim" : "live",
        }));
      }
    }

    return options;
  } catch {
    return fares ? applyFares(scripted, fares) : scripted;
  }
}
