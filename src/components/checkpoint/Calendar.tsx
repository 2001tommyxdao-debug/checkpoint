import { useMemo, useState } from "react";
import { useStore } from "../../state/store";
import { exportAllICS } from "../../lib/ics";
import { showToast } from "./Toast";
import { REDUCED } from "./deskSignals";
import {
  buildMonthCells,
  dotColor,
  formatDayLong,
  formatMonthYear,
  formatTime,
  isoOf,
  liveEventsWithAdaptations,
  sortEventsForDay,
} from "../../lib/calendarUtils";
import { adaptationLine, pendingTripPrompt } from "../../lib/planConflicts";
import { KitchenReturnNudge, TripNotice } from "./TripNotice";
import type { PlanEvent, SavedPlan } from "../../types";

const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const MONO_LABEL: React.CSSProperties = {
  fontFamily: "var(--mono)",
  fontSize: 9,
  letterSpacing: ".14em",
  textTransform: "uppercase",
  color: "var(--muted)",
};

function quietBtn(active = false): React.CSSProperties {
  return {
    background: "transparent",
    border: `1px solid ${active ? "var(--accent)" : "var(--hairline)"}`,
    color: active ? "var(--accent)" : "var(--text)",
    borderRadius: 8,
    padding: "6px 12px",
    fontFamily: "var(--mono)",
    fontSize: 10,
    letterSpacing: ".14em",
    textTransform: "uppercase",
    cursor: "pointer",
    lineHeight: 1,
  };
}

export function Calendar() {
  const saved = useStore((s) => s.saved);
  const updatePlanEvents = useStore((s) => s.updatePlanEvents);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const [cursor, setCursor] = useState(() => ({
    y: today.getFullYear(),
    m: today.getMonth(),
  }));
  const [selected, setSelected] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const cells = useMemo(() => buildMonthCells(cursor.y, cursor.m), [cursor]);

  const tripAdaptations = useStore((s) => s.tripAdaptations);
  const tripKitchenNudge = useStore((s) => s.tripKitchenNudge);
  const live = useMemo(
    () => liveEventsWithAdaptations(saved, tripAdaptations),
    [saved, tripAdaptations],
  );
  // The trip that changed something and has not been answered yet, if any.
  const prompt = useMemo(
    () => pendingTripPrompt(live.adaptations, live.windows, tripAdaptations),
    [live, tripAdaptations],
  );
  // The welcome-back nudge is a separate question with its own memory: someone
  // can accept the rewrite and still not want a menu, or the reverse.
  const kitchenPrompt = useMemo(() => {
    const answered = pendingTripPrompt(live.adaptations, live.windows, {});
    if (!answered || !answered.cookNightsCleared) return null;
    return tripKitchenNudge[answered.tripId] ? null : answered;
  }, [live, tripKitchenNudge]);

  const eventsByDay = useMemo(() => {
    const m = new Map<string, (PlanEvent & { planId: string; kit: string })[]>();
    for (const ev of live.events) {
      const arr = m.get(ev.date) ?? [];
      arr.push(ev);
      m.set(ev.date, arr);
    }
    return m;
  }, [live]);

  const totalLive = live.events.length;
  const adaptedLine = useMemo(() => adaptationLine(live.adaptations), [live]);

  const prevMonth = () => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }));
  const nextMonth = () => setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }));
  const goToday = () => {
    setCursor({ y: today.getFullYear(), m: today.getMonth() });
    setSelected(isoOf(today));
  };

  const onExportAll = () => {
    if (totalLive === 0) return;
    exportAllICS(saved);
  };

  const selectedDate = selected ? parseISO(selected) : null;
  const selectedEvents = selected
    ? sortEventsForDay(
        (eventsByDay.get(selected) ?? []) as PlanEvent[],
      ) as (PlanEvent & { planId: string })[]
    : [];

  const patchEvent = (planId: string, evId: string, patch: Partial<PlanEvent>) => {
    const plan = saved.find((p) => p.id === planId);
    if (!plan) return;
    const events = plan.events ?? [];
    const nextEvents = events.map((e) => (e.id === evId ? { ...e, ...patch } : e));
    updatePlanEvents(planId, nextEvents);
  };

  const kitCreditFor = (planId: string): string => {
    const p = saved.find((x) => x.id === planId);
    return (p?.kitName ?? "").toUpperCase();
  };

  const trans = REDUCED ? "none" : "background .18s ease-out, border-color .18s ease-out, opacity .18s ease-out";

  return (
    <section
      style={{
        maxWidth: 1080,
        width: "100%",
        margin: "0 auto",
        padding: "0 40px 26px",
      }}
    >
      <div
        style={{
          background: "var(--raised)",
          border: "1px solid var(--hairline)",
          borderRadius: 18,
          padding: 24,
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 18,
          }}
        >
          <div
            style={{
              fontFamily: "var(--serif)",
              fontSize: 22,
              fontWeight: 500,
              color: "var(--text)",
            }}
          >
            {formatMonthYear(cursor.y, cursor.m)}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button type="button" aria-label="Previous month" onClick={prevMonth} style={quietBtn()}>
              ‹
            </button>
            <button type="button" onClick={goToday} style={quietBtn()}>
              Today
            </button>
            <button type="button" aria-label="Next month" onClick={nextMonth} style={quietBtn()}>
              ›
            </button>
            <button
              type="button"
              onClick={onExportAll}
              disabled={totalLive === 0}
              style={{
                ...quietBtn(true),
                marginLeft: 4,
                opacity: totalLive === 0 ? 0.4 : 1,
                cursor: totalLive === 0 ? "not-allowed" : "pointer",
              }}
            >
              Export all to calendar
            </button>
          </div>
        </div>

        {/* Asked once, the first time a trip rewrites something. */}
        {prompt && <TripNotice prompt={prompt} />}
        {kitchenPrompt && <KitchenReturnNudge prompt={kitchenPrompt} />}

        {/* What the kits did to each other, said out loud. */}
        {adaptedLine && (
          <div
            style={{
              ...MONO_LABEL,
              color: "var(--accent)",
              marginBottom: 14,
            }}
          >
            {adaptedLine}
          </div>
        )}

        {/* Weekday labels */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gap: 8,
            marginBottom: 8,
          }}
        >
          {WEEKDAYS.map((w) => (
            <div key={w} style={{ ...MONO_LABEL, textAlign: "center" }}>
              {w}
            </div>
          ))}
        </div>

        {/* Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gap: 8,
          }}
        >
          {cells.map((cell) => {
            const dayEvents = (eventsByDay.get(cell.iso) ?? []) as (PlanEvent & { planId: string })[];
            const isSelected = selected === cell.iso;
            const dotsShown = dayEvents.slice(0, 4);
            const extra = dayEvents.length - dotsShown.length;
            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => {
                  setSelected((cur) => (cur === cell.iso ? null : cell.iso));
                  setExpandedId(null);
                }}
                style={{
                  aspectRatio: "1 / 1",
                  border: `1px solid ${cell.isToday ? "var(--accent)" : "var(--hairline)"}`,
                  borderRadius: 10,
                  background: "var(--raised2)",
                  opacity: cell.inMonth ? 1 : 0.35,
                  cursor: "pointer",
                  padding: 6,
                  position: "relative",
                  textAlign: "left",
                  color: "inherit",
                  transition: trans,
                  boxShadow: isSelected ? "inset 0 0 0 1px var(--accent)" : "none",
                }}
                onMouseEnter={(e) => {
                  if (!cell.isToday) e.currentTarget.style.borderColor = "rgba(240,168,103,.4)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = cell.isToday ? "var(--accent)" : "var(--hairline)";
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: 11,
                    color: cell.isToday ? "var(--accent)" : "var(--text)",
                  }}
                >
                  {cell.date.getDate()}
                </div>
                {dayEvents.length > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      left: 6,
                      right: 6,
                      bottom: 6,
                      display: "flex",
                      alignItems: "center",
                      gap: 3,
                    }}
                  >
                    {dotsShown.map((ev, i) => (
                      <span
                        key={ev.id + i}
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: "50%",
                          background: dotColor(ev.kit),
                          display: "inline-block",
                        }}
                      />
                    ))}
                    {extra > 0 && (
                      <span
                        style={{
                          fontFamily: "var(--mono)",
                          fontSize: 9,
                          color: "var(--muted)",
                          marginLeft: 2,
                        }}
                      >
                        +{extra}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Empty-state line */}
        {saved.length === 0 && (
          <div style={{ ...MONO_LABEL, textAlign: "center", marginTop: 16 }}>
            Finish a plan and your team's dates land here.
          </div>
        )}

        {/* Day panel */}
        {selectedDate && (
          <DayPanel
            date={selectedDate}
            events={selectedEvents}
            kitCreditFor={kitCreditFor}
            expandedId={expandedId}
            setExpandedId={setExpandedId}
            patchEvent={patchEvent}
            onClose={() => {
              setSelected(null);
              setExpandedId(null);
            }}
          />
        )}
      </div>

      {/* Honesty note */}
      <div
        style={{
          ...MONO_LABEL,
          textAlign: "center",
          marginTop: 14,
          lineHeight: 1.7,
        }}
      >
        Checkpoint's own view / Export is the bridge today / Two-way sync arrives with the backend phase
      </div>
    </section>
  );
}

function parseISO(s: string): Date {
  const [y, m, d] = s.split("-").map((n) => parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1);
}

type DayPanelProps = {
  date: Date;
  events: (PlanEvent & { planId: string })[];
  kitCreditFor: (planId: string) => string;
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
  patchEvent: (planId: string, evId: string, patch: Partial<PlanEvent>) => void;
  onClose: () => void;
};

function DayPanel({
  date,
  events,
  kitCreditFor,
  expandedId,
  setExpandedId,
  patchEvent,
  onClose,
}: DayPanelProps) {
  return (
    <div
      style={{
        marginTop: 22,
        borderTop: "1px solid var(--hairline)",
        paddingTop: 20,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div
          style={{
            fontFamily: "var(--serif)",
            fontSize: 19,
            fontWeight: 500,
            color: "var(--text)",
          }}
        >
          {formatDayLong(date)}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={MONO_LABEL}>
            {events.length} {events.length === 1 ? "event" : "events"}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close day"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--muted)",
              cursor: "pointer",
              fontFamily: "var(--mono)",
              fontSize: 14,
              padding: 0,
            }}
          >
            ×
          </button>
        </div>
      </div>

      {events.length === 0 ? (
        <div style={{ color: "var(--muted)", fontSize: 14 }}>Nothing on this day.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {events.map((ev) => (
            <EventRow
              key={ev.id}
              ev={ev}
              kitCredit={kitCreditFor(ev.planId)}
              expanded={expandedId === ev.id}
              onToggleExpand={() =>
                setExpandedId(expandedId === ev.id ? null : ev.id)
              }
              onRemove={() => {
                const removed = !ev.removed;
                patchEvent(ev.planId, ev.id, { removed });
                showToast(
                  removed
                    ? "Removed. The rest of the plan is untouched."
                    : "Restored.",
                );
              }}
              onPatch={(patch) => patchEvent(ev.planId, ev.id, patch)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

type EventRowProps = {
  ev: PlanEvent & { planId: string };
  kitCredit: string;
  expanded: boolean;
  onToggleExpand: () => void;
  onRemove: () => void;
  onPatch: (patch: Partial<PlanEvent>) => void;
};

function EventRow({
  ev,
  kitCredit,
  expanded,
  onToggleExpand,
  onRemove,
  onPatch,
}: EventRowProps) {
  const color = dotColor(ev.kit);
  const removed = ev.removed;
  return (
    <div
      style={{
        position: "relative",
        background: "var(--card)",
        color: "var(--card-text)",
        borderRadius: 12,
        padding: "14px 16px 14px 22px",
        opacity: removed ? 0.45 : 1,
        transition: REDUCED ? "none" : "opacity .18s ease-out",
        overflow: "hidden",
      }}
    >
      <span
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          background: color,
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontFamily: "var(--mono)",
              fontSize: 11,
              letterSpacing: ".08em",
              color: "var(--card-muted)",
              textTransform: "uppercase",
            }}
          >
            {formatTime(ev)}
            {!ev.allDay && ev.duration ? ` · ${ev.duration}H` : ""}
          </div>
          <div
            style={{
              fontFamily: "var(--serif)",
              fontSize: 16,
              fontWeight: 500,
              margin: "4px 0 4px",
              textDecoration: removed ? "line-through" : "none",
              color: "var(--card-text)",
            }}
          >
            {ev.title}
          </div>
          <div
            style={{
              color: "var(--card-muted)",
              fontSize: 12.5,
              lineHeight: 1.45,
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 2,
              overflow: "hidden",
            }}
          >
            {ev.desc}
          </div>
          <div
            style={{
              fontFamily: "var(--mono)",
              fontSize: 9,
              letterSpacing: ".14em",
              color: "var(--card-muted)",
              textTransform: "uppercase",
              marginTop: 6,
            }}
          >
            {kitCredit}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
          <button
            type="button"
            onClick={onRemove}
            style={cardCtrl()}
          >
            {removed ? "Restore" : "Remove"}
          </button>
          {!removed && (
            <button type="button" onClick={onToggleExpand} style={cardCtrl()}>
              {expanded ? "Done" : "Retime"}
            </button>
          )}
        </div>
      </div>

      {expanded && !removed && (
        <RetimeForm ev={ev} onPatch={onPatch} />
      )}
    </div>
  );
}

function cardCtrl(): React.CSSProperties {
  return {
    background: "transparent",
    border: "1px solid rgba(26,25,22,0.18)",
    color: "var(--card-text)",
    borderRadius: 8,
    padding: "5px 10px",
    fontFamily: "var(--mono)",
    fontSize: 10,
    letterSpacing: ".14em",
    textTransform: "uppercase",
    cursor: "pointer",
    lineHeight: 1,
  };
}

function RetimeForm({
  ev,
  onPatch,
}: {
  ev: PlanEvent;
  onPatch: (patch: Partial<PlanEvent>) => void;
}) {
  const time = ev.allDay
    ? "09:00"
    : `${String(ev.hour ?? 9).padStart(2, "0")}:${String(ev.minute ?? 0).padStart(2, "0")}`;
  return (
    <div
      style={{
        marginTop: 12,
        paddingTop: 12,
        borderTop: "1px solid rgba(26,25,22,0.12)",
        display: "flex",
        flexWrap: "wrap",
        gap: 10,
        alignItems: "center",
        fontFamily: "var(--mono)",
        fontSize: 11,
        letterSpacing: ".08em",
        textTransform: "uppercase",
        color: "var(--card-muted)",
      }}
    >
      <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <span>Date</span>
        <input
          type="date"
          value={ev.date}
          onChange={(e) => onPatch({ date: e.target.value })}
          style={inputStyle()}
        />
      </label>
      <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <input
          type="checkbox"
          checked={ev.allDay}
          onChange={(e) =>
            onPatch(
              e.target.checked
                ? { allDay: true, hour: null, minute: null, duration: 0 }
                : { allDay: false, hour: 9, minute: 0, duration: 1 },
            )
          }
        />
        <span>All day</span>
      </label>
      {!ev.allDay && (
        <>
          <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span>Time</span>
            <input
              type="time"
              value={time}
              onChange={(e) => {
                const [h, m] = e.target.value.split(":").map((n) => parseInt(n, 10));
                onPatch({ hour: h, minute: m });
              }}
              style={inputStyle()}
            />
          </label>
          <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span>Duration</span>
            <select
              value={ev.duration || 1}
              onChange={(e) => onPatch({ duration: parseInt(e.target.value, 10) })}
              style={inputStyle()}
            >
              <option value={1}>1 hour</option>
              <option value={2}>2 hours</option>
              <option value={3}>3 hours</option>
            </select>
          </label>
        </>
      )}
    </div>
  );
}

function inputStyle(): React.CSSProperties {
  return {
    background: "rgba(26,25,22,0.05)",
    border: "1px solid rgba(26,25,22,0.2)",
    color: "var(--card-text)",
    borderRadius: 6,
    padding: "4px 8px",
    fontFamily: "var(--mono)",
    fontSize: 11,
  };
}