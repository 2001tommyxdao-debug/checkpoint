import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { getCookie, setCookie, getRequestHeader } from "@tanstack/react-start/server";
import type { Database } from "@/integrations/supabase/types";

// Per-request server client. Never cache at module scope: it holds
// per-request cookies and would leak sessions across users.
export function getSupabaseServer() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase env missing");

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        const raw = getRequestHeader("cookie") || "";
        return raw
          .split(";")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((pair) => {
            const i = pair.indexOf("=");
            const name = i === -1 ? pair : pair.slice(0, i);
            const value = i === -1 ? "" : decodeURIComponent(pair.slice(i + 1));
            return { name, value };
          });
      },
      setAll(all: { name: string; value: string; options: CookieOptions }[]) {
        for (const { name, value, options } of all) {
          try {
            setCookie(name, value, options as any);
          } catch {
            // response already sent; ignore
          }
        }
      },
    },
  });
}

export async function getServerUser() {
  try {
    const supabase = getSupabaseServer();
    const { data } = await supabase.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
}