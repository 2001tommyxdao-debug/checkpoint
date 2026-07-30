import { useState } from "react";
import { HOBBIES, HOBBY_LABEL } from "../../data/agents";
import { useStore } from "../../state/store";
import { AppHeader } from "./AppHeader";
import { Pill } from "./Pill";
import { Button } from "./Button";

type Props = {
  onDone: () => void;
};

export function Onboarding({ onDone }: Props) {
  const profile = useStore((s) => s.profile);
  const userName = useStore((s) => s.userName);
  const approved = useStore((s) => s.approved);
  const setProfile = useStore((s) => s.setProfile);
  const setUserName = useStore((s) => s.setUserName);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const setHobbiesPromptSeen = useStore((s) => s.setHobbiesPromptSeen);
  const aboutMe = useStore((s) => s.aboutMe);
  const setAboutMe = useStore((s) => s.setAboutMe);
  const postPlan = approved.length > 0;

  const [picked, setPicked] = useState<string[]>(profile);
  const [name, setName] = useState<string>(userName ?? "");
  const [about, setAbout] = useState<string>(aboutMe);

  const full = picked.length >= 3;

  const toggle = (id: string) => {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const confirm = (withName: boolean) => {
    setProfile(picked);
    setAboutMe(about.trim());
    if (withName) {
      const first = name.trim().split(/\s+/)[0] || null;
      setUserName(first);
    }
    setOnboarded(true);
    setHobbiesPromptSeen(true);
    onDone();
  };

  return (
    <div style={{ position: "relative", zIndex: 1, minHeight: "100dvh" }}>
      <AppHeader right={<Pill>30 seconds / no typing</Pill>} />
      <section
        style={{
          maxWidth: 820,
          margin: "0 auto",
          padding: "50px 24px 70px",
          textAlign: "center",
        }}
        className="cp-fade-in"
      >
        <div className="mono" style={{ color: "var(--accent)" }}>
          {postPlan ? "So the next one starts closer to you" : "Before your team starts"}
        </div>
        <h2
          style={{
            fontFamily: "var(--serif)",
            fontWeight: 400,
            fontSize: "clamp(28px, 4vw, 44px)",
            margin: "14px 0 12px",
            lineHeight: 1.1,
            color: "var(--text)",
          }}
        >
          What makes a perfect <em style={{ fontStyle: "italic", color: "var(--accent)" }}>weekend?</em>
        </h2>
        <p style={{ color: "var(--muted)", fontSize: 15, maxWidth: 420, margin: "0 auto 26px", lineHeight: 1.5 }}>
          Pick up to three. Your team reads this before every plan, so the first card is already yours.
        </p>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="What should the team call you? (optional)"
          maxLength={20}
          style={{
            background: "transparent",
            border: "1px solid var(--hairline)",
            borderRadius: 10,
            padding: "13px 16px",
            fontFamily: "var(--mono)",
            fontSize: 12,
            width: 250,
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
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 14,
            margin: "0 auto 26px",
          }}
        >
          {HOBBIES.map((h) => {
            const sel = picked.includes(h.id);
            const dim = full && !sel;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => toggle(h.id)}
                onMouseEnter={(e) => {
                  if (!dim) (e.currentTarget as HTMLElement).style.transform = "translateY(-3px)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.transform = "none";
                }}
                style={{
                  position: "relative",
                  background: "var(--raised)",
                  border: `1px solid ${sel ? "var(--accent)" : "var(--hairline)"}`,
                  boxShadow: sel ? "0 0 0 1px var(--accent)" : "none",
                  borderRadius: 14,
                  padding: "20px 16px",
                  cursor: dim ? "default" : "pointer",
                  opacity: dim ? 0.4 : 1,
                  pointerEvents: dim ? "none" : "auto",
                  transition: "transform 200ms ease, border-color 200ms ease, opacity 200ms ease, box-shadow 200ms ease",
                  color: "var(--text)",
                  textAlign: "center",
                }}
              >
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
                <div
                  style={{
                    width: 48,
                    height: 48,
                    margin: "0 auto 12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg width={36} height={36} viewBox="0 0 24 24" fill="none">
                    <path
                      d={h.glyph}
                      stroke="var(--accent)"
                      strokeWidth={1.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div style={{ fontFamily: "var(--serif)", fontSize: 15.5, fontWeight: 500 }}>{h.label}</div>
              </button>
            );
          })}
        </div>

        <textarea
          value={about}
          onChange={(e) => setAbout(e.target.value)}
          placeholder="Anything the team should work around? Allergies, an injury, no car. (optional)"
          maxLength={280}
          rows={2}
          style={{
            background: "transparent",
            border: "1px solid var(--hairline)",
            borderRadius: 10,
            padding: "13px 16px",
            fontFamily: "var(--mono)",
            fontSize: 12,
            lineHeight: 1.5,
            width: "100%",
            maxWidth: 460,
            color: "var(--text)",
            outline: "none",
            resize: "vertical",
            display: "block",
            margin: "0 auto 10px",
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "var(--accent)")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "var(--hairline)")}
        />
        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 10,
            textTransform: "uppercase",
            letterSpacing: ".14em",
            color: "var(--muted)",
            marginBottom: 26,
          }}
        >
          Food notes change what Kitchen cooks. The rest is context your team
          plans around, never diagnosed or shown back to you.
        </div>

        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: ".14em",
            color: "var(--muted)",
            marginBottom: 26,
          }}
        >
          <b style={{ color: "var(--text)" }}>{picked.length} of 3</b> picked
          {picked.length > 0 && (
            <> / {picked.map((id) => (HOBBY_LABEL[id] || id).toUpperCase()).join(" \u00b7 ")}</>
          )}
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Button onClick={() => confirm(true)} disabled={picked.length === 0}>That's me</Button>
          <Button variant="quiet" onClick={() => confirm(false)}>Skip for now</Button>
        </div>
      </section>
    </div>
  );
}