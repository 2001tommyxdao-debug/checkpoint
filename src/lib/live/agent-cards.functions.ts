// Server function: generate a card option set for a run step.
// Never throws to the client; on any failure returns { ok:false }.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  kit: z.string(),
  stepId: z.string(),
  stepLabel: z.string().optional(),
  stepType: z.string().optional(),
  agent: z.string(),
  axisA: z.string().optional(),
  axisB: z.string().optional(),
  briefAnswers: z.record(z.any()).optional(),
  profile: z.array(z.string()).optional(),
  prefs: z.array(z.number()).optional(),
  userName: z.string().nullable().optional(),
  /** The user's own line about their constraints, from the profile. Context
   *  to plan around, never scored or diagnosed. */
  aboutMe: z.string().max(280).optional(),
  optionCount: z.number().int().min(3).max(4).optional(),
  mode: z.enum(["off", "sim", "live"]).optional(),
  scriptedOptions: z.array(z.any()).optional(),
  /** Verified fares from the fare seam. When present these, not the
   *  scripted constants, are the only prices the say-lint will accept. */
  liveFares: z.array(z.number()).max(12).optional(),
  /** Structural summary of an uploaded resume: counts and flags only,
   *  never the document text. Built client-side in getOptions. */
  resumeFacts: z.record(z.any()).optional(),
  faults: z
    .object({ malformed: z.number(), saylint: z.number(), timeout: z.number() })
    .optional(),
});

export const generateCards = createServerFn({ method: "POST" })
  .inputValidator((data) => Input.parse(data))
  .handler(async ({ data }) => {
    const mode = data.mode ?? "live";
    // Production hard-locks this: only sim (dev) or live (with keys) get past.
    if (mode !== "sim" && mode !== "live") return { ok: false as const, reason: "off" };
    const key = process.env.ANTHROPIC_API_KEY;
    if (mode === "live" && !key) return { ok: false as const, reason: "no_key" };

    // Single seam. Every outbound call passes through this gate before
    // any provider (real or sim) fires.
    const { checkEntitlement, recordCostSample } = await import("./entitlement.server");
    const ent = await checkEntitlement({ mode });
    if (!ent.verified_allowed) return { ok: false as const, reason: ent.reason };
    const simulated = mode === "sim";

    const [{ GLOBAL_BLOCK, AGENT_BLOCKS, pickModel }, { callAnthropic, estimateCostUsd }, { buildFacts }, { isValidOptionSet, sayLint }] =
      await Promise.all([
        import("./agents.server"),
        import("./anthropic.server"),
        import("./facts.server"),
        import("./schema"),
      ]);
    const { getProviders } = await import("./providers/index.server");
    // estimateCostUsd stays referenced for llm_calls parity below.
    void callAnthropic;
    void estimateCostUsd;

    const agentBlock = AGENT_BLOCKS[data.agent];
    if (!agentBlock) return { ok: false as const, reason: "unknown_agent" };

    const facts = buildFacts(data.kit, { id: data.stepId }, {
      answers: data.briefAnswers,
      profile: data.profile,
      prefs: data.prefs ? { [data.agent]: data.prefs } : {},
      liveFares: data.liveFares,
      resumeFacts: data.resumeFacts,
      aboutMe: data.aboutMe,
    });

    const model = pickModel(data.stepId);

    const userJson = {
      request: "OPTION_SET",
      count: data.optionCount ?? 3,
      kit: data.kit,
      step: { id: data.stepId, label: data.stepLabel, type: data.stepType },
      axes: { a: data.axisA, b: data.axisB },
      brief: data.briefAnswers ?? {},
      profile: data.profile ?? [],
      prefs: data.prefs ?? [50, 50],
      user_name: data.userName ?? null,
      data_facts: facts.json,
    };

    // Packs are prompt fragments layered onto one agent for one step
    // (Marcus plus the resume scanner today). They ride as their own
    // cached block so the base agent block stays byte-identical and keeps
    // its cache hit across every other step.
    const { packBlockFor } = await import("./packs/resume-scanner.server");
    const pack = packBlockFor(data.kit, data.stepId, data.agent);

    const systemBlocks = [
      { type: "text" as const, text: GLOBAL_BLOCK, cache_control: { type: "ephemeral" as const } },
      { type: "text" as const, text: agentBlock, cache_control: { type: "ephemeral" as const } },
      ...(pack
        ? [{ type: "text" as const, text: pack, cache_control: { type: "ephemeral" as const } }]
        : []),
    ];

    const providers = getProviders(mode, { apiKey: key ?? "", systemBlocks, userJson });
    if (!providers) return { ok: false as const, reason: "no_provider" };
    const modelProvider = providers.model;

    const log = async (r: { ok: boolean; tokens_in: number; tokens_out: number; cache_hit: boolean; latency_ms: number; model: string; error?: string }) => {
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin.from("llm_calls").insert({
          provider: simulated ? "sim" : "anthropic",
          model: r.model,
          agent: data.agent,
          kit: data.kit,
          step_id: data.stepId,
          tokens_in: r.tokens_in,
          tokens_out: r.tokens_out,
          cache_hit: r.cache_hit,
          latency_ms: r.latency_ms,
          cost_usd: simulated ? 0 : estimateCostUsd(r.model, r.tokens_in, r.tokens_out),
          ok: r.ok,
          error: r.error ?? null,
        });
      } catch {
        // observability failure is never fatal
      }
    };

    const attempt = async (errorAppend?: string) => {
      try {
        const budgetMs = 8000;
        const race = modelProvider.generateCards({
          kit: data.kit,
          stepId: data.stepId,
          stepLabel: data.stepLabel,
          stepType: data.stepType,
          agent: data.agent,
          axisA: data.axisA,
          axisB: data.axisB,
          briefAnswers: data.briefAnswers,
          profile: data.profile,
          prefs: data.prefs,
          userName: data.userName,
          optionCount: data.optionCount ?? 3,
          scriptedOptions: data.scriptedOptions ?? [],
          model,
          errorAppend,
          faults: data.faults,
        });
        const timeout = new Promise<null>((r) => setTimeout(() => r(null), budgetMs));
        const result = (await Promise.race([race, timeout])) as any;
        if (!result) throw new Error("provider timeout");
        let parsedJson: unknown = null;
        try {
          const cleaned = String(result.raw).replace(/^```(?:json)?\s*|\s*```$/g, "");
          parsedJson = JSON.parse(cleaned);
        } catch {
          parsedJson = null;
        }
        return {
          json: parsedJson,
          raw: result.raw as string,
          tokens_in:
            (result.usage.input_tokens ?? 0) +
            (result.usage.cache_read_input_tokens ?? 0) +
            (result.usage.cache_creation_input_tokens ?? 0),
          tokens_out: result.usage.output_tokens ?? 0,
          cache_hit: (result.usage.cache_read_input_tokens ?? 0) > 0,
          model: result.model,
          latency_ms: result.latency_ms,
        };
      } catch (e: any) {
        await log({ ok: false, tokens_in: 0, tokens_out: 0, cache_hit: false, latency_ms: 0, model, error: String(e?.message ?? e) });
        return null;
      }
    };

    const validate = (r: NonNullable<Awaited<ReturnType<typeof attempt>>>) => {
      if (!isValidOptionSet(r.json)) return "schema mismatch: expected {options:[CARD x3-4]}";
      for (const card of (r.json as any).options) {
        const lint = sayLint(card, facts.numbers, facts.planNumbers);
        if (!lint.ok) return lint.reason ?? "say-lint failed";
      }
      return null;
    };

    let r = await attempt();
    if (!r) return { ok: false as const, reason: "call_failed" };
    let err = validate(r);
    await log({ ok: !err, ...r, error: err ?? undefined });
    void recordCostSample({
      kit: data.kit,
      model: r.model,
      inputTokens: r.tokens_in,
      outputTokens: r.tokens_out,
      simulated,
    });
    if (err) {
      r = await attempt(err);
      if (!r) return { ok: false as const, reason: "retry_failed" };
      err = validate(r);
      await log({ ok: !err, ...r, error: err ?? undefined });
      void recordCostSample({
        kit: data.kit,
        model: r.model,
        inputTokens: r.tokens_in,
        outputTokens: r.tokens_out,
        simulated,
      });
      if (err) return { ok: false as const, reason: "invalid_after_retry" };
    }
    const options = (r.json as any).options.map((o: any) => ({ ...o, _simulated: simulated }));
    return { ok: true as const, options, simulated };
  });
