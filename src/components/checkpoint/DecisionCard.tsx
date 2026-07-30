import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPE } from "react";
import { AGENTS } from "../../data/agents";
import { matchLabel, nearestOption, subText } from "../../lib/engine";
import { gridPulse } from "./GridBackground";
import { showToast } from "./Toast";
import { getMode } from "../../lib/config";
import {
  REDUCED,
  eurekaSignal,
  statusSignal,
  workingAgentSignal,
  writeSignal,
} from "./deskSignals";

type Props = {
  step: any;
  S: any;
  initialIdx: number;
  onApprove: (option: any) => void;
  onAdvance: () => void;
};

type Mode = "showing" | "exiting" | "reworking" | "kept" | "flying";

export function DecisionCard({ step, S, initialIdx, onApprove, onAdvance }: Props) {
  const [idx, setIdx] = useState(initialIdx);
  const [mode, setMode] = useState<Mode>("showing");
  const [tweakOpen, setTweakOpen] = useState(false);
  const option = step.options[idx];
  const agent = step.agent;
  const a = AGENTS[agent];

  const [sliderA, setSliderA] = useState<number>(option.a);
  const [sliderB, setSliderB] = useState<number>(option.b);

  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [springing, setSpringing] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const cardRef = useRef<HTMLDivElement>(null);
  const keptRef = useRef(false);
  const startXRef = useRef(0);

  useEffect(() => {
    if (mode !== "showing") return;
    writeSignal(eurekaSignal, agent);
    const t = window.setTimeout(() => {
      if (eurekaSignal.value === agent) writeSignal(eurekaSignal, null);
    }, 700);
    return () => window.clearTimeout(t);
  }, [idx, mode, agent]);

  useEffect(() => {
    setSliderA(option.a);
    setSliderB(option.b);
    setTweakOpen(false);
    setDx(0);
    setTilt({ rx: 0, ry: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const regenerate = (nextIdx: number) => {
    if (nextIdx === idx) return;
    setMode("exiting");
    window.setTimeout(
      () => {
        writeSignal(workingAgentSignal, agent);
        writeSignal(statusSignal, {
          text: `${a?.name.toUpperCase() ?? ""} REWORKING IT...`,
          muted: false,
        });
        setMode("reworking");
        window.setTimeout(
          () => {
            setIdx(nextIdx);
            writeSignal(workingAgentSignal, null);
            writeSignal(statusSignal, { text: "CHECKPOINT / YOUR CALL", muted: true });
            setMode("showing");
          },
          REDUCED ? 50 : 1100,
        );
      },
      REDUCED ? 20 : 280,
    );
  };

  const handleSliderRelease = () => {
    const next = nearestOption(step, sliderA, sliderB, idx);
    if (next === idx) {
      showToast(`${a?.name ?? "Your agent"} says: this is still my best match`);
      return;
    }
    regenerate(next);
  };

  const doKeep = () => {
    if (keptRef.current) return;
    keptRef.current = true;
    const rect = cardRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    gridPulse(cx, cy);
    showToast(`${step.label} locked in`);
    setMode("kept");
    window.setTimeout(() => onApprove(option), REDUCED ? 60 : 240);
    window.setTimeout(() => setMode("flying"), REDUCED ? 100 : 430);
    window.setTimeout(() => onAdvance(), REDUCED ? 140 : 520);
  };

  const doDifferent = () => setTweakOpen((v) => !v);

  const onPointerDown = (e: RPE<HTMLDivElement>) => {
    if (REDUCED) return;
    if (mode !== "showing") return;
    const t = e.target as HTMLElement;
    if (t.closest("button, input, [data-tweak]")) return;
    startXRef.current = e.clientX;
    setDragging(true);
    setSpringing(false);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
  };
  const onPointerMove = (e: RPE<HTMLDivElement>) => {
    if (mode !== "showing" || REDUCED) return;
    if (dragging) {
      setDx(e.clientX - startXRef.current);
      return;
    }
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -4;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 5;
    setTilt({ rx, ry });
  };
  const onPointerLeave = () => {
    if (!dragging) setTilt({ rx: 0, ry: 0 });
  };
  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (dx > 110) {
      setDx(0);
      doKeep();
      return;
    }
    if (dx < -110) setTweakOpen(true);
    setSpringing(true);
    setDx(0);
    window.setTimeout(() => setSpringing(false), 420);
  };

  const match = matchLabel(option, S.profile);
  const title = subText(option.title, S);
  const say = subText(option.say, S);
  const simulated = !!option._simulated;
  // One receipt line per card. The fare stamp wins when both exist,
  // because a price is the claim a reader is most entitled to question.
  const receipt: string | undefined = option._fareReceipt ?? option._receipt;
  const appMode = getMode();
  const shouldStream = !REDUCED && appMode !== "off";

  // Word-by-word stream of `say` over ~600ms per card show.
  const [streamed, setStreamed] = useState<string>(shouldStream ? "" : say);
  useEffect(() => {
    if (!shouldStream) {
      setStreamed(say);
      return;
    }
    const words = say.split(/(\s+)/);
    setStreamed("");
    let i = 0;
    const total = 600;
    const step = Math.max(20, Math.floor(total / Math.max(1, words.length)));
    const iv = window.setInterval(() => {
      i++;
      setStreamed(words.slice(0, i).join(""));
      if (i >= words.length) window.clearInterval(iv);
    }, step);
    return () => window.clearInterval(iv);
  }, [idx, say, shouldStream]);

  let transform = "";
  let transition = "";
  if (mode === "kept") {
    transform = "none";
  } else if (mode === "flying") {
    /* animation drives it */
  } else if (dragging) {
    transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    transition = "none";
  } else if (springing) {
    transform = "none";
    transition = "transform 400ms cubic-bezier(.2,1.4,.4,1)";
  } else if (!REDUCED && mode === "showing") {
    transform = `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`;
    transition = "transform 160ms ease-out";
  }

  const cardStyle: CSSProperties = {
    background: "var(--card)",
    color: "var(--card-text)",
    borderRadius: 16,
    width: "100%",
    border: "1px solid rgba(26,25,22,.08)",
    boxShadow: "0 30px 70px rgba(0,0,0,.55), 0 2px 0 rgba(255,255,255,.06) inset",
    overflow: "hidden",
    touchAction: "pan-y",
    userSelect: "none",
    position: "relative",
    transform,
    transition,
    animation:
      mode === "flying"
        ? "checkpoint-card-fly 400ms cubic-bezier(.5,0,.8,.4) forwards"
        : mode === "exiting"
          ? "checkpoint-card-exit 280ms ease-in forwards"
          : mode === "showing"
            ? `checkpoint-card-enter 450ms cubic-bezier(.16,.8,.3,1.05) both`
            : undefined,
    willChange: "transform",
  };

  const showCard = mode !== "reworking";

  return (
    <div style={{ position: "relative", width: "100%" }}>
      {showCard && (
        <div
          ref={cardRef}
          key={idx}
          className="surface-paper"
          style={cardStyle}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerLeave}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
              padding: "16px 24px",
              borderBottom: "1px solid rgba(26,25,22,.1)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                aria-hidden
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: "#EFE7D8",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "var(--mono)",
                  fontSize: 12,
                  color: "var(--card-text)",
                }}
              >
                {a?.name.charAt(0) ?? "?"}
              </span>
              <span
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 10,
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: "var(--card-muted)",
                }}
              >
                {a?.name} / {a?.role}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, flexWrap: "wrap" }}>
              {match && (
                <span
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: 10,
                    letterSpacing: ".1em",
                    textTransform: "uppercase",
                    color: "var(--card-muted)",
                    background: "transparent",
                    border: "1px dashed rgba(26,25,22,.35)",
                    padding: "4px 8px",
                    borderRadius: 4,
                  }}
                >
                  For you / {match}
                </span>
              )}
              {option.tag && (
                <span
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: 10,
                    letterSpacing: ".1em",
                    textTransform: "uppercase",
                    color: "#141310",
                    background: "var(--accent)",
                    padding: "4px 8px",
                    borderRadius: 4,
                  }}
                >
                  {option.tag}
                </span>
              )}
              {simulated && (
                <span
                  aria-label="Simulated data"
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: 10,
                    letterSpacing: ".1em",
                    textTransform: "uppercase",
                    color: "var(--card-muted)",
                    background: "transparent",
                    border: "1px dashed rgba(26,25,22,.35)",
                    padding: "4px 8px",
                    borderRadius: 4,
                  }}
                >
                  Simulated
                </span>
              )}
            </div>
          </div>

          <div style={{ padding: 24 }}>
            <h3
              style={{
                fontFamily: "var(--serif)",
                fontWeight: 500,
                fontSize: 27,
                lineHeight: 1.15,
                margin: "0 0 12px",
                color: "var(--card-text)",
              }}
            >
              {title}
            </h3>
            <p
              style={{
                fontSize: 14,
                lineHeight: 1.6,
                color: "var(--card-muted)",
                margin: "0 0 18px",
              }}
            >
              &ldquo;{streamed || (shouldStream ? "" : say)}&rdquo;
            </p>
            {receipt && (
              <div
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 10,
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: "var(--card-muted)",
                  marginTop: -8,
                  marginBottom: 14,
                }}
              >
                {receipt}
              </div>
            )}

            <div
              style={{
                display: "flex",
                padding: "14px 0",
                borderTop: "1px dashed rgba(26,25,22,.22)",
                borderBottom: "1px dashed rgba(26,25,22,.22)",
                marginBottom: 18,
              }}
            >
              {(option.data as [string, string][]).slice(0, 3).map(([v, l], i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    textAlign: "center",
                    borderLeft: i === 0 ? "none" : "1px dashed rgba(26,25,22,.22)",
                    padding: "0 6px",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: 15,
                      fontWeight: 500,
                      color: "var(--card-text)",
                    }}
                  >
                    {v}
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: 9,
                      letterSpacing: ".14em",
                      textTransform: "uppercase",
                      color: "var(--card-muted)",
                      marginTop: 4,
                    }}
                  >
                    {l}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                onClick={doKeep}
                style={{
                  flex: 1,
                  background: "var(--card-text)",
                  color: "var(--card)",
                  border: "none",
                  borderRadius: 12,
                  padding: "13px 18px",
                  fontFamily: "var(--sans)",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: "pointer",
                  transition: "box-shadow 200ms ease",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.boxShadow =
                    "0 8px 20px rgba(26,25,22,.28)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.boxShadow = "none";
                }}
              >
                Keep it
              </button>
              <button
                type="button"
                onClick={doDifferent}
                style={{
                  flex: 1,
                  background: "transparent",
                  color: "var(--card-muted)",
                  border: "1px solid rgba(26,25,22,.2)",
                  borderRadius: 12,
                  padding: "13px 18px",
                  fontFamily: "var(--sans)",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: "pointer",
                  transition: "color 200ms ease, border-color 200ms ease",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "var(--card-text)";
                  (e.currentTarget as HTMLElement).style.borderColor = "rgba(26,25,22,.4)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "var(--card-muted)";
                  (e.currentTarget as HTMLElement).style.borderColor = "rgba(26,25,22,.2)";
                }}
              >
                Show me different
              </button>
            </div>
          </div>

          <div
            data-tweak
            style={{
              padding: "0 24px",
              maxHeight: tweakOpen ? 210 : 0,
              overflow: "hidden",
              transition: "max-height 320ms cubic-bezier(.2,.7,.2,1)",
            }}
          >
            <div style={{ padding: "8px 0 20px" }}>
              {(step.axes || []).slice(0, 2).map((ax: any, i: number) => {
                const val = i === 0 ? sliderA : sliderB;
                const setVal = i === 0 ? setSliderA : setSliderB;
                return (
                  <div key={i} style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
                      <span style={axLabelStyle}>{ax.l}</span>
                      <span style={axLabelStyle}>{ax.r}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={val}
                      onChange={(e) => setVal(parseInt(e.target.value, 10))}
                      onMouseUp={handleSliderRelease}
                      onTouchEnd={handleSliderRelease}
                      onKeyUp={handleSliderRelease}
                      className="cp-card-slider"
                      style={{ width: "100%", cursor: "pointer" }}
                    />
                  </div>
                );
              })}
              <div
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 9.5,
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: "var(--card-muted)",
                  textAlign: "center",
                  marginTop: 6,
                }}
              >
                Let go of a slider and {a?.name} tries again
              </div>
            </div>
          </div>

          {dragging && (
            <>
              <span
                aria-hidden
                style={{
                  ...stampBase,
                  right: 22,
                  color: "#5d8a5c",
                  borderColor: "#5d8a5c",
                  transform: "translateY(-50%) rotate(-6deg)",
                  opacity: Math.max(0, Math.min(1, (dx - 30) / 80)),
                }}
              >
                KEEP
              </span>
              <span
                aria-hidden
                style={{
                  ...stampBase,
                  left: 22,
                  color: "var(--card-muted)",
                  borderColor: "var(--card-muted)",
                  transform: "translateY(-50%) rotate(6deg)",
                  opacity: Math.max(0, Math.min(1, (-dx - 30) / 80)),
                }}
              >
                DIFFERENT
              </span>
            </>
          )}

          {(mode === "kept" || mode === "flying") && (
            <div
              aria-hidden
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%,-50%) rotate(-8deg)",
                border: "3px solid #5d8a5c",
                color: "#5d8a5c",
                background: "rgba(250,246,238,.85)",
                fontFamily: "var(--mono)",
                fontSize: 20,
                fontWeight: 500,
                letterSpacing: ".28em",
                padding: "12px 26px",
                borderRadius: 10,
                animation: "checkpoint-stamp-in 280ms cubic-bezier(.2,.9,.3,1.2) both",
                pointerEvents: "none",
              }}
            >
              APPROVED
            </div>
          )}
        </div>
      )}
      <style>{`
        .cp-card-slider { appearance: none; background: transparent; height: 20px; }
        .cp-card-slider::-webkit-slider-runnable-track { height: 2px; background: rgba(26,25,22,.18); }
        .cp-card-slider::-moz-range-track { height: 2px; background: rgba(26,25,22,.18); }
        .cp-card-slider::-webkit-slider-thumb {
          -webkit-appearance: none; appearance: none;
          width: 18px; height: 18px; border-radius: 50%;
          background: var(--accent);
          border: 3px solid var(--card);
          margin-top: -8px;
          box-shadow: 0 0 0 1px rgba(26,25,22,.35);
        }
        .cp-card-slider::-moz-range-thumb {
          width: 18px; height: 18px; border-radius: 50%;
          background: var(--accent);
          border: 3px solid var(--card);
          box-shadow: 0 0 0 1px rgba(26,25,22,.35);
        }
      `}</style>
    </div>
  );
}

const axLabelStyle: CSSProperties = {
  fontFamily: "var(--mono)",
  fontSize: 10,
  letterSpacing: ".14em",
  textTransform: "uppercase",
  color: "var(--card-muted)",
};

const stampBase: CSSProperties = {
  position: "absolute",
  top: "50%",
  fontFamily: "var(--mono)",
  fontSize: 13,
  letterSpacing: ".2em",
  border: "2px solid",
  borderRadius: 8,
  padding: "8px 16px",
  pointerEvents: "none",
};