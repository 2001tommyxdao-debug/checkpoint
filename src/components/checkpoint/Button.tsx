import type { ButtonHTMLAttributes, CSSProperties } from "react";

type Variant = "accent" | "quiet";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

export function Button({ variant = "accent", style, disabled, children, ...rest }: Props) {
  const base: CSSProperties = {
    fontFamily: "var(--sans)",
    fontWeight: 600,
    fontSize: 15,
    borderRadius: 12,
    padding: "15px 30px",
    transition: "transform 120ms ease, box-shadow 200ms ease, color 200ms ease, border-color 200ms ease",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.35 : 1,
    border: "1px solid transparent",
    lineHeight: 1,
  };
  const variants: Record<Variant, CSSProperties> = {
    accent: { background: "var(--accent)", color: "#141310" },
    quiet: { background: "transparent", color: "var(--muted)", borderColor: "var(--hairline)" },
  };
  return (
    <button
      {...rest}
      disabled={disabled}
      style={{ ...base, ...variants[variant], ...style }}
      onMouseEnter={(e) => {
        if (disabled) return;
        const el = e.currentTarget;
        if (variant === "accent") el.style.boxShadow = "0 8px 26px rgba(240,168,103,.3)";
        else el.style.color = "var(--text)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget;
        el.style.boxShadow = "none";
        if (variant === "quiet") el.style.color = "var(--muted)";
      }}
      onMouseDown={(e) => {
        if (disabled) return;
        (e.currentTarget as HTMLElement).style.transform = "scale(.97)";
      }}
      onMouseUp={(e) => {
        (e.currentTarget as HTMLElement).style.transform = "none";
      }}
    >
      {children}
    </button>
  );
}