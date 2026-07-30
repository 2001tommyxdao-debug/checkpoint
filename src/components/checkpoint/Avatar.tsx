import type { CSSProperties } from "react";
import { AGENTS } from "../../data/agents";

type AvatarProps = {
  agent: string;
  size?: number;
  working?: boolean;
  onClick?: () => void;
  title?: string;
};

export function Avatar({ agent, size = 40, working = false, onClick, title }: AvatarProps) {
  const a = AGENTS[agent];
  if (!a) return null;
  const tint = a.tint;

  const style: CSSProperties = {
    position: "relative",
    width: size,
    height: size,
    borderRadius: "50%",
    background: "var(--raised2)",
    border: "1px solid var(--hairline)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: onClick ? "pointer" : "default",
    flexShrink: 0,
  };

  return (
    <span
      style={style}
      onClick={onClick}
      title={title ?? a.name}
      role={onClick ? "button" : undefined}
    >
      <svg
        viewBox="0 0 24 24"
        width={size * 0.7}
        height={size * 0.7}
        aria-hidden
      >
        {a.shape === "circle" && (
          <>
            <circle cx={12} cy={10} r={6} fill={tint} opacity={0.85} />
            <circle cx={15} cy={15} r={6} fill={tint} opacity={0.4} />
          </>
        )}
        {a.shape === "square" && (
          <>
            <rect x={5} y={5} width={10} height={10} rx={2} fill={tint} opacity={0.85} />
            <rect x={10} y={10} width={10} height={10} rx={5} fill={tint} opacity={0.4} />
          </>
        )}
        {a.shape === "tri" && (
          <>
            <path d="M12 4 L20 18 L4 18 Z" fill={tint} opacity={0.85} />
            <circle cx={12} cy={14} r={5} fill={tint} opacity={0.4} />
          </>
        )}
        <text
          x={12}
          y={15.4}
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.5}
          fontWeight={500}
          fill="#0E0E10"
          opacity={0.85}
        >
          {a.name.charAt(0)}
        </text>
      </svg>
      {working && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: -5,
            borderRadius: "50%",
            border: "1.5px solid var(--accent)",
            animation: "checkpoint-avatar-pulse 1.9s ease-out infinite",
            pointerEvents: "none",
          }}
        />
      )}
      <style>{`
        @keyframes checkpoint-avatar-pulse {
          0%   { transform: scale(0.85); opacity: 0.9; }
          100% { transform: scale(1.45); opacity: 0; }
        }
      `}</style>
    </span>
  );
}