import { createFileRoute } from "@tanstack/react-router";
import { getSupabaseServer } from "@/lib/auth/supabase-cookies.server";

export const Route = createFileRoute("/api/account/delete")({
  server: {
    handlers: {
      POST: async () => {
        const supabase = getSupabaseServer();
        const { data, error: userErr } = await supabase.auth.getUser();
        if (userErr || !data.user) {
          return new Response(JSON.stringify({ error: "Not signed in." }), {
            status: 401,
            headers: { "content-type": "application/json" },
          });
        }
        const userId = data.user.id;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
        if (error) {
          return new Response(JSON.stringify({ error: "Couldn't delete your account." }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }
        await supabase.auth.signOut();
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});