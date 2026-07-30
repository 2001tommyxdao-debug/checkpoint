import { useStore } from "../../state/store";
import { KITS } from "../../data/kits";
import type { TripPrompt } from "../../lib/planConflicts";

/**
 * Told once, then never again.
 *
 * A trip quietly rewriting a month of someone's calendar is the kind of clever
 * that reads as broken the first time you notice it. So it says what it did,
 * the moment it does it, and offers the one thing an automation like this
 * always owes: a way to disagree.
 *
 * Two buttons, no checklist. The state is per trip, so answering once for
 * Lisbon says nothing about the next trip, and the card never comes back for a
 * trip that has been answered.
 */
export function TripNotice({ prompt }: { prompt: TripPrompt }) {
  const setTripAdaptation = useStore((s) => s.setTripAdaptation);
  return (
    <Card
      eyebrow={`Two plans, one week`}
      body={`${prompt.summary} Times you set yourself are still yours to move.`}
      actions={[
        { label: "Looks right", onClick: () => setTripAdaptation(prompt.tripId, "kept"), primary: true },
        { label: "Leave my times alone", onClick: () => setTripAdaptation(prompt.tripId, "ignored") },
      ]}
    />
  );
}

/**
 * The other half of the same idea: a week of cook nights cleared by a trip is
 * a week of dinners nobody planned. Rather than let that vanish silently, this
 * offers to pick it back up on the day they land. Skipping is a real answer and
 * is remembered.
 */
export function KitchenReturnNudge({ prompt }: { prompt: TripPrompt }) {
  const setTripKitchenNudge = useStore((s) => s.setTripKitchenNudge);
  const patch = useStore((s) => s.patch);
  const resetRun = useStore((s) => s.resetRun);

  const startKitchen = () => {
    setTripKitchenNudge(prompt.tripId, "planned");
    resetRun();
    patch({ screen: "run", kit: "kitchen", hired: [...(KITS.kitchen.agents ?? [])] });
  };

  return (
    <Card
      eyebrow="When you land"
      body={`Your ${prompt.city} trip clears ${prompt.cookNightsCleared} cook ${
        prompt.cookNightsCleared === 1 ? "night" : "nights"
      }. Want a menu waiting for the week you get back?`}
      actions={[
        { label: "Plan that week", onClick: startKitchen, primary: true },
        { label: "Not now", onClick: () => setTripKitchenNudge(prompt.tripId, "skipped") },
      ]}
    />
  );
}

type Action = { label: string; onClick: () => void; primary?: boolean };

function Card({ eyebrow, body, actions }: { eyebrow: string; body: string; actions: Action[] }) {
  return (
    <section
      style={{
        border: "1px solid var(--hairline)",
        borderLeft: "2px solid var(--accent)",
        borderRadius: 12,
        padding: "14px 16px",
        marginBottom: 16,
        background: "var(--raised)",
      }}
    >
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 9,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--accent)",
          marginBottom: 6,
        }}
      >
        {eyebrow}
      </div>
      <p
        style={{
          fontFamily: "var(--sans)",
          fontSize: 13.5,
          lineHeight: 1.55,
          color: "var(--text)",
          margin: "0 0 12px",
        }}
      >
        {body}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={a.onClick}
            style={{
              background: a.primary ? "var(--accent)" : "transparent",
              color: a.primary ? "#0E0E10" : "var(--muted)",
              border: a.primary ? "none" : "1px solid var(--hairline)",
              borderRadius: 9,
              padding: "8px 14px",
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".12em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            {a.label}
          </button>
        ))}
      </div>
    </section>
  );
}
