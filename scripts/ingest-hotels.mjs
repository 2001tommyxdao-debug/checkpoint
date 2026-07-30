#!/usr/bin/env node
/**
 * Lean ingest for the hotel picks dataset. Deliberately lighter-weight
 * than ingest-places.mjs: no adversarial-verification schema, no fragile
 * ratio ceiling, no sentence-counting on prose. A handful of curated,
 * currently-real hotels per city, not an exhaustive researched corpus.
 *
 *   node scripts/ingest-hotels.mjs <city.json> --file [--dry]
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "src/data/hotels");
const REGISTRY = join(DIR, "registry.ts");

const inputPath = process.argv[2];
const dryRun = process.argv.includes("--dry");
if (!inputPath || !process.argv.includes("--file")) {
  console.error("usage: node scripts/ingest-hotels.mjs <city.json> --file [--dry]");
  process.exit(1);
}

const slugify = (s) =>
  String(s).trim().toLowerCase().replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const BANDS = new Set(["budget", "mid", "luxury"]);

function validate(data) {
  const errs = [];
  if (!data?.city) errs.push("missing city");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.checkedOn ?? "")) errs.push("missing/bad checkedOn");
  if (!Array.isArray(data.hotels) || data.hotels.length < 4) errs.push("need at least 4 hotels");
  const seen = new Set();
  for (const [i, h] of (data.hotels ?? []).entries()) {
    const at = `hotel ${i} (${h?.name ?? "unnamed"})`;
    if (!h?.name) { errs.push(`${at}: no name`); continue; }
    const key = h.name.toLowerCase();
    if (seen.has(key)) errs.push(`${at}: duplicate name`);
    seen.add(key);
    if (!h.area) errs.push(`${at}: no area`);
    if (!BANDS.has(h.priceBand)) errs.push(`${at}: bad priceBand "${h.priceBand}"`);
    if (typeof h.why !== "string" || h.why.trim().length < 15) errs.push(`${at}: why too thin`);
    if (typeof h.bookAhead !== "boolean") errs.push(`${at}: bookAhead must be boolean`);
  }
  return errs;
}

function regenerateRegistry() {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
  const lines = files.map((f) => {
    const key = f.replace(/\.json$/, "");
    const data = JSON.parse(readFileSync(join(DIR, f), "utf8"));
    return `  "${data.city.toLowerCase()}": () => import("./${key}.json") as unknown as Promise<{ default: CityHotels }>,`;
  });
  const src = readFileSync(REGISTRY, "utf8");
  const BLOCK = /const LOADERS: Record<string, \(\) => Promise<\{ default: CityHotels \}>> = \{[\s\S]*?\n\};/;
  const next = src.replace(BLOCK, `const LOADERS: Record<string, () => Promise<{ default: CityHotels }>> = {\n${lines.join("\n")}\n};`);
  if (next !== src && !dryRun) writeFileSync(REGISTRY, next);
  console.log(`  registry lists ${files.length} cities`);
}

const raw = readFileSync(inputPath, "utf8").trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
let data;
try { data = JSON.parse(raw); } catch (e) { console.error(`parse error: ${e.message}`); process.exit(1); }

if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
const errs = validate(data);
const slug = slugify(data.city || "unknown");
if (errs.length) {
  console.log(`REJECT ${data.city}:`);
  errs.slice(0, 8).forEach((e) => console.log(`   - ${e}`));
  process.exit(1);
}
console.log(`OK ${data.city}: ${data.hotels.length} hotels -> ${slug}.json`);
if (!dryRun) writeFileSync(join(DIR, `${slug}.json`), JSON.stringify(data, null, 2));
regenerateRegistry();
