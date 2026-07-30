/**
 * Client-side evidence recorder.
 *
 * - Session-scoped id (sessionStorage). Dies with the tab. No cookies,
 *   no fingerprinting, no third-party. No IP is stored server-side.
 * - Never awaited, never throws to callers.
 * - Talks to a first-party, structurally-named route so ad blockers do
 *   not eat writes and produce a false zero-demand signal.
 */

const SESSION_KEY = "checkpoint_run_id";
const ENDPOINT = "/api/r";

type Totals = {
  max_step: number;
  decision_count: number;
  tweak_count: number;
};

const totals: Totals = { max_step: 0, decision_count: 0, tweak_count: 0 };
let kitSlug: string | null = null;

function uuid(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* ignore */
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function runId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = uuid();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

function deviceClass(): string {
  if (typeof window === "undefined") return "unknown";
  const w = window.innerWidth || 0;
  if (w < 640) return "phone";
  if (w < 1024) return "tablet";
  return "desktop";
}

function referrerHost(): string | null {
  if (typeof document === "undefined") return null;
  try {
    const r = document.referrer;
    if (!r) return null;
    return new URL(r).host || null;
  } catch {
    return null;
  }
}

function sourceCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const u = new URL(window.location.href);
    return u.searchParams.get("src") || u.searchParams.get("utm_source") || null;
  } catch {
    return null;
  }
}

function post(body: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
      credentials: "omit",
      cache: "no-store",
    }).catch(() => undefined);
  } catch {
    /* silent */
  }
}

export const RUN_STEP = {
  LANDING_VIEW: 1,
  APP_OPEN: 2,
  KIT_TAP: 3,
  BRIEF_STARTED: 4,
  BRIEF_SUBMITTED: 5,
  FIRST_CARD_SHOWN: 6,
  FIRST_CARD_KEPT: 7,
  PLAN_RENDERED: 8,
} as const;
export type RunStep = (typeof RUN_STEP)[keyof typeof RUN_STEP];

function flush(extra?: Record<string, unknown>) {
  const id = runId();
  if (!id) return;
  post({
    id,
    kit_slug: kitSlug,
    max_step: totals.max_step,
    decision_count: totals.decision_count,
    tweak_count: totals.tweak_count,
    source_code: sourceCode(),
    referrer_host: referrerHost(),
    device_class: deviceClass(),
    ...extra,
  });
}

export function recordStep(step: RunStep, kit?: string | null): void {
  if (kit && !kitSlug) kitSlug = kit;
  if (step > totals.max_step) totals.max_step = step;
  flush();
}

export function recordDecision(): void {
  totals.decision_count += 1;
  flush();
}

export function recordTweak(): void {
  totals.tweak_count += 1;
  flush();
}

export function setKitSlug(kit: string | null): void {
  kitSlug = kit;
}

export function recordWouldUseForReal(): void {
  flush({ would_use_for_real: true });
}