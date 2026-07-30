import { useMemo } from "react";
import { KITS } from "../../data/kits";
import { AGENTS, HOBBY_LABEL } from "../../data/agents";
import { useStore } from "../../state/store";
import { AppHeader } from "./AppHeader";
import { Pill } from "./Pill";
import { AppFooter } from "./AppFooter";
import { Avatar } from "./Avatar";
import type { CustomKit } from "../../types";
import { getMode } from "../../lib/config";

type LibraryProps = {
  onStartKit: (kitKey: string) => void;
  onOpenOnboarding: () => void;
  onOpenDash: () => void;
  onOpenForge: () => void;
  onStartCustom: (kit: CustomKit) => void;
};

export function Library({ onStartKit, onOpenOnboarding, onOpenDash, onOpenForge, onStartCustom }: LibraryProps) {
  const profile = useStore((s) => s.profile);
  const customKits = useStore((s) => s.customKits);

  const profileLabel = useMemo(() => {
    if (!profile.length) return "Tell us who you are";
    const words = profile.map((id) => (HOBBY_LABEL[id] || id).split(/[\s&]+/)[0]);
    return `Your profile: ${words.join(", ")}`;
  }, [profile]);

  const hobbyBadge = useMemo(() => {
    if (!profile.length) return null;
    return profile.map((id) => (HOBBY_LABEL[id] || id).toUpperCase()).join(" · ");
  }, [profile]);

  const kitEntries = Object.entries(KITS);
  // In sim mode (dev only) the NEEDS LIVE DATA kits become playable so
  // we can walk them against the mock providers end to end.
  const simUnlockLive = getMode() === "sim";
  // Demo cut: three self-contained kits lead. Live-data kits render as cards
  // with a NEEDS LIVE DATA stamp; the remaining locked kits collapse to a
  // sentence at the bottom.
  const KIT_ORDER = ["kitchen", "fitness", "career", "papertrail", "money", "travel", "hustle"];
  const playable = kitEntries.filter(([, k]: any) => !k.locked || (simUnlockLive && k.lockReason === "live"));
  playable.sort(([a], [b]) => {
    const ai = KIT_ORDER.indexOf(a);
    const bi = KIT_ORDER.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
  const liveLocked = kitEntries
    .filter(([, k]: any) => k.locked && k.lockReason === "live" && !simUnlockLive)
    .sort(([a], [b]) => {
      const ai = KIT_ORDER.indexOf(a);
      const bi = KIT_ORDER.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  const otherLocked = kitEntries.filter(([, k]: any) => k.locked && k.lockReason !== "live");
  const lockedSentence =
    otherLocked.length > 0
      ? otherLocked.map(([, k]: any) => k.name).join(", ").replace(/, ([^,]*)$/, ", and $1") +
        " are designed and not yet playable."
      : null;

  return (
    <div style={{ position: "relative", zIndex: 1, minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <AppHeader
        right={
          <>
            <Pill onClick={onOpenDash} clickable>My desk</Pill>
            <Pill onClick={onOpenOnboarding} clickable>{profileLabel}</Pill>
            <Pill live>Demo</Pill>
          </>
        }
      />

      <section style={{ maxWidth: 1080, width: "100%", margin: "0 auto", padding: "70px 40px 40px" }} className="cp-fade-in">
        <div style={{ fontFamily: "var(--mono)", fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--accent)" }}>
          Your team of specialists
        </div>
        <h1
          style={{
            fontFamily: "var(--serif)",
            fontWeight: 400,
            fontSize: "clamp(38px, 5.5vw, 66px)",
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            margin: "18px 0 22px",
            color: "var(--text)",
          }}
        >
          You don't need to be good at AI.
          <br />
          You just need to be <em style={{ fontStyle: "italic", color: "var(--accent)" }}>the boss.</em>
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 17, maxWidth: 540, lineHeight: 1.5, margin: 0 }}>
          Pick a kit. Hire your team. They plan, you approve, one small decision at a time. No prompts, no blank boxes, ever.
        </p>
        {hobbyBadge && (
          <div
            style={{
              marginTop: 22,
              fontFamily: "var(--mono)",
              fontSize: 11,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent)",
            }}
          >
            Tuned for / {hobbyBadge}
          </div>
        )}
      </section>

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
        {playable.map(([key, kit], i) => (
          <KitCard key={key} kitKey={key} kit={kit} index={i} onStartKit={onStartKit} />
        ))}
        {liveLocked.map(([key, kit], i) => (
          <KitCard key={key} kitKey={key} kit={kit} index={playable.length + i} onStartKit={onStartKit} />
        ))}
        {customKits.map((k, i) => (
          <CustomKitCard key={`custom-${k.name}-${i}`} kit={k} delay={(playable.length + liveLocked.length + i) * 40} onRun={() => onStartCustom(k)} />
        ))}
        <ForgeCard delay={(playable.length + liveLocked.length + customKits.length) * 40} onOpen={onOpenForge} />
      </section>

      {lockedSentence && (
        <div
          style={{
            maxWidth: 1080,
            width: "100%",
            margin: "0 auto",
            padding: "0 40px 60px",
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
          aria-disabled="true"
        >
          {lockedSentence}
        </div>
      )}

      <AppFooter />
    </div>
  );
}

function KitCard({ kitKey, kit, index, onStartKit }: { kitKey: string; kit: any; index: number; onStartKit: (k: string) => void }) {
  const locked = !!kit.locked;
  const liveLocked = locked && kit.lockReason === "live";
  return (
    <div
      className="cp-fade-in"
      role={locked ? undefined : "button"}
      tabIndex={locked ? -1 : 0}
      aria-disabled={locked || undefined}
      onClick={() => {
        if (locked) return;
        onStartKit(kitKey);
      }}
      onKeyDown={(e) => {
        if (locked) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onStartKit(kitKey);
        }
      }}
      onMouseEnter={(e) => {
        if (locked) return;
        const el = e.currentTarget;
        el.style.transform = "translateY(-4px)";
        el.style.borderColor = "rgba(240,168,103,.4)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget;
        el.style.transform = "none";
        el.style.borderColor = "var(--hairline)";
      }}
      style={{
        position: "relative",
        background: "var(--raised)",
        border: "1px solid var(--hairline)",
        borderRadius: 18,
        padding: 26,
        cursor: locked ? "default" : "pointer",
        opacity: locked ? 0.62 : 1,
        transition: "transform 300ms cubic-bezier(.2,.7,.2,1), border-color 300ms cubic-bezier(.2,.7,.2,1)",
        animationDelay: `${index * 40}ms`,
      }}
    >
      {locked && (
        <span
          style={{
            position: "absolute",
            top: 18,
            right: 18,
            transform: liveLocked ? "none" : "rotate(3deg)",
            fontFamily: "var(--mono)",
            fontSize: 10,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: liveLocked ? "var(--accent)" : "var(--muted)",
            border: `1px solid ${liveLocked ? "var(--accent)" : "var(--hairline)"}`,
            borderRadius: 4,
            padding: "4px 8px",
          }}
        >
          {liveLocked ? "Needs live data" : "Coming soon"}
        </span>
      )}
      <div className="mono" style={{ color: "var(--accent)" }}>
        Kit / {kit.num} · {kit.cat}
      </div>
      <h3 style={{ fontFamily: "var(--serif)", fontSize: 26, fontWeight: 500, margin: "10px 0 8px", color: "var(--text)" }}>
        {kit.name}
      </h3>
      <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.5, marginBottom: 18 }}>{kit.desc}</div>
      {liveLocked && (
        <div style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.5, marginBottom: 18, fontStyle: "italic" }}>
          This kit works with real fares, real documents, or real markets. It arrives when live data does.
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", marginBottom: 18 }}>
        {kit.agents.map((a: string, i: number) => (
          <span
            key={a}
            style={{
              marginRight: -9,
              display: "inline-block",
              borderRadius: "50%",
              boxShadow: "0 0 0 1.5px var(--bg)",
              zIndex: 3 - i,
            }}
          >
            <Avatar agent={a} size={44} />
          </span>
        ))}
      </div>
      {locked ? (
        <div style={{ color: "var(--muted)", fontSize: 14 }}>
          {kit.agents.map((a: string) => AGENTS[a]?.name || a).join(" + ")}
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
          Start planning →
        </div>
      )}
    </div>
  );
}

function ForgeCard({ delay, onOpen }: { delay: number; onOpen: () => void }) {
  return (
    <div
      className="cp-fade-in"
      onClick={onOpen}
      style={{
        border: "1.5px dashed var(--hairline)",
        borderRadius: 18,
        padding: 26,
        cursor: "pointer",
        position: "relative",
        animationDelay: `${delay}ms`,
        background: "transparent",
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 18,
          right: 18,
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--accent)",
          border: "1px solid var(--accent)",
          borderRadius: 4,
          padding: "3px 7px",
        }}
      >
        Pro
      </span>
      <div className="mono" style={{ color: "var(--accent)" }}>The Forge</div>
      <h3 style={{ fontFamily: "var(--serif)", fontSize: 26, fontWeight: 500, margin: "10px 0 8px", color: "var(--text)" }}>
        Build your own
      </h3>
      <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.5 }}>
        Compose your own kit from any steps across the library.
      </div>
    </div>
  );
}

function CustomKitCard({ kit, delay, onRun }: { kit: CustomKit; delay: number; onRun: () => void }) {
  const labels: string[] = [];
  const agentSet = new Set<string>();
  for (const ref of kit.steps) {
    const src = KITS[ref.kit];
    const s = src?.steps?.[ref.idx];
    if (!s) continue;
    labels.push(s.label);
    agentSet.add(s.agent);
  }
  const agents = Array.from(agentSet);
  return (
    <div
      className="cp-fade-in"
      onClick={onRun}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.transform = "translateY(-4px)";
        (e.currentTarget as HTMLElement).style.borderColor = "rgba(240,168,103,.4)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.transform = "none";
        (e.currentTarget as HTMLElement).style.borderColor = "var(--hairline)";
      }}
      style={{
        position: "relative",
        background: "var(--raised)",
        border: "1px solid var(--hairline)",
        borderRadius: 18,
        padding: 26,
        cursor: "pointer",
        animationDelay: `${delay}ms`,
        transition: "transform 300ms cubic-bezier(.2,.7,.2,1), border-color 300ms cubic-bezier(.2,.7,.2,1)",
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 18,
          right: 18,
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--accent)",
          border: "1px solid var(--accent)",
          borderRadius: 4,
          padding: "3px 7px",
        }}
      >
        Pro
      </span>
      <div className="mono" style={{ color: "var(--accent)" }}>Kit / Custom</div>
      <h3 style={{ fontFamily: "var(--serif)", fontSize: 26, fontWeight: 500, margin: "10px 0 8px", color: "var(--text)" }}>
        {kit.name}
      </h3>
      <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.5, marginBottom: 18 }}>
        {labels.join(" → ")}. Composed by you.
      </div>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 18 }}>
        {agents.map((a, i) => (
          <span
            key={a}
            style={{
              marginRight: -9,
              display: "inline-block",
              borderRadius: "50%",
              boxShadow: "0 0 0 1.5px var(--bg)",
              zIndex: agents.length - i,
            }}
          >
            <Avatar agent={a} size={44} />
          </span>
        ))}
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
        Run it →
      </div>
    </div>
  );
}