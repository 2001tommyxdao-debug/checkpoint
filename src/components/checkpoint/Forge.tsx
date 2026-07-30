import { useState } from "react";
import { AGENTS } from "../../data/agents";
import { KITS } from "../../data/kits";
import { useStore } from "../../state/store";
import { AppHeader } from "./AppHeader";
import { Pill } from "./Pill";
import { Button } from "./Button";
import { Avatar } from "./Avatar";
import { buildCustomKitDef, installCustomKitDef, CUSTOM_KEY } from "../../lib/customKit";

const FORGE_KITS = ["kitchen", "fitness", "career", "papertrail", "money", "travel", "hustle"];

type MoveTile = {
  kit: string;
  kitName: string;
  idx: number;
  label: string;
  agent: string;
};

function collectTiles(): MoveTile[] {
  const out: MoveTile[] = [];
  for (const k of FORGE_KITS) {
    const def = KITS[k];
    if (!def || !Array.isArray(def.steps)) continue;
    def.steps.forEach((s: any, idx: number) => {
      out.push({ kit: k, kitName: def.name, idx, label: s.label, agent: s.agent });
    });
  }
  return out;
}

export function Forge() {
  const patch = useStore((s) => s.patch);
  const addCustomKit = useStore((s) => s.addCustomKit);

  const tiles = collectTiles();
  const [picks, setPicks] = useState<{ kit: string; idx: number }[]>([]);
  const [name, setName] = useState("");

  const full = picks.length >= 3;
  const has = (t: MoveTile) => picks.some((p) => p.kit === t.kit && p.idx === t.idx);

  const toggle = (t: MoveTile) => {
    setPicks((prev) => {
      const existing = prev.findIndex((p) => p.kit === t.kit && p.idx === t.idx);
      if (existing >= 0) return prev.filter((_, i) => i !== existing);
      if (prev.length >= 3) return prev;
      return [...prev, { kit: t.kit, idx: t.idx }];
    });
  };

  const forgeIt = () => {
    if (!picks.length) return;
    const finalName = name.trim() || "Custom kit";
    const kit = { name: finalName, steps: picks };
    addCustomKit(kit);
    const def = buildCustomKitDef(kit);
    installCustomKitDef(def);
    patch({
      screen: "run",
      kit: CUSTOM_KEY,
      customDef: def,
      hired: def.agents,
      step: 0,
      approved: [],
      answers: {},
      activeSteps: null,
      runActive: true,
    });
  };

  return (
    <div style={{ position: "relative", zIndex: 1, minHeight: "100dvh" }}>
      <AppHeader
        right={
          <Pill>
            <span style={{ color: "var(--accent)" }}>Pro preview / Free in demo</span>
          </Pill>
        }
      />

      <section
        className="cp-fade-in"
        style={{
          maxWidth: 920,
          margin: "0 auto",
          padding: "50px 32px 80px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent)",
          }}
        >
          The Forge
        </div>
        <h2
          style={{
            fontFamily: "var(--serif)",
            fontWeight: 400,
            fontSize: "clamp(28px,4.5vw,48px)",
            margin: "14px 0 14px",
            lineHeight: 1.08,
            color: "var(--text)",
          }}
        >
          Compose your <em style={{ fontStyle: "italic", color: "var(--accent)" }}>own kit.</em>
        </h2>
        <p style={{ color: "var(--muted)", fontSize: 15, maxWidth: 460, margin: "0 auto 26px", lineHeight: 1.55 }}>
          Pick up to three moves from your team's playbook. No writing, no settings. Brand-new step types are a v1 thing; this composes from what the staff already does.
        </p>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name it (optional)"
          maxLength={24}
          style={{
            background: "transparent",
            border: "1px solid var(--hairline)",
            borderRadius: 10,
            padding: "13px 16px",
            fontFamily: "var(--mono)",
            fontSize: 12,
            width: 260,
            textAlign: "center",
            color: "var(--text)",
            outline: "none",
            display: "block",
            margin: "0 auto 30px",
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "var(--accent)")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "var(--hairline)")}
        />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
            gap: 12,
            textAlign: "left",
          }}
        >
          {tiles.map((t) => {
            const sel = has(t);
            const dim = full && !sel;
            const a = AGENTS[t.agent];
            return (
              <button
                key={`${t.kit}-${t.idx}`}
                type="button"
                onClick={() => toggle(t)}
                style={{
                  position: "relative",
                  background: "var(--raised)",
                  border: `1px solid ${sel ? "var(--accent)" : "var(--hairline)"}`,
                  boxShadow: sel ? "0 0 0 1px var(--accent)" : "none",
                  borderRadius: 14,
                  padding: 16,
                  cursor: dim ? "default" : "pointer",
                  opacity: dim ? 0.4 : 1,
                  pointerEvents: dim ? "none" : "auto",
                  transition: "border-color 200ms ease, box-shadow 200ms ease, opacity 200ms ease",
                  color: "var(--text)",
                  textAlign: "left",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                }}
              >
                <Avatar agent={t.agent} size={38} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontFamily: "var(--serif)",
                      fontSize: 15,
                      fontWeight: 500,
                      textTransform: "uppercase",
                      lineHeight: 1.15,
                    }}
                  >
                    {t.label}
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: 8.5,
                      letterSpacing: ".14em",
                      textTransform: "uppercase",
                      color: "var(--muted)",
                      marginTop: 6,
                    }}
                  >
                    {(a?.name || t.agent).toUpperCase()} / From {t.kitName.toUpperCase()}
                  </div>
                </div>
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    top: 10,
                    right: 10,
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    border: "1px solid var(--hairline)",
                    background: sel ? "var(--accent)" : "transparent",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    color: "#0E0E10",
                    fontFamily: "var(--mono)",
                  }}
                >
                  {sel ? "\u2713" : ""}
                </span>
              </button>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 26,
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
        >
          <b style={{ color: "var(--text)" }}>{picks.length} of 3</b> moves picked
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 22, flexWrap: "wrap" }}>
          <Button onClick={forgeIt} disabled={picks.length === 0}>Forge it</Button>
          <Button variant="quiet" onClick={() => patch({ screen: "library" })}>Back</Button>
        </div>
      </section>
    </div>
  );
}