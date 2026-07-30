/**
 * Legal-deadline distress detection.
 *
 * In-memory only. Lives here as a plain module singleton. Deliberately
 * NOT part of the persisted store, NOT part of `BillRead`, NOT part of
 * any `SavedPlan`, and never included in any outbound request body or
 * telemetry payload. Someone's eviction notice is not analytics.
 *
 * Word-boundary matching on unconditional legal-deadline phrases only.
 * The list stays short and unconditional on purpose: every phrase with
 * an innocent reading is a false positive, and a false positive here
 * is the product being melodramatic at someone doing routine admin.
 */

// Ordered longest-first so multi-word phrases match ahead of substrings.
const PHRASES: string[] = [
  "writ of possession",
  "unlawful detainer",
  "notice to quit",
  "disconnection notice",
  "shutoff notice",
  "foreclosure",
  "repossession",
  "garnishment",
  "eviction",
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Word-boundary match. Ensures "eviction" does not fire inside
// "evictions are rare in this building": we require the previous and
// following characters to be non-word.
export function detectDistressPhrases(text: string): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const p of PHRASES) {
    const re = new RegExp(`(^|[^A-Za-z])${escapeRegex(p)}([^A-Za-z]|$)`, "i");
    if (re.test(lower)) hits.push(p);
  }
  return hits;
}

// ---- Ephemeral run-scoped signal --------------------------------

type Distress = { phrases: string[]; source: "bill" };

let current: Distress | null = null;

export function setDistress(d: Distress | null): void {
  current = d;
}

export function getDistress(): Distress | null {
  return current;
}

export function clearDistress(): void {
  current = null;
}
