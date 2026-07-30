/**
 * The resume-scanner rubric, as a swappable manifest.
 *
 * Ported from the Checkpoint Resume Scanner spec (docs/resume-scanner.md),
 * which is itself a port of interviewstreet/hiring-agent (HackerRank, MIT).
 * A role is a manifest plus a system message plus a criteria prompt; this
 * file is the manifest half, and it stays swappable exactly as the source
 * intends.
 *
 * Read the honesty note below before adding a number to it.
 */

export type RubricCategory = {
  id: string;
  label: string;
  /** Points out of the 100-point base. */
  max: number;
  /** What the category rewards, in the source's terms. */
  rewards: string;
  /** True when the points depend on publicly visible code. */
  publicCodeDependent: boolean;
  /** Where the weight came from. Never leave this blank. */
  source: string;
};

/**
 * HONESTY NOTE, load-bearing.
 *
 * The spec we hold documents two weights explicitly (open_source 35,
 * self_projects 30) and states that these two are 65 of the 100 base
 * points. The remaining 35 points live in the role's reference file
 * (references/02-role-software-engineering-intern.md), which is not in
 * this repo. Those points are represented here as one unscored bucket
 * rather than guessed at, because a guessed weight would produce a score
 * that reads exactly as authoritative as a real one.
 *
 * Until that reference file lands, this app reports evidence and coaching
 * and does NOT report a rubric score. See `RUBRIC_INCOMPLETE`.
 */
export const RUBRIC_INCOMPLETE = true;

export const SE_INTERN_RUBRIC: {
  role: string;
  basePoints: number;
  categories: RubricCategory[];
  unspecifiedPoints: number;
  bonusCap: number | null;
} = {
  role: "software-engineering-intern",
  basePoints: 100,
  categories: [
    {
      id: "open_source",
      label: "Open source",
      max: 35,
      rewards: "Contributions to repositories the reviewer can open and read.",
      publicCodeDependent: true,
      source: "docs/resume-scanner.md, stated weight",
    },
    {
      id: "self_projects",
      label: "Self projects",
      max: 30,
      rewards: "Projects the candidate built and published themselves.",
      publicCodeDependent: true,
      source: "docs/resume-scanner.md, stated weight",
    },
  ],
  // 100 base minus the 65 documented above.
  unspecifiedPoints: 35,
  bonusCap: null,
};

/** Share of the documented base that requires public code. Used verbatim in the disclaimers. */
export const PUBLIC_CODE_SHARE = "65 of the 100 base points";

/**
 * The kill list: claims sold about resume screening that this app refuses
 * to repeat. Each line is the thing a user has probably been told, and the
 * correction. Rendered whenever a scan runs.
 */
export const KILL_LIST: { claim: string; correction: string }[] = [
  {
    claim: "This is your ATS score.",
    correction:
      "It is not an ATS score. The source repository's own README says the tool is not an ATS, is not used to screen its own open roles, and is not sold as a product. It ranks a very large intern applicant pool so humans know what to read first, with a deliberately low cutoff.",
  },
  {
    claim: "Seventy-five percent of resumes are rejected by a robot before a human sees them.",
    correction:
      "That figure traces back to a defunct vendor's sales material. Never pay to beat a robot.",
  },
  {
    claim: "Your score is your standing.",
    correction:
      "Independent runs of the same resume through this pipeline produced scores from the low seventies to about ninety. Technical-skills scoring was comparatively stable; judgments about project quality were noisy. A single number is not a verdict.",
  },
  {
    claim: "Add these keywords and your score goes up.",
    correction:
      "Now that the rubric is public, wording that games it has a shelf life measured in months. This app will not suggest a change that raises a score without changing what you actually did.",
  },
  {
    claim: "A low score means you are a weaker engineer.",
    correction:
      PUBLIC_CODE_SHARE +
      " depend on code a stranger can open. An engineer whose best work sits in a private company repository scores badly here and is not worse. This is a documented criticism of the rubric, not a defence we invented.",
  },
];

/**
 * The translation table: a rubric deduction on the left, a change to the
 * underlying work or its description on the right. The right column never
 * says "add the phrase"; it says what has to become true.
 */
export const TRANSLATION_TABLE: { deduction: string; change: string }[] = [
  {
    deduction: "No public code",
    change:
      "Publish one thing you already built, with a readme that says what it does and what you decided. If everything you own is private, the fix is a small public rebuild of one idea, not a portfolio site.",
  },
  {
    deduction: "Projects present but thin",
    change:
      "Pick the strongest project and add the two things reviewers look for: what problem it solves and what you would do differently. Depth on one beats presence of five.",
  },
  {
    deduction: "Duties instead of outcomes",
    change:
      "For each bullet, find the number that already exists in your work: users, hours saved, tickets closed, error rate, revenue. If no number exists, the bullet describes a task, not a result, and it should be cut or merged.",
  },
  {
    deduction: "Unreadable structure",
    change:
      "One column, real section headings, dates as month and year. Not because a parser demands it, but because a human skimming for eleven seconds does.",
  },
];
