import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowser } from "@/lib/auth/supabase-browser";
import { humanAuthError, isEmailShaped, normalizeEmail } from "@/lib/auth/errors";
import { GridBackground } from "@/components/checkpoint/GridBackground";
import { AppHeader } from "@/components/checkpoint/AppHeader";
import { showToast, ToastHost } from "@/components/checkpoint/Toast";

export const Route = createFileRoute("/account")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Account, Checkpoint" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        navigate({ to: "/auth", replace: true });
        return;
      }
      setUser(data.user);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session?.user) navigate({ to: "/auth", replace: true });
      else setUser(session.user);
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  if (!user) {
    return (
      <>
        <GridBackground />
        <div style={{ minHeight: "100dvh" }} />
      </>
    );
  }

  return (
    <>
      <GridBackground />
      <AppHeader />
      <main
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: 640,
          margin: "0 auto",
          padding: "48px 24px 96px",
        }}
      >
        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent)",
            marginBottom: 12,
          }}
        >
          ACCOUNT
        </div>
        <h1
          style={{
            fontFamily: "var(--serif)",
            fontSize: "clamp(30px, 4vw, 40px)",
            margin: 0,
            marginBottom: 8,
            fontWeight: 400,
          }}
        >
          Your <em style={{ color: "var(--accent)" }}>account.</em>
        </h1>
        <div style={{ color: "var(--muted)", fontSize: 14, marginBottom: 32 }}>
          Signed in as {user.email}
        </div>

        <Section title="CHANGE PASSWORD">
          <ChangePassword />
        </Section>
        <Section title="CHANGE EMAIL">
          <ChangeEmail currentEmail={user.email ?? ""} />
        </Section>
        <Section title="SESSION">
          <SignOutButton />
        </Section>
        <Section title="DANGER">
          <DeleteAccount email={user.email ?? ""} />
        </Section>
      </main>
      <ToastHost />
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      style={{
        marginTop: 24,
        padding: 20,
        border: "1px solid var(--hairline)",
        borderRadius: 12,
        background: "var(--raised)",
      }}
    >
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: ".14em",
          color: "var(--muted)",
          marginBottom: 14,
        }}
      >
        {title}
      </div>
      {children}
    </section>
  );
}

function Field({ label, ...rest }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span
        style={{
          display: "block",
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--muted)",
          marginBottom: 6,
        }}
      >
        {label}
      </span>
      <input
        {...rest}
        style={{
          width: "100%",
          padding: "10px 12px",
          background: "var(--base)",
          border: "1px solid var(--hairline)",
          borderRadius: 8,
          color: "var(--text)",
          fontFamily: "var(--sans)",
          fontSize: 14,
          outline: "none",
        }}
      />
    </label>
  );
}

function ActionButton({
  children,
  pending,
  danger,
  ...rest
}: { pending?: boolean; danger?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const disabled = rest.disabled || pending;
  return (
    <button
      {...rest}
      disabled={disabled}
      style={{
        padding: "10px 16px",
        borderRadius: 8,
        border: danger ? "1px solid color-mix(in oklab, #E27A6B 60%, transparent)" : "none",
        background: danger ? "transparent" : "var(--accent)",
        color: danger ? "#E27A6B" : "#1A1916",
        fontFamily: "var(--sans)",
        fontWeight: 600,
        fontSize: 14,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {pending ? "Working..." : children}
    </button>
  );
}

function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const ok = useMemo(() => next.length >= 8 && next === confirm, [next, confirm]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!ok) return setErr("New password must be at least 8 characters and match.");
    setPending(true);
    const supabase = getSupabaseBrowser();
    const { data: userData } = await supabase.auth.getUser();
    const email = userData.user?.email ?? "";
    const { error: signErr } = await supabase.auth.signInWithPassword({ email, password: current });
    if (signErr) {
      setPending(false);
      return setErr("Current password is wrong.");
    }
    const { error } = await supabase.auth.updateUser({ password: next });
    setPending(false);
    if (error) return setErr(humanAuthError(error));
    setCurrent("");
    setNext("");
    setConfirm("");
    showToast("Password changed.");
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
      <Field label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
      <Field label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      {err && <div style={{ color: "#E27A6B", fontSize: 13, marginBottom: 8 }}>{err}</div>}
      <ActionButton type="submit" pending={pending} disabled={!ok || !current}>Change password</ActionButton>
    </form>
  );
}

function ChangeEmail({ currentEmail }: { currentEmail: string }) {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSent(false);
    const clean = normalizeEmail(email);
    if (!isEmailShaped(clean)) return setErr("That email address looks off.");
    if (clean === normalizeEmail(currentEmail)) return setErr("That's already your email.");
    setPending(true);
    const supabase = getSupabaseBrowser();
    const { error } = await supabase.auth.updateUser(
      { email: clean },
      { emailRedirectTo: `${window.location.origin}/auth/callback` },
    );
    setPending(false);
    if (error) return setErr(humanAuthError(error));
    setEmail("");
    setSent(true);
  }

  return (
    <form onSubmit={submit} noValidate>
      <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 12 }}>
        A confirmation link will be sent to the new address. Your email won't change until you tap the link.
      </div>
      <Field label="New email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      {err && <div style={{ color: "#E27A6B", fontSize: 13, marginBottom: 8 }}>{err}</div>}
      {sent && <div style={{ color: "var(--positive)", fontSize: 13, marginBottom: 8 }}>Confirmation link sent. Check the new inbox.</div>}
      <ActionButton type="submit" pending={pending}>Send confirmation</ActionButton>
    </form>
  );
}

function SignOutButton() {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  async function signOut() {
    setPending(true);
    const supabase = getSupabaseBrowser();
    await supabase.auth.signOut();
    setPending(false);
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <div style={{ color: "var(--muted)", fontSize: 13 }}>Sign out of this device. Your plans stay on your account.</div>
      <ActionButton type="button" onClick={signOut} pending={pending}>Sign out</ActionButton>
    </div>
  );
}

function DeleteAccount({ email }: { email: string }) {
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const navigate = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (confirm !== email) return setErr("Type your email exactly to confirm.");
    setPending(true);
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setPending(false);
        return setErr(body?.error || "Couldn't delete your account. Try again in a moment.");
      }
    } catch {
      setPending(false);
      return setErr("Network hiccup. Check your connection and try again.");
    }
    const supabase = getSupabaseBrowser();
    await supabase.auth.signOut();
    setPending(false);
    showToast("Account deleted.");
    navigate({ to: "/", replace: true });
  }

  return (
    <form onSubmit={submit} noValidate>
      <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 12 }}>
        Deleting your account removes every plan, custom kit, and preference. This can't be undone. Type your email <strong style={{ color: "var(--text)" }}>{email}</strong> to confirm.
      </div>
      <Field label="Type your email to confirm" type="text" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      {err && <div style={{ color: "#E27A6B", fontSize: 13, marginBottom: 8 }}>{err}</div>}
      <ActionButton type="submit" danger pending={pending} disabled={confirm !== email}>Delete my account</ActionButton>
    </form>
  );
}