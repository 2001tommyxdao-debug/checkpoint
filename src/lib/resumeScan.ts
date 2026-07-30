/**
 * The resume reader: evidence, integrity, and coaching.
 *
 * Implements the parts of docs/resume-scanner.md that do not depend on
 * the role reference pack:
 *   - the integrity audit (the source pipeline's documented hole, where
 *     hidden PDF text inflates a score)
 *   - evidence extraction from the resume text
 *   - the COACH layer: ranked rewrites, each anchored to a line that is
 *     actually in the document
 *
 * It deliberately does NOT emit a rubric score. See RUBRIC_INCOMPLETE in
 * src/data/resumeRubric.ts: two of the rubric's category weights are
 * documented and the remaining thirty-five points are not, and a score
 * built on a guessed weight reads exactly as authoritative as a real one.
 *
 * Everything here is deterministic and runs on the client. No upload
 * leaves the device for this pass.
 */

import { SE_INTERN_RUBRIC, RUBRIC_INCOMPLETE, PUBLIC_CODE_SHARE } from "../data/resumeRubric";

export type IntegrityFinding = {
  severity: "high" | "note";
  label: string;
  detail: string;
};

export type Evidence = {
  wordCount: number;
  bullets: string[];
  quantifiedBullets: string[];
  dutyBullets: string[];
  buzzwordLines: { word: string; line: string }[];
  sections: string[];
  missingSections: string[];
  hasGithub: boolean;
  hasPortfolio: boolean;
  hasLinkedin: boolean;
  hasEmail: boolean;
  datedRoles: number;
  yearSpan: [number, number] | null;
};

export type CoachItem = {
  /** What to change. Imperative. */
  title: string;
  /** Why it matters, in one or two plain sentences. */
  why: string;
  /** The line as it stands, quoted from the document. Null when the fix is structural. */
  before: string | null;
  /** The rewrite. Placeholders in brackets are facts only the person has. */
  after: string | null;
  /** What has to be true before the rewrite is honest. */
  evidence: string;
  /** Rough effort, minutes. Ranking is impact per minute, not impact. */
  minutes: number;
  /** 1 to 5. Used only for ranking, never shown as a score. */
  impact: number;
};

export type ScanResult = {
  ok: boolean;
  /** Set when the document produced almost nothing: a parser failure must not read as a judgment on the person. */
  hardStop: string | null;
  integrity: IntegrityFinding[];
  evidence: Evidence;
  coach: CoachItem[];
  rubricNote: string;
};

const INVISIBLE = /[​-‏⁠-⁤﻿­]/g;

const BUZZWORDS = [
  "results-driven", "results driven", "team player", "detail-oriented", "detail oriented",
  "synergy", "hardworking", "hard-working", "passionate", "motivated", "dynamic",
  "responsible for", "go-getter", "self-starter", "proven track record",
  "think outside", "fast-paced", "fast paced", "wear many hats", "rockstar", "ninja",
];

const DUTY_OPENERS = [
  "responsible for", "worked on", "helped with", "assisted", "participated in",
  "tasked with", "involved in", "duties included", "in charge of",
];

const EXPECTED_SECTIONS = ["experience", "education", "skills", "projects"];

const ACTION_VERB =
  /\b(built|led|shipped|wrote|designed|owned|reduced|grew|cut|ran|managed|created|launched|delivered|improved|increased|decreased|migrated|automated|coordinated|supported|developed|implemented|maintained|analy[sz]ed|drove|scaled|trained|hired|negotiated|rolled|resolved|responsible|worked|helped|assisted|participated|tasked|involved)\b/i;

/**
 * A skills line is not a bullet. Neither is a heading or a contact line,
 * and treating one as a bullet produces the worst kind of advice: "put a
 * number on this", pointing at a list of languages.
 */
function looksLikeBullet(l: string): boolean {
  if (l.length < 28 || l.length > 300) return false;
  if (/:$/.test(l)) return false;
  if (!/^[A-Za-z(]/.test(l)) return false;
  if (l === l.toUpperCase()) return false;
  if (/@|https?:\/\/|github\.com|linkedin\.com/i.test(l)) return false;
  const commas = (l.match(/,/g) || []).length;
  if (commas >= 3 && !ACTION_VERB.test(l)) return false;
  // A real bullet does something: it has a verb, a figure, or at least
  // sentence punctuation. A run of bare terms is a keyword block, and
  // coaching it ("put a number on this") is worse than ignoring it.
  if (!ACTION_VERB.test(l) && !/\d/.test(l) && !/[.;]/.test(l)) return false;
  return true;
}

function bulletsFrom(text: string): string[] {
  const marked = text.match(/^[ \t]*[•\-•●\*▪]\s*.+$/gm) || [];
  if (marked.length >= 3) {
    return marked
      .map((b) => b.replace(/^[ \t]*[•\-•●\*▪]\s*/, "").trim())
      .filter((b) => b.length > 0 && looksLikeBullet(b));
  }
  // PDF extraction often loses bullet glyphs. Fall back to lines that read
  // like bullets rather than like a header or a skills list.
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(looksLikeBullet);
}

function hasNumber(s: string): boolean {
  return /\b\d[\d,.]*\s*(%|percent|k\b|m\b|x\b)?/i.test(s);
}

function lineContaining(text: string, needle: string): string | null {
  const lines = text.split(/\r?\n/);
  const found = lines.find((l) => l.toLowerCase().includes(needle));
  return found ? found.trim().slice(0, 220) : null;
}

/**
 * The integrity audit.
 *
 * The source pipeline has a documented hole: text that a human cannot see
 * in the PDF still reaches the scorer, so hidden keywords inflate a score.
 * We detect what a text layer can reveal and say plainly what it cannot.
 * A finding is reported to the user and never used to raise anything.
 */
export function integrityAudit(text: string): IntegrityFinding[] {
  const out: IntegrityFinding[] = [];

  const invisible = text.match(INVISIBLE);
  if (invisible && invisible.length > 4) {
    out.push({
      severity: "high",
      label: "Invisible characters in the document",
      detail: `${invisible.length} zero-width or soft-hyphen characters found. Sometimes this is a copy-paste artifact. Sometimes it is keyword stuffing a reader cannot see. Either way, strip it: a screener that catches it treats the whole document as suspect.`,
    });
  }

  // Keyword stuffing: a long comma-separated run with no verb reads as a
  // block of terms rather than a sentence.
  const runs = text.match(/(?:[A-Za-z+#.]+(?:\s[A-Za-z+#.]+){0,2},\s*){9,}[A-Za-z+#.]+/g) || [];
  const stuffed = runs.filter((r) => !/\b(built|led|shipped|wrote|designed|owned|reduced|grew)\b/i.test(r));
  if (stuffed.length) {
    out.push({
      severity: "note",
      label: "A long keyword run",
      detail: `One block lists ${stuffed[0].split(",").length} comma-separated terms with no verb. A skills line is fine; a wall of terms is what stuffing looks like, and it costs you the line a human would have read.`,
    });
  }

  // Repeated identical long lines are a common artifact of white-on-white blocks.
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 40);
  const seen = new Map<string, number>();
  for (const l of lines) seen.set(l, (seen.get(l) ?? 0) + 1);
  const dupes = [...seen.entries()].filter(([, n]) => n > 2);
  if (dupes.length) {
    out.push({
      severity: "note",
      label: "A line that repeats",
      detail: `"${dupes[0][0].slice(0, 60)}" appears ${dupes[0][1]} times. Usually a template artifact, occasionally a hidden block.`,
    });
  }

  out.push({
    severity: "note",
    label: "What this check cannot see",
    detail:
      "We read the text layer, so we can catch invisible characters and stuffing patterns. We cannot see white-on-white text, a zero-size font, or text behind an image. If someone offered to add any of those, that is the offer to walk away from.",
  });

  return out;
}

export function extractEvidence(text: string): Evidence {
  const clean = text.replace(INVISIBLE, "");
  const wordCount = clean.split(/\s+/).filter(Boolean).length;
  const bullets = bulletsFrom(clean);
  const quantifiedBullets = bullets.filter(hasNumber);
  const dutyBullets = bullets.filter((b) =>
    DUTY_OPENERS.some((d) => b.toLowerCase().startsWith(d)),
  );

  const lower = clean.toLowerCase();
  const buzzwordLines: { word: string; line: string }[] = [];
  for (const w of BUZZWORDS) {
    if (lower.includes(w)) {
      const line = lineContaining(clean, w);
      buzzwordLines.push({ word: w, line: line ?? w });
    }
  }

  const sections = EXPECTED_SECTIONS.filter((s) => new RegExp(`\\b${s}\\b`, "i").test(clean));
  const missingSections = EXPECTED_SECTIONS.filter((s) => !sections.includes(s));

  const years = Array.from(new Set((clean.match(/20[0-2]\d/g) || []).map((y) => parseInt(y, 10)))).sort();
  // "2021 to 2023", "Mar 2023 to Present", "Jun 2021 - Feb 2023".
  const datedRoles = (
    clean.match(
      /\b(19|20)\d{2}\s*(?:to|through|until|[-–—])\s*(?:[A-Za-z]{3,9}\.?\s*)?((19|20)\d{2}|present|current)/gi,
    ) || []
  ).length;

  return {
    wordCount,
    bullets,
    quantifiedBullets,
    dutyBullets,
    buzzwordLines,
    sections,
    missingSections,
    hasGithub: /github\.com/i.test(clean),
    hasPortfolio: /(portfolio|personal site|\.dev\b|\.io\b|behance|dribbble)/i.test(clean),
    hasLinkedin: /linkedin\.com/i.test(clean),
    hasEmail: /[\w.+-]+@[\w-]+\.[\w.]+/.test(clean),
    datedRoles,
    yearSpan: years.length > 1 ? [years[0], years[years.length - 1]] : null,
  };
}

/**
 * COACH. Every item is anchored to a line the document actually contains,
 * or to a structural fact about it. Rewrites keep the person's own claim
 * and add the shape a reader needs; bracketed placeholders are facts only
 * they have, and we say what evidence makes each rewrite true.
 *
 * Ranked by impact per minute, which is not the same as impact.
 */
export function coachItems(ev: Evidence, integrity: IntegrityFinding[]): CoachItem[] {
  const items: CoachItem[] = [];

  const hidden = integrity.find((f) => f.severity === "high");
  if (hidden) {
    items.push({
      title: "Strip the invisible characters before anything else",
      why: "Hidden text is the one finding that can sink an application on its own, and it takes two minutes to remove.",
      before: null,
      after: null,
      evidence: "Open the file, select all, paste into a plain text editor, and rebuild the formatting from there.",
      minutes: 10,
      impact: 5,
    });
  }

  for (const b of ev.buzzwordLines.slice(0, 3)) {
    items.push({
      title: `Cut "${b.word}"`,
      why: "It is a claim with no evidence attached, and every reader has learned to skip the sentence it lives in.",
      before: b.line,
      after: `[The same claim, said as a result: what changed, by how much, over what period.]`,
      evidence: `Find the number behind the claim. If there is no number, the sentence is describing an intention rather than an outcome, and it should go.`,
      minutes: 10,
      impact: 3,
    });
  }

  const unquantified = ev.bullets.filter((b) => !hasNumber(b));
  if (unquantified.length) {
    const sample = ev.dutyBullets[0] ?? unquantified[0];
    items.push({
      title: `Put a number on ${unquantified.length} of your ${ev.bullets.length} bullets`,
      why: "A bullet without a number is a job description. A bullet with one is a result, and it is the single highest-yield edit on the page.",
      before: sample.slice(0, 220),
      after: `${sample.replace(/^(responsible for|worked on|helped with|assisted( with)?|participated in|tasked with|involved in|in charge of)\s*/i, "").replace(/^./, (c) => c.toUpperCase()).slice(0, 160)}, [NUMBER] [UNIT] over [TIME PERIOD].`,
      evidence:
        "Dig up the real figure: tickets closed, users served, hours saved, error rate, revenue, headcount, cycle time. An honest range beats a precise invention.",
      minutes: 45,
      impact: 5,
    });
  }

  if (ev.dutyBullets.length) {
    items.push({
      title: `Start ${ev.dutyBullets.length} bullet${ev.dutyBullets.length === 1 ? "" : "s"} with a verb`,
      why: '"Responsible for" hides who did the work. The verb-first version is shorter and says the same thing with more credit.',
      before: ev.dutyBullets[0].slice(0, 220),
      after: ev.dutyBullets[0]
        .replace(/^(responsible for|worked on|helped with|assisted( with)?|participated in|tasked with|involved in|in charge of)\s*/i, "")
        .replace(/^./, (c) => c.toUpperCase())
        .slice(0, 220),
      evidence: "No new evidence needed. This one is pure editing.",
      minutes: 15,
      impact: 3,
    });
  }

  if (ev.wordCount > 650) {
    items.push({
      title: `Cut to one page (currently about ${ev.wordCount} words)`,
      why: "The first screen is about eleven seconds. Length costs you attention on the lines that would have earned the call.",
      before: null,
      after: null,
      evidence:
        "Delete the oldest role's bullets down to one line, and merge any two bullets that describe the same result.",
      minutes: 40,
      impact: 4,
    });
  }

  if (!ev.datedRoles) {
    items.push({
      title: "Add month and year to every role",
      why: "A reader who cannot place you in time assumes the worst about the gap they cannot see.",
      before: null,
      after: "[Role] · [Company] · [Mon YYYY] to [Mon YYYY or Present]",
      evidence: "Your own record. Approximate months are fine; missing ones are not.",
      minutes: 10,
      impact: 3,
    });
  }

  for (const s of ev.missingSections) {
    items.push({
      title: `Add a ${s} section`,
      why: `A reader looks for ${s} in a fixed place. When it is missing they do not go hunting.`,
      before: null,
      after: null,
      evidence: `List what is already true. A ${s} section that pads is worse than none.`,
      minutes: 20,
      impact: s === "projects" ? 4 : 2,
    });
  }

  if (!ev.hasGithub && !ev.hasPortfolio) {
    items.push({
      title: "Decide whether public work is your game at all",
      why: `${PUBLIC_CODE_SHARE} of this particular rubric depend on code a stranger can open. That is a fact about the rubric, not about you: if your strongest work is in a private company repository, this rubric is the wrong lens and the honest move is to change the lens, not the resume.`,
      before: null,
      after: null,
      evidence:
        "Either publish one thing you already built with a readme that says what you decided and why, or target roles that screen on shipped systems rather than public repositories. Both are real answers. Faking the first is not.",
      minutes: 240,
      impact: 5,
    });
  }

  if (!ev.hasEmail) {
    items.push({
      title: "Put a working email in the header",
      why: "It is the only line on the page that has to survive a parser, and it is the one people forget to check.",
      before: null,
      after: null,
      evidence: "Plain text, not an image, not a link with no address behind it.",
      minutes: 5,
      impact: 4,
    });
  }

  // A document with nothing cheap left still deserves an answer. Silence
  // reads as "we found nothing", which is not the same as "the remaining
  // work is not on this page".
  if (items.length === 0) {
    items.push({
      title: "Nothing cheap left. The next gain is depth, not editing",
      why: "The bullets carry numbers, the structure is readable, and the links are there. Further polish on this page has stopped paying.",
      before: null,
      after: null,
      evidence:
        "Pick the single strongest thing you have shipped and write two paragraphs somewhere public: the problem, and the call you made that a reasonable person could have made differently. That is what the next reader is actually testing for.",
      minutes: 90,
      impact: 4,
    });
  }

  // Impact per minute, then impact, so a five-minute fix outranks an
  // afternoon that scores the same.
  return items.sort((a, b) => b.impact / b.minutes - a.impact / a.minutes || b.impact - a.impact);
}

export function scanResume(text: string): ScanResult {
  const raw = String(text ?? "");
  const integrity = integrityAudit(raw);
  const evidence = extractEvidence(raw);

  // Hard stop rather than a low report: when extraction produces almost
  // nothing, the document did not fail, the parser did. The second clause
  // catches the scan-of-a-photo case, where a few words come through and
  // no structure does.
  const unreadable =
    evidence.wordCount < 60 || (evidence.wordCount < 140 && evidence.sections.length === 0);
  const hardStop = unreadable
    ? "We could not read enough of this file to say anything useful, which is a parsing problem and not a judgment on the resume. Try exporting it as a text-based PDF or a .docx rather than a scan or an image."
    : null;

  const rubricNote = RUBRIC_INCOMPLETE
    ? `No score is shown. Two of this rubric's category weights are documented (open source ${SE_INTERN_RUBRIC.categories[0].max}, self projects ${SE_INTERN_RUBRIC.categories[1].max}); the other ${SE_INTERN_RUBRIC.unspecifiedPoints} points live in a role reference file that is not in this build. A number built on a guessed weight would read exactly as confident as a real one.`
    : "";

  return {
    ok: !hardStop,
    hardStop,
    integrity,
    evidence,
    coach: hardStop ? [] : coachItems(evidence, integrity),
    rubricNote,
  };
}
