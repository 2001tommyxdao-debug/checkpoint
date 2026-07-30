import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/auth/supabase-browser";
import { humanAuthError } from "@/lib/auth/errors";
import { GridBackground } from "@/components/checkpoint/GridBackground";
import { AuthShell } from "@/components/auth/AuthShell";

export const Route = createFileRoute("/auth/callback")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Signing you in, Checkpoint" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CallbackPage,
});

function CallbackPage() {
  const navigate = useNavigate();
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const supabase = getSupabaseBrowser();
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const errParam = url.searchParams.get("error_description") || url.searchParams.get("error");
      if (errParam) return setErr(humanAuthError({ message: errParam }));

      // PKCE code exchange (preferred).
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) return setErr(humanAuthError(error));
        navigate({ to: "/app", replace: true });
        return;
      }

      // Hash-fragment recovery/magic link fallback: setSession from tokens.
      if (window.location.hash.includes("access_token")) {
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const access_token = hash.get("access_token");
        const refresh_token = hash.get("refresh_token");
        const type = hash.get("type");
        if (access_token && refresh_token) {
          const { error } = await supabase.auth.setSession({ access_token, refresh_token });
          if (error) return setErr(humanAuthError(error));
          navigate({ to: type === "recovery" ? "/auth/reset" : "/app", replace: true });
          return;
        }
      }

      // Nothing to exchange: the user may have hit this URL directly.
      const { data } = await supabase.auth.getUser();
      if (data.user) navigate({ to: "/app", replace: true });
      else setErr("This link is missing or already used.");
    })();
  }, [navigate]);

  if (!err) {
    return (
      <>
        <GridBackground />
        <AuthShell
          eyebrow="ONE MOMENT"
          headline="Signing you"
          accent="in."
          footer={null}
        >
          <div style={{ color: "var(--muted)", fontSize: 14 }}>Working on it.</div>
        </AuthShell>
      </>
    );
  }

  return (
    <>
      <GridBackground />
      <AuthShell
        eyebrow="LINK PROBLEM"
        headline="This link"
        accent="didn't work."
        footer={
          <Link
            to="/auth"
            style={{ color: "var(--accent)", fontFamily: "var(--sans)", fontSize: 14 }}
          >
            Back to sign in
          </Link>
        }
      >
        <div
          style={{
            padding: "12px 14px",
            border: "1px solid var(--hairline)",
            borderRadius: 8,
            background: "var(--raised)",
            color: "var(--text)",
            fontSize: 14,
          }}
        >
          {err}
        </div>
      </AuthShell>
    </>
  );
}