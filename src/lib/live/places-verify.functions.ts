// Places verification with stale-while-revalidate. Serves cached row
// instantly, refreshes in background. TTL: weekly. Coalesces concurrent
// identical lookups.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({ query: z.string().min(1).max(200) });

const TTL_MS = 7 * 24 * 60 * 60 * 1000;
const inflight = new Map<string, Promise<void>>();

async function fetchPlace(key: string, query: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const url = new URL("https://maps.googleapis.com/maps/api/place/findplacefromtext/json");
  url.searchParams.set("input", query);
  url.searchParams.set("inputtype", "textquery");
  url.searchParams.set("fields", "place_id,name,formatted_address,rating,user_ratings_total,price_level,types,geometry");
  url.searchParams.set("key", key);
  const res = await fetch(url.toString());
  if (!res.ok) return;
  const j = (await res.json()) as any;
  const p = j.candidates?.[0];
  if (!p) return;
  await supabaseAdmin.from("places_cache").upsert({
    place_id: p.place_id,
    name: p.name,
    address: p.formatted_address ?? null,
    rating: p.rating ?? null,
    user_ratings_total: p.user_ratings_total ?? null,
    price_level: p.price_level ?? null,
    types: p.types ?? null,
    lat: p.geometry?.location?.lat ?? null,
    lng: p.geometry?.location?.lng ?? null,
    raw: p,
    checked_at: new Date().toISOString(),
  });
}

export const placesVerify = createServerFn({ method: "POST" })
  .inputValidator((data) => Input.parse(data))
  .handler(async ({ data }) => {
    const key = process.env.GOOGLE_PLACES_API_KEY;
    if (!key) return { ok: false as const, reason: "no_key" };
    // Single seam. Every outbound live call passes through this gate.
    const { checkEntitlement, recordCostSample } = await import("./entitlement.server");
    const ent = await checkEntitlement({});
    if (!ent.verified_allowed) return { ok: false as const, reason: ent.reason };
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: existing } = await supabaseAdmin
        .from("places_cache")
        .select("*")
        .ilike("name", data.query)
        .order("checked_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      const now = Date.now();
      if (existing) {
        const age = now - new Date(existing.checked_at).getTime();
        if (age > TTL_MS && !inflight.has(data.query)) {
          const p = fetchPlace(key, data.query).finally(() => inflight.delete(data.query));
          void recordCostSample({ placesLookups: 1 });
          inflight.set(data.query, p);
        }
        return { ok: true as const, place: existing, age_ms: age };
      }

      let p = inflight.get(data.query);
      if (!p) {
        p = fetchPlace(key, data.query).finally(() => inflight.delete(data.query));
        void recordCostSample({ placesLookups: 1 });
        inflight.set(data.query, p);
      }
      await p;
      const { data: fresh } = await supabaseAdmin
        .from("places_cache")
        .select("*")
        .ilike("name", data.query)
        .order("checked_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!fresh) return { ok: false as const, reason: "not_found" };
      return { ok: true as const, place: fresh, age_ms: 0 };
    } catch {
      return { ok: false as const, reason: "lookup_failed" };
    }
  });
