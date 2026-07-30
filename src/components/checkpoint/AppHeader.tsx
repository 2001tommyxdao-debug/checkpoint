import type { ReactNode } from "react";
import { useState } from "react";
import { useStore } from "../../state/store";
import { IS_DEV_BUILD, getMode, setModeOverride, type CheckpointMode } from "../../lib/config";
import { AuthPill } from "./AuthPill";
import { pingAnthropic } from "../../lib/live/ping-anthropic.functions";

export function AppHeader({ right }: { right?: ReactNode }) {
  const patch = useStore((s) => s.patch);
  const [mode, setMode] = useState<CheckpointMode>(() => getMode());
  const [pingLabel, setPingLabel] = useState<string>("Ping key");
  const cycle = () => {
    const next: CheckpointMode = mode === "off" ? "sim" : mode === "sim" ? "live" : "off";
    setModeOverride(next);
    setMode(next);
  };
  const runPing = async () => {
    setPingLabel("Pinging...");
    try {
      const r = (await pingAnthropic()) as {
        ok: boolean;
        modelCount: number;
        firstModelId: string;
        reason?: string;
      };
      if (r.ok) setPingLabel(`OK / ${r.modelCount} models / ${r.firstModelId.slice(0, 24)}`);
      else setPingLabel(`Fail / ${r.reason ?? "unknown"}`);
    } catch {
      setPingLabel("Fail / network");
    }
    setTimeout(() => setPingLabel("Ping key"), 6000);
  };
  const modeColor = mode === "live" ? "var(--accent)" : mode === "sim" ? "#9BC49A" : "var(--muted)";
  return (
    <header
      className="cp-app-header"
      style={{
        position: "relative",
        zIndex: 2,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        flexWrap: "wrap",
        padding: "clamp(16px, 3vw, 22px) clamp(20px, 4vw, 40px)",
        borderBottom: "1px solid var(--hairline)",
      }}
    >
      <style>{`
        /* Reserve space for the fixed plan rail (58px) only while the rail
           is actually mounted. PlanRail sets data-cp-rail="on" on <body>.

           !important is load-bearing, not decoration. This element sets its
           padding as an inline style, and an inline style beats a stylesheet
           rule, so without it this block silently did nothing and the rail
           sat on top of the header's right-hand pills at every width the
           rail was visible. */
        @media (min-width: 641px) {
          body[data-cp-rail="on"] .cp-app-header {
            padding-right: calc(clamp(20px, 4vw, 40px) + 58px) !important;
          }
        }
      `}</style>
      <button
        type="button"
        onClick={() => patch({ screen: "library" })}
        style={{
          background: "transparent",
          border: "none",
          padding: 0,
          color: "var(--text)",
          fontFamily: "var(--serif)",
          fontWeight: 600,
          fontSize: 22,
          cursor: "pointer",
          lineHeight: 1,
        }}
        aria-label="Go to library"
      >
        Check<em style={{ fontStyle: "italic", color: "var(--accent)" }}>point.</em>
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        {IS_DEV_BUILD && (
          <button
            type="button"
            onClick={cycle}
            title="Cycle mode: off / sim / live (dev only)"
            style={{
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              padding: "6px 10px",
              borderRadius: 999,
              background: "transparent",
              border: "1px solid var(--hairline)",
              color: modeColor,
              cursor: "pointer",
            }}
          >
            Mode / {mode.toUpperCase()}
          </button>
        )}
        {IS_DEV_BUILD && (
          <button
            type="button"
            onClick={runPing}
            title="Dev only: verify ANTHROPIC_API_KEY reaches the server"
            style={{
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              padding: "6px 10px",
              borderRadius: 999,
              background: "transparent",
              border: "1px solid var(--hairline)",
              color: "var(--muted)",
              cursor: "pointer",
            }}
          >
            {pingLabel}
          </button>
        )}
        <AuthPill />
        {right}
      </div>
    </header>
  );
}