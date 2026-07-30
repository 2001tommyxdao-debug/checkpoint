import type { CardRequest, ModelProvider, ModelResult } from "../types";

// Real Anthropic model provider. Thin wrapper around callAnthropic so
// agent-cards.functions.ts no longer knows which provider is behind the
// seam.
export function createRealModel(apiKey: string, systemBlocks: any[], userJson: unknown): ModelProvider {
  return {
    async generateCards(req: CardRequest): Promise<ModelResult> {
      const { callAnthropic } = await import("../../anthropic.server");
      const r = await callAnthropic({
        apiKey,
        model: req.model,
        systemBlocks,
        userJson,
        maxTokens: 1400,
        errorAppend: req.errorAppend,
      });
      return {
        raw: r.raw,
        usage: {
          input_tokens: r.tokens_in,
          cache_read_input_tokens: r.cache_hit ? Math.floor(r.tokens_in * 0.85) : 0,
          cache_creation_input_tokens: 0,
          output_tokens: r.tokens_out,
        },
        model: r.model,
        latency_ms: r.latency_ms,
      };
    },
  };
}