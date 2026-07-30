// Three-state mode: "off" | "sim" | "live".
//   off  = scripted-only, today's default and the only path production ever runs
//   sim  = full live pipeline against deterministic mock providers (dev only)
//   live = real vendor keys (Anthropic / SerpApi / Google Places)
// Production hard-returns "off" so no visitor ever sees simulated or live
// data by accident. The session override is dev-only.

export type CheckpointMode = "off" | "sim" | "live";

const SESSION_KEY = "cp_mode_override";
const LEGACY_LIVE_KEY = "cp_live_override";

export const IS_DEV_BUILD = import.meta.env.DEV === true;

function readSessionOverride(): CheckpointMode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw === "off" || raw === "sim" || raw === "live") return raw;
    // legacy migration from the old two-state toggle
    const legacy = sessionStorage.getItem(LEGACY_LIVE_KEY);
    if (legacy === "on") return "live";
    if (legacy === "off") return "off";
    return null;
  } catch {
    return null;
  }
}

export function getMode(): CheckpointMode {
  // Production is off, always. This is the load-bearing invariant.
  if (!IS_DEV_BUILD) return "off";
  const override = readSessionOverride();
  if (override) return override;
  const envFlag = import.meta.env.VITE_LIVE_MODE;
  if (envFlag === "sim") return "sim";
  if (envFlag === "true" || envFlag === "live") return "live";
  return "off";
}

export function setModeOverride(mode: CheckpointMode | null) {
  if (typeof window === "undefined") return;
  try {
    if (mode === null) sessionStorage.removeItem(SESSION_KEY);
    else sessionStorage.setItem(SESSION_KEY, mode);
    sessionStorage.removeItem(LEGACY_LIVE_KEY);
  } catch {
    // ignore
  }
}

// Back-compat shim: any caller still asking "is live on" gets true for
// both sim and live. Existing UI paths (streaming say, SIMULATED chip)
// need the ability to distinguish, so they should read getMode() directly.
export function isLiveMode(): boolean {
  const m = getMode();
  return m === "sim" || m === "live";
}

export function setLiveOverride(on: boolean | null) {
  setModeOverride(on === null ? null : on ? "live" : "off");
}

// ---- Sim fault knobs (dev-only, session-scoped) ---------------------------
// Percentages 0..100. Pulled from sessionStorage on read so the sliders
// in TrainingDrawer take effect on the very next run without a reload.

export type SimFaults = { malformed: number; saylint: number; timeout: number };

const FAULTS_KEY = "cp_sim_faults";

export function getSimFaults(): SimFaults {
  if (typeof window === "undefined") return { malformed: 0, saylint: 0, timeout: 0 };
  try {
    const raw = sessionStorage.getItem(FAULTS_KEY);
    if (!raw) return { malformed: 0, saylint: 0, timeout: 0 };
    const j = JSON.parse(raw);
    return {
      malformed: clampPct(j.malformed),
      saylint: clampPct(j.saylint),
      timeout: clampPct(j.timeout),
    };
  } catch {
    return { malformed: 0, saylint: 0, timeout: 0 };
  }
}

export function setSimFaults(f: Partial<SimFaults>) {
  if (typeof window === "undefined") return;
  const current = getSimFaults();
  const next: SimFaults = {
    malformed: clampPct(f.malformed ?? current.malformed),
    saylint: clampPct(f.saylint ?? current.saylint),
    timeout: clampPct(f.timeout ?? current.timeout),
  };
  try {
    sessionStorage.setItem(FAULTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function clampPct(n: unknown): number {
  const v = typeof n === "number" && Number.isFinite(n) ? n : 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}
