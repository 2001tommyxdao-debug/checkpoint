import { useState, type CSSProperties } from "react";
import { AGENTS } from "../../data/agents";
import { subText } from "../../lib/engine";
import { gridPulse } from "./GridBackground";
import { showToast } from "./Toast";
import { REDUCED } from "./deskSignals";

type Props = {
  step: any;
  S: any;
  onPick: (pick: string) => void;
};

export function ExecutiveChoice({ step, S, onPick }: Props) {
  const a = AGENTS[step.agent];
  const [exiting, setExiting] = useState(false);
  const [pickedRef, setPickedRef] = useState(false);

  const choose = (pick: string) => {
    if (pickedRef) return;
    setPickedRef(true);
    showToast(`Your call: ${pick}. The team adjusts.`);
    gridPulse(window.innerWidth / 2, window.innerHeight / 2);
    setExiting(true);
    window.setTimeout(() => onPick(pick), REDUCED ? 60 : 430);
  };

  const cardStyle: CSSProperties = {
    background: "var(--card)",
    color: "var(--card-text)",
    borderRadius: 16,
    width: "100%",
    border: "1px solid rgba(26,25,22,.08)",
    boxShadow: "0 30px 70px rgba(0,0,0,.55), 0 2px 0 rgba(255,255,255,.06) inset",
    overflow: "hidden",
    userSelect: "none",
    position: "relative",
    animation: exiting
      ? "checkpoint-card-fly 400ms cubic-bezier(.5,0,.8,.4) forwards"
      : "checkpoint-card-enter 450ms cubic-bezier(.16,.8,.3,1.05) both",
  };

  return (
    <div className="surface-paper" style={cardStyle}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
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
          Your executive call
        </span>
      </div>

      <div style={{ padding: 24 }}>
        <p
          style={{
            fontSize: 14,
            lineHeight: 1.6,
            color: "var(--card-muted)",
            margin: "0 0 18px",
          }}
        >
          &ldquo;{subText(step.prompt || "", S)}&rdquo;
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {(step.options as any[]).map((opt) => (
            <button
              key={opt.pick}
              type="button"
              onClick={() => choose(opt.pick)}
              style={{
                textAlign: "left",
                border: "1px solid rgba(26,25,22,.18)",
                borderRadius: 12,
                padding: "16px 18px",
                background: "rgba(255,255,255,.4)",
                cursor: "pointer",
                font: "inherit",
                color: "inherit",
                transition:
                  "transform 200ms ease, border-color 200ms ease, box-shadow 200ms ease",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.transform = "translateY(-2px)";
                el.style.borderColor = "var(--card-text)";
                el.style.boxShadow = "0 10px 24px rgba(26,25,22,.14)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.transform = "none";
                el.style.borderColor = "rgba(26,25,22,.18)";
                el.style.boxShadow = "none";
              }}
            >
              <div
                style={{
                  fontFamily: "var(--serif)",
                  fontWeight: 500,
                  fontSize: 19,
                  color: "var(--card-text)",
                }}
              >
                {subText(opt.title, S)}
              </div>
              <div
                style={{
                  fontSize: 13,
                  lineHeight: 1.55,
                  color: "var(--card-muted)",
                  margin: "6px 0 10px",
                }}
              >
                {subText(opt.say, S)}
              </div>
              <div
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 10,
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: "var(--card-muted)",
                }}
                dangerouslySetInnerHTML={{
                  __html: crdataMarkup(subText(opt.crdata || "", S)),
                }}
              />
            </button>
          ))}
        </div>

        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 9.5,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--card-muted)",
            textAlign: "center",
            marginTop: 16,
          }}
        >
          Tap one. {a?.name} handles everything underneath it.
        </div>
      </div>
    </div>
  );
}

function crdataMarkup(html: string): string {
  return html.replace(/<b>/g, '<b style="color:var(--card-text);font-weight:500;">');
}