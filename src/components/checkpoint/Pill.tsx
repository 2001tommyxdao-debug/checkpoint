import type { CSSProperties, ReactNode } from "react";

type PillProps = {
  children: ReactNode;
  onClick?: () => void;
  clickable?: boolean;
  live?: boolean;
  style?: CSSProperties;
  title?: string;
};

export function Pill({ children, onClick, clickable, live, style, title }: PillProps) {
  const isClickable = clickable || !!onClick;
  return (
    <span
      onClick={onClick}
      title={title}
      role={onClick ? "button" : undefined}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        border: "1px solid var(--hairline)",
        borderRadius: 99,
        padding: "7px 14px",
        fontFamily: "var(--mono)",
        fontSize: 11,
        letterSpacing: ".1em",
        textTransform: "uppercase",
        color: "var(--text)",
        cursor: isClickable ? "pointer" : "default",
        transition: "border-color 200ms ease",
        background: "transparent",
        whiteSpace: "nowrap",
        ...style,
      }}
      onMouseEnter={(e) => {
        if (isClickable) (e.currentTarget as HTMLElement).style.borderColor = "rgba(240,168,103,.5)";
      }}
      onMouseLeave={(e) => {
        if (isClickable) (e.currentTarget as HTMLElement).style.borderColor = "var(--hairline)";
      }}
    >
      {live && (
        <span
          aria-hidden
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: "var(--positive)",
            animation: "checkpoint-live-dot 2.4s ease-in-out infinite",
            display: "inline-block",
          }}
        />
      )}
      {children}
    </span>
  );
}