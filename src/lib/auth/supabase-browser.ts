import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/integrations/supabase/types";

let _client: ReturnType<typeof createBrowserClient<Database>> | null = null;

// Single browser-side Supabase client using cookie-based sessions
// (readable on the server for SSR route protection). Do not instantiate
// at module scope on the server: the returned client reads/writes
// document.cookie via @supabase/ssr defaults.
export function getSupabaseBrowser() {
  if (typeof window === "undefined") {
    throw new Error("getSupabaseBrowser called on the server");
  }
  if (_client) return _client;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase env missing");
  _client = createBrowserClient<Database>(url, key);
  return _client;
}