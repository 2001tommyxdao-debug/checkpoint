import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { getSupabaseBrowser } from "@/lib/auth/supabase-browser";
import { humanAuthError } from "@/lib/auth/errors";
import { GridBackground } from "@/components/checkpoint/GridBackground";
import { AuthShell, AuthField, AuthButton, AuthError } from "@/components/auth/AuthShell";
import { showToast } from "@/components/checkpoint/Toast";

export const Route = createFileRoute("/auth/reset")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Reset password, Checkpoint" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"loading" | "ok" | "invalid">("loading");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const supabase = getSupabaseBrowser();
      if (window.location.hash.includes("access_token")) {
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const access_token = hash.get("access_token");
        const refresh_token = hash.get("refresh_token");
        if (access_token && refresh_token) {
          await supabase.auth.setSession({ access_token, refresh_token });
        }
      }
      const { data } = await supabase.auth.getUser();
      setReady(data.user ? "ok" : "invalid");
    })();
  }, []);

  const checks = useMemo(
    () => ({
      length: password.length >= 8,
      match: password.length > 0 && password === confirm,
    }),
    [password, confirm],
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!checks.length) return setErr("Password must be at least 8 characters.");
    if (!checks.match) return setErr("Passwords don't match.");
    setPending(true);
    const supabase = getSupabaseBrowser();
    const { error } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (error) return setErr(humanAuthError(error));
    showToast("Password changed. You're in.");
    navigate({ to: "/app", replace: true });
  }

  if (ready === "loading") {
    return (
      <>
        <GridBackground />
        <AuthShell eyebrow="ONE MOMENT" headline="Checking the" accent="link." footer={null}>
          <div style={{ color: "var(--muted)", fontSize: 14 }}>Working on it.</div>
        </AuthShell>
      </>
    );
  }

  if (ready === "invalid") {
    return (
      <>
        <GridBackground />
        <AuthShell
          eyebrow="LINK EXPIRED"
          headline="This link is expired"
          accent="or already used."
          footer={
            <Link to="/auth" style={{ color: "var(--accent)", fontSize: 14 }}>
              Send another
            </Link>
          }
        >
          <div style={{ color: "var(--muted)", fontSize: 14 }}>
            Reset links can only be used once. Request a new one and we'll email it right back.
          </div>
        </AuthShell>
      </>
    );
  }

  return (
    <>
      <GridBackground />
      <AuthShell
        eyebrow="NEW PASSWORD"
        headline="Pick something"
        accent="you'll remember."
        footer={null}
      >
        <form onSubmit={submit} noValidate>
          <AuthField
            label="New password"
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <AuthField
            label="Confirm new password"
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
          <AuthError msg={err} />
          <AuthButton type="submit" pending={pending} disabled={!checks.length || !checks.match}>
            Change password
          </AuthButton>
        </form>
      </AuthShell>
    </>
  );
}