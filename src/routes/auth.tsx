import { createFileRoute, useNavigate, useSearch, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { getSupabaseBrowser } from "@/lib/auth/supabase-browser";
import { humanAuthError, normalizeEmail, isEmailShaped } from "@/lib/auth/errors";
import { GridBackground } from "@/components/checkpoint/GridBackground";
import { AuthShell, AuthField, AuthButton, QuietLink, AuthError } from "@/components/auth/AuthShell";

type Mode = "signin" | "create" | "forgot";
type Search = { mode?: Mode; redirect?: string };

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (raw): Search => {
    const mode = raw?.mode === "create" || raw?.mode === "forgot" ? raw.mode : "signin";
    const redirect = typeof raw?.redirect === "string" ? raw.redirect : undefined;
    return { mode, redirect };
  },
  head: () => ({
    meta: [
      { title: "Sign in, Checkpoint" },
      { name: "description", content: "Sign in to Checkpoint, or create an account to sync your plans and preferences." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = useSearch({ from: "/auth" });
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(search.mode ?? "signin");
  useEffect(() => setMode(search.mode ?? "signin"), [search.mode]);

  // If already signed in, bounce onward.
  useEffect(() => {
    const supabase = getSupabaseBrowser();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: search.redirect || "/app", replace: true });
    });
  }, [navigate, search.redirect]);

  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  if (pendingEmail) {
    return (
      <>
        <GridBackground />
        <PendingConfirm email={pendingEmail} onBack={() => setPendingEmail(null)} />
      </>
    );
  }

  const setModeParam = (next: Mode) =>
    navigate({ to: "/auth", search: { mode: next, redirect: search.redirect }, replace: true });

  return (
    <>
      <GridBackground />
      {mode === "signin" && <SignInForm onSwitch={setModeParam} redirect={search.redirect} />}
      {mode === "create" && (
        <CreateForm
          onSwitch={setModeParam}
          onSent={(email) => setPendingEmail(email)}
        />
      )}
      {mode === "forgot" && <ForgotForm onSwitch={setModeParam} />}
    </>
  );
}

function SignInForm({ onSwitch, redirect }: { onSwitch: (m: Mode) => void; redirect?: string }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setUnconfirmed(null);
    const cleanEmail = normalizeEmail(email);
    if (!isEmailShaped(cleanEmail)) return setErr("That email address looks off.");
    if (!password) return setErr("Enter your password.");
    setPending(true);
    const supabase = getSupabaseBrowser();
    const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    setPending(false);
    if (error) {
      const msg = String(error.message || "").toLowerCase();
      if (msg.includes("not confirmed") || msg.includes("email not confirmed")) {
        setUnconfirmed(cleanEmail);
        return;
      }
      return setErr(humanAuthError(error));
    }
    navigate({ to: redirect || "/app", replace: true });
  }

  return (
    <AuthShell
      eyebrow="WELCOME BACK"
      headline="Your team is"
      accent="where you left them."
      footer={
        <span style={{ color: "var(--muted)", fontSize: 14 }}>
          New here?{" "}
          <QuietLink onClick={() => onSwitch("create")}>Create an account.</QuietLink>
        </span>
      }
    >
      <form onSubmit={submit} noValidate>
        <AuthField
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthField
          label="Password"
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <AuthError msg={err} />
        {unconfirmed && (
          <UnconfirmedInline email={unconfirmed} />
        )}
        <AuthButton type="submit" pending={pending}>
          Sign in
        </AuthButton>
        <div style={{ marginTop: 14, textAlign: "center" }}>
          <QuietLink onClick={() => onSwitch("forgot")}>Forgot your password?</QuietLink>
        </div>
      </form>
    </AuthShell>
  );
}

function UnconfirmedInline({ email }: { email: string }) {
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  async function resend() {
    setErr(null);
    const supabase = getSupabaseBrowser();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) return setErr(humanAuthError(error));
    setSent(true);
    setCooldown(60);
  }

  return (
    <div
      style={{
        marginTop: 12,
        padding: "12px 14px",
        border: "1px solid var(--hairline)",
        borderRadius: 8,
        background: "var(--raised)",
        fontSize: 14,
        color: "var(--text)",
      }}
    >
      <div style={{ marginBottom: 8 }}>
        This email hasn't been confirmed yet. Check your inbox for the link.
      </div>
      {err && <AuthError msg={err} />}
      <button
        type="button"
        onClick={resend}
        disabled={cooldown > 0}
        style={{
          background: "transparent",
          border: "1px solid var(--hairline)",
          borderRadius: 999,
          padding: "6px 12px",
          color: cooldown > 0 ? "var(--muted)" : "var(--accent)",
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          cursor: cooldown > 0 ? "not-allowed" : "pointer",
        }}
      >
        {cooldown > 0 ? `Resend in ${cooldown}s` : sent ? "Resend again" : "Resend link"}
      </button>
    </div>
  );
}

function CreateForm({
  onSwitch,
  onSent,
}: {
  onSwitch: (m: Mode) => void;
  onSent: (email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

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
    const cleanEmail = normalizeEmail(email);
    if (!isEmailShaped(cleanEmail)) return setErr("That email address looks off.");
    if (!checks.length) return setErr("Password must be at least 8 characters.");
    if (!checks.match) return setErr("Passwords don't match.");
    setPending(true);
    const supabase = getSupabaseBrowser();
    const { error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setPending(false);
    if (error) return setErr(humanAuthError(error));
    onSent(cleanEmail);
  }

  return (
    <AuthShell
      eyebrow="MAKE IT STICK"
      headline="Keep your plans,"
      accent="and your team's training."
      subtext="Your plans, your profile, and everything you have trained your specialists to prefer will sync to this account and follow you to any device."
      footer={
        <span style={{ color: "var(--muted)", fontSize: 14 }}>
          Already have an account?{" "}
          <QuietLink onClick={() => onSwitch("signin")}>Sign in.</QuietLink>
        </span>
      }
    >
      <form onSubmit={submit} noValidate>
        <AuthField
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthField
          label="Password"
          id="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <PasswordChecklist checks={checks} />
        <AuthField
          label="Confirm password"
          id="confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
        <AuthError msg={err} />
        <AuthButton type="submit" pending={pending} disabled={!checks.length || !checks.match}>
          Create account
        </AuthButton>
      </form>
    </AuthShell>
  );
}

function PasswordChecklist({ checks }: { checks: { length: boolean; match: boolean } }) {
  const item = (ok: boolean, label: string) => (
    <li
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        fontFamily: "var(--mono)",
        fontSize: 11,
        letterSpacing: ".08em",
        textTransform: "uppercase",
        color: ok ? "var(--positive)" : "var(--muted)",
      }}
    >
      <span
        aria-hidden
        style={{
          display: "inline-block",
          width: 6,
          height: 6,
          borderRadius: 999,
          background: ok ? "var(--positive)" : "var(--hairline)",
        }}
      />
      {label}
    </li>
  );
  return (
    <ul style={{ listStyle: "none", padding: 0, margin: "0 0 12px", display: "grid", gap: 6 }}>
      {item(checks.length, "At least 8 characters")}
      {item(checks.match, "Both passwords match")}
    </ul>
  );
}

function ForgotForm({ onSwitch }: { onSwitch: (m: Mode) => void }) {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const cleanEmail = normalizeEmail(email);
    if (!isEmailShaped(cleanEmail)) return setErr("That email address looks off.");
    setPending(true);
    const supabase = getSupabaseBrowser();
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/auth/reset`,
    });
    setPending(false);
    // Do not leak whether the email is registered.
    if (error && error.status === 429) return setErr(humanAuthError(error));
    setDone(true);
  }

  return (
    <AuthShell
      eyebrow="RESET"
      headline="We'll email you"
      accent="a way back in."
      footer={
        <span style={{ color: "var(--muted)", fontSize: 14 }}>
          Remembered it?{" "}
          <QuietLink onClick={() => onSwitch("signin")}>Sign in.</QuietLink>
        </span>
      }
    >
      {done ? (
        <div
          style={{
            padding: "16px 18px",
            border: "1px solid var(--hairline)",
            borderRadius: 10,
            background: "var(--raised)",
            color: "var(--text)",
            fontSize: 15,
            lineHeight: 1.5,
          }}
        >
          If that address has an account, the link is on its way.
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <AuthField
            label="Email"
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <AuthError msg={err} />
          <AuthButton type="submit" pending={pending}>
            Send the reset link
          </AuthButton>
        </form>
      )}
    </AuthShell>
  );
}

function PendingConfirm({ email, onBack }: { email: string; onBack: () => void }) {
  const [cooldown, setCooldown] = useState(60);
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  async function resend() {
    setErr(null);
    setSending(true);
    const supabase = getSupabaseBrowser();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setSending(false);
    if (error) return setErr(humanAuthError(error));
    setCooldown(60);
  }

  return (
    <AuthShell
      eyebrow="CHECK YOUR INBOX"
      headline="We sent a link to"
      accent={email}
      footer={
        <QuietLink onClick={onBack}>Back to sign in.</QuietLink>
      }
      subtext="Open the message and tap the link to confirm this address. The link opens Checkpoint and signs you in."
    >
      {err && <AuthError msg={err} />}
      <button
        type="button"
        onClick={resend}
        disabled={cooldown > 0 || sending}
        style={{
          width: "100%",
          padding: "13px 16px",
          background: "transparent",
          border: "1px solid var(--hairline)",
          borderRadius: 8,
          color: cooldown > 0 ? "var(--muted)" : "var(--text)",
          fontFamily: "var(--sans)",
          fontSize: 15,
          cursor: cooldown > 0 ? "not-allowed" : "pointer",
        }}
      >
        {cooldown > 0 ? `Resend in ${cooldown}s` : sending ? "Sending..." : "Resend link"}
      </button>
    </AuthShell>
  );
}