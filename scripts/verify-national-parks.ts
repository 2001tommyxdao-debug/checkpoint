#!/usr/bin/env bun
/**
 * Validates every researched national park file against the rules the
 * ingest script enforces at write time, as a whole-dataset sanity pass
 * after concurrent writes.
 *
 * npx esbuild scripts/verify-national-parks.ts --bundle --platform=node --format=esm \
 *   --alias:@=./src --outfile=/tmp/vnp.mjs && node /tmp/vnp.mjs
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { NationalPark } from "../src/data/national-parks/registry";

const DIR = join(process.cwd(), "src/data/national-parks");
const line = (s = "") => console.log(s);
let failures = 0;
const check = (label: string, ok: boolean, detail = "") => {
  if (!ok) failures++;
  line(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? "  " + detail : ""}`);
};

const TYPES = new Set(["out-and-back", "loop", "point-to-point"]);
const DIFFICULTY = new Set(["easy", "moderate", "strenuous"]);

const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
line(`${files.length} park files found\n`);

for (const f of files) {
  const data = JSON.parse(readFileSync(join(DIR, f), "utf8")) as NationalPark;
  line(`=== ${data.park} ===`);
  check("has park name", !!data.park);
  check("has at least one state", Array.isArray(data.states) && data.states.length > 0);
  check("checkedOn looks like a date", /^\d{4}-\d{2}-\d{2}$/.test(data.checkedOn ?? ""));
  check("overview present", typeof data.overview === "string" && data.overview.trim().length > 40);
  check("importantToKnow has at least 3 items", Array.isArray(data.importantToKnow) && data.importantToKnow.length >= 3);
  check("at least 3 hikes", Array.isArray(data.hikes) && data.hikes.length >= 3, `${data.hikes?.length ?? 0} hikes`);

  const names = (data.hikes ?? []).map((h) => h.name?.toLowerCase());
  check("hike names unique", new Set(names).size === names.length);
  check(
    "every hike has valid distance/elevation/time",
    (data.hikes ?? []).every(
      (h) =>
        typeof h.distanceMiles === "number" && h.distanceMiles > 0 &&
        typeof h.elevationGainFeet === "number" && h.elevationGainFeet >= 0 &&
        typeof h.estimatedTimeHours === "number" && h.estimatedTimeHours > 0,
    ),
  );
  check("every hike has a valid type", (data.hikes ?? []).every((h) => TYPES.has(h.type)));
  check("every hike has a valid difficulty", (data.hikes ?? []).every((h) => DIFFICULTY.has(h.difficulty)));
  check("every hike carries evidence", (data.hikes ?? []).every((h) => (h.evidence ?? "").trim().length >= 30));
  check(
    "no fabricated URLs in evidence",
    (data.hikes ?? []).every((h) => !/https?:\/\//i.test(h.evidence ?? "")),
  );
  check("difficulty mix isn't all one grade", new Set((data.hikes ?? []).map((h) => h.difficulty)).size > 1 || (data.hikes?.length ?? 0) < 4);
  line();
}

line(failures === 0 ? "ALL CHECKS PASSED" : `${failures} FAILURES`);
if (failures > 0) process.exit(1);
