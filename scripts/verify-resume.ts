#!/usr/bin/env bun
/**
 * Direct verification of the resume reader (docs/resume-scanner.md).
 * Runs the same scan the Plan page renders from, over three synthetic
 * documents: a weak one, a strong one, and one with hidden text.
 *
 * bun run scripts/verify-resume.ts
 * or: npx esbuild scripts/verify-resume.ts --bundle --platform=node --format=esm \
 *       --alias:@=./src --outfile=/tmp/vr.mjs && node /tmp/vr.mjs
 */

import { scanResume } from "../src/lib/resumeScan";
import { KILL_LIST, SE_INTERN_RUBRIC, RUBRIC_INCOMPLETE } from "../src/data/resumeRubric";

const line = (s = "") => console.log(s);
let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  line(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? "  " + detail : ""}`);
}

const WEAK = `
Jordan Rivera
jordan.rivera@example.com

SUMMARY
Results-driven and detail-oriented operations professional. A passionate team player
with a proven track record of working in fast-paced environments and wearing many hats.

EXPERIENCE
Operations Coordinator, Nortide Logistics
Responsible for daily scheduling of the regional fleet and all driver assignments
Worked on the vendor onboarding process alongside the procurement team every quarter
Helped with monthly reporting for the operations director and the regional managers
Assisted with the rollout of a new dispatch tool across the northern depots
Participated in weekly planning meetings with warehouse leads and the safety officer

Logistics Assistant, Marrow Freight
Involved in the day to day coordination of inbound deliveries at the main terminal
Tasked with keeping the driver paperwork organised and filed for the compliance team
Worked on general administrative support for the dispatch desk during peak season
Helped with training new starters on the internal scheduling system when asked

EDUCATION
BA Communications, State University
`;

const STRONG = `
Sam Okonkwo
sam@example.dev · github.com/samokonkwo · linkedin.com/in/samokonkwo

EXPERIENCE
Software Engineer, Bellhaus Systems, Mar 2023 to Present
Cut median checkout latency from 840ms to 210ms by replacing the pricing lookup with a cached read path, across 2.1M weekly requests
Shipped the migration off the legacy queue in 6 weeks with zero customer-visible downtime
Owned the on-call rotation for 4 services and reduced paging volume 38 percent in two quarters

Junior Engineer, Kettle Labs, Jun 2021 to Feb 2023
Built the internal search index that 60 support agents now use daily
Wrote the test harness that raised coverage on the billing module from 41 to 88 percent

PROJECTS
Tideline, an open source rate limiter, 900 stars, used in production by 3 companies

SKILLS
TypeScript, Go, Postgres, Redis, Terraform

EDUCATION
BSc Computer Science, 2021
`;

// Zero-width joiners and soft hyphens between keywords: the pattern the
// source pipeline's documented hole rewards and this reader refuses.
const HIDDEN = STRONG + "\n" + "project​management​ agile​ scrum​ kubernetes­ aws​ leadership​ stakeholder​";

function report(name: string, text: string) {
  line(`\n=== ${name} ===`);
  const s = scanResume(text);
  line(`  hardStop: ${s.hardStop ?? "none"}`);
  const e = s.evidence;
  line(`  words=${e.wordCount} bullets=${e.bullets.length} quantified=${e.quantifiedBullets.length} duty=${e.dutyBullets.length}`);
  line(`  buzzwords=${e.buzzwordLines.map((b) => b.word).join(", ") || "none"}`);
  line(`  sections found=${e.sections.join(", ") || "none"}  missing=${e.missingSections.join(", ") || "none"}`);
  line(`  github=${e.hasGithub} portfolio=${e.hasPortfolio} email=${e.hasEmail} datedRoles=${e.datedRoles}`);
  line("  integrity:");
  for (const f of s.integrity) line(`    [${f.severity}] ${f.label}: ${f.detail.slice(0, 120)}`);
  line("  coach, cheapest first:");
  s.coach.forEach((c, i) => {
    line(`    ${String(i + 1).padStart(2, "0")}. ${c.title}  (${c.minutes} min, impact ${c.impact})`);
    if (c.before) line(`        NOW:  ${c.before.slice(0, 130)}`);
    if (c.after) line(`        NEXT: ${c.after.slice(0, 130)}`);
    line(`        need: ${c.evidence.slice(0, 130)}`);
  });
  return s;
}

const weak = report("WEAK RESUME", WEAK);
check("no score is emitted anywhere", !/\b\d{1,3}\s*\/\s*100\b/.test(JSON.stringify(weak)));
check("buzzwords are caught", weak.evidence.buzzwordLines.length >= 3);
check("duty bullets are caught", weak.evidence.dutyBullets.length >= 3);
check("coach quotes a real line", weak.coach.some((c) => c.before && WEAK.includes(c.before.slice(0, 40))));
check("no invented achievement in any rewrite", weak.coach.every((c) => !c.after || /\[/.test(c.after) || WEAK.toLowerCase().includes(c.after.slice(0, 25).toLowerCase())));
check("public-code mismatch is named, not scored", weak.coach.some((c) => /public work/i.test(c.title)));

const strong = report("STRONG RESUME", STRONG);
check("strong resume gets fewer items", strong.coach.length < weak.coach.length, `${strong.coach.length} vs ${weak.coach.length}`);
check("a clean resume still gets an answer", strong.coach.length >= 1);
check("a clean resume is not told to polish further", /depth, not editing/i.test(strong.coach[0]?.title ?? ""), strong.coach[0]?.title);
check("public work is detected", strong.evidence.hasGithub);
check("dated roles detected", strong.evidence.datedRoles >= 2);

const hidden = report("HIDDEN TEXT", HIDDEN);
check("hidden characters raise a high finding", hidden.integrity.some((f) => f.severity === "high"));
check("stripping it is the first thing to do", /invisible/i.test(hidden.coach[0]?.title ?? ""), hidden.coach[0]?.title);

line("\n=== SHORT / UNREADABLE FILE ===");
const stub = scanResume("Jordan Rivera\nresume");
line(`  hardStop: ${stub.hardStop}`);
check("parser failure reads as a parser failure", !!stub.hardStop && /parsing problem/.test(stub.hardStop));
check("no coaching on an unreadable file", stub.coach.length === 0);

line("\n=== RUBRIC MANIFEST ===");
line(`  role: ${SE_INTERN_RUBRIC.role}`);
for (const c of SE_INTERN_RUBRIC.categories) line(`  ${c.id}: ${c.max} pts  (${c.source})`);
line(`  unspecified: ${SE_INTERN_RUBRIC.unspecifiedPoints} pts`);
line(`  RUBRIC_INCOMPLETE: ${RUBRIC_INCOMPLETE}`);
check("documented weights sum to 65", SE_INTERN_RUBRIC.categories.reduce((s, c) => s + c.max, 0) === 65);
check("unspecified points are declared, not guessed", SE_INTERN_RUBRIC.unspecifiedPoints === 35);
check("scoring is disabled while the rubric is incomplete", RUBRIC_INCOMPLETE === true);

line("\n=== KILL LIST ===");
KILL_LIST.forEach((k, i) => line(`  ${i + 1}. "${k.claim}" -> ${k.correction.slice(0, 110)}`));
check("kill list has the ATS folklore line", KILL_LIST.some((k) => /ATS/i.test(k.claim)));

line();
line(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
if (failures > 0) process.exit(1);
