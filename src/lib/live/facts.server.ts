// DATA_FACTS: all numbers that may appear in a card. Formulas run in code,
// never in the model, and are injected here.

import { TRAVEL_DATA, ORIGINS } from "../../data/travel";
import { resolveTrip } from "../tripDates";
import { SE_INTERN_RUBRIC, RUBRIC_INCOMPLETE } from "../../data/resumeRubric";

export type Facts = {
  numbers: string[]; // stringified for say-lint comparison
  planNumbers: string[]; // proposed plan quantities (sessions/steps/slots)
  json: Record<string, unknown>;
};

function fmtMoney(n: number): string {
  return "$" + n.toLocaleString();
}

export function buildFacts(kit: string, step: any, S: any): Facts {
  const numbers: string[] = [];
  const planNumbers: string[] = [];
  const json: Record<string, unknown> = { kit, stepId: step?.id };

  // The user's own line about themselves, kit-agnostic. It is a constraint to
  // plan around, never something to diagnose, quote back, or score. Carries no
  // numbers, so it never reaches `numbers` and the say-lint stays the only
  // gate on figures.
  const aboutMe = typeof S?.aboutMe === "string" ? S.aboutMe.trim() : "";
  if (aboutMe) json.user_context = aboutMe.slice(0, 280);

  if (kit === "travel") {
    const trip = resolveTrip(S?.answers);
    const dest = trip.legs[0]?.city ?? "Tokyo";
    const from = S?.answers?.from || "Minneapolis";
    // A destination Nadia has no notes for has no scripted table either.
    // Reading through it used to throw and take the whole generation with
    // it, which surfaced as a model failure for every uncurated city.
    const table = TRAVEL_DATA[dest];
    const off = table?.offsets?.[ORIGINS[from]] || 0;
    json.dest = dest;
    json.from = from;
    json.origin_offset_usd = off;
    json.curated_city = !!table;
    json.trip_nights = trip.totalNights;
    json.trip_days = trip.totalDays;
    json.legs = trip.legs.map((l) => ({ city: l.city, nights: l.nights }));
    json.dates_flexible = trip.flexible;

    if (step?.id === "flights") {
      // Verified fares win outright. When the fare seam returned quotes,
      // the scripted constants are not offered to the model at all, so a
      // card cannot quote a price nobody checked.
      const live: number[] = Array.isArray(S?.liveFares) ? S.liveFares : [];
      if (live.length) {
        json.candidate_fares = live;
        json.fares_verified = true;
        for (const p of live) numbers.push(fmtMoney(p));
      } else {
        const fares = (table?.flights ?? []).map((f: any) => (f.base ?? 0) + off);
        json.candidate_fares = fares;
        json.fares_verified = false;
        json.fares_note = "estimates, not checked for these dates";
        for (const p of fares) numbers.push(fmtMoney(p));
      }
    }

    if (step?.id === "stay") {
      const nightly = (table?.stay ?? [])
        .map((s: any) => s.night)
        .filter((n: any) => typeof n === "number");
      json.candidate_nightly = nightly;
      json.nights_billed = trip.totalNights;
      for (const n of nightly) {
        numbers.push(fmtMoney(n));
        numbers.push(fmtMoney(n * trip.totalNights));
      }
      planNumbers.push(String(trip.totalNights));
    }

    if (step?.id === "days" || String(step?.id ?? "").startsWith("days_")) {
      const idx = step?.id === "days" ? 0 : parseInt(String(step.id).split("_")[1], 10) + 1;
      const leg = trip.legs[idx] ?? trip.legs[0];
      json.leg_city = leg?.city;
      json.leg_days = leg?.days;
      planNumbers.push(String(leg?.days ?? trip.totalDays));
    }

    const cap = [2200, 3400, 5200][S?.answers?.budget ?? 1];
    json.budget_cap_usd = cap;
    numbers.push(fmtMoney(cap));
  }

  if (kit === "career" && step?.id === "materials") {
    // The resume reader's facts: counts and flags, no document text. The
    // rubric manifest travels with them so the pack block can tell how
    // much of the rubric is actually known, and refuse to score when it
    // is not. See docs/resume-scanner.md.
    const rf = S?.resumeFacts;
    json.resume_uploaded = !!rf;
    if (rf) {
      json.resume_facts = rf;
      for (const key of ["word_count", "bullet_count", "quantified_bullets", "duty_bullets", "dated_roles"]) {
        const v = (rf as any)[key];
        if (typeof v === "number") numbers.push(String(v));
      }
    }
    json.rubric = {
      role: SE_INTERN_RUBRIC.role,
      known_categories: SE_INTERN_RUBRIC.categories.map((c) => ({ id: c.id, max: c.max })),
      unspecified_points: SE_INTERN_RUBRIC.unspecifiedPoints,
      complete: !RUBRIC_INCOMPLETE,
      scoring_allowed: !RUBRIC_INCOMPLETE,
    };
    for (const c of SE_INTERN_RUBRIC.categories) numbers.push(String(c.max));
  }

  // Card option counts, session counts, etc. are proposed plan quantities.
  planNumbers.push("3", "4");

  return { numbers, planNumbers, json };
}
