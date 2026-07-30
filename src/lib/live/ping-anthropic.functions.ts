// Dev-only health check for the ANTHROPIC_API_KEY secret. Calls the
// models list endpoint and returns a minimal safe summary. Never returns
// the key, headers, or full response body.

import { createServerFn } from "@tanstack/react-start";

export const pingAnthropic = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false as const, reason: "no_key", modelCount: 0, firstModelId: "" };
  try {
    const res = await fetch("https://api.anthropic.com/v1/models", {
      method: "GET",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
    });
    if (!res.ok) {
      return { ok: false as const, reason: `http_${res.status}`, modelCount: 0, firstModelId: "" };
    }
    const j = (await res.json()) as { data?: Array<{ id?: string }> };
    const models = Array.isArray(j.data) ? j.data : [];
    return {
      ok: true as const,
      modelCount: models.length,
      firstModelId: String(models[0]?.id ?? ""),
    };
  } catch {
    return { ok: false as const, reason: "fetch_failed", modelCount: 0, firstModelId: "" };
  }
});