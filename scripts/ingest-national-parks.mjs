#!/usr/bin/env node
/**
 * Ingest one researched national park file.
 *
 * Same philosophy as ingest-places.mjs: validation is a gate, not a
 * warning. A park file that fails is not written, because a bad file
 * (an invented trail, a fabricated distance) is worse than a missing one.
 *
 * Unlike the places dataset, trail facts are numeric by nature — distance,
 * elevation, estimated time — so this validator does not forbid digits in
 * prose fields. It still forbids fabricated evidence and structural holes.
 *
 *   node scripts/ingest-national-parks.mjs <park.json> --file [--dry]
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PARKS_DIR = join(ROOT, "src/data/national-parks");
const REGISTRY = join(PARKS_DIR, "registry.ts");

const inputPath = process.argv[2];
const dryRun = process.argv.includes("--dry");
if (!inputPath || !process.argv.includes("--file")) {
  console.error("usage: node scripts/ingest-national-parks.mjs <park.json> --file [--dry]");
  process.exit(1);
}

const slugify = (s) =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/national park/i, "")
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const TYPES = new Set(["out-and-back", "loop", "point-to-point"]);
const DIFFICULTY = new Set(["easy", "moderate", "strenuous"]);
const sentenceCount = (s) => (s.trim().match(/[.?]+(?=\s|$)/g) || [""]).length;

function validate(data) {
  const errs = [];
  if (!data || typeof data !== "object") return ["not an object"];
  if (!data.park) errs.push("missing park");
  if (!Array.isArray(data.states) || data.states.length === 0) errs.push("missing states array");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.checkedOn ?? "")) errs.push("missing or malformed checkedOn");
  if (typeof data.overview !== "string" || data.overview.trim().length < 40) {
    errs.push("overview missing or too thin");
  }
  if (!Array.isArray(data.importantToKnow) || data.importantToKnow.length < 3) {
    errs.push("importantToKnow needs at least 3 items (access/fees, season, wildlife or altitude)");
  }
  if (!Array.isArray(data.hikes)) return [...errs, "missing hikes array"];
  if (data.hikes.length < 3) errs.push(`only ${data.hikes.length} hikes, expected at least 3`);

  const seen = new Set();
  for (const [i, h] of data.hikes.entries()) {
    const at = `hike ${i} (${h?.name ?? "unnamed"})`;
    if (!h?.name) { errs.push(`${at}: no name`); continue; }
    const key = h.name.toLowerCase();
    if (seen.has(key)) errs.push(`${at}: duplicate name`);
    seen.add(key);

    if (!h.trailhead) errs.push(`${at}: no trailhead`);
    if (typeof h.distanceMiles !== "number" || !(h.distanceMiles > 0)) {
      errs.push(`${at}: bad distanceMiles "${h.distanceMiles}"`);
    }
    if (!TYPES.has(h.type)) errs.push(`${at}: bad type "${h.type}"`);
    if (!DIFFICULTY.has(h.difficulty)) errs.push(`${at}: bad difficulty "${h.difficulty}"`);
    if (typeof h.elevationGainFeet !== "number" || h.elevationGainFeet < 0) {
      errs.push(`${at}: bad elevationGainFeet "${h.elevationGainFeet}"`);
    }
    if (typeof h.estimatedTimeHours !== "number" || !(h.estimatedTimeHours > 0)) {
      errs.push(`${at}: bad estimatedTimeHours "${h.estimatedTimeHours}"`);
    }
    if (typeof h.why !== "string" || !h.why.trim()) errs.push(`${at}: no why`);
    else if (sentenceCount(h.why) > 3) errs.push(`${at}: why runs past three sentences`);
    if (typeof h.importantToKnow !== "string" || !h.importantToKnow.trim()) {
      errs.push(`${at}: no importantToKnow`);
    }
    if (typeof h.evidence !== "string" || h.evidence.trim().length < 30) {
      errs.push(`${at}: evidence too thin`);
    }
    if (/https?:\/\//i.test(h.evidence ?? "")) errs.push(`${at}: evidence looks like a fabricated URL`);
  }
  return errs;
}

function regenerateRegistry() {
  const files = readdirSync(PARKS_DIR).filter((f) => f.endsWith(".json")).sort();
  const lines = files.map((f) => {
    const key = f.replace(/\.json$/, "");
    const data = JSON.parse(readFileSync(join(PARKS_DIR, f), "utf8"));
    const parkKey = data.park.toLowerCase();
    return `  "${parkKey}": () => import("./${key}.json") as unknown as Promise<{ default: NationalPark }>,`;
  });
  const src = readFileSync(REGISTRY, "utf8");
  const BLOCK = /const LOADERS: Record<string, \(\) => Promise<\{ default: NationalPark \}>> = \{[\s\S]*?\n\};/;
  if (!BLOCK.test(src)) {
    console.error("  ! could not find the LOADERS block to rewrite");
    return false;
  }
  const next = src.replace(
    BLOCK,
    `const LOADERS: Record<string, () => Promise<{ default: NationalPark }>> = {\n${lines.join("\n")}\n};`,
  );
  if (next === src) {
    console.log(`  registry already lists all ${files.length} parks`);
    return true;
  }
  if (!dryRun) writeFileSync(REGISTRY, next);
  console.log(`  registry now lists ${files.length} parks`);
  return true;
}

const raw = readFileSync(inputPath, "utf8").trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
let data;
try {
  data = JSON.parse(raw);
} catch (err) {
  console.error(`could not parse ${inputPath}: ${err.message}`);
  process.exit(1);
}

if (!existsSync(PARKS_DIR)) mkdirSync(PARKS_DIR, { recursive: true });

const errs = validate(data);
const slug = slugify(data.park || "unknown");
if (errs.length) {
  console.log(`REJECT ${data.park} (${data.hikes?.length ?? 0} hikes):`);
  for (const e of errs.slice(0, 10)) console.log(`   - ${e}`);
  if (errs.length > 10) console.log(`   ... and ${errs.length - 10} more`);
  console.log(`\n0 written, 1 rejected${dryRun ? " (dry run)" : ""}`);
  process.exit(1);
}

console.log(`OK ${data.park}: ${data.hikes.length} hikes -> ${slug}.json`);
if (!dryRun) writeFileSync(join(PARKS_DIR, `${slug}.json`), JSON.stringify(data, null, 2));
console.log(`\n1 written, 0 rejected${dryRun ? " (dry run, nothing saved)" : ""}`);
regenerateRegistry();
