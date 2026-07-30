// CARD SCHEMA validation + say-lint.

export type Card = {
  title: string;
  tag: string;
  say: string;
  data: [string, string][];
  a: number;
  b: number;
  tags: string[];
  kind: "option" | "referral";
};

export type OptionSet = { options: Card[] };

const EM_DASH = /[—–]/;
const EXCLAIM = /!/;
// Broad emoji sweep: pictographic, symbols, misc ranges
const EMOJI =
  /[‼⁉⃣™ℹ↔-↙↩-↪⌚-⌛⌨⏏⏩-⏳⏸-⏺Ⓜ▪-▫▶◀◻-◾☀-☄☎☑☔-☕☘☝☠☢-☣☦☪☮-☯☸-☺♀♂♈-♓♠♣♥-♦♨♻♿⚒-⚗⚙⚛-⚜⚠-⚡⚪-⚫⚰-⚱⚽-⚾⛄-⛅⛈⛎-⛏⛑⛓-⛔⛩-⛪⛰-⛵⛷-⛺⛽✂✅✈-✍✏✒✔✖✝✡✨✳-✴❄❇❌❎❓-❕❗❣-❤➕-➗➡➰➿⤴-⤵⬅-⬇⬛-⬜⭐⭕〰〽㊗㊙]|\uD83C[\uDC04\uDCCF\uDD70-\uDD71\uDD7E-\uDD7F\uDD8E\uDD91-\uDD9A\uDDE6-\uDDFF\uDE01-\uDE02\uDE1A\uDE2F\uDE32-\uDE3A\uDE50-\uDE51\uDF00-\uDFFF]|\uD83D[\uDC00-\uDDFF\uDE00-\uDE4F\uDE80-\uDEFF\uDF00-\uDF73]|\uD83E[\uDC00-\uDFFF]/u;

export function sentenceCount(s: string): number {
  // Count terminals; treat trailing whitespace as none.
  const trimmed = s.trim();
  if (!trimmed) return 0;
  const matches = trimmed.match(/[.?]+(?=\s|$)/g);
  return matches ? matches.length : 1;
}

export function extractNumbers(s: string): string[] {
  // Match integers and decimals, with optional $/% and commas.
  const out: string[] = [];
  const re = /\$?\d[\d,]*(?:\.\d+)?%?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) !== null) out.push(m[0]);
  return out;
}

export function isValidCard(x: unknown): x is Card {
  if (!x || typeof x !== "object") return false;
  const c = x as Record<string, unknown>;
  if (typeof c.title !== "string" || c.title.length === 0 || c.title.length > 48) return false;
  if (typeof c.tag !== "string" || c.tag.length === 0 || c.tag.length > 14) return false;
  if (typeof c.say !== "string" || c.say.length === 0 || c.say.length > 220) return false;
  if (!Array.isArray(c.data) || c.data.length !== 3) return false;
  for (const row of c.data as unknown[]) {
    if (!Array.isArray(row) || row.length !== 2) return false;
    if (typeof row[0] !== "string" || typeof row[1] !== "string") return false;
  }
  if (typeof c.a !== "number" || c.a < 0 || c.a > 100) return false;
  if (typeof c.b !== "number" || c.b < 0 || c.b > 100) return false;
  if (!Array.isArray(c.tags) || c.tags.some((t) => typeof t !== "string")) return false;
  if (c.kind !== "option" && c.kind !== "referral") return false;
  return true;
}

export function isValidOptionSet(x: unknown): x is OptionSet {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  if (!Array.isArray(o.options)) return false;
  if (o.options.length < 3 || o.options.length > 4) return false;
  return (o.options as unknown[]).every(isValidCard);
}

/* ---------- Activity set (Travel: things to do) ---------- */

export type ActivityCard = {
  name: string;
  area: string;
  why: string;
  tag: string;
};

export type ActivitySet = { activities: ActivityCard[] };

export function isValidActivityCard(x: unknown): x is ActivityCard {
  if (!x || typeof x !== "object") return false;
  const c = x as Record<string, unknown>;
  if (typeof c.name !== "string" || c.name.length === 0 || c.name.length > 64) return false;
  if (typeof c.area !== "string" || c.area.length === 0 || c.area.length > 32) return false;
  if (typeof c.why !== "string" || c.why.length === 0 || c.why.length > 160) return false;
  if (typeof c.tag !== "string" || c.tag.length === 0 || c.tag.length > 14) return false;
  return true;
}

export function isValidActivitySet(x: unknown): x is ActivitySet {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  if (!Array.isArray(o.activities)) return false;
  if (o.activities.length < 4 || o.activities.length > 8) return false;
  return (o.activities as unknown[]).every(isValidActivityCard);
}

/**
 * Same voice rules as the cards, one sentence tighter, and no numbers at
 * all. An activity line has no DATA_FACTS behind it, so any figure in it
 * would be invented: prices, opening hours, ratings, distances. The lint
 * refuses them rather than trusting the model to be careful.
 */
export function activityLint(a: ActivityCard): { ok: boolean; reason?: string } {
  if (sentenceCount(a.why) > 2) return { ok: false, reason: "why exceeds two sentences" };
  if (EM_DASH.test(a.why)) return { ok: false, reason: "why contains em or en dash" };
  if (EXCLAIM.test(a.why)) return { ok: false, reason: "why contains exclamation mark" };
  if (EMOJI.test(a.why)) return { ok: false, reason: "why contains emoji" };
  const nums = extractNumbers(a.why);
  if (nums.length) return { ok: false, reason: `unverified number in activity: ${nums[0]}` };
  if (a.tag !== a.tag.toUpperCase()) return { ok: false, reason: "tag must be uppercase" };
  return { ok: true };
}

// The say-lint: two-sentence cap, no em/en dashes, no !, no emoji,
// every number in `say` must appear in factNumbers OR planNumbers.
export function sayLint(
  card: Card,
  factNumbers: string[],
  planNumbers: string[],
): { ok: boolean; reason?: string } {
  if (sentenceCount(card.say) > 2) return { ok: false, reason: "say exceeds two sentences" };
  if (EM_DASH.test(card.say)) return { ok: false, reason: "say contains em or en dash" };
  if (EXCLAIM.test(card.say)) return { ok: false, reason: "say contains exclamation mark" };
  if (EMOJI.test(card.say)) return { ok: false, reason: "say contains emoji" };
  const nums = extractNumbers(card.say);
  const allowed = new Set<string>([...factNumbers, ...planNumbers]);
  for (const n of nums) {
    if (!allowed.has(n)) return { ok: false, reason: `unverified number in say: ${n}` };
  }
  return { ok: true };
}
