import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowser } from "./supabase-browser";

export type AuthStatus = "loading" | "signed-in" | "signed-out";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const supabase = getSupabaseBrowser();
    let mounted = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setUser(data.user ?? null);
      setStatus(data.user ? "signed-in" : "signed-out");
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        if (session?.user) {
          setUser(session.user);
          setStatus("signed-in");
        }
        return;
      }
      setUser(session?.user ?? null);
      setStatus(session?.user ? "signed-in" : "signed-out");
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { user, status };
}

export function displayNameFromUser(user: User | null | undefined, fallback?: string | null): string {
  if (!user) return "";
  const meta = (user.user_metadata || {}) as { display_name?: string; name?: string };
  if (meta.display_name) return meta.display_name;
  if (meta.name) return meta.name;
  if (fallback) return fallback;
  const email = user.email || "";
  const at = email.indexOf("@");
  return at > 0 ? email.slice(0, at) : email;
}