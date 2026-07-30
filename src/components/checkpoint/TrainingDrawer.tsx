import { useEffect, useState } from "react";
import { AGENTS, AGENT_CV } from "../../data/agents";
import { useStore } from "../../state/store";
import { Avatar } from "./Avatar";
import { getMode, getSimFaults, setSimFaults } from "../../lib/config";

export function TrainingDrawer() {
  const agentKey = useStore((s) => s.trainingAgent);
  const patch = useStore((s) => s.patch);
  const prefs = useStore((s) => s.prefs);
  const setPref = useStore((s) => s.setPref);

  const [mounted, setMounted] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (agentKey) {
      setMounted(agentKey);
      setTouched(false);
      requestAnimationFrame(() => setOpen(true));
    } else if (mounted) {
      setOpen(false);
      const t = setTimeout(() => setMounted(null), 350);
      return () => clearTimeout(t);
    }
  }, [agentKey]);

  if (!mounted) return null;

  const a = AGENTS[mounted];
  const cv = AGENT_CV[mounted];
  if (!a || !cv) return null;

  const current = prefs[mounted] ?? [50, 50];

  const close = () => patch({ trainingAgent: null });

  const onSlide = (i: 0 | 1, v: number) => {
    const next: [number, number] = i === 0 ? [v, current[1]] : [current[0], v];
    setPref(mounted, next);
    if (!touched) setTouched(true);
  };

  return (
    <>
      <div
        onClick={close}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,.55)",
          opacity: open ? 1 : 0,
          transition: "opacity 300ms ease",
          zIndex: 60,
        }}
      />
      <aside
        role="dialog"
        aria-label={`Train ${a.name}`}
        style={{
          position: "fixed",
          top: 0,
          bottom: 0,
          right: open ? 0 : -370,
          width: 340,
          maxWidth: "88vw",
          background: "var(--raised)",
          borderLeft: "1px solid var(--hairline)",
          padding: "32px 28px",
          overflowY: "auto",
          transition: "right 350ms cubic-bezier(.2,.7,.2,1)",
          zIndex: 61,
          color: "var(--text)",
        }}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            width: 32,
            height: 32,
            borderRadius: "50%",
            border: "1px solid var(--hairline)",
            background: "transparent",
            color: "var(--muted)",
            cursor: "pointer",
            fontSize: 16,
            lineHeight: 1,
          }}
        >
          ×
        </button>

        <Avatar agent={mounted} size={68} />
        <h3
          style={{
            fontFamily: "var(--serif)",
            fontSize: 26,
            fontWeight: 500,
            margin: "18px 0 4px",
          }}
        >
          {a.name}
        </h3>
        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 10,
            letterSpacing: ".16em",
            textTransform: "uppercase",
            color: "var(--accent)",
          }}
        >
          {a.role}
        </div>
        <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.65, marginTop: 18 }}>
          &ldquo;{a.pitch}&rdquo;
          <br />
          <br />
          {cv.cv}
        </p>

        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--muted)",
            marginTop: 26,
            marginBottom: 14,
          }}
        >
          How {a.name} should lean (these stick)
        </div>

        {cv.axes.map((axis, i) => (
          <AxisSlider
            key={i}
            left={axis[0]}
            right={axis[1]}
            value={current[i as 0 | 1]}
            onChange={(v) => onSlide(i as 0 | 1, v)}
          />
        ))}

        <SimFaultsPanel />

        <div
          style={{
            marginTop: 22,
            fontFamily: "var(--mono)",
            fontSize: 10.5,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent)",
            lineHeight: 1.6,
          }}
        >
          {touched
            ? `Saved. ${a.name} reads this before every plan.`
            : `Move a slider to train ${a.name}.`}
        </div>

        <style>{`
          .cp-train-slider input[type=range] { width: 100%; appearance: none; background: transparent; cursor: pointer; height: 22px; }
          .cp-train-slider input[type=range]::-webkit-slider-runnable-track { height: 2px; background: var(--hairline); }
          .cp-train-slider input[type=range]::-moz-range-track { height: 2px; background: var(--hairline); }
          .cp-train-slider input[type=range]::-webkit-slider-thumb {
            -webkit-appearance: none; appearance: none;
            width: 16px; height: 16px; border-radius: 50%;
            background: var(--accent); border: 3px solid var(--raised);
            box-shadow: 0 0 0 1px var(--accent); margin-top: -7px;
          }
          .cp-train-slider input[type=range]::-moz-range-thumb {
            width: 16px; height: 16px; border-radius: 50%;
            background: var(--accent); border: 3px solid var(--raised);
            box-shadow: 0 0 0 1px var(--accent);
          }
        `}</style>
      </aside>
    </>
  );
}

function AxisSlider({
  left,
  right,
  value,
  onChange,
}: {
  left: string;
  right: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="cp-train-slider" style={{ marginBottom: 22 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 8,
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--muted)",
        }}
      >
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
      />
    </div>
  );
}

// Dev-only sim fault knobs. Visible only when mode === "sim". Session
// scoped: the sliders write to sessionStorage and every generateCards
// call reads them fresh, so the next run picks up the change.
function SimFaultsPanel() {
  const isSim = getMode() === "sim";
  const [f, setF] = useState(() => getSimFaults());
  if (!isSim) return null;
  const set = (k: "malformed" | "saylint" | "timeout", v: number) => {
    const next = { ...f, [k]: v };
    setSimFaults(next);
    setF(next);
  };
  return (
    <div style={{ marginTop: 28, paddingTop: 22, borderTop: "1px solid var(--hairline)" }}>
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: ".16em",
          textTransform: "uppercase",
          color: "#9BC49A",
          marginBottom: 14,
        }}
      >
        Sim faults / dev only
      </div>
      <AxisSlider left={`Malformed JSON ${f.malformed}%`} right="" value={f.malformed} onChange={(v) => set("malformed", v)} />
      <AxisSlider left={`Say-lint violation ${f.saylint}%`} right="" value={f.saylint} onChange={(v) => set("saylint", v)} />
      <AxisSlider left={`Timeout ${f.timeout}%`} right="" value={f.timeout} onChange={(v) => set("timeout", v)} />
      <p style={{ color: "var(--muted)", fontSize: 12, lineHeight: 1.5, marginTop: 4 }}>
        Faults inject at the sim model. Retry runs once, then scripted fallback picks up.
      </p>
    </div>
  );
}