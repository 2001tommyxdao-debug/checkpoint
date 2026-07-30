import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

export function AuthShell({
  eyebrow,
  headline,
  accent,
  headlineTail,
  children,
  footer,
  subtext,
}: {
  eyebrow: string;
  headline: string;
  accent: string;
  headlineTail?: string;
  subtext?: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div
      style={{
        position: "relative",
        zIndex: 1,
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        padding: "48px 20px 64px",
      }}
    >
      <Link
        to="/"
        style={{
          fontFamily: "var(--serif)",
          fontWeight: 600,
          fontSize: 22,
          color: "var(--text)",
          textDecoration: "none",
          lineHeight: 1,
          marginBottom: 48,
        }}
      >
        Check<em style={{ fontStyle: "italic", color: "var(--accent)" }}>point.</em>
      </Link>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent)",
            marginBottom: 18,
          }}
        >
          {eyebrow}
        </div>
        <h1
          style={{
            fontFamily: "var(--serif)",
            fontWeight: 400,
            fontSize: "clamp(30px, 5vw, 40px)",
            lineHeight: 1.1,
            letterSpacing: "-0.01em",
            margin: 0,
            marginBottom: 28,
            color: "var(--text)",
          }}
        >
          {headline}{" "}
          <em style={{ fontStyle: "italic", color: "var(--accent)" }}>{accent}</em>
          {headlineTail}
        </h1>
        {children}
        {subtext && (
          <p
            style={{
              marginTop: 16,
              fontSize: 13,
              lineHeight: 1.5,
              color: "var(--muted)",
              fontFamily: "var(--sans)",
            }}
          >
            {subtext}
          </p>
        )}
        <div style={{ marginTop: 28, textAlign: "center" }}>{footer}</div>
      </div>
    </div>
  );
}

export function AuthField({
  label,
  id,
  ...rest
}: {
  label: string;
  id: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label htmlFor={id} style={{ display: "block", marginBottom: 14 }}>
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
        id={id}
        {...rest}
        style={{
          width: "100%",
          padding: "12px 14px",
          background: "var(--raised)",
          border: "1px solid var(--hairline)",
          borderRadius: 8,
          color: "var(--text)",
          fontFamily: "var(--sans)",
          fontSize: 15,
          outline: "none",
        }}
        onFocus={(e) => (e.currentTarget.style.borderColor = "var(--accent)")}
        onBlur={(e) => (e.currentTarget.style.borderColor = "var(--hairline)")}
      />
    </label>
  );
}

export function AuthButton({
  children,
  pending,
  ...rest
}: { pending?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || pending}
      style={{
        width: "100%",
        padding: "13px 16px",
        marginTop: 4,
        background: "var(--accent)",
        color: "#1A1916",
        border: "none",
        borderRadius: 8,
        fontFamily: "var(--sans)",
        fontWeight: 600,
        fontSize: 15,
        cursor: rest.disabled || pending ? "not-allowed" : "pointer",
        opacity: rest.disabled || pending ? 0.6 : 1,
        transition: "opacity 160ms ease",
      }}
    >
      {pending ? "Working..." : children}
    </button>
  );
}

export function QuietLink({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: "transparent",
        border: "none",
        color: "var(--muted)",
        fontFamily: "var(--sans)",
        fontSize: 14,
        cursor: "pointer",
        padding: 0,
        textDecoration: "underline",
        textDecorationColor: "var(--hairline)",
        textUnderlineOffset: 3,
      }}
    >
      {children}
    </button>
  );
}

export function AuthError({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div
      role="alert"
      style={{
        marginTop: 12,
        marginBottom: 4,
        padding: "10px 12px",
        border: "1px solid color-mix(in oklab, var(--accent) 40%, transparent)",
        borderRadius: 8,
        background: "color-mix(in oklab, var(--accent) 8%, transparent)",
        color: "var(--text)",
        fontFamily: "var(--sans)",
        fontSize: 14,
        lineHeight: 1.4,
      }}
    >
      {msg}
    </div>
  );
}