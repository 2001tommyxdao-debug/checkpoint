#!/usr/bin/env node
/**
 * Explode the national park hikes dataset into a browsable knowledge base.
 *
 * Mirrors build-places-kb.mjs: one folder per park, one markdown file per
 * hike, plus a park index. The JSON in src/data/national-parks/ remains
 * the source of truth — this output is DERIVED, regenerate rather than
 * hand-edit it.
 *
 *   node scripts/build-national-parks-kb.mjs [--clean]
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PARKS_DIR = join(ROOT, "src/data/national-parks");
const KB_DIR = join(ROOT, "docs/national-parks-kb");
const clean = process.argv.includes("--clean");

const slugify = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "entry";

const yamlStr = (s) => (/[:#\[\]{}|>*&!%@`"']/.test(s) ? JSON.stringify(s) : s);

if (clean && existsSync(KB_DIR)) rmSync(KB_DIR, { recursive: true });
mkdirSync(KB_DIR, { recursive: true });

const files = existsSync(PARKS_DIR) ? readdirSync(PARKS_DIR).filter((f) => f.endsWith(".json")).sort() : [];

const rows = [];
let hikeFiles = 0;

for (const f of files) {
  const data = JSON.parse(readFileSync(join(PARKS_DIR, f), "utf8"));
  const slug = f.replace(/\.json$/, "");
  const dir = join(KB_DIR, slug);
  mkdirSync(dir, { recursive: true });

  const difficultyMix = data.hikes.reduce((acc, h) => {
    acc[h.difficulty] = (acc[h.difficulty] ?? 0) + 1;
    return acc;
  }, {});

  const indexLines = [
    `# ${data.park}`,
    "",
    `States: ${data.states.join(", ")} · Checked: ${data.checkedOn} · ${data.hikes.length} hikes`,
    "",
    data.overview,
    "",
    "## Before you go",
    "",
    ...data.importantToKnow.map((s) => `- ${s}`),
    "",
    "## Hikes",
    "",
    "| Hike | Distance | Type | Difficulty | Elevation gain | Est. time |",
    "| --- | --- | --- | --- | --- | --- |",
    ...data.hikes.map(
      (h) =>
        `| [${h.name}](${slugify(h.name)}.md) | ${h.distanceMiles} mi | ${h.type} | ${h.difficulty} | ${h.elevationGainFeet} ft | ${h.estimatedTimeHours} hr |`,
    ),
    "",
  ];
  if (data.thin?.length) {
    indexLines.push("## Thin coverage", "", ...data.thin.map((s) => `- ${s}`), "");
  }
  if (data.dropped_note) {
    indexLines.push("## Dropped during verification", "", data.dropped_note, "");
  }
  writeFileSync(join(dir, "_park.md"), indexLines.join("\n"));

  for (const h of data.hikes) {
    const hSlug = slugify(h.name);
    const body = [
      `---`,
      `name: ${yamlStr(h.name)}`,
      `park: ${yamlStr(data.park)}`,
      `trailhead: ${yamlStr(h.trailhead)}`,
      `distanceMiles: ${h.distanceMiles}`,
      `type: ${h.type}`,
      `difficulty: ${h.difficulty}`,
      `elevationGainFeet: ${h.elevationGainFeet}`,
      `estimatedTimeHours: ${h.estimatedTimeHours}`,
      `---`,
      "",
      `# ${h.name}`,
      "",
      `Trailhead: ${h.trailhead} · ${h.distanceMiles} mi ${h.type} · ${h.difficulty} · ${h.elevationGainFeet} ft gain · about ${h.estimatedTimeHours} hr`,
      "",
      h.why,
      "",
      `**Know before you go:** ${h.importantToKnow}`,
      "",
      `**Evidence:** ${h.evidence}`,
      "",
    ].join("\n");
    writeFileSync(join(dir, `${hSlug}.md`), body);
    hikeFiles++;
  }

  rows.push({
    park: data.park,
    slug,
    hikes: data.hikes.length,
    difficultyMix,
  });
}

const readme = [
  "# National park hikes knowledge base",
  "",
  "One folder per park, one markdown file per hike plus a `_park.md` index.",
  "",
  "**This tree is DERIVED. Regenerate it, do not hand-edit it:**",
  "",
  "```bash",
  "node scripts/build-national-parks-kb.mjs --clean",
  "```",
  "",
  "The source of truth is `src/data/national-parks/<slug>.json`. Edit there",
  "and rerun. Validate a single park with:",
  "",
  "```bash",
  "node scripts/ingest-national-parks.mjs src/data/national-parks/<slug>.json --file",
  "```",
  "",
  `## Shipped (${rows.length})`,
  "",
  "| Park | Hikes | Difficulty mix |",
  "| --- | --- | --- |",
  ...rows.map(
    (r) =>
      `| [${r.park}](${r.slug}/_park.md) | ${r.hikes} | ${Object.entries(r.difficultyMix).map(([k, v]) => `${v} ${k}`).join(", ")} |`,
  ),
  "",
].join("\n");
writeFileSync(join(KB_DIR, "README.md"), readme);

console.log(`${rows.length} parks (${hikeFiles} hike files) -> docs/national-parks-kb/`);
