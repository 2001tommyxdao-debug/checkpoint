#!/usr/bin/env node
/**
 * Ingest researched city files from a workflow journal.
 *
 * The research pipeline emits one assembled JSON blob per city. This
 * script pulls them out, validates each against the same rules the app
 * enforces at render time, writes src/data/places/<slug>.json, and
 * regenerates the LOADERS map in the registry so a new city is live
 * without anyone hand-editing an import list.
 *
 * Validation is a gate, not a warning: a city that fails is not written.
 * A bad file is worse than a missing one, because a missing city already
 * degrades honestly to generic shapes.
 *
 *   node scripts/ingest-places.mjs <path-to-journal.jsonl> [--dry]
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLACES_DIR = join(ROOT, "src/data/places");
const REGISTRY = join(PLACES_DIR, "registry.ts");

const inputPath = process.argv[2];
const dryRun = process.argv.includes("--dry");
// A researcher working outside the workflow hands us a plain city JSON
// rather than a run journal. Same validation gate either way.
const fileMode = process.argv.includes("--file");
if (!inputPath) {
  console.error("usage: node scripts/ingest-places.mjs <journal.jsonl> [--dry]");
  console.error("       node scripts/ingest-places.mjs <city.json> --file [--dry]");
  process.exit(1);
}

/** "Mexico City" -> "mexico-city" */
const slugify = (s) =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const sentenceCount = (s) => (s.trim().match(/[.?]+(?=\s|$)/g) || [""]).length;

const KINDS = new Set([
  "restaurant", "bar", "cafe", "market", "sight", "museum", "park",
  "trail", "viewpoint", "experience", "shop", "neighbourhood", "day-trip",
]);
const DURABILITY = new Set(["institution", "stable", "fragile"]);
const BANDS = new Set(["free", "cheap", "mid", "splurge"]);
const TIMES = new Set(["morning", "afternoon", "evening", "late", "any"]);

function validate(data) {
  const errs = [];
  if (!data || typeof data !== "object") return ["not an object"];
  if (!data.city) errs.push("missing city");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.checkedOn ?? "")) errs.push("missing or malformed checkedOn");
  if (!Array.isArray(data.entries)) return [...errs, "missing entries array"];
  if (data.entries.length < 25) errs.push(`only ${data.entries.length} entries, expected at least 25`);

  const seen = new Set();
  for (const [i, e] of data.entries.entries()) {
    const at = `entry ${i} (${e?.name ?? "unnamed"})`;
    if (!e?.name) { errs.push(`${at}: no name`); continue; }
    const key = e.name.toLowerCase();
    if (seen.has(key)) errs.push(`${at}: duplicate name`);
    seen.add(key);

    if (!KINDS.has(e.kind)) errs.push(`${at}: bad kind "${e.kind}"`);
    if (!DURABILITY.has(e.durability)) errs.push(`${at}: bad durability "${e.durability}"`);
    if (!BANDS.has(e.priceBand)) errs.push(`${at}: bad priceBand "${e.priceBand}"`);
    if (!TIMES.has(e.timeOfDay)) errs.push(`${at}: bad timeOfDay "${e.timeOfDay}"`);
    if (typeof e.why !== "string" || !e.why.trim()) errs.push(`${at}: no why`);
    else {
      // The render-time lint. These are hard failures, not style notes.
      if (/\d/.test(e.why)) errs.push(`${at}: number in why`);
      if (/[—–]/.test(e.why)) errs.push(`${at}: em dash in why`);
      if (/!/.test(e.why)) errs.push(`${at}: exclamation in why`);
      if (sentenceCount(e.why) > 2) errs.push(`${at}: more than two sentences`);
    }
    if (typeof e.tag !== "string" || e.tag.length > 14 || e.tag !== e.tag.toUpperCase()) {
      errs.push(`${at}: bad tag "${e.tag}"`);
    }
    if (typeof e.evidence !== "string" || e.evidence.trim().length < 40) {
      errs.push(`${at}: evidence too thin`);
    }
    if (!Array.isArray(e.styles) || !Array.isArray(e.hobbies)) errs.push(`${at}: styles/hobbies not arrays`);
  }

  const fragile = data.entries.filter((e) => e.durability === "fragile").length;
  if (fragile / data.entries.length > 0.3) {
    errs.push(`${fragile} of ${data.entries.length} entries are fragile, over the 30 percent ceiling`);
  }
  return errs;
}

function extractCities(journal) {
  const out = [];
  for (const line of journal.split("\n")) {
    if (!line.trim()) continue;
    let row;
    try { row = JSON.parse(line); } catch { continue; }
    if (row.type !== "result") continue;
    const value = row.result ?? row.value;
    // Stage-3 results are objects carrying an `assembled` JSON string.
    const blobs = [];
    if (value && typeof value === "object" && typeof value.assembled === "string") blobs.push(value.assembled);
    else if (typeof value === "string" && value.includes('"entries"') && value.includes('"checkedOn"')) blobs.push(value);
    for (const blob of blobs) {
      const cleaned = blob.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
      try {
        const data = JSON.parse(cleaned);
        if (data?.city && Array.isArray(data.entries)) out.push(data);
      } catch {
        // A city whose JSON will not parse is reported, not silently skipped.
        out.push({ __parseFailed: true, preview: cleaned.slice(0, 120) });
      }
    }
  }
  return out;
}

function regenerateRegistry() {
  const files = readdirSync(PLACES_DIR).filter((f) => f.endsWith(".json")).sort();
  const lines = files.map((f) => {
    const key = f.replace(/\.json$/, "");
    const data = JSON.parse(readFileSync(join(PLACES_DIR, f), "utf8"));
    const cityKey = data.city.toLowerCase();
    return `  "${cityKey}": () => import("./${key}.json") as unknown as Promise<{ default: CityPlaces }>,`;
  });
  const src = readFileSync(REGISTRY, "utf8");
  const BLOCK = /const LOADERS: Record<string, \(\) => Promise<\{ default: CityPlaces \}>> = \{[\s\S]*?\n\};/;
  if (!BLOCK.test(src)) {
    console.error("  ! could not find the LOADERS block to rewrite");
    return false;
  }
  const next = src.replace(
    BLOCK,
    `const LOADERS: Record<string, () => Promise<{ default: CityPlaces }>> = {\n${lines.join("\n")}\n};`,
  );
  // An unchanged registry means every city was already listed, which is
  // the normal outcome of a re-validation run, not a failure.
  if (next === src) {
    console.log(`  registry already lists all ${files.length} cities`);
    return true;
  }
  if (!dryRun) writeFileSync(REGISTRY, next);
  console.log(`  registry now lists ${files.length} cities`);
  return true;
}

let cities;
if (fileMode) {
  const raw = readFileSync(inputPath, "utf8").trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  try {
    cities = [JSON.parse(raw)];
  } catch (err) {
    console.error(`could not parse ${inputPath}: ${err.message}`);
    process.exit(1);
  }
  console.log(`validating ${inputPath}\n`);
} else {
  cities = extractCities(readFileSync(inputPath, "utf8"));
  console.log(`found ${cities.length} assembled city blobs\n`);
}

if (!existsSync(PLACES_DIR)) mkdirSync(PLACES_DIR, { recursive: true });

let written = 0;
let rejected = 0;
for (const data of cities) {
  if (data.__parseFailed) {
    console.log(`REJECT (unparseable JSON): ${data.preview}`);
    rejected++;
    continue;
  }
  const errs = validate(data);
  const slug = slugify(data.city);
  if (errs.length) {
    console.log(`REJECT ${data.city} (${data.entries?.length ?? 0} entries):`);
    for (const e of errs.slice(0, 8)) console.log(`   - ${e}`);
    if (errs.length > 8) console.log(`   ... and ${errs.length - 8} more`);
    rejected++;
    continue;
  }
  const fragile = data.entries.filter((e) => e.durability === "fragile").length;
  const inst = data.entries.filter((e) => e.durability === "institution").length;
  console.log(`OK ${data.city}: ${data.entries.length} entries (${inst} institution, ${fragile} fragile) -> ${slug}.json`);
  if (!dryRun) writeFileSync(join(PLACES_DIR, `${slug}.json`), JSON.stringify(data, null, 2));
  written++;
}

console.log(`\n${written} written, ${rejected} rejected${dryRun ? " (dry run, nothing saved)" : ""}`);
if (written > 0) regenerateRegistry();
