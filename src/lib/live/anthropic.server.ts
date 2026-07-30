// Anthropic Messages API with prompt caching. Server-only.

type CachedBlock = { type: "text"; text: string; cache_control?: { type: "ephemeral" } };

export type AnthropicResult = {
  json: unknown;
  raw: string;
  tokens_in: number;
  tokens_out: number;
  cache_hit: boolean;
  model: string;
  latency_ms: number;
};

const PRICING: Record<string, { in: number; out: number }> = {
  // USD per 1M tokens; approximate published rates.
  "claude-haiku-4-5": { in: 1.0, out: 5.0 },
  "claude-sonnet-4-5": { in: 3.0, out: 15.0 },
};

export function estimateCostUsd(model: string, tin: number, tout: number): number {
  const p = PRICING[model] || { in: 3.0, out: 15.0 };
  return (tin / 1_000_000) * p.in + (tout / 1_000_000) * p.out;
}

export async function callAnthropic(opts: {
  apiKey: string;
  model: string;
  systemBlocks: CachedBlock[];
  userJson: unknown;
  maxTokens: number;
  errorAppend?: string;
}): Promise<AnthropicResult> {
  const started = Date.now();
  const body = {
    model: opts.model,
    max_tokens: opts.maxTokens,
    system: opts.systemBlocks,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              JSON.stringify(opts.userJson) +
              (opts.errorAppend ? "\n\nPREVIOUS ATTEMPT ERROR: " + opts.errorAppend : ""),
          },
        ],
      },
    ],
  };
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": opts.apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "prompt-caching-2024-07-31",
    },
    body: JSON.stringify(body),
  });
  const latency = Date.now() - started;
  if (!res.ok) {
    throw new Error(`anthropic ${res.status}: ${await res.text()}`);
  }
  const j = (await res.json()) as any;
  const text: string = (j.content?.[0]?.text ?? "").trim();
  const usage = j.usage ?? {};
  const tin = (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0);
  const tout = usage.output_tokens ?? 0;
  const cacheHit = (usage.cache_read_input_tokens ?? 0) > 0;

  let json: unknown = null;
  try {
    // Strip accidental fences even though the prompt forbids them.
    const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, "");
    json = JSON.parse(cleaned);
  } catch {
    json = null;
  }
  return {
    json,
    raw: text,
    tokens_in: tin,
    tokens_out: tout,
    cache_hit: cacheHit,
    model: opts.model,
    latency_ms: latency,
  };
}
