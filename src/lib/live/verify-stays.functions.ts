// Verification receipt for the Travel stay step. In sim mode, checks
// each scripted stay for the destination and returns which one closed.
// The single entitlement seam still governs the call.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  city: z.string().min(1),
  mode: z.enum(["off", "sim", "live"]).optional(),
});

export const verifyStays = createServerFn({ method: "POST" })
  .inputValidator((data) => Input.parse(data))
  .handler(async ({ data }) => {
    const mode = data.mode ?? "off";
    if (mode === "off") return { ok: false as const, reason: "off" };
    const { checkEntitlement, recordCostSample } = await import("./entitlement.server");
    const ent = await checkEntitlement({ mode });
    if (!ent.verified_allowed) return { ok: false as const, reason: ent.reason };

    const { getPlacesProvider } = await import("./providers/index.server");
    const places = getPlacesProvider(mode);
    if (!places?.verifyStaysForCity) return { ok: false as const, reason: "no_provider" };
    const results = await places.verifyStaysForCity(data.city);
    void recordCostSample({
      kit: "travel",
      placesLookups: results.length,
      simulated: mode === "sim",
    });
    const closed = results.filter((r) => r.closed).map((r) => r.name);
    return {
      ok: true as const,
      checked: results.length,
      closedNames: closed,
      checkedAt: results[0]?.checkedAt ?? new Date().toISOString(),
      simulated: mode === "sim",
    };
  });