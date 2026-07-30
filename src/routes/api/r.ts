import { createFileRoute } from "@tanstack/react-router";

/**
 * First-party evidence write endpoint. Structural name to survive ad blockers.
 * Bypasses the app persistence adapter entirely. Service role only, fails
 * silently. Never awaited on a render path.
 *
 * Payload shape:
 *  { id: string (uuid, client-minted, session-scoped),
 *    kit_slug?: string, max_step?: number,
 *    decision_count?: number, tweak_count?: number,
 *    source_code?: string, referrer_host?: string, device_class?: string,
 *    would_use_for_real?: boolean }
 *
 * Step and counters are monotonic via greatest() at the row level.
 */

function s(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t) return null;
  return t.slice(0, 120);
}
function n(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.max(0, Math.min(32767, Math.floor(v)));
}

export const Route = createFileRoute("/api/r")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body: any = await request.json().catch(() => null);
          const id = s(body?.id);
          if (!id || !/^[0-9a-f-]{16,64}$/i.test(id)) {
            return new Response(null, { status: 204 });
          }
          const url = process.env.SUPABASE_URL;
          const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
          if (!url || !key) return new Response(null, { status: 204 });

          const { supabaseAdmin } = await import(
            "@/integrations/supabase/client.server"
          );
          const client: any = supabaseAdmin;

          const row = {
            id,
            kit_slug: s(body?.kit_slug),
            max_step: n(body?.max_step) ?? 0,
            decision_count: n(body?.decision_count) ?? 0,
            tweak_count: n(body?.tweak_count) ?? 0,
            source_code: s(body?.source_code),
            referrer_host: s(body?.referrer_host),
            device_class: s(body?.device_class),
            would_use_for_real: body?.would_use_for_real === true,
          };

          // Insert-if-missing, then patch fields with greatest() on counters
          // so bfcache double-fires and out-of-order writes stay idempotent.
          await client.from("runs").insert(row).select().maybeSingle().then(
            () => undefined,
            () => undefined,
          );
          const { data: existing } = await client
            .from("runs")
            .select(
              "max_step, decision_count, tweak_count, would_use_for_real, kit_slug, source_code, referrer_host, device_class",
            )
            .eq("id", id)
            .maybeSingle();
          if (existing) {
            const patch: Record<string, unknown> = {
              max_step: Math.max(existing.max_step ?? 0, row.max_step),
              decision_count: Math.max(
                existing.decision_count ?? 0,
                row.decision_count,
              ),
              tweak_count: Math.max(existing.tweak_count ?? 0, row.tweak_count),
              would_use_for_real:
                existing.would_use_for_real || row.would_use_for_real,
            };
            if (!existing.kit_slug && row.kit_slug) patch.kit_slug = row.kit_slug;
            if (!existing.source_code && row.source_code)
              patch.source_code = row.source_code;
            if (!existing.referrer_host && row.referrer_host)
              patch.referrer_host = row.referrer_host;
            if (!existing.device_class && row.device_class)
              patch.device_class = row.device_class;
            await client.from("runs").update(patch).eq("id", id);
          }
          return new Response(null, { status: 204 });
        } catch {
          return new Response(null, { status: 204 });
        }
      },
    },
  },
});