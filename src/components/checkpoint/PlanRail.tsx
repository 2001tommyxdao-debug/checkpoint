import { useEffect } from "react";
import { useStore } from "../../state/store";

export function PlanRail() {
  const approved = useStore((s) => s.approved);
  useEffect(() => {
    try { document.body.setAttribute("data-cp-rail", "on"); } catch {}
    return () => { try { document.body.removeAttribute("data-cp-rail"); } catch {} };
  }, []);
  return (
    <aside
      aria-label="Your plan"
      className="cp-plan-rail"
      style={{
        position: "fixed",
        top: 0,
        right: 0,
        bottom: 0,
        width: 58,
        borderLeft: "1px solid var(--hairline)",
        background: "rgba(14,14,16,.75)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 5,
        paddingTop: 80,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
      }}
    >
      <span
        style={{
          writingMode: "vertical-rl",
          transform: "rotate(180deg)",
          fontFamily: "var(--mono)",
          fontSize: 9,
          letterSpacing: ".28em",
          textTransform: "uppercase",
          color: "var(--muted)",
          marginBottom: 10,
        }}
      >
        Your plan
      </span>
      {approved.map((a, i) => (
        <div
          key={i}
          style={{
            width: 34,
            height: 24,
            background: "var(--card)",
            borderRadius: 5,
            boxShadow: "0 4px 12px rgba(0,0,0,.4)",
            position: "relative",
            animation: "checkpoint-mini-in 450ms cubic-bezier(.2,.7,.2,1) both",
          }}
          title={a.step}
          aria-label={a.step}
        >
          <span
            aria-hidden
            style={{
              position: "absolute",
              top: 6,
              left: 6,
              right: 6,
              height: 2.5,
              background: "rgba(26,25,22,.5)",
              borderRadius: 1,
            }}
          />
        </div>
      ))}
      {/*
        The rail is fixed at z-index 5, above the header, the progress row and
        the cards. The header already reserved space for it; those two did not,
        so between 641px and roughly 900px the rail sat on top of the right end
        of the progress chain and clipped the right edge of a card. Everything
        the rail can cover now reserves the same 58px.
      */}
      <style>{`
        @media (max-width: 640px) { .cp-plan-rail { display: none !important; } }
        @media (min-width: 641px) {
          body[data-cp-rail="on"] .cp-stage-tracker,
          body[data-cp-rail="on"] .cp-run-main { padding-right: calc(20px + 58px) !important; }
        }
      `}</style>
    </aside>
  );
}