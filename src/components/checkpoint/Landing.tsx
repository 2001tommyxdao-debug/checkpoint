import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AGENTS } from "../../data/agents";
import { KITS } from "../../data/kits";
import { Avatar } from "./Avatar";
import { RUN_STEP, recordStep } from "../../lib/runs";

const MONO: React.CSSProperties = {
  fontFamily: "var(--mono)",
  letterSpacing: ".14em",
  textTransform: "uppercase",
};

function SectionHeader({ num, children }: { num: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 22, flexWrap: "wrap", marginBottom: 22 }}>
      <span style={{ ...MONO, fontSize: 11, color: "var(--accent)" }}>{num}</span>
      <h2
        style={{
          fontFamily: "var(--serif)",
          fontWeight: 400,
          fontSize: "clamp(34px, 4.4vw, 54px)",
          lineHeight: 1.05,
          margin: 0,
          flex: 1,
          minWidth: 260,
          color: "var(--text)",
        }}
      >
        {children}
      </h2>
    </div>
  );
}

function useReveal<T extends HTMLElement = HTMLDivElement>(): (el: T | null) => void {
  return (el) => {
    if (!el) return;
    if (el.dataset.cpRevealed) return;
    el.dataset.cpRevealed = "1";
    el.style.opacity = "0";
    el.style.transform = "translateY(22px)";
    el.style.transition = "opacity 700ms cubic-bezier(.2,.7,.2,1), transform 700ms cubic-bezier(.2,.7,.2,1)";
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const children = Array.from(el.children) as HTMLElement[];
            if (children.length > 1) {
              children.forEach((c, i) => {
                c.style.transition =
                  "opacity 700ms cubic-bezier(.2,.7,.2,1), transform 700ms cubic-bezier(.2,.7,.2,1)";
                c.style.transitionDelay = `${i * 70}ms`;
              });
            }
            el.style.opacity = "1";
            el.style.transform = "none";
            io.disconnect();
          }
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
  };
}

function Wordmark({ size = 20 }: { size?: number }) {
  return (
    <span style={{ fontFamily: "var(--serif)", fontWeight: 600, fontSize: size, letterSpacing: ".01em", lineHeight: 1 }}>
      Check<em style={{ fontStyle: "italic", color: "var(--accent)" }}>point.</em>
    </span>
  );
}

/* ---------- Live miniature ---------- */

type MiniCard = {
  agent: string;
  tag: string;
  title: string;
  say: string;
  data: [string, string][];
  working: string;
};

const MINI: MiniCard[] = [
  {
    agent: "june",
    tag: "THE MENU",
    title: "Five weeknight dinners, quiet win",
    say: "One sheet-pan, one soup, two skillets, one leftover night. Nothing takes over the kitchen.",
    data: [
      ["5", "dinners"],
      ["30 MIN", "median"],
      ["1", "leftover night"],
    ],
    working: "JUNE IS SEQUENCING THE WEEK...",
  },
  {
    agent: "priya",
    tag: "THE BALANCE",
    title: "Protein anchored, no tracking",
    say: "Every plate gets a protein and a plant. No apps, no weighing, no rules to break.",
    data: [
      ["1", "rule"],
      ["0", "apps"],
      ["+PROTEIN", "anchor"],
    ],
    working: "PRIYA IS QUIETLY BALANCING PLATES...",
  },
  {
    agent: "mai",
    tag: "THE RUN",
    title: "Groceries, in aisle order",
    say: "One list, sorted the way the store actually runs. In and out in fifteen.",
    data: [
      ["22", "items"],
      ["AISLE", "sorted"],
      ["15 MIN", "in store"],
    ],
    working: "MAI IS SORTING BY AISLE ORDER...",
  },
];

function LiveMini() {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"working" | "card" | "flying">("working");
  const lastAdvRef = useRef<number>(Date.now());

  useEffect(() => {
    setPhase("working");
    const t1 = window.setTimeout(() => setPhase("card"), 1500);
    return () => window.clearTimeout(t1);
  }, [idx]);

  const advance = () => {
    lastAdvRef.current = Date.now();
    setPhase("flying");
    window.setTimeout(() => {
      setIdx((n) => (n + 1) % MINI.length);
    }, 380);
  };

  // idle drift: every 9s, if card is showing and untouched, 25% chance to advance
  useEffect(() => {
    const t = window.setInterval(() => {
      if (phase !== "card") return;
      if (Date.now() - lastAdvRef.current < 9000) return;
      if (Math.random() < 0.25) advance();
    }, 3000);
    return () => window.clearInterval(t);
  }, [phase]);

  const card = MINI[idx];
  const stepLabels = ["MENU", "BALANCE", "RUN"];

  return (
    <div
      style={{
        position: "relative",
        background: "var(--raised)",
        border: "1px solid var(--hairline)",
        borderRadius: 20,
        padding: "26px 26px 20px",
        boxShadow: "0 40px 90px rgba(0,0,0,.5)",
      }}
    >
      <span
        style={{
          ...MONO,
          position: "absolute",
          top: 14,
          right: 14,
          fontSize: 9,
          color: "#141310",
          background: "var(--accent)",
          padding: "5px 9px",
          borderRadius: 4,
        }}
      >
        <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "#141310", marginRight: 6, verticalAlign: "middle", animation: "checkpoint-live-dot 1.4s infinite" }} />
        LIVE / TAP KEEP IT
      </span>

      {/* Mini tracker */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 18, marginTop: 6 }}>
        {stepLabels.map((l, i) => {
          const active = i === idx;
          const done = i < idx;
          return (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: done ? "var(--positive)" : active ? "var(--accent)" : "var(--raised2)",
                  border: `1px solid ${done ? "var(--positive)" : active ? "var(--accent)" : "var(--hairline)"}`,
                }}
              />
              <span style={{ ...MONO, fontSize: 9, color: active ? "var(--accent-soft)" : done ? "var(--positive)" : "var(--muted)" }}>
                {l}
              </span>
              {i < stepLabels.length - 1 && (
                <span style={{ width: 18, height: 1, background: "var(--hairline)" }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Card */}
      {phase === "working" ? (
        <div
          style={{
            background: "var(--raised2)",
            border: "1px dashed var(--hairline)",
            borderRadius: 14,
            height: 214,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span style={{ ...MONO, fontSize: 9, color: "var(--accent-soft)" }}>
            WORKING...
          </span>
        </div>
      ) : (
      <div
        style={{
          background: "var(--card)",
          color: "var(--card-text)",
          borderRadius: 14,
          padding: 18,
          boxShadow: "0 10px 30px rgba(0,0,0,.3)",
          minHeight: 220,
          animation: phase === "card" ? "checkpoint-card-enter 500ms cubic-bezier(.2,.7,.2,1) both" : undefined,
          transform:
            phase === "flying"
              ? "translateX(120px) rotate(5deg) scale(.92)"
              : "none",
          transition: "transform 380ms cubic-bezier(.5,0,.8,.4)",
          opacity: phase === "flying" ? 0 : 1,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ ...MONO, fontSize: 9, color: "var(--card-muted)" }}>
            {AGENTS[card.agent]?.name} / {AGENTS[card.agent]?.role}
          </span>
          <span style={{ ...MONO, fontSize: 9, color: "#141310", background: "var(--accent)", padding: "3px 7px", borderRadius: 3 }}>
            {card.tag}
          </span>
        </div>
        <div style={{ fontFamily: "var(--serif)", fontWeight: 500, fontSize: 20, lineHeight: 1.2, marginBottom: 6 }}>
          {card.title}
        </div>
        <div style={{ fontSize: 12.5, color: "var(--card-muted)", lineHeight: 1.5, marginBottom: 12 }}>
          &ldquo;{card.say}&rdquo;
        </div>
        <div style={{ display: "flex", borderTop: "1px dashed rgba(26,25,22,.22)", borderBottom: "1px dashed rgba(26,25,22,.22)", padding: "10px 0", marginBottom: 12 }}>
          {card.data.map(([v, l], i) => (
            <div key={i} style={{ flex: 1, textAlign: "center", borderLeft: i === 0 ? "none" : "1px dashed rgba(26,25,22,.22)" }}>
              <div style={{ ...MONO, fontSize: 12, fontWeight: 500, color: "var(--card-text)", letterSpacing: ".08em" }}>{v}</div>
              <div style={{ ...MONO, fontSize: 8, color: "var(--card-muted)", marginTop: 3 }}>{l}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={advance}
            style={{
              flex: 1,
              background: "var(--card-text)",
              color: "var(--card)",
              border: "none",
              borderRadius: 10,
              padding: "10px 12px",
              fontFamily: "var(--sans)",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Keep it
          </button>
          <Link
            to="/app"
            style={{
              flex: 1,
              background: "transparent",
              color: "var(--card-muted)",
              border: "1px solid rgba(26,25,22,.22)",
              borderRadius: 10,
              padding: "10px 12px",
              fontFamily: "var(--sans)",
              fontWeight: 600,
              fontSize: 13,
              textAlign: "center",
              textDecoration: "none",
            }}
          >
            Show me different
          </Link>
        </div>
      </div>
      )}

      {/* Desk */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "center", marginTop: 18 }}>
        {["june", "priya", "mai"].map((id) => {
          const working = phase === "working" && id === card.agent;
          return (
            <span
              key={id}
              style={{
                opacity: working ? 1 : 0.5,
                transition: "opacity 300ms ease",
              }}
            >
              <Avatar agent={id} size={32} working={working} />
            </span>
          );
        })}
      </div>
      <div
        style={{
          ...MONO,
          textAlign: "center",
          marginTop: 12,
          fontSize: 10,
          color: phase === "working" ? "var(--accent-soft)" : "var(--muted)",
          minHeight: 14,
        }}
      >
        {phase === "working" ? card.working : "CHECKPOINT / YOUR CALL"}
      </div>
    </div>
  );
}

/* ---------- Kit pitches ---------- */

const KIT_PITCHES: Record<string, string> = {
  travel: "Flights, stays, and days that fit together, under your number.",
  events: "The dinner for twelve, hosted like you do this all the time.",
  homemoves: "The projects that eat a month, planned in an evening.",
  kitchen: "The week fed without drama, quietly balanced, list in aisle order.",
  money: "The debt order, the leaks, and the calls that claw dollars back.",
  papertrail: "Leases, bills, subscriptions, claims. Found, priced, and pushed back on.",
  fitness: "A program that fits your life and survives week two.",
  hustle: "An offer, the words, and your first customers by Saturday.",
  career: "The story, the materials, and a send cadence with a floor. Sent beats perfect.",
  learning: "Any skill in a four-week arc. Practice designed, hours protected.",
};

const KIT_SHORT_NAME: Record<string, string> = {
  fitness: "Get Moving",
  hustle: "Side Hustle",
};

/* ---------- Landing ---------- */

export function Landing() {
  const reveal = useReveal();

  useEffect(() => {
    recordStep(RUN_STEP.LANDING_VIEW);
  }, []);

  const kitList = useMemo(() => {
    const order = ["kitchen", "fitness", "career", "papertrail", "money", "travel", "hustle", "events", "homemoves", "learning"];
    return Object.keys(KITS).sort((a, b) => {
      const ai = order.indexOf(a);
      const bi = order.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  }, []);

  const container: React.CSSProperties = {
    maxWidth: 1120,
    margin: "0 auto",
    padding: "0 40px",
  };

  const section: React.CSSProperties = {
    padding: "90px 0",
    borderTop: "1px solid var(--hairline)",
  };

  return (
    <div style={{ position: "relative", zIndex: 1, color: "var(--text)" }}>
      <style>{`@media (max-width: 640px) { .cp-container { padding: 0 22px !important; } }`}</style>
      {/* Announce bar */}
      <div
        style={{
          ...MONO,
          textAlign: "center",
          fontSize: 10,
          letterSpacing: ".16em",
          color: "var(--accent)",
          padding: "8px 16px",
          borderBottom: "1px solid var(--hairline)",
          background: "rgba(14,14,16,.9)",
        }}
      >
        V0 DESIGN PROTOTYPE / SCRIPTED DEMO / BUILT IN THE OPEN
      </div>

      {/* Sticky nav */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          background: "rgba(14,14,16,.82)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          borderBottom: "1px solid var(--hairline)",
        }}
      >
        <div style={{ ...container, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 40px" }}>
          <Wordmark size={20} />
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div className="cp-nav-links" style={{ display: "flex", gap: 22 }}>
              <a href="#how" style={navLink} className="cp-anchor">How it works</a>
              <a href="#kits" style={navLink}>Kits</a>
              <a href="#team" style={navLink}>The team</a>
              <a href="#principle" style={navLink}>The rule</a>
            </div>
            <Link
              to="/app"
              style={{
                ...MONO,
                fontSize: 11,
                color: "#141310",
                background: "var(--accent)",
                padding: "9px 14px",
                borderRadius: 6,
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Try the demo
            </Link>
          </div>
        </div>
        <style>{`
          @media (max-width: 760px) {
            .cp-nav-links { display: none !important; }
          }
          .cp-anchor:hover { color: var(--accent-soft) !important; }
          .cp-quiet:hover { border-color: rgba(240,168,103,.5) !important; }
        `}</style>
      </nav>

      {/* Hero */}
      <header style={{ ...container, padding: "80px 40px 40px" }}>
        <div
          ref={reveal}
          className="cp-hero"
          style={{
            display: "grid",
            gridTemplateColumns: "1.05fr .95fr",
            gap: 60,
            alignItems: "center",
          }}
        >
          <div>
            <div style={{ ...MONO, fontSize: 11, color: "var(--accent)", marginBottom: 22 }}>
              AI FOR PEOPLE WHO DON'T DO AI
            </div>
            <h1
              style={{
                fontFamily: "var(--serif)",
                fontWeight: 400,
                fontSize: "clamp(42px, 5.4vw, 72px)",
                lineHeight: 1.03,
                margin: "0 0 22px",
              }}
            >
              Hire a team of specialists. Approve their work{" "}
              <em style={{ color: "var(--accent)" }}>one card at a time.</em>
            </h1>
            <p style={{ color: "var(--muted)", fontSize: 18, lineHeight: 1.55, maxWidth: 480, margin: "0 0 30px" }}>
              Checkpoint gives you a team of AI specialists for the parts of life that eat your weekends: trips, side
              hustles, contracts, getting in shape. They plan. They stop at every checkpoint. You tap.
            </p>
            <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", marginBottom: 22 }}>
              <Link
                to="/app"
                style={{
                  background: "var(--accent)",
                  color: "#141310",
                  padding: "14px 22px",
                  borderRadius: 10,
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: 15,
                }}
              >
                Try the live demo
              </Link>
              <a
                href="#how"
                className="cp-quiet"
                style={{
                  ...MONO,
                  fontSize: 11,
                  color: "var(--text)",
                  textDecoration: "none",
                  background: "transparent",
                  border: "1px solid var(--hairline)",
                  borderRadius: 12,
                  padding: "14px 26px",
                  transition: "border-color 200ms ease",
                }}
              >
                See how it works ↓
              </a>
            </div>
            <div style={{ ...MONO, fontSize: 10, color: "var(--muted)" }}>
              NO PROMPTS · NO BLANK BOXES · NOTHING HAPPENS WITHOUT YOUR TAP
            </div>
          </div>
          <div>
            <LiveMini />
          </div>
        </div>
        <style>{`
          @media (max-width: 900px) {
            .cp-hero { grid-template-columns: 1fr !important; gap: 40px !important; }
          }
        `}</style>
      </header>

      {/* Section 01 */}
      <section style={{ ...section }}>
        <div ref={reveal} style={container}>
          <SectionHeader num="01">
            The blank box is <em style={{ color: "var(--accent)", fontStyle: "italic" }}>the enemy.</em>
          </SectionHeader>
          <p style={{ color: "var(--muted)", fontSize: 17, lineHeight: 1.55, maxWidth: 720, margin: "0 0 40px" }}>
            Every AI product hands you an empty chat box and wishes you luck. Most people stare at it, type something
            vague, get a wall of text, and leave. The problem was never the intelligence. It was the interface.
          </p>
          <div className="cp-vs" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
            <div style={{ background: "var(--raised)", border: "1px solid var(--hairline)", borderRadius: 16, padding: 26 }}>
              <div style={{ ...MONO, fontSize: 10, color: "var(--muted)", marginBottom: 8 }}>EVERY OTHER AI APP</div>
              <div style={{ fontFamily: "var(--serif)", fontSize: 24, marginBottom: 12 }}>&ldquo;Ask me anything&rdquo;</div>
              <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.55, marginBottom: 18 }}>
                An open prompt, infinite options, no idea what good looks like. You do the structuring, the checking,
                and the reading. The AI does the typing.
              </p>
              <div
                style={{
                  border: "1px dashed var(--hairline)",
                  borderRadius: 8,
                  padding: "14px 16px",
                  color: "var(--muted)",
                  fontFamily: "var(--sans)",
                  fontSize: 14,
                }}
              >
                Type a message
                <span style={{ display: "inline-block", width: 8, height: 14, background: "var(--muted)", verticalAlign: "middle", marginLeft: 2, animation: "checkpoint-live-dot 1s infinite" }} />
              </div>
            </div>
            <div style={{ background: "var(--raised)", border: "1px solid var(--accent)", borderRadius: 16, padding: 26 }}>
              <div style={{ ...MONO, fontSize: 10, color: "var(--accent)", marginBottom: 8 }}>CHECKPOINT</div>
              <div style={{ fontFamily: "var(--serif)", fontSize: 24, marginBottom: 12 }}>&ldquo;Here's my best option. Your call.&rdquo;</div>
              <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.55, marginBottom: 18 }}>
                Specialists with jobs, a visible plan, and one decision in front of you at a time. You never type. You
                judge, tap, and move on. Being the boss is the whole skill.
              </p>
              <div
                style={{
                  background: "var(--card)",
                  color: "var(--card-text)",
                  borderRadius: 10,
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <span style={{ ...MONO, fontSize: 10, color: "var(--card-muted)" }}>
                  FIVE WEEKNIGHT DINNERS · IN AISLE ORDER
                </span>
                <span style={{ display: "flex", gap: 6 }}>
                  <span style={{ ...MONO, fontSize: 9, background: "var(--card-text)", color: "var(--card)", padding: "5px 8px", borderRadius: 4 }}>KEEP IT</span>
                  <span style={{ ...MONO, fontSize: 9, border: "1px solid rgba(26,25,22,.3)", padding: "4px 8px", borderRadius: 4, color: "var(--card-muted)" }}>DIFFERENT</span>
                </span>
              </div>
            </div>
          </div>
          <style>{`
            @media (max-width: 760px) {
              .cp-vs { grid-template-columns: 1fr !important; }
            }
          `}</style>
        </div>
      </section>

      {/* Section 02 */}
      <section id="how" style={section}>
        <div ref={reveal} style={container}>
          <SectionHeader num="02">
            Four phases. <em style={{ color: "var(--accent)", fontStyle: "italic" }}>One rule.</em>
          </SectionHeader>
          <p style={{ color: "var(--muted)", fontSize: 17, lineHeight: 1.55, maxWidth: 720, margin: "0 0 40px" }}>
            At any moment you're doing exactly one thing. The interface morphs around you so there is never a second
            thing to think about.
          </p>
          <div className="cp-phases" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18 }}>
            {[
              ["Hire", "Pick your kit and tap the specialists you want on it. Real names, plain-English job titles, no settings."],
              ["Brief", "A few taps and a slider. Where, when, how much, what you love. Free text is always optional, never required."],
              ["Watch", "Your team gets to work in front of you. Pulsing avatars, live status lines, and nothing for you to click. Breathe."],
              ["Decide", "One card at a time: their best option, the reasoning, the numbers. Keep it, or slide two knobs and watch them try again."],
            ].map(([name, body], i) => (
              <div key={name} style={{ background: "var(--raised)", border: "1px solid var(--hairline)", borderRadius: 14, padding: 22 }}>
                <div style={{ ...MONO, fontSize: 10, color: "var(--accent)", marginBottom: 10 }}>
                  0{i + 1} / {String(name).toUpperCase()}
                </div>
                <div style={{ fontFamily: "var(--serif)", fontSize: 22, marginBottom: 8 }}>{name}</div>
                <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.55, margin: 0 }}>{body}</p>
              </div>
            ))}
          </div>
          <style>{`
            @media (max-width: 900px) { .cp-phases { grid-template-columns: repeat(2, 1fr) !important; } }
            @media (max-width: 560px) { .cp-phases { grid-template-columns: 1fr !important; } }
          `}</style>
        </div>
      </section>

      {/* Section 03 */}
      <section id="kits" style={section}>
        <div ref={reveal} style={container}>
          <SectionHeader num="03">
            Kits for the life admin <em style={{ color: "var(--accent)", fontStyle: "italic" }}>nobody mentors you through.</em>
          </SectionHeader>
          <p style={{ color: "var(--muted)", fontSize: 17, lineHeight: 1.55, maxWidth: 720, margin: "0 0 40px" }}>
            Most of life has no advisor. Checkpoint packages one: premade teams for the projects that eat weekends,
            tuned to your hobbies from a 30-second profile.
          </p>
          <div className="cp-kits" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 }}>
            {kitList.map((key) => {
              const k = KITS[key];
              const locked = !!k.locked;
              const liveLocked = locked && k.lockReason === "live";
              const name = KIT_SHORT_NAME[key] || k.name;
              const inner = (
                <div
                  style={{
                    position: "relative",
                    background: "var(--raised)",
                    border: "1px solid var(--hairline)",
                    borderRadius: 14,
                    padding: 22,
                    height: "100%",
                    opacity: locked ? 0.6 : 1,
                    transition: "transform 200ms ease, border-color 200ms ease",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", ...MONO, fontSize: 10, color: "var(--muted)", marginBottom: 10 }}>
                    <span>KIT / {k.num} · {k.cat}</span>
                    {liveLocked ? (
                      <span style={{ color: "var(--accent)", border: "1px solid var(--accent)", padding: "2px 6px", borderRadius: 3 }}>
                        Needs live data
                      </span>
                    ) : locked ? (
                      <span style={{ transform: "rotate(-3deg)", color: "var(--muted)", border: "1px dashed var(--hairline)", padding: "2px 6px", borderRadius: 3 }}>
                        Coming soon
                      </span>
                    ) : (
                      <span style={{ color: "var(--positive)", border: "1px solid var(--positive)", padding: "2px 6px", borderRadius: 3 }}>
                        Playable
                      </span>
                    )}
                  </div>
                  <div style={{ fontFamily: "var(--serif)", fontSize: 22, marginBottom: 6 }}>{name}</div>
                  <p style={{ color: "var(--muted)", fontSize: 13.5, lineHeight: 1.55, margin: "0 0 14px" }}>
                    {KIT_PITCHES[key] || k.desc}
                  </p>
                  {liveLocked && (
                    <p style={{ color: "var(--muted)", fontSize: 12.5, lineHeight: 1.55, margin: "0 0 14px", fontStyle: "italic" }}>
                      This kit works with real fares, real documents, or real markets. It arrives when live data does.
                    </p>
                  )}
                  <div style={{ ...MONO, fontSize: 10, color: "var(--accent-soft)" }}>
                    {(k.agents as string[]).map((id: string) => AGENTS[id]?.name || id).join(" · ")}
                  </div>
                </div>
              );
              if (locked) return <div key={key}>{inner}</div>;
              return (
                <Link key={key} to="/app" style={{ textDecoration: "none", color: "inherit" }}>
                  {inner}
                </Link>
              );
            })}
          </div>
          <style>{`
            @media (max-width: 900px) { .cp-kits { grid-template-columns: repeat(2, 1fr) !important; } }
            @media (max-width: 560px) { .cp-kits { grid-template-columns: 1fr !important; } }
          `}</style>
        </div>
      </section>

      {/* Section 04 */}
      <section id="team" style={section}>
        <div ref={reveal} style={container}>
          <SectionHeader num="04">
            Meet <em style={{ color: "var(--accent)", fontStyle: "italic" }}>the staff.</em>
          </SectionHeader>
          <p style={{ color: "var(--muted)", fontSize: 17, lineHeight: 1.55, maxWidth: 720, margin: 0 }}>
            Every specialist has a name, one job, and a plain-English way of explaining themselves. No model names, no
            settings, no jargon. You'll know exactly who did what.
          </p>
        </div>
        <div
          style={{
            marginTop: 34,
            borderTop: "1px solid var(--hairline)",
            borderBottom: "1px solid var(--hairline)",
            padding: "22px 0",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", gap: 44, whiteSpace: "nowrap", animation: "checkpoint-marquee 36s linear infinite", width: "max-content" }}>
            {[...Object.values(AGENTS), ...Object.values(AGENTS)].map((a, i) => (
              <span key={i} style={{ ...MONO, fontSize: 12 }}>
                <span style={{ color: "var(--accent-soft)" }}>{a.name}</span>
                <span style={{ color: "var(--muted)" }}> / {a.role}</span>
              </span>
            ))}
          </div>
          <style>{`
            @keyframes checkpoint-marquee {
              from { transform: translateX(0); }
              to { transform: translateX(-50%); }
            }
          `}</style>
        </div>
      </section>

      {/* Section 05 */}
      <section id="principle" style={section}>
        <div ref={reveal} style={container}>
          <SectionHeader num="05">
            The checkpoint <em style={{ color: "var(--accent)", fontStyle: "italic" }}>rule.</em>
          </SectionHeader>
          <div className="cp-rules" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 46 }}>
            <blockquote
              style={{
                fontFamily: "var(--serif)",
                fontWeight: 400,
                fontSize: "clamp(26px, 3.2vw, 38px)",
                lineHeight: 1.2,
                margin: 0,
                color: "var(--text)",
              }}
            >
              It never books, sends, spends, or decides. It stops, shows you a card, and waits.{" "}
              <em style={{ color: "var(--accent)", fontStyle: "italic" }}>Every single time.</em>
            </blockquote>
            <div>
              {[
                ["R1", "Nothing moves without a tap", "Agents propose. Humans approve. There is no autonomous mode, and there never will be a surprise."],
                ["R2", "One decision at a time", "Never a wall of options. One card, two buttons, and sliders only if you ask for them."],
                ["R3", "Every card shows its reasoning", "The specialist explains why, in two sentences, with the numbers on the card. No black boxes."],
                ["R4", "Correcting it costs one second", "Bad option? Slide a knob. No typing an explanation, no starting over, no apologizing to a robot."],
              ].map(([num, title, body], i, arr) => (
                <div
                  key={num}
                  style={{
                    padding: "18px 0",
                    borderBottom: i === arr.length - 1 ? "none" : "1px solid var(--hairline)",
                    display: "flex",
                    gap: 16,
                    alignItems: "flex-start",
                  }}
                >
                  <span style={{ ...MONO, fontSize: 11, color: "var(--accent)", width: 28, flexShrink: 0 }}>{num}</span>
                  <div>
                    <div style={{ fontFamily: "var(--serif)", fontSize: 19, marginBottom: 6 }}>{title}</div>
                    <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.55, margin: 0 }}>{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <style>{`
            @media (max-width: 900px) { .cp-rules { grid-template-columns: 1fr !important; gap: 24px !important; } }
          `}</style>
        </div>
      </section>

      {/* Final CTA */}
      <section style={{ borderTop: "1px solid var(--hairline)", padding: "110px 0", textAlign: "center" }}>
        <div style={container}>
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontWeight: 400,
              fontSize: "clamp(38px, 5vw, 60px)",
              lineHeight: 1.05,
              margin: "0 0 24px",
            }}
          >
            Stop rapping to AI.
            <br />
            Start <em style={{ color: "var(--accent)", fontStyle: "italic" }}>running a team.</em>
          </h2>
          <p style={{ color: "var(--muted)", fontSize: 17, marginBottom: 32 }}>
            The demo takes 90 seconds, one hand, zero typing.
          </p>
          <Link
            to="/app"
            style={{
              background: "var(--accent)",
              color: "#141310",
              padding: "16px 26px",
              borderRadius: 10,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: 15,
              display: "inline-block",
            }}
          >
            Try the live demo
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          borderTop: "1px solid var(--hairline)",
          padding: 40,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <Wordmark size={18} />
        <div style={{ ...MONO, fontSize: 9.5, color: "var(--muted)" }}>
          V0 DESIGN PROTOTYPE / ALL DEMO DATA SCRIPTED / ACCOUNTS OPTIONAL / NO THIRD-PARTY TRACKING / NO LIVE CALLS
        </div>
      </footer>
    </div>
  );
}

const navLink: React.CSSProperties = {
  ...MONO,
  fontSize: 11,
  color: "var(--muted)",
  textDecoration: "none",
};