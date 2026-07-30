import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AGENTS, HOBBY_LABEL } from "../../data/agents";
import { KITS } from "../../data/kits";
import { suggestCities } from "../../data/travelGeneric";
import { useStore } from "../../state/store";
import { openingIndex, subText } from "../../lib/engine";
import { kitHasBrief, missingRequired } from "../../lib/run";
import { briefPreview } from "../../lib/briefPreview";
import {
  DEFAULT_NIGHTS,
  addDays,
  clampNights,
  isoDate,
  normalizeAgenda,
  parseISODate,
  shortDate,
  today,
  type AgendaEntry,
  type DatesAnswer,
} from "../../lib/tripDates";
import { generatePlanEvents } from "../../lib/planEvents";
import { AppHeader } from "./AppHeader";
import { Pill } from "./Pill";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { showToast } from "./Toast";
import { DecisionCard } from "./DecisionCard";
import { useIsSmall } from "./useMediaQuery";
import { ExecutiveChoice } from "./ExecutiveChoice";
import { PlanRail } from "./PlanRail";
import { extractText, analyzeBill, analyzeResume } from "../../lib/extract";
import {
  detectDistressPhrases,
  setDistress,
  getDistress,
  clearDistress,
} from "../../lib/distress";
import {
  RUN_STEP,
  recordDecision,
  recordStep,
} from "../../lib/runs";
import {
  REDUCED,
  eurekaSignal,
  statusSignal,
  workingAgentSignal,
  useSignal,
  writeSignal,
} from "./deskSignals";

type Phase = "hire" | "brief" | "distress" | "work";

export function Run() {
  const kitKey = useStore((s) => s.kit);
  const hired = useStore((s) => s.hired);
  const answers = useStore((s) => s.answers);
  const activeSteps = useStore((s) => s.activeSteps);
  const step = useStore((s) => s.step);
  const profile = useStore((s) => s.profile);
  const userName = useStore((s) => s.userName);
  const resume = useStore((s) => s.resume);
  const bill = useStore((s) => s.bill);
  const patch = useStore((s) => s.patch);
  const setAnswer = useStore((s) => s.setAnswer);

  const kit = kitKey ? KITS[kitKey] : null;
  const S = {
    kit: kitKey,
    answers,
    profile,
    prefs: useStore.getState().prefs,
    aboutMe: useStore.getState().aboutMe,
  };

  const reopenBrief = useStore((s) => s.reopenBrief);
  const [phase, setPhase] = useState<Phase>(reopenBrief ? "brief" : "hire");

  // Coming back from a plan to change the answers: the kit and the hires are
  // already chosen, so skip the hire screen. Cleared here so a later run of
  // the same kit starts from the top.
  useEffect(() => {
    if (reopenBrief) patch({ reopenBrief: false });
  }, [reopenBrief, patch]);

  // Moving to the next card is a navigation, so put the viewport back at the
  // top of it. Without this the step advances underneath a scrolled page and
  // the new card is somewhere below the fold, which reads as the app having
  // ignored the tap. Screens are zustand state on one route, so nothing in
  // the router ever does this for us.
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
  }, [phase, step]);

  // Reset phase when a new kit starts
  const bootedKit = useRef<string | null>(null);
  useEffect(() => {
    if (kitKey && kitKey !== bootedKit.current) {
      bootedKit.current = kitKey;
      if (!reopenBrief) setPhase("hire");
      // Distress state is run-scoped: new kit run clears it.
      clearDistress();
    }
  }, [kitKey, reopenBrief]);

  if (!kit || !kitKey) return null;

  const goBrief = () => {
    if (!hired.length) return;
    if (kitHasBrief(kitKey)) {
      recordStep(RUN_STEP.BRIEF_STARTED, kitKey);
      setPhase("brief");
    } else {
      startWork();
    }
  };

  const submitBrief = () => {
    // If the upload matched an unconditional legal-deadline phrase,
    // route through the distress interstitial before Work. In-memory
    // check only; nothing is written to the store, the plan, or any
    // outbound request.
    if (getDistress()) {
      if (kitHasBrief(kitKey!)) recordStep(RUN_STEP.BRIEF_SUBMITTED, kitKey);
      setPhase("distress");
      return;
    }
    startWork();
  };

  const startWork = () => {
    const steps =
      typeof kit.buildSteps === "function"
        ? kit.buildSteps({ answers, profile })
        : Array.isArray(kit.steps)
          ? kit.steps
          : [];
    // BRIEF_SUBMITTED is recorded in submitBrief (or here when there
    // is no brief at all). No distress signal enters this telemetry.
    if (kitHasBrief(kitKey!) && phase !== "distress") {
      recordStep(RUN_STEP.BRIEF_SUBMITTED, kitKey);
    }
    recordStep(RUN_STEP.FIRST_CARD_SHOWN, kitKey);
    patch({ activeSteps: steps, step: 0, runActive: true });
    setPhase("work");
  };

  const stageTracker = (
    <StageTracker
      kit={kit}
      phase={phase}
      currentStep={phase === "work" ? step : -1}
      activeSteps={activeSteps}
    />
  );

  /**
   * Every phase of a run used to be one-way. The only exit was the wordmark,
   * which is styled as a logo, is not labelled as a control, and throws the
   * whole run away. On a phone that is the difference between a mis-tap being
   * a mis-tap and a mis-tap being a restart.
   *
   * Going back a card also drops the approval made on it, because the card
   * after it was chosen in response to that answer.
   */
  const back = (() => {
    if (phase === "brief") {
      return { label: "Back to the team", go: () => setPhase("hire") };
    }
    if (phase === "work" && step > 0) {
      return {
        label: "Back a card",
        go: () => {
          const approved = useStore.getState().approved;
          patch({ step: step - 1, approved: approved.slice(0, step - 1) });
        },
      };
    }
    if (phase === "work" && step === 0) {
      return {
        label: kitHasBrief(kitKey) ? "Back to the brief" : "Back to the team",
        go: () => {
          patch({ approved: [], runActive: false });
          setPhase(kitHasBrief(kitKey) ? "brief" : "hire");
        },
      };
    }
    return null;
  })();

  return (
    <div
      style={{
        position: "relative",
        zIndex: 1,
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <AppHeader
        right={
          <>
            <Pill>{`KIT / ${(kit.name as string).toUpperCase()}`}</Pill>
            <Pill live>Live</Pill>
          </>
        }
      />
      {stageTracker}
      {back && (
        <div style={{ position: "relative", zIndex: 2, padding: "10px 20px 0" }}>
          <button
            type="button"
            onClick={back.go}
            style={{
              background: "transparent",
              border: "none",
              padding: "4px 0",
              cursor: "pointer",
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--muted)",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <span aria-hidden>&#8592;</span>
            {back.label}
          </button>
        </div>
      )}
      <main
        className="cp-fade-in cp-run-main"
        style={{
          flex: 1,
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          padding: "clamp(28px, 5vw, 60px) 20px 20px",
        }}
        key={phase + ":" + step}
      >
        {phase === "hire" && <HirePhase kit={kit} onStart={goBrief} />}
        {phase === "brief" && (
          <BriefPhase
            kit={kit}
            kitKey={kitKey}
            S={S}
            setAnswer={setAnswer}
            onDone={submitBrief}
          />
        )}
        {phase === "distress" && <DistressPhase onContinue={startWork} />}
        {phase === "work" && (
          <WorkPhase
            kit={kit}
            S={S}
            hired={hired}
            profile={profile}
            userName={userName}
            resume={resume}
            bill={bill}
            step={step}
            activeSteps={activeSteps}
          />
        )}
      </main>
      {phase !== "hire" && (
        <WorkerDesk hired={hired} />
      )}
      {phase === "work" && <PlanRail />}
    </div>
  );
}

/* ---------- Stage tracker ---------- */

type TrackerItem = { key: string; label: string };

function StageTracker({
  kit,
  phase,
  currentStep,
  activeSteps,
}: {
  kit: any;
  phase: Phase;
  currentStep: number;
  activeSteps: any[] | null;
}) {
  const items: TrackerItem[] = [{ key: "team", label: "Team" }];
  const hasBrief = Array.isArray(kit.brief) && kit.brief.length > 0;
  if (hasBrief) items.push({ key: "brief", label: "Brief" });
  const steps = activeSteps ?? (Array.isArray(kit.steps) ? kit.steps : []);
  for (const s of steps) items.push({ key: "step-" + s.id, label: s.label });

  const activeIdx =
    phase === "hire" ? 0 : phase === "brief" ? (hasBrief ? 1 : 0) : (hasBrief ? 2 : 1) + Math.max(0, currentStep);

  const isSmall = useIsSmall();
  if (isSmall) {
    const active = items[Math.min(activeIdx, items.length - 1)];
    return (
      <div
        aria-label={`Step ${activeIdx + 1} of ${items.length}`}
        className="cp-stage-tracker"
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "10px 16px",
          borderBottom: "1px solid var(--hairline)",
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--muted)",
          gap: 8,
        }}
      >
        <TrackerDot state="active" />
        <span style={{ color: "var(--accent-soft)" }}>
          Step {activeIdx + 1} of {items.length} / {active.label}
        </span>
      </div>
    );
  }

  return (
    <div
      className="cp-stage-tracker"
      style={{
        position: "relative",
        zIndex: 2,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        padding: "16px 20px",
        borderBottom: "1px solid var(--hairline)",
        minHeight: 48,
        gap: 0,
      }}
    >
      {items.map((it, i) => {
        const state: "upcoming" | "active" | "done" =
          i < activeIdx ? "done" : i === activeIdx ? "active" : "upcoming";
        return (
          <div key={it.key} style={{ display: "inline-flex", alignItems: "center" }}>
            <TrackerDot state={state} />
            <span
              style={{
                fontFamily: "var(--mono)",
                fontSize: 11,
                letterSpacing: ".14em",
                textTransform: "uppercase",
                marginLeft: 8,
                color:
                  state === "active"
                    ? "var(--accent-soft)"
                    : state === "done"
                      ? "var(--positive)"
                      : "var(--muted)",
                transition: "color 400ms ease",
                whiteSpace: "nowrap",
              }}
            >
              {it.label}
            </span>
            {i < items.length - 1 && <TrackerConnector filled={state === "done"} />}
          </div>
        );
      })}
    </div>
  );
}

function TrackerDot({ state }: { state: "upcoming" | "active" | "done" }) {
  const styles: Record<typeof state, React.CSSProperties> = {
    upcoming: {
      background: "var(--raised2)",
      border: "1px solid var(--hairline)",
      boxShadow: "none",
    },
    active: {
      background: "var(--accent)",
      border: "1px solid var(--accent)",
      boxShadow: "0 0 10px rgba(240,168,103,.55)",
    },
    done: {
      background: "var(--positive)",
      border: "1px solid var(--positive)",
      boxShadow: "none",
    },
  };
  return (
    <span
      aria-hidden
      style={{
        width: 8,
        height: 8,
        borderRadius: "50%",
        display: "inline-block",
        transition: "background 400ms ease, box-shadow 400ms ease, border-color 400ms ease",
        ...styles[state],
      }}
    />
  );
}

function TrackerConnector({ filled }: { filled: boolean }) {
  const isSmall = useIsSmall();
  const width = isSmall ? 16 : 44;
  const margin = isSmall ? 6 : 12;
  return (
    <span
      aria-hidden
      style={{
        position: "relative",
        display: "inline-block",
        width,
        height: 1,
        margin: `0 ${margin}px`,
        background: "var(--hairline)",
        overflow: "hidden",
      }}
    >
      <span
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: filled ? "100%" : 0,
          background: "var(--positive)",
          animation: filled ? "checkpoint-connector-fill 600ms ease-out both" : "none",
        }}
      />
    </span>
  );
}

/* ---------- Phase 1: Hire ---------- */

function HirePhase({ kit, onStart }: { kit: any; onStart: () => void }) {
  const hired = useStore((s) => s.hired);
  const patch = useStore((s) => s.patch);
  const isSmall = useIsSmall();
  const agents: string[] = kit.agents ?? [];

  const toggle = (id: string) => {
    const next = hired.includes(id) ? hired.filter((x) => x !== id) : [...hired, id];
    patch({ hired: next });
  };

  return (
    <div style={{ maxWidth: 900, width: "100%", textAlign: "center" }}>
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--accent)",
        }}
      >
        Step 01 / Build your team
      </div>
      <h2
        style={{
          fontFamily: "var(--serif)",
          fontWeight: 400,
          fontSize: "clamp(28px, 4vw, 44px)",
          margin: "14px 0 10px",
          lineHeight: 1.1,
        }}
      >
        Who's helping <em style={{ color: "var(--accent)" }}>today?</em>
      </h2>
      <p style={{ color: "var(--muted)", fontSize: 15, margin: 0 }}>
        Tap to hire. They'll introduce themselves as they work.
      </p>

      <div
        style={{
          marginTop: 32,
          display: "grid",
          gridTemplateColumns: isSmall ? "1fr" : "repeat(auto-fit, minmax(230px, 1fr))",
          gap: 16,
          maxWidth: 860,
          marginLeft: "auto",
          marginRight: "auto",
        }}
      >
        {agents.map((id, i) => {
          const a = AGENTS[id];
          if (!a) return null;
          const isHired = hired.includes(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              style={{
                position: "relative",
                textAlign: "left",
                background: "var(--raised)",
                border: `1px solid ${isHired ? "var(--accent)" : "var(--hairline)"}`,
                borderRadius: 16,
                padding: 24,
                cursor: "pointer",
                transition: "transform 200ms ease, box-shadow 300ms ease, border-color 300ms ease",
                boxShadow: isHired
                  ? "0 0 0 1px var(--accent), 0 14px 34px rgba(0,0,0,.35)"
                  : "none",
                animation: `checkpoint-card-stagger 400ms cubic-bezier(.2,.7,.2,1) ${i * 0.08}s both`,
                color: "inherit",
                font: "inherit",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.transform = "translateY(-3px)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.transform = "none";
              }}
            >
              <Avatar agent={id} size={62} />
              <div
                style={{
                  fontFamily: "var(--serif)",
                  fontWeight: 500,
                  fontSize: 20,
                  marginTop: 14,
                  color: "var(--text)",
                }}
              >
                {a.name}
              </div>
              <div
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 10,
                  letterSpacing: ".16em",
                  textTransform: "uppercase",
                  color: "var(--accent)",
                  marginTop: 4,
                }}
              >
                {a.role}
              </div>
              <div style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 10, lineHeight: 1.5 }}>
                &ldquo;{a.pitch}&rdquo;
              </div>
              <span
                aria-hidden
                style={{
                  position: "absolute",
                  top: 14,
                  right: 14,
                  width: 26,
                  height: 26,
                  borderRadius: "50%",
                  background: "var(--accent)",
                  color: "#141310",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 14,
                  fontWeight: 700,
                  transform: isHired ? "scale(1.08)" : "scale(0)",
                  transition: "transform 260ms cubic-bezier(.2,.7,.2,1)",
                }}
              >
                ✓
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ marginTop: 32 }}>
        <Button onClick={onStart} disabled={!hired.length}>
          Start planning
        </Button>
      </div>
    </div>
  );
}

/* ---------- Phase 2: Brief ---------- */

function BriefPhase({
  kit,
  kitKey,
  S,
  setAnswer,
  onDone,
}: {
  kit: any;
  kitKey: string;
  S: any;
  setAnswer: (id: string, v: any) => void;
  onDone: () => void;
}) {
  const contextNote: string | null =
    typeof kit.contextNote === "function" ? kit.contextNote({ ...S, saved: useStore.getState().saved }) : null;

  // Money and Paper Trail carry paperwork that sometimes needs a person,
  // not a plan. This line is permanent and quiet by design: no icon, no
  // alarm, no dismiss. Principle 6 in the wall.
  const showHelpLine = kitKey === "money" || kitKey === "papertrail";

  // Emptying a required field is allowed while typing; it is only a
  // problem at submit. Nothing is marked red until the user tries to go.
  const [showErrors, setShowErrors] = useState(false);
  const missing = missingRequired(kitKey, S.answers);
  const preview = briefPreview(kitKey, S.answers);
  const submit = () => {
    if (missing.length) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    onDone();
  };

  return (
    <div style={{ maxWidth: 640, width: "100%", textAlign: "center" }}>
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--accent)",
        }}
      >
        Step 02 / The brief
      </div>
      <h2
        style={{
          fontFamily: "var(--serif)",
          fontWeight: 400,
          fontSize: "clamp(28px, 4vw, 44px)",
          margin: "14px 0 10px",
          lineHeight: 1.1,
        }}
      >
        {kitKey === "travel" ? (
          <>
            Tell us the cities. <em style={{ color: "var(--accent)" }}>We do the rest.</em>
          </>
        ) : (
          <>
            A few taps. <em style={{ color: "var(--accent)" }}>No typing.</em>
          </>
        )}
      </h2>
      {contextNote && (
        <div
          style={{
            marginTop: 10,
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent)",
          }}
        >
          {contextNote}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 30, marginTop: 34, textAlign: "left" }}>
        {kit.brief.map((q: any) => (
          <Question
            key={q.id}
            q={q}
            value={S.answers[q.id]}
            onChange={(v) => setAnswer(q.id, v)}
            invalid={showErrors && missing.includes(q.id)}
          />
        ))}
      </div>

      {showHelpLine && (
        <div
          style={{
            marginTop: 22,
            textAlign: "left",
            fontSize: 12.5,
            lineHeight: 1.55,
            color: "var(--muted)",
            opacity: 0.85,
          }}
        >
          Some paperwork needs a person, not a plan. If this is urgent,
          talk to a legal aid or housing service near you.
        </div>
      )}

      {showErrors && missing.length > 0 && (
        <div
          style={{
            marginTop: 22,
            textAlign: "left",
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent)",
          }}
        >
          {missing.length === 1
            ? "One field above is still empty."
            : `${missing.length} fields above are still empty.`}
        </div>
      )}

      {/*
        The brief arrives pre-filled, so the work is already done and the button
        was still asking for a leap of faith. Naming what comes back turns the
        tap into a confirmation rather than a gamble, which is the point of
        shipping defaults at all. Counted from data we hold, never rounded up.
      */}
      <div style={{ marginTop: 34 }}>
        <Button onClick={submit}>{preview.cta}</Button>
        {preview.detail && (
          <div
            style={{
              marginTop: 10,
              fontFamily: "var(--mono)",
              fontSize: 9.5,
              letterSpacing: ".12em",
              textTransform: "uppercase",
              color: "var(--muted)",
            }}
          >
            {preview.detail}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Distress interstitial ---------- */

function DistressPhase({ onContinue }: { onContinue: () => void }) {
  return (
    <div
      style={{
        maxWidth: 560,
        width: "100%",
        margin: "0 auto",
        textAlign: "left",
        padding: "clamp(16px, 4vw, 32px)",
      }}
    >
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--muted)",
        }}
      >
        Pause
      </div>
      <h2
        style={{
          fontFamily: "var(--serif)",
          fontWeight: 400,
          fontSize: "clamp(26px, 4vw, 40px)",
          margin: "12px 0 22px",
          lineHeight: 1.15,
        }}
      >
        This looks time <em style={{ color: "var(--accent)" }}>sensitive.</em>
      </h2>
      <p style={{ color: "var(--text)", fontSize: 15.5, lineHeight: 1.6, margin: "0 0 14px" }}>
        A document you uploaded mentions a legal deadline. That is outside
        what this can help with, and the clock on it is usually shorter
        than people expect.
      </p>
      <p style={{ color: "var(--text)", fontSize: 15.5, lineHeight: 1.6, margin: "0 0 28px" }}>
        A local legal aid office or tenant service can act on it. They
        are usually free.
      </p>
      <Button onClick={onContinue}>Continue anyway</Button>
    </div>
  );
}

function Question({
  q,
  value,
  onChange,
  invalid,
}: {
  q: any;
  value: any;
  onChange: (v: any) => void;
  invalid?: boolean;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <label
        style={{
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: invalid ? "var(--accent)" : "var(--muted)",
        }}
      >
        {q.label}
      </label>
      {q.type === "chips" && <Chips q={q} value={value} onChange={onChange} />}
      {q.type === "slider" && <SliderCtl q={q} value={value} onChange={onChange} />}
      {q.type === "file" && <FileDrop mode={q.mode === "bill" ? "bill" : "resume"} />}
      {q.type === "city" && <CityPicker q={q} value={value} onChange={onChange} invalid={invalid} />}
      {q.type === "cities" && <CityList q={q} value={value} onChange={onChange} />}
      {q.type === "dates" && <DatesPicker q={q} value={value} onChange={onChange} />}
    </div>
  );
}

const cityFieldStyle = (active: boolean): CSSProperties => ({
  width: "100%",
  maxWidth: 420,
  fontFamily: "var(--mono)",
  fontSize: 12,
  letterSpacing: ".08em",
  textTransform: "uppercase",
  border: `1px solid ${active ? "var(--accent)" : "var(--hairline)"}`,
  borderRadius: 99,
  padding: "12px 18px",
  minHeight: 44,
  background: "transparent",
  color: active ? "var(--accent)" : "var(--text)",
  outline: "none",
});

function CitySuggestions({
  items,
  onPick,
}: {
  items: string[];
  onPick: (city: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
        marginTop: 10,
        maxWidth: 520,
      }}
    >
      {items.map((city) => (
        <button
          key={city}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onPick(city)}
          style={{
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".08em",
            textTransform: "uppercase",
            border: "1px solid var(--hairline)",
            borderRadius: 99,
            padding: "8px 14px",
            minHeight: 36,
            background: "transparent",
            color: "var(--text)",
            cursor: "pointer",
          }}
        >
          {city}
        </button>
      ))}
    </div>
  );
}

const hintStyle: CSSProperties = {
  fontFamily: "var(--mono)",
  fontSize: 10,
  letterSpacing: ".14em",
  textTransform: "uppercase",
  color: "var(--muted)",
  marginTop: 8,
};

/**
 * The field is controlled by the answer, full stop.
 *
 * It used to keep a local draft and write `q.def` back whenever the draft
 * went empty, which meant deleting the last character instantly refilled
 * the box with "Tokyo" and the user could never clear it. The default now
 * arrives once, from `seedAnswers`, and an empty box stays empty. What an
 * empty box means is decided at submit time, not while typing.
 */
function CityPicker({
  q,
  value,
  onChange,
  invalid,
}: {
  q: any;
  value: any;
  onChange: (v: any) => void;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = typeof value === "string" ? value : "";
  const seeded = useRef(false);

  // Plans saved before the brief seeded city answers arrive with no value.
  // Fill the default once so a zero-touch run still has a destination.
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    if (value === undefined && q.def) onChange(q.def);
  }, [value, q.def, onChange]);

  const matches = open ? suggestCities(current) : [];
  const active = !!current.trim();
  const style: CSSProperties = {
    ...cityFieldStyle(active),
    borderColor: invalid ? "var(--accent)" : active ? "var(--accent)" : "var(--hairline)",
  };

  return (
    <div>
      <input
        type="text"
        value={current}
        placeholder={q.placeholder || "Start typing a city"}
        aria-label={q.label}
        aria-invalid={invalid ? true : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setOpen(true);
          onChange(e.target.value);
        }}
        style={style}
      />
      <CitySuggestions
        items={matches}
        onPick={(city) => {
          onChange(city);
          setOpen(false);
        }}
      />
      {invalid ? (
        <div style={{ ...hintStyle, color: "var(--accent)" }}>
          We need this one before the team can start.
        </div>
      ) : (
        q.hint && <div style={hintStyle}>{q.hint}</div>
      )}
    </div>
  );
}

const stepperBtn: CSSProperties = {
  fontFamily: "var(--mono)",
  fontSize: 14,
  lineHeight: 1,
  width: 36,
  height: 36,
  minWidth: 36,
  border: "1px solid var(--hairline)",
  borderRadius: 99,
  background: "transparent",
  color: "var(--text)",
  cursor: "pointer",
};

function NightStepper({
  nights,
  onChange,
  label,
}: {
  nights: number;
  onChange: (n: number) => void;
  label: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <button
        type="button"
        onClick={() => onChange(clampNights(nights - 1))}
        aria-label={`One fewer night in ${label}`}
        style={stepperBtn}
      >
        &minus;
      </button>
      <span
        style={{
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".1em",
          textTransform: "uppercase",
          color: "var(--accent)",
          minWidth: 74,
          textAlign: "center",
        }}
      >
        {nights} {nights === 1 ? "night" : "nights"}
      </span>
      <button
        type="button"
        onClick={() => onChange(clampNights(nights + 1))}
        aria-label={`One more night in ${label}`}
        style={stepperBtn}
      >
        +
      </button>
    </div>
  );
}

/**
 * The agenda now carries nights per city, not just names, so a week in
 * Tokyo and three nights in Kyoto plan as one trip. Entries saved in the
 * old string-only shape are normalized on read and keep working.
 */
function CityList({ q, value, onChange }: { q: any; value: any; onChange: (v: any) => void }) {
  const entries: AgendaEntry[] = normalizeAgenda(value);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);

  const add = (city: string) => {
    const v = city.trim();
    if (!v) return;
    if (entries.some((e) => e.city.toLowerCase() === v.toLowerCase())) return;
    onChange([...entries, { city: v, nights: 3 }]);
    setDraft("");
    setOpen(false);
  };
  const setNights = (city: string, nights: number) =>
    onChange(entries.map((e) => (e.city === city ? { ...e, nights } : e)));
  const remove = (city: string) => onChange(entries.filter((e) => e.city !== city));

  const matches = open
    ? suggestCities(draft).filter(
        (c: string) => !entries.some((e) => e.city.toLowerCase() === c.toLowerCase()),
      )
    : [];

  return (
    <div>
      {entries.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
          {entries.map((e) => (
            <div
              key={e.city}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 10,
                border: "1px solid var(--hairline)",
                borderRadius: 14,
                padding: "10px 12px",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 11,
                  letterSpacing: ".1em",
                  textTransform: "uppercase",
                  color: "var(--accent)",
                }}
              >
                {e.city}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <NightStepper
                  nights={e.nights}
                  label={e.city}
                  onChange={(n) => setNights(e.city, n)}
                />
                <button
                  type="button"
                  onClick={() => remove(e.city)}
                  aria-label={`Remove ${e.city} from the agenda`}
                  style={{ ...stepperBtn, color: "var(--muted)" }}
                >
                  &times;
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <input
        type="text"
        value={draft}
        placeholder={q.placeholder || "Add a city, then press enter"}
        aria-label={q.label}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setDraft(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
          }
        }}
        style={cityFieldStyle(!!draft.trim())}
      />
      <CitySuggestions items={matches} onPick={add} />
      <div style={hintStyle}>
        {q.hint || "Optional. Each city gets its own nights and its own days."}
      </div>
    </div>
  );
}

const NIGHT_PRESETS = [3, 5, 7, 10, 14];

/**
 * Departure date and length, in one control.
 *
 * Blank date is a real answer, not a missing one: it means "still
 * deciding", and everything downstream says DATES FLEXIBLE instead of
 * inventing a week. Nights drive the length of the itinerary, the room
 * total, and the calendar export.
 */
function DatesPicker({ q, value, onChange }: { q: any; value: any; onChange: (v: any) => void }) {
  const current: DatesAnswer = {
    start: value && typeof value === "object" && typeof value.start === "string" ? value.start : null,
    nights: clampNights(value && typeof value === "object" ? value.nights : (q.def?.nights ?? DEFAULT_NIGHTS)),
  };
  const startDate = current.start ? parseISODate(current.start) : null;
  const back = startDate ? addDays(startDate, current.nights) : null;
  const minDate = isoDate(today());

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <input
          type="date"
          value={current.start ?? ""}
          min={minDate}
          aria-label="Departure date"
          onChange={(e) => onChange({ ...current, start: e.target.value || null })}
          style={{
            ...cityFieldStyle(!!current.start),
            width: "auto",
            minWidth: 190,
            colorScheme: "dark",
          }}
        />
        {current.start && (
          <button
            type="button"
            onClick={() => onChange({ ...current, start: null })}
            style={{
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              border: "1px solid var(--hairline)",
              borderRadius: 99,
              padding: "9px 14px",
              minHeight: 36,
              background: "transparent",
              color: "var(--muted)",
              cursor: "pointer",
            }}
          >
            Not sure yet
          </button>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <NightStepper
          nights={current.nights}
          label="the trip"
          onChange={(n) => onChange({ ...current, nights: n })}
        />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {NIGHT_PRESETS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChange({ ...current, nights: n })}
              style={{
                fontFamily: "var(--mono)",
                fontSize: 10,
                letterSpacing: ".1em",
                border: `1px solid ${current.nights === n ? "var(--accent)" : "var(--hairline)"}`,
                borderRadius: 99,
                padding: "8px 12px",
                minHeight: 36,
                background: "transparent",
                color: current.nights === n ? "var(--accent)" : "var(--muted)",
                cursor: "pointer",
              }}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div style={{ ...hintStyle, marginTop: 0 }}>
        {startDate && back
          ? `LEAVE ${shortDate(startDate).toUpperCase()} · BACK ${shortDate(back).toUpperCase()}`
          : "NO DATE SET. THE PLAN READS DATES FLEXIBLE UNTIL YOU PICK ONE."}
      </div>
      {q.hint && <div style={{ ...hintStyle, marginTop: 0 }}>{q.hint}</div>}
    </div>
  );
}

function Chips({ q, value, onChange }: { q: any; value: any; onChange: (v: any) => void }) {
  const selected: string[] = q.single ? (value ? [value] : []) : Array.isArray(value) ? value : [];
  const noteVisible =
    q.note && (q.single ? value !== q.note.unless : Array.isArray(value) && !value.includes(q.note.unless));
  const showFreeType = !!q.freeType && !!q.single;
  const typedValue = showFreeType && value && !q.opts.includes(value) ? String(value) : "";

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {q.opts.map((opt: string) => {
          const on = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                if (q.single) onChange(opt);
                else {
                  const set = new Set(selected);
                  if (set.has(opt)) set.delete(opt);
                  else set.add(opt);
                  onChange(Array.from(set));
                }
              }}
              style={{
                fontFamily: "var(--mono)",
                fontSize: 12,
                letterSpacing: ".08em",
                textTransform: "uppercase",
                border: `1px solid ${on ? "var(--accent)" : "var(--hairline)"}`,
                borderRadius: 99,
                padding: "10px 18px",
                background: "transparent",
                color: on ? "var(--accent)" : "var(--text)",
                cursor: "pointer",
                boxShadow: on ? "0 0 0 1px var(--accent) inset" : "none",
                transition: "border-color 200ms ease, color 200ms ease, box-shadow 200ms ease",
              }}
              onMouseEnter={(e) => {
                if (!on) (e.currentTarget as HTMLElement).style.borderColor = "rgba(240,168,103,.5)";
              }}
              onMouseLeave={(e) => {
                if (!on) (e.currentTarget as HTMLElement).style.borderColor = "var(--hairline)";
              }}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {showFreeType && (
        <div style={{ marginTop: 12 }}>
          <input
            type="text"
            value={typedValue}
            placeholder={q.freeTypeLabel || "Or type any option"}
            onChange={(e) => {
              // Same rule as the city field: an empty box stays empty.
              // Writing the default back on every clear made the field
              // impossible to edit and silently changed the answer.
              onChange(e.target.value);
            }}
            style={{
              width: "100%",
              maxWidth: 420,
              fontFamily: "var(--mono)",
              fontSize: 12,
              letterSpacing: ".08em",
              textTransform: "uppercase",
              border: `1px solid ${typedValue ? "var(--accent)" : "var(--hairline)"}`,
              borderRadius: 99,
              padding: "10px 18px",
              background: "transparent",
              color: typedValue ? "var(--accent)" : "var(--text)",
              outline: "none",
            }}
            aria-label={q.freeTypeLabel || "Type any option"}
          />
        </div>
      )}
      {q.note && (
        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent)",
            opacity: noteVisible ? 1 : 0,
            transition: "opacity 300ms ease",
            marginTop: 6,
          }}
        >
          {q.note.text}
        </div>
      )}
    </>
  );
}

function SliderCtl({ q, value, onChange }: { q: any; value: any; onChange: (v: any) => void }) {
  const idx = typeof value === "number" ? value : (q.def ?? 0);
  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 12,
          flexWrap: "wrap",
        }}
      >
        {q.opts.map((label: string, i: number) => (
          <span
            key={label + i}
            style={{
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: i === idx ? "var(--accent)" : "var(--muted)",
              transition: "color 250ms ease",
            }}
          >
            {label}
          </span>
        ))}
      </div>
      <input
        type="range"
        min={0}
        max={q.opts.length - 1}
        step={1}
        value={idx}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        style={{
          width: "100%",
          appearance: "none",
          background: "transparent",
          cursor: "pointer",
        }}
      />
      <style>{`
        input[type=range] { height: 24px; }
        input[type=range]::-webkit-slider-runnable-track {
          height: 2px; background: var(--hairline);
        }
        input[type=range]::-moz-range-track {
          height: 2px; background: var(--hairline);
        }
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none; appearance: none;
          width: 20px; height: 20px; border-radius: 50%;
          background: var(--accent);
          border: 4px solid var(--bg);
          box-shadow: 0 0 0 1px var(--accent);
          margin-top: -9px;
        }
        input[type=range]::-moz-range-thumb {
          width: 20px; height: 20px; border-radius: 50%;
          background: var(--accent);
          border: 4px solid var(--bg);
          box-shadow: 0 0 0 1px var(--accent);
        }
      `}</style>
    </div>
  );
}

function FileDrop({ mode }: { mode: "bill" | "resume" }) {
  const [hover, setHover] = useState(false);
  const [status, setStatus] = useState<"idle" | "reading" | "done" | "error">("idle");
  const [fileName, setFileName] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [readout, setReadout] = useState<Array<{ label: string; value: string; warn?: boolean }>>([]);
  const patch = useStore((s) => s.patch);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File) => {
    setFileName(file.name);
    setStatus("reading");
    setStatusMsg(
      mode === "bill" ? `SAM IS READING ${file.name}...` : `READING ${file.name}...`,
    );
    try {
      const text = await extractText(file, (m) => setStatusMsg(m));
      if (mode === "bill") {
        const a = analyzeBill(text);
        patch({
          bill: {
            fileName: file.name,
            text,
            amount: a.amount ?? undefined,
            amounts: a.amounts,
            dueDate: a.dueDate ?? undefined,
            flags: a.flags,
          },
        });
        // Distress detection is deliberately separate from BillRead:
        // matches never enter store.bill, plan.answers, telemetry, or
        // any outbound request. In-memory only, cleared on kit change.
        const distress = detectDistressPhrases(text);
        if (distress.length) setDistress({ phrases: distress, source: "bill" });
        else clearDistress();
        const rows: Array<{ label: string; value: string; warn?: boolean }> = [];
        rows.push({ label: "Dollar amounts found", value: String(a.amounts.length) });
        rows.push({
          label: "Largest charge",
          value: a.amount ? `$${a.amount.toLocaleString()}` : "NONE FOUND",
        });
        rows.push({ label: "Due date", value: a.dueDate ? a.dueDate.toUpperCase() : "NOT DETECTED" });
        rows.push(
          a.flags.length
            ? {
                label: "Fee language Sam flagged",
                value: `${a.flags.length} / ${a.flags.slice(0, 3).map((f) => f.toUpperCase()).join(", ")}`,
                warn: true,
              }
            : { label: "Fee language Sam flagged", value: "0. CLEAN." },
        );
        setReadout(rows);
        showToast(`Sam read it. ${a.amounts.length} amounts, ${a.flags.length} fee flags.`);
      } else {
        const r = analyzeResume(text);
        patch({
          resume: {
            fileName: file.name,
            text,
            bullets: r.bullets,
            wordCount: r.wordCount,
            sections: r.sections,
            years: r.years,
            buzzwords: r.buzzwords,
          },
        });
        const rows: Array<{ label: string; value: string; warn?: boolean }> = [];
        rows.push({
          label: "Words",
          value: r.wordCount + (r.wordCount > 650 ? "  (LONG)" : ""),
          warn: r.wordCount > 650,
        });
        rows.push({ label: "Bullet points", value: String(r.bullets.length) });
        rows.push({
          label: "Sections found",
          value: r.sections.length ? r.sections.map((s) => s.toUpperCase()).join(", ") : "NONE DETECTED",
        });
        rows.push({
          label: "Years span",
          value:
            r.years.length > 1
              ? `${r.years[0]} TO ${r.years[r.years.length - 1]}`
              : r.years.length === 1
                ? String(r.years[0])
                : "NOT FOUND",
        });
        rows.push(
          r.buzzwords.length
            ? {
                label: "Buzzwords Marcus will cut",
                value: `${r.buzzwords.length} / ${r.buzzwords.slice(0, 3).map((b) => b.toUpperCase()).join(", ")}`,
                warn: true,
              }
            : { label: "Buzzwords Marcus will cut", value: "0. CLEAN." },
        );
        setReadout(rows);
        showToast(`Marcus read it. ${r.bullets.length} bullets, ${r.buzzwords.length} buzzwords.`);
      }
      setStatus("done");
    } catch (err) {
      setStatus("error");
      if (mode === "bill") patch({ bill: null });
      else patch({ resume: null });
      if (mode === "bill") clearDistress();
    }
  };

  const pick = () => inputRef.current?.click();

  if (status === "done") {
    return (
      <>
        <div
          style={{
            border: "1px solid var(--positive)",
            borderRadius: 14,
            padding: "22px 20px",
            textAlign: "center",
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--positive)",
            background: "transparent",
          }}
        >
          READ / {fileName}
        </div>
        <ReadoutPanel rows={readout} />
      </>
    );
  }

  if (status === "error") {
    const lines =
      mode === "bill"
        ? ["COULDN'T READ THAT HERE", "V1 VISION MODELS READ PHOTOS DIRECTLY", "TRY PDF, DOCX OR TXT"]
        : ["COULDN'T READ THAT HERE", "V1 PARSES EVERYTHING", "TRY DOCX OR TXT"];
    return (
      <div
        onClick={() => {
          setStatus("idle");
          setStatusMsg("");
          setFileName("");
        }}
        style={{
          border: "1px dashed var(--hairline)",
          borderRadius: 14,
          padding: "26px 20px",
          textAlign: "center",
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--muted)",
          cursor: "pointer",
          lineHeight: 1.7,
        }}
      >
        {lines.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    );
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.pdf,.docx,.jpg,.jpeg,.png,.webp"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.currentTarget.value = "";
        }}
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (status === "idle") setHover(true);
        }}
        onDragLeave={() => setHover(false)}
        onDrop={(e) => {
          e.preventDefault();
          setHover(false);
          if (status !== "idle") return;
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        onClick={() => status === "idle" && pick()}
        style={{
          border: `1px dashed ${hover ? "var(--accent)" : "var(--hairline)"}`,
          borderRadius: 14,
          padding: "26px 20px",
          textAlign: "center",
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: status === "reading" ? "var(--accent)" : hover ? "var(--accent)" : "var(--muted)",
          background: hover ? "rgba(240,168,103,.04)" : "transparent",
          cursor: status === "idle" ? "pointer" : "default",
          transition: "border-color 200ms ease, color 200ms ease, background 200ms ease",
          lineHeight: 1.7,
        }}
      >
        {status === "reading"
          ? statusMsg
          : "Drop it here / PDF, DOCX, TXT, or a photo (JPG, PNG) / Or tap to choose"}
      </div>
    </>
  );
}

function ReadoutPanel({ rows }: { rows: Array<{ label: string; value: string; warn?: boolean }> }) {
  if (!rows.length) return null;
  return (
    <div
      style={{
        marginTop: 12,
        background: "var(--raised)",
        border: "1px solid var(--hairline)",
        borderRadius: 12,
        padding: "16px 18px",
        textAlign: "left",
      }}
    >
      {rows.map((r, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            padding: "8px 0",
            borderBottom: i === rows.length - 1 ? "none" : "1px solid var(--hairline)",
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
        >
          <span>{r.label}</span>
          <span style={{ color: r.warn ? "var(--accent)" : "var(--text)", fontWeight: 600 }}>
            {r.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Phase 3: Work ---------- */

function WorkPhase({
  kit,
  S,
  hired,
  profile,
  userName,
  resume,
  bill,
  step,
  activeSteps,
}: {
  kit: any;
  S: any;
  hired: string[];
  profile: string[];
  userName: string | null;
  resume: any;
  bill: any;
  step: number;
  activeSteps: any[] | null;
}) {
  const steps = activeSteps ?? [];
  const current = steps[step];
  const [, force] = useState(0);
  const doneRef = useRef(false);
  const patch = useStore((s) => s.patch);
  const approve = useStore((s) => s.approve);
  const answers = useStore((s) => s.answers);

  useEffect(() => {
    if (!current) return;
    doneRef.current = false;
    writeSignal(eurekaSignal, null);
    writeSignal(workingAgentSignal, null);
    writeSignal(statusSignal, { text: "", muted: false });

    // Build the working script
    const lines: [string, string][] = [...(current.working || [])];

    // Insertion 1: hobby factoring on step 0
    if (step === 0 && profile.length) {
      const labels = profile
        .map((h: string) => (HOBBY_LABEL[h] || h).toLowerCase())
        .join(", ");
      lines.splice(1, 0, [current.agent, "is factoring in " + labels]);
    }
    // Insertion 2: materials/resume
    if (current.id === "materials" && resume) {
      const b = resume.bullets?.length ?? 0;
      const buzz = resume.buzzwords?.length ?? 0;
      lines.splice(1, 0, ["marcus", `read your file. ${b} bullets, ${buzz} buzzwords to cut`]);
    }
    // Insertion 3: fineprint/leaks bill
    if ((current.id === "fineprint" || current.id === "leaks") && bill) {
      const n = bill.amounts?.length ?? 0;
      const x = bill.amount ? bill.amount.toLocaleString() : "0";
      const f = bill.flags?.length ?? 0;
      const extra = f ? `, ${f} fee flags` : "";
      lines.splice(1, 0, ["sam", `read your upload. ${n} amounts, largest $${x}${extra}`]);
    }

    let cancelled = false;
    const play = async () => {
      // Kick off live options fetch in parallel with the script; if the
      // flag is off, getOptions returns step.options synchronously.
      const liveP = (async () => {
        try {
          const { getOptions } = await import("../../lib/live/getOptions");
          // `resume` rides along so the materials step can send Marcus a
          // structural summary. The document text itself never leaves the
          // device; getOptions builds counts and flags, nothing quotable.
          return await getOptions(current, { ...S, userName, resume });
        } catch {
          return current.options;
        }
      })();
      for (let i = 0; i < lines.length; i++) {
        if (cancelled) return;
        const [agent, text] = lines[i];
        const resolved = subText(text, S);
        const name = AGENTS[agent]?.name || agent;
        writeSignal(workingAgentSignal, agent);
        writeSignal(statusSignal, {
          text: `${name.toUpperCase()} ${resolved.toUpperCase()}...`,
          muted: false,
        });
        const idx1 = i + 1;
        const delay = REDUCED ? 50 : 850 + ((idx1 * 631) % 500);
        await new Promise((r) => setTimeout(r, delay));
      }
      if (cancelled) return;
      try {
        const live = await liveP;
        if (Array.isArray(live) && live.length) current.options = live;
      } catch {
        // scripted fallback already in place
      }
      // handoff to card zone
      writeSignal(workingAgentSignal, null);
      const suffix = userName ? `, ${userName.toUpperCase()}` : "";
      writeSignal(statusSignal, { text: `CHECKPOINT / YOUR CALL${suffix}`, muted: true });
      doneRef.current = true;
      force((n) => n + 1);
    };
    play();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, activeSteps]);

  if (!current) return null;

  const stepLabel = (current.label || "").toUpperCase();
  const stepNum = String(step + 3).padStart(2, "0");

  const isChoice = current.type === "choice";
  const initialIdx = isChoice ? 0 : openingIndex(current, S);

  const handleApprove = (option: any) => {
    if (step === 0) recordStep(RUN_STEP.FIRST_CARD_KEPT);
    recordDecision();
    approve({ step: current.label, agent: current.agent, o: option });
  };
  const handleAdvance = () => {
    const total = (activeSteps ?? []).length;
    if (step + 1 >= total) {
      const st = useStore.getState();
      const kitDef = KITS[st.kit!];
      if (kitDef) {
        const S2 = { kit: st.kit, answers: st.answers, profile: st.profile, prefs: st.prefs, saved: st.saved, aboutMe: st.aboutMe };
        const m = kitDef.meter(st.approved, S2);
        const first = st.approved[0];
        const title = first ? subText(first.o.title, S2) : kitDef.name;
        const dest =
          st.kit === "travel"
            ? st.answers.dest && st.answers.dest !== "Surprise me"
              ? st.answers.dest
              : "Tokyo"
            : undefined;
        const planId = `${st.kit}-${Date.now()}`;
        const draftPlan = {
          id: planId,
          kitKey: st.kit!,
          kitName: kitDef.name,
          savedAt: Date.now(),
          title,
          meterRight: m.right,
          answers: st.answers,
          approved: st.approved,
          activeSteps: st.activeSteps,
          customDef: st.customDef,
          dest,
        };
        const events = generatePlanEvents(draftPlan as any, S2);
        // Re-running after "Change the brief" updates the plan it came from.
        // Saving beside it would leave two versions of the same week on the
        // calendar, both of them exporting.
        if (st.replacingPlanId) {
          st.replacePlan(st.replacingPlanId, { ...draftPlan, events });
          showToast("Plan updated.");
        } else {
          st.savePlan({ ...draftPlan, events });
        }
      }
      patch({ screen: "plan", runActive: false, replacingPlanId: null });
    } else {
      patch({ step: step + 1 });
    }
  };
  const handleExecPick = (pick: string) => {
    const nextAnswers = { ...answers, dest: pick };
    const nextSteps =
      typeof kit.buildSteps === "function"
        ? kit.buildSteps({ answers: nextAnswers, profile })
        : Array.isArray(kit.steps)
          ? kit.steps
          : [];
    patch({ answers: nextAnswers, activeSteps: nextSteps, step: 0 });
  };

  return (
    <div style={{ maxWidth: 640, width: "100%", textAlign: "center" }}>
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--accent)",
        }}
      >
        Step {stepNum} / {stepLabel}
      </div>
      <h2
        style={{
          fontFamily: "var(--serif)",
          fontWeight: 400,
          fontSize: "clamp(28px, 4vw, 44px)",
          margin: "14px 0 24px",
          lineHeight: 1.1,
        }}
      >
        {isChoice ? (
          <>
            The executive <em style={{ color: "var(--accent)" }}>call.</em>
          </>
        ) : (
          <>
            The team is <em style={{ color: "var(--accent)" }}>on it.</em>
          </>
        )}
      </h2>

      <div
        style={{
          margin: "0 auto",
          maxWidth: 520,
          minHeight: 380,
          perspective: "1200px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {doneRef.current &&
          (isChoice ? (
            <ExecutiveChoice
              key={`exec-${step}`}
              step={current}
              S={S}
              onPick={handleExecPick}
            />
          ) : (
            <DecisionCard
              key={`card-${step}-${activeSteps?.length ?? 0}`}
              step={current}
              S={S}
              initialIdx={initialIdx}
              onApprove={handleApprove}
              onAdvance={handleAdvance}
            />
          ))}
      </div>
    </div>
  );
}

/* ---------- Worker desk ---------- */

function WorkerDesk({ hired }: { hired: string[] }) {
  const workingAgent = useSignal(workingAgentSignal);
  const eurekaAgent = useSignal(eurekaSignal);
  const status = useSignal(statusSignal);

  const parts = useMemo(() => {
    if (!status.text) return null;
    // First token (name in uppercase) gets accent-soft
    const m = status.text.match(/^(\S+)\s([\s\S]+)$/);
    if (!m) return { name: null, rest: status.text };
    return { name: m[1], rest: m[2] };
  }, [status.text]);

  return (
    <div
      className="cp-safe-bottom"
      style={{
        position: "relative",
        zIndex: 2,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        padding: "26px 0 34px",
        minHeight: 130,
        gap: 14,
      }}
    >
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          minHeight: 16,
          color: "var(--muted)",
          opacity: status.muted ? 0.4 : 1,
          transition: "opacity 300ms ease",
          textAlign: "center",
          padding: "0 20px",
        }}
      >
        {parts && parts.name && (
          <span style={{ color: "var(--accent-soft)" }}>{parts.name} </span>
        )}
        {parts?.rest}
      </div>
      <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
        {hired.map((id, i) => {
          const working = workingAgent === id;
          const eureka = eurekaAgent === id;
          const a = AGENTS[id];
          return (
            <span
              key={id}
              style={{
                display: "inline-block",
                opacity: working || eureka ? 1 : 0.45,
                transition: "opacity 300ms ease",
                animation: eureka
                  ? "checkpoint-eureka 700ms ease-out both"
                  : REDUCED
                    ? "none"
                    : `checkpoint-float 3.4s ease-in-out ${[0, 0.9, 1.7][i % 3]}s infinite alternate`,
              }}
            >
              <Avatar
                agent={id}
                size={54}
                working={working}
                onClick={() => useStore.getState().patch({ trainingAgent: id })}
                title={`Train ${a?.name ?? "agent"}`}
              />
            </span>
          );
        })}
      </div>
    </div>
  );
}