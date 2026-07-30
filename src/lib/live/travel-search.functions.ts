// Flight/hotel search with stale-while-revalidate. Fares hourly.
// Coalesces concurrent identical lookups.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  kind: z.enum(["flight", "hotel"]),
  from: z.string().optional(),
  to: z.string(),
  date: z.string().optional(),
});

const TTL_MS = 60 * 60 * 1000;
const inflight = new Map<string, Promise<void>>();

function cacheKey(i: z.infer<typeof Input>): string {
  return [i.kind, i.from ?? "", i.to, i.date ?? ""].join("|");
}

async function fetchLive(k: string, i: z.infer<typeof Input>, key: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const engine = i.kind === "flight" ? "google_flights" : "google_hotels";
  const params = new URLSearchParams({ engine, api_key: key });
  if (i.kind === "flight") {
    params.set("departure_id", i.from ?? "");
    params.set("arrival_id", i.to);
    if (i.date) params.set("outbound_date", i.date);
  } else {
    params.set("q", i.to);
    if (i.date) params.set("check_in_date", i.date);
  }
  const res = await fetch("https://serpapi.com/search.json?" + params.toString());
  if (!res.ok) return;
  const j = await res.json();
  await supabaseAdmin.from("travel_cache").upsert({
    cache_key: k,
    kind: i.kind,
    query: i as any,
    payload: j,
    checked_at: new Date().toISOString(),
  });
}

export const travelSearch = createServerFn({ method: "POST" })
  .inputValidator((data) => Input.parse(data))
  .handler(async ({ data }) => {
    const key = process.env.SERPAPI_API_KEY;
    if (!key) return { ok: false as const, reason: "no_key" };
    // Single seam. Every outbound live call passes through this gate.
    const { checkEntitlement, recordCostSample } = await import("./entitlement.server");
    const ent = await checkEntitlement({});
    if (!ent.verified_allowed) return { ok: false as const, reason: ent.reason };
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const k = cacheKey(data);
      const { data: existing } = await supabaseAdmin
        .from("travel_cache")
        .select("*")
        .eq("cache_key", k)
        .maybeSingle();
      const now = Date.now();
      if (existing) {
        const age = now - new Date(existing.checked_at).getTime();
        if (age > TTL_MS && !inflight.has(k)) {
          const p = fetchLive(k, data, key).finally(() => inflight.delete(k));
          void recordCostSample({ kit: "travel", serpapiLookups: 1 });
          inflight.set(k, p);
        }
        return { ok: true as const, payload: existing.payload, age_ms: age };
      }
      let p = inflight.get(k);
      if (!p) {
        p = fetchLive(k, data, key).finally(() => inflight.delete(k));
        void recordCostSample({ kit: "travel", serpapiLookups: 1 });
        inflight.set(k, p);
      }
      await p;
      const { data: fresh } = await supabaseAdmin
        .from("travel_cache")
        .select("*")
        .eq("cache_key", k)
        .maybeSingle();
      if (!fresh) return { ok: false as const, reason: "not_found" };
      return { ok: true as const, payload: fresh.payload, age_ms: 0 };
    } catch {
      return { ok: false as const, reason: "lookup_failed" };
    }
  });
