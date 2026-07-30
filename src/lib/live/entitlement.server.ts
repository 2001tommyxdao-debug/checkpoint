/**
 * The one and only gate for outbound live-mode calls.
 *
 * By design this file is the SINGLE call site for the entitlement check.
 * Every server function that talks to Anthropic, Google Places, or
 * SerpApi calls `checkEntitlement()` before any of them fire. It is
 * never called from the client, never called from the plan read path,
 * calendar, Retime, Remove, or the .ics export. That is what makes
 * export ungatable by construction rather than by policy.
 *
 * Today `entitlement_for(project, user)` reads `app.live_mode_flag`.
 * Later, the same function reads a row. The call site never changes.
 */

import { computeCostMicros } from "./prices.server";

export type Entitlement = {
  verified_allowed: boolean;
  refreshes_left: number | null;
  reason: string;
  simulated?: boolean;
};

function envCeilingMicros(): bigint | null {
  const raw = process.env.LIVE_COST_CEILING_MICROS;
  if (!raw) return null;
  try {
    const v = BigInt(raw);
    return v > 0n ? v : null;
  } catch {
    return null;
  }
}

export async function checkEntitlement(opts: {
  projectId?: string | null;
  userId?: string | null;
  mode?: "off" | "sim" | "live";
}): Promise<Entitlement> {
  // Sim mode is always allowed. Zero real spend, and cost rows record
  // simulated=true so scripts/gate.sql and the spend ceiling ignore
  // them.
  if (opts.mode === "sim") {
    return { verified_allowed: true, refreshes_left: null, reason: "simulated", simulated: true };
  }

  // Ground truth for "is the live path allowed to fire".
  if (process.env.LIVE_MODE !== "true") {
    return { verified_allowed: false, refreshes_left: null, reason: "live_off" };
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // Automatic cost ceiling. When cumulative live spend crosses the
  // configured ceiling, we flip verified_allowed off without touching
  // the flag. The scripted fallback picks up seamlessly.
  const ceiling = envCeilingMicros();
  if (ceiling !== null) {
    try {
      const { data } = await (supabaseAdmin as any)
        .from("cost_samples")
        .select("cost_micros")
        .eq("simulated", false);
      if (Array.isArray(data)) {
        let sum = 0n;
        for (const row of data) {
          try {
            sum += BigInt(row.cost_micros ?? 0);
          } catch {
            /* ignore malformed row */
          }
        }
        if (sum >= ceiling) {
          return { verified_allowed: false, refreshes_left: null, reason: "ceiling_reached" };
        }
      }
    } catch {
      // Observability failure never enables live spending.
      return { verified_allowed: false, refreshes_left: null, reason: "ceiling_check_failed" };
    }
  }

  // The single seam: ask the DB. Signature stays stable so this line
  // does not change when the DB starts reading a row instead of a flag.
  try {
    const { data, error } = await (supabaseAdmin as any).rpc("entitlement_for", {
      p_project: opts.projectId ?? null,
      p_user: opts.userId ?? null,
    });
    if (error || !data) {
      return { verified_allowed: false, refreshes_left: null, reason: "rpc_failed" };
    }
    return {
      verified_allowed: !!data.verified_allowed,
      refreshes_left:
        typeof data.refreshes_left === "number" ? data.refreshes_left : null,
      reason: typeof data.reason === "string" ? data.reason : "unknown",
    };
  } catch {
    return { verified_allowed: false, refreshes_left: null, reason: "rpc_threw" };
  }
}

// ---- Cost sample writer ----------------------------------------------------

export type CostSample = {
  runId?: string | null;
  projectId?: string | null;
  planId?: string | null;
  kit?: string | null;
  model?: string | null;
  inputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  outputTokens?: number;
  placesLookups?: number;
  serpapiLookups?: number;
  simulated?: boolean;
};

export async function recordCostSample(s: CostSample): Promise<void> {
  try {
    const micros = computeCostMicros({
      model: s.model,
      inputTokens: s.inputTokens,
      cacheReadTokens: s.cacheReadTokens,
      cacheWriteTokens: s.cacheWriteTokens,
      outputTokens: s.outputTokens,
      placesLookups: s.placesLookups,
      serpapiLookups: s.serpapiLookups,
    });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await (supabaseAdmin as any).from("cost_samples").insert({
      run_id: s.runId ?? null,
      project_id: s.projectId ?? null,
      plan_id: s.planId ?? null,
      kit: s.kit ?? null,
      model: s.model ?? null,
      input_tokens: s.inputTokens ?? 0,
      cache_read_tokens: s.cacheReadTokens ?? 0,
      cache_write_tokens: s.cacheWriteTokens ?? 0,
      output_tokens: s.outputTokens ?? 0,
      places_lookups: s.placesLookups ?? 0,
      serpapi_lookups: s.serpapiLookups ?? 0,
      cost_micros: micros.toString(),
      simulated: !!s.simulated,
    });
  } catch {
    // observability failure is never fatal
  }
}
