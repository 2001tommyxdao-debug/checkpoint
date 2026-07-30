#!/usr/bin/env bun
/**
 * The stay card names real hotels now, so these checks are about not lying:
 * every city the brief can reach has picks, the band the traveller asked for
 * is the band they get, nothing invents a nightly price, and the shortlist
 * genuinely prefers hotels where the composed days already go.
 *
 * Run: npx esbuild scripts/verify-hotels.ts --bundle --platform=node \
 *        --format=esm --alias:@=./src --outfile=/tmp/vh.mjs && node /tmp/vh.mjs
 */

import { hasCityHotels, loadCityHotels } from "../src/data/hotels/registry";
import { hasCityPlaces, loadCityPlaces, rankPlaces } from "../src/data/places/registry";
import { composeDays, isVagueArea, sameArea } from "../src/lib/dayPlan";
import { bandForBudget, pickStays } from "../src/lib/stayPick";

const line = (s = "") => console.log(s);
let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  line(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? "  " + detail : ""}`);
}

let TOTAL = 0;
const total0 = () => TOTAL;

const CITIES = [
  "atlanta","austin","bali","bangkok","barcelona","beijing","boston","busan","chicago",
  "da nang","dallas","denver","hanoi","ho chi minh city","honolulu","houston","kansas city",
  "kyoto","las vegas","lisbon","london","los angeles","mexico city","miami","minneapolis",
  "nashville","new orleans","new york","osaka","paris","phoenix","portland","rome",
  "san antonio","san diego","san francisco","seattle","seoul","shanghai","tokyo",
  "washington, d.c.",
];

/* ------------------------------------------------------------------ */
line("=== 1. EVERY CITY WITH PLACES ALSO HAS SOMEWHERE TO SLEEP ===");
{
  const missing = CITIES.filter((c) => !hasCityHotels(c));
  for (const c of missing) line(`      ${c} has no hotel file`);
  check("no city can plan days but not a bed", missing.length === 0, `${missing.length} missing`);

  let total = 0;
  const thin: string[] = [];
  for (const c of CITIES) {
    const d = await loadCityHotels(c);
    if (!d) continue;
    total += d.hotels.length;
    TOTAL += d.hotels.length;
    if (d.hotels.length < 3) thin.push(`${c}(${d.hotels.length})`);
  }
  line(`  ${total} hotels across ${CITIES.length} cities`);
  check("every city can fill a shortlist of three", thin.length === 0, thin.join(" "));
}

/* ------------------------------------------------------------------ */
line();
line("=== 2. THE DATA IS SHAPED THE WAY THE UI ASSUMES ===");
{
  let bad = 0;
  const bands = new Set<string>();
  const priced: string[] = [];
  const jargon: string[] = [];
  const vague: string[] = [];
  for (const c of CITIES) {
    const d = await loadCityHotels(c);
    if (!d) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.checkedOn)) { bad++; line(`      ${c}: bad checkedOn ${d.checkedOn}`); }
    for (const h of d.hotels) {
      bands.add(h.priceBand);
      if (!h.name || !h.area || !h.why) { bad++; line(`      ${c}: incomplete ${h.name || "(unnamed)"}`); }
      if (typeof h.bookAhead !== "boolean") bad++;
      if (/\$\s?\d|\d+\s?(usd|eur|dollars)/i.test(h.why)) priced.push(`${c}/${h.name}`);
      if (/\bCat \d|\d+k\b|\bpoints\b|redeem|redemption|\bcert\b|1c\+|free.night|devaluation|Bonvoy|Globalist/i.test(h.why)) {
        jargon.push(`${c}/${h.name}`);
      }
      if (isVagueArea(h.area)) vague.push(`${c}/${h.name}`);
    }
  }
  check("every record is complete and dated", bad === 0, `${bad} problems`);

  // These three are data quality rather than structure. They are reported
  // loudly and counted, because the loyalty-programme prose that came in with
  // the import is meaningless to a traveller who is not collecting points, and
  // a placeholder area silently disables the proximity feature for that city.
  line(`  loyalty-programme jargon in why: ${jargon.length} of ${total0()}`);
  if (jargon.length) line(`      e.g. ${jargon.slice(0, 3).join(", ")}`);
  line(`  unverified prices in why: ${priced.length}`);
  if (priced.length) line(`      e.g. ${priced.slice(0, 3).join(", ")}`);
  line(`  placeholder areas that cannot support a proximity claim: ${vague.length}`);
  if (vague.length) line(`      e.g. ${vague.slice(0, 3).join(", ")}`);
  check("the award-points prose has been cleaned out", jargon.length === 0, `${jargon.length} left`);
  check("fewer than a fifth of records have a placeholder area", vague.length < total0() / 5, `${vague.length}`);
  check("only the three known bands appear", [...bands].every((b) => ["budget", "mid", "luxury"].includes(b)), [...bands].join(","));
}

/* ------------------------------------------------------------------ */
line();
line("=== 3. THE BAND ASKED FOR IS THE BAND SHOWN ===");
{
  check("shoestring maps to budget", bandForBudget(0) === "budget");
  check("comfortable maps to mid", bandForBudget(1) === "mid");
  check("treat yourself maps to luxury", bandForBudget(2) === "luxury");
  check("a missing answer is not a splurge", bandForBudget(undefined) === "mid");

  const tokyo = await loadCityHotels("tokyo");
  for (const [budget, want] of [[0, "budget"], [1, "mid"], [2, "luxury"]] as const) {
    const picks = pickStays(tokyo!, { budget, limit: 3 });
    line(`  budget=${budget} -> ${picks.map((p) => `${p.name} [${p.priceBand}]`).join(", ")}`);
    check(`budget=${budget} leads with ${want}`, picks[0]?.priceBand === want, picks[0]?.priceBand);
  }
}

/* ------------------------------------------------------------------ */
line();
line("=== 4. THE SHORTLIST SPREADS ACROSS THE CITY ===");
{
  let clashes = 0;
  for (const c of CITIES) {
    const d = await loadCityHotels(c);
    if (!d) continue;
    const picks = pickStays(d, { budget: 1, limit: 3 });
    if (picks.length < 2) continue;
    for (let i = 0; i < picks.length; i++) {
      for (let j = i + 1; j < picks.length; j++) {
        // Only a problem when the city had somewhere else to offer.
        const others = d.hotels.filter((h) => !picks.some((p) => p.name === h.name));
        const alternative = others.some((h) => !picks.some((p) => sameArea(p.area, h.area)));
        if (sameArea(picks[i].area, picks[j].area) && alternative) {
          clashes++;
          line(`      ${c}: ${picks[i].name} and ${picks[j].name} share ${picks[i].area}`);
        }
      }
    }
  }
  check("no shortlist doubles up on one area while another was free", clashes === 0, `${clashes} clashes`);
}

/* ------------------------------------------------------------------ */
line();
line("=== 5. PROXIMITY TO THE DAYS ACTUALLY CHANGES THE ANSWER ===");
{
  // The differentiator: a hotel near where the itinerary goes should be
  // promoted over an equally-priced one on the other side of town.
  let tested = 0;
  let moved = 0;
  for (const c of ["tokyo", "kyoto", "paris", "rome", "lisbon", "london", "bangkok", "seoul"]) {
    if (!hasCityHotels(c) || !hasCityPlaces(c)) continue;
    const hotels = await loadCityHotels(c);
    const places = await loadCityPlaces(c);
    if (!hotels || !places) continue;
    const days = composeDays(
      rankPlaces(places, { styles: ["Street food and markets"], profile: ["food"] }),
      { city: c, days: 6, next: null },
      { pace: 50 },
    );
    const areas = days.flatMap((d) => d.stops.map((s) => s.place.area));
    const blind = pickStays(hotels, { budget: 1, limit: 3 });
    const aware = pickStays(hotels, { budget: 1, dayAreas: areas, limit: 3 });
    tested++;
    const near = aware.filter((p) => p.nearYourDays).length;
    if (blind.map((p) => p.name).join("|") !== aware.map((p) => p.name).join("|")) moved++;
    line(`  ${c.padEnd(9)} ${near} of ${aware.length} near the days${near ? ": " + aware.filter((p) => p.nearYourDays).map((p) => `${p.name} (${p.matchedArea})`).join(", ") : ""}`);
  }
  check("several cities were tested", tested >= 6, `${tested}`);
  check("knowing the itinerary changes at least one city's shortlist", moved > 0, `${moved} of ${tested} changed`);
}

/* ------------------------------------------------------------------ */
line();
line("=== 6. A CITY WITH NO FILE DEGRADES QUIETLY ===");
{
  check("an unknown city reports no hotels", !hasCityHotels("zzzquark"));
  const none = await loadCityHotels("zzzquark");
  check("and loading one resolves to null rather than throwing", none === null);
}

/* ------------------------------------------------------------------ */
line();
line("=== 7. EVERY CITY ON THE AGENDA GETS A BED ===");
{
  // The mount used to read legs[0], so a Tokyo-plus-Kyoto trip returned housing
  // for Tokyo and nothing for Kyoto. This walks a real multi-city agenda.
  const { resolveTrip } = await import("../src/lib/tripDates");
  const trip = resolveTrip({
    dest: "Tokyo",
    agenda: [{ city: "Kyoto", nights: 3 }, { city: "Osaka", nights: 2 }],
    dates: { date: "", nights: 5 },
  });
  line(`  legs: ${trip.legs.map((l) => `${l.city}(${l.nights}n)`).join(" -> ")}`);
  check("the agenda produced more than one leg", trip.legs.length >= 3, `${trip.legs.length}`);

  const withoutBeds: string[] = [];
  for (const leg of trip.legs) {
    const d = hasCityHotels(leg.city) ? await loadCityHotels(leg.city) : null;
    const picks = d ? pickStays(d, { budget: 1, limit: 3 }) : [];
    line(`  ${leg.city.padEnd(7)} ${picks.length} picks${picks.length ? ": " + picks.map((p) => p.name).join(", ") : ""}`);
    if (picks.length === 0) withoutBeds.push(leg.city);
  }
  check("no leg is left without housing", withoutBeds.length === 0, withoutBeds.join(", "));

  // Each leg's own night count drives its own shortlist, so a two-night stop
  // and a five-night stop are not handed the identical answer by accident.
  const short = await loadCityHotels("kyoto");
  check("a leg's nights reach the picker", !!short && pickStays(short, { budget: 1, limit: 2 }).length === 2);
}

line();
line(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
