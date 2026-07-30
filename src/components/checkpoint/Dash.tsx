import { useMemo, useState } from "react";
import { KITS } from "../../data/kits";
import { useStore } from "../../state/store";
import { AppHeader } from "./AppHeader";
import { AppFooter } from "./AppFooter";
import { Pill } from "./Pill";
import { Avatar } from "./Avatar";
import { Calendar } from "./Calendar";
import { installCustomKitDef, CUSTOM_KEY } from "../../lib/customKit";
import type { SavedPlan } from "../../types";
import { useAuth } from "../../lib/auth/useAuth";
import { Link } from "@tanstack/react-router";
import { showToast } from "./Toast";

export function Dash() {
  const patch = useStore((s) => s.patch);
  const userName = useStore((s) => s.userName);
  const saved = useStore((s) => s.saved);
  const runActive = useStore((s) => s.runActive);
  const runKit = useStore((s) => s.kit);
  const runStep = useStore((s) => s.step);
  const runSteps = useStore((s) => s.activeSteps);
  const customDefState = useStore((s) => s.customDef);
  const removeSaved = useStore((s) => s.removeSaved);
  const { status } = useAuth();
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const empty = !saved.length && !runActive;

  const flaggedDollars = useMemo(() => {
    let n = 0;
    for (const p of saved) {
      if (p.kitKey !== "money" && p.kitKey !== "papertrail") continue;
      for (const a of p.approved) n += (a.o.save || 0) + (a.o.ask || 0);
    }
    return n;
  }, [saved]);

  const sessions = useMemo(() => {
    let n = 0;
    for (const p of saved) {
      if (p.kitKey !== "fitness") continue;
      const d = [3, 4, 5][p.answers?.days ?? 0] ?? 3;
      n += d * 4;
    }
    return n;
  }, [saved]);

  const applications = useMemo(() => {
    let n = 0;
    for (const p of saved) {
      if (p.kitKey !== "career") continue;
      const pipeline = p.approved.find(
        (a) => (a.step || "").toLowerCase() === "pipeline",
      );
      const first = pipeline?.o.data?.[0]?.[0];
      const parsed = first ? parseInt(String(first), 10) : NaN;
      if (isFinite(parsed)) n += parsed * 4;
    }
    return n;
  }, [saved]);

  const tiles: { value: string; caption: string }[] = [];
  if (flaggedDollars > 0) {
    tiles.push({
      value: `$${flaggedDollars.toLocaleString()}`,
      // Summing the scenario's dollars across every saved plan and calling it
      // "flagged to recover" invented a number about the user's own money.
      caption: "IN THE EXAMPLE SCENARIOS\nNOT READ FROM YOUR BILLS",
    });
  }
  if (sessions > 0) {
    tiles.push({ value: String(sessions), caption: "SESSIONS COMMITTED\nNEXT 4 WEEKS" });
  }
  if (applications > 0) {
    tiles.push({
      value: String(applications),
      caption: "APPLICATIONS PLANNED\nNEXT 4 WEEKS",
    });
  }
  if (saved.length > 0) {
    tiles.push({
      value: String(saved.length),
      caption:
        status === "signed-in"
          ? "PLANS FINISHED\nSO FAR"
          : "PLANS FINISHED\nTHIS SESSION",
    });
  }

  const openLibrary = () => patch({ screen: "library" });

  const resume = () => {
    if (runKit === CUSTOM_KEY && customDefState) installCustomKitDef(customDefState);
    patch({ screen: "run" });
  };

  const openPlan = (p: SavedPlan) => {
    if (p.kitKey === CUSTOM_KEY && p.customDef) {
      installCustomKitDef(p.customDef);
    }
    patch({
      screen: "plan",
      kit: p.kitKey,
      customDef: p.customDef ?? null,
      approved: p.approved,
      answers: p.answers,
      activeSteps: p.activeSteps,
      runActive: false,
    });
  };

  const runKitDef = runKit
    ? runKit === CUSTOM_KEY
      ? customDefState
      : KITS[runKit]
    : null;

  return (
    <div style={{ position: "relative", zIndex: 1, minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <AppHeader
        right={
          <>
            <Pill onClick={openLibrary} clickable>Library</Pill>
            <Pill live>My desk</Pill>
          </>
        }
      />

      <section
        className="cp-fade-in"
        style={{
          maxWidth: 1080,
          width: "100%",
          margin: "0 auto",
          padding: "70px 40px 20px",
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
          My desk
        </div>
        <h1
          style={{
            fontFamily: "var(--serif)",
            fontWeight: 400,
            fontSize: "clamp(32px,4.5vw,52px)",
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            margin: "18px 0 18px",
            color: "var(--text)",
          }}
        >
          Back to <em style={{ fontStyle: "italic", color: "var(--accent)" }}>work{userName ? "," : "."}</em>
          {userName ? <> <em style={{ fontStyle: "italic", color: "var(--accent)" }}>{userName}.</em></> : null}
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 16, margin: 0, maxWidth: 560, lineHeight: 1.55 }}>
          {empty
            ? "Nothing on your desk yet. Finish a plan and it lives here."
            : "Everything your team has finished, and anything still in motion."}
        </p>
      </section>

      {tiles.length > 0 && (
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: 14,
            maxWidth: 1080,
            width: "100%",
            margin: "0 auto",
            padding: "0 40px 26px",
          }}
        >
          {tiles.map((t, i) => (
            <div
              key={i}
              className="cp-fade-in"
              style={{
                background: "var(--raised)",
                border: "1px solid var(--hairline)",
                borderRadius: 14,
                padding: "18px 20px",
                animationDelay: `${i * 50}ms`,
              }}
            >
              <div
                style={{
                  fontFamily: "var(--serif)",
                  fontSize: 30,
                  fontWeight: 500,
                  color: "var(--text)",
                }}
              >
                <span style={{ color: "var(--accent)" }}>{t.value}</span>
              </div>
              <div
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 9.5,
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: "var(--muted)",
                  lineHeight: 1.5,
                  marginTop: 8,
                  whiteSpace: "pre-line",
                }}
              >
                {t.caption}
              </div>
            </div>
          ))}
        </section>
      )}

      <Calendar />

      <section
        style={{
          maxWidth: 1080,
          width: "100%",
          margin: "0 auto",
          padding: "10px 40px 90px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 18,
        }}
      >
        {runActive && runKitDef && (
          <div
            className="cp-fade-in"
            onClick={resume}
            style={{
              background: "var(--raised)",
              border: "1px solid var(--hairline)",
              borderRadius: 18,
              padding: 26,
              cursor: "pointer",
            }}
          >
            <div
              style={{
                fontFamily: "var(--mono)",
                fontSize: 11,
                letterSpacing: ".14em",
                textTransform: "uppercase",
                color: "var(--positive)",
              }}
            >
              In motion
            </div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: 24, fontWeight: 500, margin: "10px 0 8px" }}>
              {runKitDef.name}
            </h3>
            <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.5, marginBottom: 14 }}>
              Paused at step {runStep + 1} of {(runSteps ?? runKitDef.steps ?? []).length}. Your team is holding the cards.
            </div>
            <div
              style={{
                fontFamily: "var(--mono)",
                fontSize: 11,
                letterSpacing: ".14em",
                textTransform: "uppercase",
                color: "var(--accent)",
              }}
            >
              Resume →
            </div>
          </div>
        )}

        <div
          className="cp-fade-in"
          onClick={openLibrary}
          style={{
            border: "1.5px dashed var(--hairline)",
            borderRadius: 18,
            padding: 26,
            cursor: "pointer",
            background: "transparent",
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
            New / Start something
          </div>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: 24, fontWeight: 500, margin: "10px 0 8px" }}>
            Put them to work
          </h3>
          <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.5, marginBottom: 14 }}>
            Ten kits, one team. Pick a project and put them to work.
          </div>
          <div
            style={{
              fontFamily: "var(--mono)",
              fontSize: 11,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent)",
            }}
          >
            Open the library →
          </div>
        </div>

        {saved.map((p, i) => (
          <div
            key={p.id}
            className="cp-fade-in"
            style={{
              background: "var(--raised)",
              border: "1px solid var(--hairline)",
              borderRadius: 18,
              padding: 26,
              cursor: "pointer",
              animationDelay: `${i * 40}ms`,
              position: "relative",
            }}
            onClick={() => {
              if (confirmId === p.id) return;
              openPlan(p);
            }}
          >
            <button
              type="button"
              aria-label="Delete plan"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmId((cur) => (cur === p.id ? null : p.id));
              }}
              style={{
                position: "absolute",
                top: 14,
                right: 14,
                background: "transparent",
                border: "1px solid var(--hairline)",
                color: "var(--muted)",
                borderRadius: 999,
                width: 26,
                height: 26,
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                fontFamily: "var(--mono)",
                fontSize: 11,
                lineHeight: 1,
                padding: 0,
              }}
            >
              ×
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              {p.approved.slice(0, 3).map((a, j) => (
                <span
                  key={j}
                  style={{
                    marginRight: -8,
                    display: "inline-block",
                    borderRadius: "50%",
                    boxShadow: "0 0 0 1.5px var(--raised)",
                  }}
                >
                  <Avatar agent={a.agent} size={28} />
                </span>
              ))}
            </div>
            <div
              style={{
                fontFamily: "var(--mono)",
                fontSize: 11,
                letterSpacing: ".14em",
                textTransform: "uppercase",
                color: "var(--positive)",
              }}
            >
              Done · {p.kitName.toUpperCase()}
            </div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: 22, fontWeight: 500, margin: "10px 0 10px", lineHeight: 1.15 }}>
              {p.title}
            </h3>
            <div style={{ color: "var(--muted)", fontSize: 13.5, lineHeight: 1.55, marginBottom: 14 }}>
              {p.meterRight}
            </div>
            {confirmId === p.id ? (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  fontFamily: "var(--mono)",
                  fontSize: 11,
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                }}
              >
                <span style={{ color: "var(--muted)" }}>
                  {(() => {
                    const n = (p.events ?? []).filter((e) => !e.removed).length;
                    return `Delete this plan and its ${n} date${n === 1 ? "" : "s"}?`;
                  })()}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removeSaved(p.id);
                    setConfirmId(null);
                    showToast(`${p.title} deleted.`);
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    color: "#E27A6B",
                    fontFamily: "var(--mono)",
                    fontSize: 11,
                    letterSpacing: ".14em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmId(null)}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    color: "var(--muted)",
                    fontFamily: "var(--mono)",
                    fontSize: 11,
                    letterSpacing: ".14em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  Keep
                </button>
              </div>
            ) : (
              <div
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 11,
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: "var(--accent)",
                }}
              >
                Open the plan →
              </div>
            )}
          </div>
        ))}
      </section>

      {status === "signed-out" && saved.length > 0 && (
        <div
          style={{
            textAlign: "center",
            padding: "6px 40px 20px",
            fontFamily: "var(--mono)",
            fontSize: 10,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
        >
          These live on this device only.{" "}
          <Link
            to="/auth"
            style={{ color: "var(--accent)", textDecoration: "none" }}
          >
            Sign in and they follow you.
          </Link>
        </div>
      )}
      <AppFooter />
    </div>
  );
}