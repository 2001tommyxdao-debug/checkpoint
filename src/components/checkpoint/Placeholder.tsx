import { AppHeader } from "./AppHeader";
import { Pill } from "./Pill";
import { useStore } from "../../state/store";
import { Button } from "./Button";

export function Placeholder({ title, note }: { title: string; note?: string }) {
  const patch = useStore((s) => s.patch);
  return (
    <div style={{ position: "relative", zIndex: 1, minHeight: "100dvh" }}>
      <AppHeader right={<Pill>Coming soon</Pill>} />
      <section
        style={{ maxWidth: 720, margin: "80px auto", padding: "0 24px", textAlign: "center" }}
        className="cp-fade-in"
      >
        <div className="mono" style={{ color: "var(--accent)" }}>Next pass</div>
        <h2 style={{ fontFamily: "var(--serif)", fontWeight: 400, fontSize: "clamp(28px, 4vw, 44px)", margin: "14px 0" }}>
          {title}
        </h2>
        {note && <p style={{ color: "var(--muted)", fontSize: 15, maxWidth: 460, margin: "0 auto 24px" }}>{note}</p>}
        <Button onClick={() => patch({ screen: "library" })}>Back to the library</Button>
      </section>
    </div>
  );
}