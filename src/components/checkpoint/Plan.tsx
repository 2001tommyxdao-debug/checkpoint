import { useEffect, useMemo, useRef, useState } from "react";
import { AGENTS } from "../../data/agents";
import { KITS } from "../../data/kits";
import { useStore } from "../../state/store";
import { subText } from "../../lib/engine";
import { resolveDeliverable } from "../../lib/deliverables";
import { addDays, resolveTrip, shortDate } from "../../lib/tripDates";
import { hasCuratedActivities, pickActivities } from "../../data/travelActivities";
import { hasCityPlaces, loadCityPlaces, selectPlaces } from "../../data/places/registry";
import { DayAgenda } from "./DayAgenda";
import { TripGlobe, type GlobeStop } from "./TripGlobe";
import { StayPanel } from "./StayPanel";
import { SCOPE_DAYS } from "../../data/travelStyles";
import { hasCityCoords } from "../../data/cityCoords";
import { scanResume } from "../../lib/resumeScan";
import { KILL_LIST, PUBLIC_CODE_SHARE } from "../../data/resumeRubric";
import type {
  ActivityItem,
  Deliverable,
  MenuDay,
  IngredientGroup,
  IngredientItem,
  Recipe,
} from "../../types";
import { exportICS } from "../../lib/ics";
import { AppHeader } from "./AppHeader";
import { AppFooter } from "./AppFooter";
import { Pill } from "./Pill";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { REDUCED } from "./deskSignals";
import type { Approved, Meter, SavedPlan } from "../../types";
import { RUN_STEP, recordStep, recordWouldUseForReal } from "../../lib/runs";

export function Plan() {
  const kitKey = useStore((s) => s.kit);
  const approved = useStore((s) => s.approved);
  const answers = useStore((s) => s.answers);
  const profile = useStore((s) => s.profile);
  const prefs = useStore((s) => s.prefs);
  const saved = useStore((s) => s.saved);
  const aboutMe = useStore((s) => s.aboutMe);
  const resume = useStore((s) => s.resume);
  const bill = useStore((s) => s.bill);
  const patch = useStore((s) => s.patch);
  const resetRun = useStore((s) => s.resetRun);
  const hobbiesPromptSeen = useStore((s) => s.hobbiesPromptSeen);
  const setHobbiesPromptSeen = useStore((s) => s.setHobbiesPromptSeen);
  const onboarded = useStore((s) => s.onboarded);
  const [saidYes, setSaidYes] = useState(false);

  useEffect(() => {
    recordStep(RUN_STEP.PLAN_RENDERED);
  }, []);

  const kit = kitKey ? KITS[kitKey] : null;
  const S = useMemo(
    () => ({ kit: kitKey, answers, profile, prefs, saved, aboutMe }),
    [kitKey, answers, profile, prefs, saved, aboutMe],
  );

  const meter: Meter | null = useMemo(
    () => (kit && approved.length ? (kit.meter(approved, S) as Meter) : null),
    [kit, approved, S],
  );

  const plan: SavedPlan | null = useMemo(() => {
    if (!kit || !approved.length || !meter) return null;
    const first = approved[0];
    const title = first ? subText(first.o.title, S) : kit.name;
    const dest = kitKey === "travel"
      ? (answers.dest && answers.dest !== "Surprise me" ? answers.dest : "Tokyo")
      : undefined;
    return {
      id: `${kitKey}-preview`,
      kitKey: kitKey!,
      kitName: kit.name,
      savedAt: Date.now(),
      title,
      meterRight: meter.right,
      answers,
      approved,
      activeSteps: useStore.getState().activeSteps,
      dest,
    };
  }, [kit, kitKey, approved, meter, S, answers]);

  if (!kit || !approved.length || !meter || !plan) return null;

  // A kit whose card list changes with the brief resolves its labels against
  // the answers; the rest are a plain list.
  const itemLabels: string[] | undefined =
    typeof kit.itemLabels === "function" ? kit.itemLabels(S) : kit.itemLabels;

  // Origin first, then each leg in travel order, so the arcs read as the
  // journey rather than as an unordered set of pins.
  const [focusCity, setFocusCity] = useState<string | null>(null);
  const globeStops: GlobeStop[] = useMemo(() => {
    if (kitKey !== "travel") return [];
    const trip = resolveTrip(S?.answers);
    const out: GlobeStop[] = [];
    const from = S?.answers?.from;
    if (from) out.push({ city: String(from), origin: true });
    for (const leg of trip.legs) out.push({ city: leg.city, nights: leg.nights });
    return out.filter((s) => hasCityCoords(s.city));
  }, [kitKey, JSON.stringify(S?.answers ?? {})]);
  const eyebrow: string =
    typeof kit.planEyebrow === "function" ? kit.planEyebrow(S) : `THE PLAN / ${(kit.name || "").toUpperCase()}`;
  const contextNote: string | null =
    typeof kit.contextNote === "function" ? kit.contextNote(S) : null;

  const onCalendar = () => {
    const match = saved.find(
      (p) => p.kitKey === plan.kitKey && p.title === plan.title,
    );
    exportICS(match ?? plan, S);
  };
  const onDesk = () => patch({ screen: "dash" });
  // Answers survive, the cards do not: the brief reopens filled in and the
  // run replays from there. A plan opened from the desk may have lost its
  // hires, so they are restored from the kit.
  const onChangeBrief = () => {
    const hired = useStore.getState().hired;
    // The run that follows updates this plan rather than saving a second one
    // beside it, which would put two versions of the same week on the calendar.
    const match = saved.find((p) => p.kitKey === plan.kitKey && p.title === plan.title);
    patch({
      screen: "run",
      reopenBrief: true,
      replacingPlanId: match?.id ?? null,
      approved: [],
      activeSteps: null,
      step: 0,
      runActive: false,
      ...(hired.length ? {} : { hired: Array.isArray(kit.agents) ? [...kit.agents] : [] }),
    });
  };
  const onAnother = () => {
    resetRun();
    patch({ screen: "library" });
  };

  const openPostPlanHobbies = () => {
    setHobbiesPromptSeen(true);
    patch({ screen: "onboard" });
  };
  // Show the deferred hobby prompt exactly once, after the first plan.
  // Skip when the user already used the header profile pill.
  const showPostPlanHobbies = !hobbiesPromptSeen && !onboarded;

  return (
    <div style={{ position: "relative", zIndex: 1, minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <AppHeader right={<Pill live>Plan complete</Pill>} />

      <main
        className="cp-fade-in"
        style={{
          maxWidth: 760,
          width: "100%",
          margin: "0 auto",
          padding: "60px 32px 100px",
          flex: 1,
        }}
      >
        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent)",
          }}
        >
          {eyebrow}
        </div>
        <h1
          style={{
            fontFamily: "var(--serif)",
            fontWeight: 400,
            fontSize: "clamp(38px,5vw,58px)",
            lineHeight: 1.05,
            letterSpacing: "-0.01em",
            margin: "18px 0 20px",
            color: "var(--text)",
          }}
          dangerouslySetInnerHTML={{
            __html: (kit.planTitle || `A plan, <em>ready.</em>`).replace(
              /<em>/g,
              '<em style="font-style:italic;color:var(--accent);">',
            ),
          }}
        />
        <p
          style={{
            color: "var(--muted)",
            fontSize: 16,
            maxWidth: 520,
            lineHeight: 1.55,
            margin: "0 0 34px",
          }}
        >
          {kit.planLede}
        </p>

        <MeterPanel meter={meter} />
        {contextNote && (
          <div
            style={{
              marginTop: 18,
              padding: "12px 14px",
              border: "1px solid var(--hairline)",
              borderLeft: "2px solid var(--accent)",
              borderRadius: 8,
              background: "rgba(240,168,103,.05)",
              fontFamily: "var(--mono)",
              fontSize: 10.5,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent-soft)",
            }}
          >
            {contextNote}
          </div>
        )}

        {/*
          The globe is the overview for a trip that crosses the world, and only
          that. Within one city it would be six dots on a single pixel, so
          tapping a city hands off to that city's day list rather than zooming.
        */}
        {kitKey === "travel" && globeStops.length > 1 && (
          <TripGlobe
            stops={globeStops}
            activeCity={focusCity}
            onPickCity={(city) => {
              setFocusCity(city);
              const el = document.getElementById(`leg-${city.toLowerCase().replace(/\s+/g, "-")}`);
              // Smooth where the browser and the reader allow it, instant
              // otherwise. Some engines treat smooth scrolling as a no-op, and
              // a tap that appears to do nothing is worse than one that jumps.
              el?.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
              if (el) {
                const y = window.scrollY;
                setTimeout(() => {
                  if (Math.abs(window.scrollY - y) < 4) {
                    el.scrollIntoView({ behavior: "auto", block: "start" });
                  }
                }, 350);
              }
            }}
          />
        )}

        <div>
          {approved.map((a, i) => (
            <PlanItem
              key={i}
              index={i}
              approved={a}
              label={itemLabels?.[i]}
              allApproved={approved}
              kitKey={kitKey!}
              S={S}
            />
          ))}
        </div>

        {kitKey === "career" && <CareerCoachNotes answers={answers} approved={approved} />}

        <DocReadouts kitKey={kitKey!} approved={approved} resume={resume} bill={bill} />

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 44 }}>
          <Button onClick={onCalendar}>Add to my calendar</Button>
          <Button variant="quiet" onClick={onChangeBrief}>Change the brief</Button>
          <Button variant="quiet" onClick={onDesk}>My desk</Button>
          <Button variant="quiet" onClick={onAnother}>Try another kit</Button>
        </div>

        {/* One-tap signal. No form, no email capture, no modal. */}
        <div
          style={{
            marginTop: 40,
            paddingTop: 24,
            borderTop: "1px solid var(--hairline)",
            display: "flex",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          {saidYes ? (
            <span
              style={{
                fontFamily: "var(--mono)",
                fontSize: 11,
                letterSpacing: ".14em",
                textTransform: "uppercase",
                color: "var(--muted)",
              }}
            >
              Noted. Thank you.
            </span>
          ) : (
            <>
              <span style={{ color: "var(--muted)", fontSize: 15 }}>
                Would you use this for real?
              </span>
              <Button
                variant="quiet"
                onClick={() => {
                  setSaidYes(true);
                  recordWouldUseForReal();
                }}
              >
                Yes, I would
              </Button>
            </>
          )}
        </div>

        {showPostPlanHobbies && (
          <div
            style={{
              marginTop: 40,
              padding: "28px 26px",
              border: "1px solid var(--hairline)",
              borderRadius: 14,
              background: "var(--raised)",
            }}
          >
            <div
              style={{
                fontFamily: "var(--mono)",
                fontSize: 11,
                letterSpacing: ".14em",
                textTransform: "uppercase",
                color: "var(--accent)",
              }}
            >
              So the next one starts closer to you
            </div>
            <h3
              style={{
                fontFamily: "var(--serif)",
                fontWeight: 400,
                fontSize: 24,
                margin: "10px 0 14px",
                color: "var(--text)",
              }}
              dangerouslySetInnerHTML={{
                __html:
                  'What makes a perfect <em style="font-style:italic;color:var(--accent);">weekend?</em>',
              }}
            />
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Button onClick={openPostPlanHobbies}>Tune it</Button>
              <Button
                variant="quiet"
                onClick={() => setHobbiesPromptSeen(true)}
              >
                Skip
              </Button>
            </div>
          </div>
        )}
      </main>

      <AppFooter />
    </div>
  );
}

/* ---------- Meter ---------- */

function MeterPanel({ meter }: { meter: Meter }) {
  const [right, setRight] = useState<string>(meter.right);
  const [width, setWidth] = useState<number>(0);

  useEffect(() => {
    if (REDUCED) {
      setRight(meter.right);
      setWidth(meter.pct);
      return;
    }
    // width animation via transition; kick from 0 to target next frame
    setWidth(0);
    const raf1 = requestAnimationFrame(() => setWidth(meter.pct));
    return () => cancelAnimationFrame(raf1);
  }, [meter.right, meter.pct]);

  useEffect(() => {
    if (REDUCED) return;
    const m = meter.right.match(/\$([\d,]+)/);
    if (!m) {
      setRight(meter.right);
      return;
    }
    const target = parseInt(m[1].replace(/,/g, ""), 10);
    if (!isFinite(target) || target <= 0) {
      setRight(meter.right);
      return;
    }
    const start = performance.now();
    const dur = 950;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(target * eased).toLocaleString();
      setRight(meter.right.replace(m[0], "$" + v));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [meter.right]);

  return (
    <div
      style={{
        background: "var(--raised)",
        border: "1px solid var(--hairline)",
        borderRadius: 14,
        padding: "22px 24px",
        marginBottom: 40,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
        <span style={monoLabel("var(--muted)")}>{meter.left}</span>
        {/* Green is for good news. A trip that runs past the budget cap
            says so in the accent colour instead of congratulating itself. */}
        <span
          style={{
            ...monoLabel(/OVER BUDGET/i.test(meter.right) ? "var(--accent)" : "var(--positive)"),
            fontWeight: 500,
          }}
        >
          {right}
        </span>
      </div>
      <div
        style={{
          marginTop: 14,
          height: 6,
          background: "var(--raised2)",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${width}%`,
            background: "linear-gradient(90deg, var(--accent), var(--accent-soft))",
            borderRadius: 999,
            transition: "width 1200ms cubic-bezier(.2,.7,.2,1)",
          }}
        />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 12 }}>
        <span style={monoLabel("var(--muted)")}>{meter.foot}</span>
        <span style={monoLabel("var(--muted)")}>{meter.pct}%</span>
      </div>
    </div>
  );
}

function monoLabel(color: string): React.CSSProperties {
  return {
    fontFamily: "var(--mono)",
    fontSize: 11,
    letterSpacing: ".14em",
    textTransform: "uppercase",
    color,
  };
}

/* ---------- Item block ---------- */

function PlanItem({
  approved,
  index,
  label,
  allApproved,
  kitKey,
  S,
}: {
  approved: Approved;
  index: number;
  label?: string;
  allApproved: Approved[];
  kitKey: string;
  S: any;
}) {
  const a = AGENTS[approved.agent];
  const title = subText(approved.o.title, S);
  const say = subText(approved.o.say, S);
  const num = String(index + 1).padStart(2, "0");
  const rowLabel = (label || approved.step || "").toUpperCase();
  const dataStr = (approved.o.data || [])
    .slice(0, 3)
    .map(([v, l]) => `${v} ${l}`.toUpperCase())
    .join(" · ");
  const days = approved.o.days8;
  const deliverable = resolveDeliverable(approved, allApproved, kitKey, S);
  // Travel day blocks carry their leg: which city, which dates, and the
  // things-to-do list generated for it.
  const trip = kitKey === "travel" ? resolveTrip(S?.answers) : null;
  const legOffset = typeof (approved.o as any)._legOffset === "number" ? (approved.o as any)._legOffset : 0;
  const legCity = (approved.o as any)._city as string | undefined;
  const dayDates =
    days && trip?.start
      ? days.map((_, i) => shortDate(addDays(trip.start!, legOffset + i)))
      : null;
  const activities = days ? activitiesForItem(approved, S, legCity, trip) : null;
  const hasDayAgenda = !!days && !!legCity && hasCityPlaces(legCity);
  const daysOnly = kitKey === "travel" && S?.answers?.scope === SCOPE_DAYS;
  const fareReceipt = (approved.o as any)._fareReceipt as string | undefined;

  return (
    <div
      style={{
        display: "flex",
        gap: 14,
        padding: "26px 0",
        borderBottom: "1px solid var(--hairline)",
      }}
    >
      <div
        style={{
          width: 34,
          flexShrink: 0,
          fontFamily: "var(--mono)",
          fontSize: 12,
          letterSpacing: ".14em",
          color: "var(--accent)",
        }}
      >
        {num}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={monoLabel("var(--muted)")}>{rowLabel}</div>
        <h3
          style={{
            fontFamily: "var(--serif)",
            fontWeight: 500,
            fontSize: 23,
            lineHeight: 1.2,
            margin: "6px 0 8px",
            color: "var(--text)",
          }}
        >
          {title}
        </h3>
        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 12,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
        >
          {dataStr}
        </div>
        <p
          style={{
            color: "var(--muted)",
            fontSize: 14.5,
            lineHeight: 1.55,
            maxWidth: 520,
            margin: "12px 0 0",
          }}
        >
          {say}
        </p>
        {fareReceipt && (
          <div style={{ ...monoLabel("var(--muted)"), fontSize: 10, marginTop: 10 }}>
            {fareReceipt}
          </div>
        )}
        {/*
          A city with a researched file gets real days: every stop sequenced,
          with the hour it starts. Anywhere else keeps the prose rail, because
          a shape is the honest answer when there are no notes to schedule.
        */}
        {/*
          The stay step gets named hotels, ordered by the budget band and then
          by whether they sit where the composed days already go.
        */}
        {/*
          Every city on the agenda needs a bed, not just the first one. This
          used to read legs[0] and a Tokyo-plus-Kyoto trip came back with
          housing for Tokyo and silence for Kyoto.

          The whole-trip run has a Stay card, so all the bases live there in
          travel order. The days-only run has no Stay card at all, so each
          leg's housing rides along with that leg's days instead. Without the
          second branch, choosing "just the days" lost housing entirely.
        */}
        {kitKey === "travel" && approved.step === "Stay" &&
          resolveTrip(S?.answers).legs.map((leg) => (
            <StayPanel
              key={leg.city}
              city={leg.city}
              nights={leg.nights}
              budget={S?.answers?.budget}
              styles={S?.answers?.style}
              profile={S?.profile}
              party={S?.answers?.party}
              pace={typeof approved.o.a === "number" ? approved.o.a : 50}
            />
          ))}
        {kitKey === "travel" && daysOnly && legCity && (
          <StayPanel
            city={legCity}
            nights={(approved.o as any)._legNights ?? 4}
            budget={S?.answers?.budget}
            styles={S?.answers?.style}
            profile={S?.profile}
            party={S?.answers?.party}
            pace={typeof approved.o.a === "number" ? approved.o.a : 50}
          />
        )}
        {hasDayAgenda ? (
          <DayAgenda
            city={legCity}
            days={days.length}
            next={trip?.legs.find((l) => l.city === legCity)?.next ?? null}
            dates={dayDates}
            styles={S?.answers?.style}
            profile={S?.profile}
            party={S?.answers?.party}
            pace={typeof approved.o.a === "number" ? approved.o.a : 50}
            firstLegOfTrip={legOffset === 0}
          />
        ) : (
          days && <Itinerary days={days} dates={dayDates} />
        )}
        {/*
          Only when there is no day agenda. Once the places are scheduled into
          days, listing the same six again underneath is the old two-lists
          problem wearing a new coat.
        */}
        {!hasDayAgenda && activities && activities.items.length > 0 && (
          <ActivityBlock
            city={activities.city}
            fallback={activities}
            styles={S?.answers?.style}
            profile={S?.profile}
            party={S?.answers?.party}
            limit={activities.items.length}
            failure={activities.failure}
          />
        )}
        {deliverable && <DeliverableBlock d={deliverable} />}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 18 }}>
          <Avatar agent={approved.agent} size={26} />
          <span style={{ ...monoLabel("var(--muted)"), fontSize: 10 }}>
            Planned by {a?.name}, {a?.role}
          </span>
        </div>
      </div>
    </div>
  );
}

function DeliverableBlock({ d }: { d: Deliverable }) {
  const [copied, setCopied] = useState(false);
  const doCopy = async () => {
    const text = d.body || "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  };

  const box: React.CSSProperties = {
    marginTop: 16,
    border: "1px solid var(--hairline)",
    borderRadius: 12,
    overflow: "hidden",
  };
  const labelRow: React.CSSProperties = {
    padding: "10px 16px",
    borderBottom: "1px solid var(--hairline)",
    fontFamily: "var(--mono)",
    fontSize: 11,
    letterSpacing: ".14em",
    textTransform: "uppercase",
    color: "var(--accent)",
    background: "var(--raised)",
  };

  if (d.kind === "text") {
    return (
      <div style={box}>
        <div style={{ ...labelRow, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span>{d.label}</span>
          <button
            type="button"
            onClick={doCopy}
            style={{
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent)",
              background: "transparent",
              border: "1px solid var(--hairline)",
              borderRadius: 99,
              padding: "6px 12px",
              cursor: "pointer",
            }}
            aria-label="Copy text"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <div
          style={{
            background: "var(--card)",
            color: "var(--card-text)",
            padding: "18px 18px",
            fontFamily: "var(--serif)",
            fontSize: 15,
            lineHeight: 1.6,
            whiteSpace: "pre-wrap",
          }}
        >
          {d.body || ""}
        </div>
        {d.note && (
          <div style={{ padding: "10px 16px", fontSize: 12.5, color: "var(--muted)", borderTop: "1px solid var(--hairline)" }}>
            {d.note}
          </div>
        )}
        {d.dataLabel && (
          <div
            style={{
              padding: "10px 16px",
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--muted)",
              borderTop: "1px solid var(--hairline)",
            }}
          >
            {d.dataLabel}
          </div>
        )}
      </div>
    );
  }

  if (d.kind === "kitchen-menu" && d.menu) {
    return <KitchenMenuBlock d={d} box={box} labelRow={labelRow} />;
  }

  if (d.kind === "kitchen-list" && d.ingredientGroups) {
    return <KitchenListBlock d={d} box={box} labelRow={labelRow} />;
  }

  const rows: { left: string; right: string }[] = [];
  if (d.rows) for (const [l, r] of d.rows) rows.push({ left: l, right: r });

  return (
    <div style={box}>
      <div style={labelRow}>{d.label}</div>
      {d.preface && (
        <div
          style={{
            padding: "12px 16px 4px",
            fontFamily: "var(--serif)",
            fontStyle: "italic",
            fontSize: 14,
            lineHeight: 1.55,
            color: "var(--muted)",
          }}
        >
          {d.preface}
        </div>
      )}
      {d.sections?.map((s, si) => (
        <div key={si} style={{ borderBottom: "1px solid var(--hairline)" }}>
          <div
            style={{
              padding: "10px 16px",
              fontFamily: "var(--mono)",
              fontSize: 11,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent)",
              background: si % 2 === 1 ? "var(--raised)" : "transparent",
            }}
          >
            {s.heading}
          </div>
          {s.items.map((it, ii) => (
            <div
              key={ii}
              style={{
                display: "flex",
                padding: "10px 16px",
                borderTop: "1px solid var(--hairline)",
                background: ii % 2 === 1 ? "var(--raised)" : "transparent",
                fontSize: 13.5,
                lineHeight: 1.5,
                opacity: 0.9,
              }}
            >
              <span style={{ width: 24, flexShrink: 0, color: "var(--accent)", fontFamily: "var(--mono)", fontSize: 10, letterSpacing: ".14em", paddingTop: 2 }}>
                {String(ii + 1).padStart(2, "0")}
              </span>
              <span>{it}</span>
            </div>
          ))}
        </div>
      ))}
      {rows.map(({ left, right }, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            gap: 14,
            padding: "11px 16px",
            borderBottom: i === rows.length - 1 ? "none" : "1px solid var(--hairline)",
            background: i % 2 === 1 ? "var(--raised)" : "transparent",
          }}
        >
          <div
            style={{
              flex: "0 0 40%",
              fontFamily: "var(--mono)",
              fontSize: 11,
              letterSpacing: ".12em",
              textTransform: "uppercase",
              color: "var(--accent)",
              paddingTop: 2,
            }}
          >
            {left}
          </div>
          <div style={{ fontSize: 13.5, lineHeight: 1.5, opacity: 0.9 }}>{right}</div>
        </div>
      ))}
      {d.note && (
        <div style={{ padding: "10px 16px", fontSize: 12.5, color: "var(--muted)", borderTop: "1px solid var(--hairline)" }}>
          {d.note}
        </div>
      )}
      {d.coachNote && (
        <div
          style={{
            padding: "12px 16px",
            fontFamily: "var(--serif)",
            fontStyle: "italic",
            fontSize: 14,
            lineHeight: 1.55,
            color: "var(--muted)",
            borderTop: "1px solid var(--hairline)",
          }}
        >
          {d.coachNote}
        </div>
      )}
      {d.dataLabel && (
        <div
          style={{
            padding: "10px 16px",
            fontFamily: "var(--mono)",
            fontSize: 10,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--muted)",
            borderTop: "1px solid var(--hairline)",
          }}
        >
          {d.dataLabel}
        </div>
      )}
    </div>
  );
}

function Itinerary({ days, dates }: { days: string[]; dates?: string[] | null }) {
  return __Itinerary({ days, dates });
}

/** "JULY 2026" from an ISO date, so the reader can judge how old the notes are. */
function formatCheckedOn(iso?: string): string {
  if (!iso) return "RECENTLY";
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return "RECENTLY";
  return d
    .toLocaleDateString("en-US", { month: "long", year: "numeric" })
    .toUpperCase();
}

/**
 * Things to do for this leg. Live and sim runs carry Nadia's generated
 * list on the approved option; everything else falls back to her written
 * notes for the city, ranked against the style chips and hobby profile.
 * Either way the panel says where the list came from and what has not
 * been checked.
 */
function activitiesForItem(
  approved: Approved,
  S: any,
  legCity: string | undefined,
  trip: ReturnType<typeof resolveTrip> | null,
): { city: string; items: ActivityItem[]; source: string; failure?: string } | null {
  if (!trip) return null;
  const city = legCity || trip.legs[0]?.city;
  if (!city) return null;
  const generated = (approved.o as any)._activities as ActivityItem[] | undefined;
  if (Array.isArray(generated) && generated.length) {
    return {
      city,
      items: generated,
      source: (approved.o as any)._activitiesSource === "sim" ? "sim" : "live",
    };
  }
  const legDays = (approved.o as any)._legDays ?? trip.totalDays;
  const cap = Math.max(4, Math.min(6, Math.round(legDays * 0.8)));
  const items = pickActivities(city, S?.answers?.style, S?.profile, cap).map((a) => ({
    name: a.name,
    area: a.area,
    why: a.why,
    tag: a.tag,
  }));
  if (!items.length) return null;
  return {
    city,
    items,
    source: hasCuratedActivities(city) ? "notes" : "shape",
    // Set only when a generation was attempted and failed.
    failure: (approved.o as any)._activitiesReason as string | undefined,
  };
}

const ACTIVITY_SOURCE_LINE: Record<string, string> = {
  live: "NADIA PICKED THESE FOR YOUR BRIEF. HOURS AND PRICES NOT CHECKED.",
  sim: "SIMULATED · NADIA PICKED THESE FOR YOUR BRIEF. HOURS AND PRICES NOT CHECKED.",
  notes: "FROM NADIA'S OWN NOTES ON THIS CITY. HOURS AND PRICES NOT CHECKED.",
  shape: "NO NOTES ON THIS CITY YET, SO THESE ARE SHAPES, NOT PICKS.",
};

/**
 * Why a requested generation did not happen.
 *
 * Silence here is the worst option: the mode pill says LIVE, generic
 * placeholder shapes appear, and the reader assumes a model wrote them.
 * Each line names the blocker and what would fix it.
 */
const ACTIVITY_FAILURE_LINE: Record<string, string> = {
  no_key: "LIVE MODE IS ON BUT ANTHROPIC_API_KEY IS NOT SET ON THE SERVER, SO NOTHING WAS GENERATED. THESE ARE SHAPES, NOT PICKS.",
  live_off: "LIVE MODE IS ON IN THE BROWSER BUT LIVE_MODE IS NOT SET ON THE SERVER, SO NOTHING WAS GENERATED. THESE ARE SHAPES, NOT PICKS.",
  ceiling_reached: "THE LIVE SPEND CEILING WAS REACHED, SO NOTHING WAS GENERATED. THESE ARE SHAPES, NOT PICKS.",
  timeout: "THE GENERATION TIMED OUT, SO THESE ARE SHAPES, NOT PICKS.",
  invalid_after_retry: "THE GENERATION FAILED ITS OWN QUALITY CHECK TWICE, SO THESE ARE SHAPES, NOT PICKS.",
  rpc_failed: "THE ENTITLEMENT CHECK COULD NOT BE REACHED, SO NOTHING WAS GENERATED. THESE ARE SHAPES, NOT PICKS.",
};

function activityFailureLine(reason?: string): string | null {
  if (!reason) return null;
  return (
    ACTIVITY_FAILURE_LINE[reason] ??
    `GENERATION DID NOT RUN (${reason.toUpperCase().replace(/_/g, " ")}), SO THESE ARE SHAPES, NOT PICKS.`
  );
}

/**
 * Upgrade the shortlist from the researched city file when one exists.
 *
 * The curated list renders immediately so there is never a spinner or a
 * gap; if the city has a researched file it arrives a frame later and
 * replaces it. Dynamic import keeps every city out of the main bundle.
 */
function useCityPlaces(
  city: string,
  fallback: { items: ActivityItem[]; source: string },
  styles: string[] | undefined,
  profile: string[] | undefined,
  party: string | undefined,
  limit: number,
): { items: ActivityItem[]; source: string; checkedOn?: string } {
  const [resolved, setResolved] = useState<{ items: ActivityItem[]; source: string; checkedOn?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!hasCityPlaces(city)) {
      setResolved(null);
      return;
    }
    loadCityPlaces(city).then((data) => {
      if (cancelled || !data) return;
      const picked = selectPlaces(data, { styles, profile, party, limit });
      if (!picked.length) return;
      setResolved({
        items: picked.map((p) => ({ name: p.name, area: p.area, why: p.why, tag: p.tag })),
        source: "file",
        checkedOn: data.checkedOn,
      });
    });
    return () => {
      cancelled = true;
    };
    // styles/profile are arrays rebuilt each render; key on their content.
  }, [city, limit, party, JSON.stringify(styles ?? []), JSON.stringify(profile ?? [])]);

  return resolved ?? fallback;
}

/**
 * Hooks cannot be called conditionally, so the loader lives in its own
 * component and the panel stays a pure renderer.
 */
function ActivityBlock({
  city,
  fallback,
  styles,
  profile,
  party,
  limit,
  failure,
}: {
  city: string;
  fallback: { items: ActivityItem[]; source: string };
  styles?: string[];
  profile?: string[];
  /** Who is on the trip. Kids change what belongs on the list. */
  party?: string;
  limit: number;
  /** Why a requested generation did not run, if one was requested. */
  failure?: string;
}) {
  const resolved = useCityPlaces(city, fallback, styles, profile, party, limit);
  if (!resolved.items.length) return null;
  // A researched file is a real answer, so a generation failure alongside
  // one is noise. The warning belongs only on the placeholder shapes.
  const showFailure = resolved.source !== "file" && resolved.source !== "live" && resolved.source !== "sim";
  return (
    <ActivityPanel
      city={city}
      items={resolved.items}
      source={resolved.source}
      checkedOn={resolved.checkedOn}
      failure={showFailure ? failure : undefined}
    />
  );
}

function ActivityPanel({
  city,
  items,
  source,
  checkedOn,
  failure,
}: {
  city: string;
  items: ActivityItem[];
  source: string;
  checkedOn?: string;
  failure?: string;
}) {
  return (
    <div
      style={{
        marginTop: 16,
        border: "1px solid var(--hairline)",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "10px 16px",
          borderBottom: "1px solid var(--hairline)",
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--accent)",
          background: "var(--raised)",
        }}
      >
        Things to do / {city}
      </div>
      {items.map((a, i) => (
        <div
          key={a.name + i}
          style={{
            padding: "12px 16px",
            borderBottom: i === items.length - 1 ? "none" : "1px solid var(--hairline)",
            background: i % 2 === 1 ? "var(--raised)" : "transparent",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              alignItems: "baseline",
              flexWrap: "wrap",
            }}
          >
            <span style={{ fontSize: 14, lineHeight: 1.35, color: "var(--text)" }}>{a.name}</span>
            <span style={{ ...monoLabel("var(--muted)"), fontSize: 10, whiteSpace: "nowrap" }}>
              {a.tag}
            </span>
          </div>
          <div style={{ ...monoLabel("var(--muted)"), fontSize: 10, marginTop: 4 }}>{a.area}</div>
          <p
            style={{
              margin: "6px 0 0",
              fontSize: 13,
              lineHeight: 1.5,
              color: "var(--muted)",
              maxWidth: 520,
            }}
          >
            {a.why}
          </p>
        </div>
      ))}
      <div
        style={{
          padding: "10px 16px",
          borderTop: "1px solid var(--hairline)",
          ...monoLabel("var(--muted)"),
          fontSize: 10,
        }}
      >
        {source === "file"
          ? `NADIA'S NOTES ON ${city.toUpperCase()}, CHECKED ${formatCheckedOn(checkedOn)}. HOURS AND PRICES NOT CHECKED.`
          : activityFailureLine(failure) ?? ACTIVITY_SOURCE_LINE[source] ?? ACTIVITY_SOURCE_LINE.notes}
      </div>
    </div>
  );
}

// `signals` are matched against the brief and the cards that were kept, so the
// two notes shown first are the two this run earned. A note with no signals is
// true for everyone and backfills when the run matches nothing.
const CAREER_COACH_NOTES: { text: string; signals: string[] }[] = [
  {
    text: "The average career coach charges about 297 dollars an hour, and the syllabus is nearly identical from coach to coach: positioning, materials, search, interviews, negotiation. You are buying structure and a second set of eyes, and this kit is that structure.",
    signals: [],
  },
  {
    text: "There is no secret job market. What is real is the referral premium: about 6 percent of applications, 29 percent of hires. Coaches charge four figures to teach that one sentence.",
    signals: ["tag:WARM PATH", "tag:SNIPER", "move:field"],
  },
  {
    text: "The negotiation module coaches sell for hundreds of dollars fits on an index card: one number, two reasons, in writing, within 48 hours. 85 percent of people who countered got at least some of the ask.",
    signals: ["move:money"],
  },
  {
    text: "The biggest negotiation failure is silence, not technique. Fewer than a third of new hires negotiated at all; most who did got better pay.",
    signals: ["move:money", "move:first"],
  },
  {
    text: "Preparation is not faking it. Coached candidates score higher on structured interviews and the interviews stay valid predictors. Six to eight true stories, said out loud, is the entire product.",
    signals: ["move:title", "move:first", "tag:REFRAME"],
  },
  {
    text: "Two clocks run at once: the search clock, median about 11 weeks, and the reinvention clock, two to four years. Judge yourself only against the first.",
    signals: ["tag:PIVOT", "move:field", "hours:low"],
  },
  {
    text: "The best material in this industry is free, and the sellers know it: Josh Doody's book Fearless Salary Negotiation is free online, Job Search Councils at neversearchalone.org are free peer groups, and Cultivated Culture's core tools are free. The honest test of any coach is whether they tell you that first.",
    signals: [],
  },
  {
    text: "Never pay to beat a robot. The famous \"75 percent rejected by ATS\" statistic was a defunct vendor's sales pitch. If you pay for anything, pay for narrative and bullet-writing help, and cap it: materials under 600 dollars, a full package under 1,200.",
    signals: ["tag:ATS-SAFE", "tag:THE SET"],
  },
  {
    text: "Keep a brag document, 15 minutes every two weeks. Every resume bullet, interview story, and review talking point you will ever need is retrieval, not memory.",
    signals: ["hours:low", "tag:PROOF-LED"],
  },
  {
    text: "Take the free wins on LinkedIn: the recruiters-only Open to Work flag has no public downside, and Premium is something you rent for the closing weeks, not a subscription you keep.",
    signals: ["hours:low", "move:first", "tag:THE FLOOR"],
  },
];

const CAREER_MOVE_SIGNAL: Record<string, string> = {
  "Better title": "move:title",
  "More money": "move:money",
  "New field": "move:field",
  "First real job": "move:first",
};

function careerSignals(answers: Record<string, any>, approved: Approved[]): Set<string> {
  const out = new Set<string>();
  const move = CAREER_MOVE_SIGNAL[answers?.move];
  if (move) out.add(move);
  // The slider stores the index of its label, so 0 is the two-hour answer.
  if (answers?.hours === 0) out.add("hours:low");
  if (answers?.hours === 2) out.add("hours:high");
  for (const a of approved) if (a?.o?.tag) out.add(`tag:${a.o.tag}`);
  return out;
}

function pickCoachNotes(answers: Record<string, any>, approved: Approved[]) {
  const sig = careerSignals(answers, approved);
  const scored = CAREER_COACH_NOTES.map((n, i) => ({
    ...n,
    i,
    score: n.signals.filter((s) => sig.has(s)).length,
  }));
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.i - b.i);
  const leadIdx = new Set(ranked.slice(0, 2).map((n) => n.i));
  return {
    lead: scored.filter((n) => leadIdx.has(n.i)),
    rest: scored.filter((n) => !leadIdx.has(n.i)),
  };
}

function CareerCoachNotes({
  answers,
  approved,
}: {
  answers: Record<string, any>;
  approved: Approved[];
}) {
  const [open, setOpen] = useState(false);
  const { lead, rest } = useMemo(() => pickCoachNotes(answers, approved), [answers, approved]);
  const shown = open ? [...lead, ...rest] : lead;
  return (
    <section
      style={{
        marginTop: 32,
        padding: "20px 0 4px",
        borderTop: "1px solid var(--hairline)",
      }}
    >
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--muted)",
          marginBottom: 14,
        }}
      >
        Coach notes
      </div>
      <ol style={{ listStyle: "decimal", paddingLeft: 22, margin: 0 }}>
        {shown.map((n) => (
          <li
            key={n.i}
            style={{
              fontFamily: "var(--serif)",
              fontStyle: "italic",
              fontSize: 13.5,
              lineHeight: 1.6,
              color: "var(--muted)",
              margin: "0 0 10px",
            }}
          >
            {n.text}
          </li>
        ))}
      </ol>
      {rest.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          style={{
            marginTop: 10,
            background: "transparent",
            border: "none",
            padding: 0,
            cursor: "pointer",
            fontFamily: "var(--mono)",
            fontSize: 10,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent)",
          }}
        >
          {open ? "Fewer notes" : `More from the coach (${rest.length})`}
        </button>
      )}
    </section>
  );
}

function __Itinerary({ days, dates }: { days: string[]; dates?: string[] | null }) {
  // With a departure date the rail shows the real day; without one it
  // stays on D1..Dn and the eyebrow says the dates are flexible.
  const wide = !!dates;
  return (
    <div
      style={{
        marginTop: 16,
        border: "1px solid var(--hairline)",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      {days.map((txt, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            padding: "11px 16px",
            borderBottom: i === days.length - 1 ? "none" : "1px solid var(--hairline)",
            background: i % 2 === 1 ? "var(--raised)" : "transparent",
            alignItems: "flex-start",
          }}
        >
          <div
            style={{
              width: wide ? 84 : 30,
              flexShrink: 0,
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".1em",
              textTransform: "uppercase",
              color: "var(--accent)",
              paddingTop: 2,
            }}
          >
            {dates ? dates[i] : `D${i + 1}`}
          </div>
          <div style={{ fontSize: 13.5, lineHeight: 1.5, opacity: 0.85 }}>{txt}</div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Document readouts ---------- */

function DocReadouts({
  kitKey,
  approved,
  resume,
  bill,
}: {
  kitKey: string;
  approved: Approved[];
  resume: any;
  bill: any;
}) {
  const rows: string[] = [];

  if ((kitKey === "papertrail" || kitKey === "money") && bill) {
    const amounts = bill.amounts?.length ?? 6;
    const largest = bill.amount ? `$${bill.amount.toLocaleString()}` : "$0";
    const due = bill.dueDate ? `, due ${bill.dueDate}` : "";
    rows.push(`${amounts} dollar amounts found. Largest: ${largest}${due}.`);
    const flags: string[] = bill.flags || [];
    rows.push(
      flags.length
        ? `Fee language flagged: ${flags.join(", ")}. Each one becomes a pushback candidate.`
        : `No fee language found. Sam is mildly disappointed and moving on.`,
    );
    rows.push(
      "In v1 the agents read your uploads directly, photos included, and quote the exact clause and line item back to you.",
    );
  } else if (kitKey === "career" && resume?.text) {
    // The full reader lives in ResumeScanPanel; this block would only
    // repeat it in worse detail.
    return <ResumeScanPanel resume={resume} />;
  }

  if (!rows.length) return null;

  // Only show once, after the item at index 1
  return (
    <div
      style={{
        marginTop: 4,
        border: "1px solid var(--hairline)",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      {rows.map((txt, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            padding: "11px 16px",
            borderBottom: i === rows.length - 1 ? "none" : "1px solid var(--hairline)",
            background: i % 2 === 1 ? "var(--raised)" : "transparent",
            alignItems: "flex-start",
          }}
        >
          <div
            style={{
              width: 30,
              flexShrink: 0,
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".14em",
              color: "var(--accent)",
              paddingTop: 2,
            }}
          >
            R{i + 1}
          </div>
          <div style={{ fontSize: 13.5, lineHeight: 1.5, opacity: 0.85 }}>{txt}</div>
        </div>
      ))}
      {/* Reference approved to satisfy TS */}
      <span hidden aria-hidden>{approved.length}</span>
    </div>
  );
}

/* ---------- Resume reader ---------- */

/**
 * Marcus reading the uploaded document.
 *
 * Order is deliberate and comes from docs/resume-scanner.md: the four
 * load-bearing disclaimers first, then the integrity audit, then the
 * ranked changes, then the honest gap. No score appears anywhere,
 * because two of this rubric's category weights are documented and the
 * rest are not.
 */
function ResumeScanPanel({ resume }: { resume: any }) {
  const scan = useMemo(() => scanResume(String(resume?.text ?? "")), [resume?.text]);
  const [showKillList, setShowKillList] = useState(false);

  const box: React.CSSProperties = {
    marginTop: 4,
    border: "1px solid var(--hairline)",
    borderRadius: 12,
    overflow: "hidden",
  };
  const head: React.CSSProperties = {
    padding: "10px 16px",
    borderBottom: "1px solid var(--hairline)",
    background: "var(--raised)",
    ...monoLabel("var(--accent)"),
  };
  const row: React.CSSProperties = {
    padding: "13px 16px",
    borderTop: "1px solid var(--hairline)",
    fontSize: 13.5,
    lineHeight: 1.55,
    color: "var(--text)",
  };

  if (scan.hardStop) {
    return (
      <div style={box}>
        <div style={head}>The reader stopped</div>
        <div style={{ ...row, borderTop: "none", color: "var(--muted)" }}>{scan.hardStop}</div>
      </div>
    );
  }

  const ev = scan.evidence;

  return (
    <div style={box}>
      <div style={head}>Marcus read {resume.fileName || "your resume"}</div>

      <div style={{ ...row, borderTop: "none", color: "var(--muted)" }}>
        This is not an ATS check, and there is no score on this page. The rubric
        behind this reader ranks a huge intern applicant pool so humans know what
        to read first; its own authors say it is not an ATS and is not used to
        screen their roles. Repeated runs of the same resume through it moved by
        about twenty points, most of the movement in judgments about project
        quality. {PUBLIC_CODE_SHARE} of it depend on code a stranger can open,
        so if your best work is in a private company repository, the rubric is
        the wrong lens and not a measure of you.
      </div>
      <div style={{ ...row, ...monoLabel("var(--muted)"), fontSize: 10 }}>
        {scan.rubricNote}
      </div>

      <div style={{ ...row, display: "flex", flexWrap: "wrap", gap: "6px 18px" }}>
        {[
          [`${ev.wordCount}`, "words"],
          [`${ev.bullets.length}`, "bullets"],
          [`${ev.quantifiedBullets.length}`, "with a number"],
          [`${ev.buzzwordLines.length}`, "buzzwords"],
          [ev.hasGithub || ev.hasPortfolio ? "YES" : "NO", "public work linked"],
          [`${ev.datedRoles}`, "dated roles"],
        ].map(([v, l]) => (
          <span key={l} style={{ ...monoLabel("var(--muted)"), fontSize: 10 }}>
            <span style={{ color: "var(--accent)" }}>{v}</span> {l}
          </span>
        ))}
      </div>

      {scan.integrity.length > 0 && (
        <>
          <div style={{ ...row, ...monoLabel("var(--muted)"), fontSize: 10 }}>Integrity check</div>
          {scan.integrity.map((f, i) => (
            <div key={i} style={{ ...row, color: f.severity === "high" ? "var(--text)" : "var(--muted)" }}>
              <span style={{ ...monoLabel(f.severity === "high" ? "var(--accent)" : "var(--muted)"), fontSize: 10 }}>
                {f.label}
              </span>
              <div style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5 }}>{f.detail}</div>
            </div>
          ))}
        </>
      )}

      <div style={{ ...row, ...monoLabel("var(--muted)"), fontSize: 10 }}>
        What to change, cheapest first
      </div>
      {scan.coach.map((c, i) => (
        <div key={i} style={row}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ fontWeight: 500 }}>
              {String(i + 1).padStart(2, "0")}. {c.title}
            </span>
            <span style={{ ...monoLabel("var(--muted)"), fontSize: 10, whiteSpace: "nowrap" }}>
              {c.minutes < 60 ? `${c.minutes} MIN` : `${Math.round(c.minutes / 60)} HR`}
            </span>
          </div>
          <p style={{ margin: "6px 0 0", color: "var(--muted)", fontSize: 13, lineHeight: 1.5 }}>{c.why}</p>
          {c.before && (
            <div style={{ marginTop: 8, fontFamily: "var(--mono)", fontSize: 11.5, lineHeight: 1.5 }}>
              <span style={{ color: "var(--muted)" }}>NOW: </span>
              <span style={{ opacity: 0.85 }}>{c.before}</span>
            </div>
          )}
          {c.after && (
            <div style={{ marginTop: 4, fontFamily: "var(--mono)", fontSize: 11.5, lineHeight: 1.5 }}>
              <span style={{ color: "var(--muted)" }}>NEXT: </span>
              <span style={{ color: "var(--accent)" }}>{c.after}</span>
            </div>
          )}
          <p style={{ margin: "8px 0 0", color: "var(--muted)", fontSize: 12.5, lineHeight: 1.5, fontStyle: "italic", fontFamily: "var(--serif)" }}>
            {c.evidence}
          </p>
        </div>
      ))}

      <div style={{ ...row, color: "var(--muted)" }}>
        <span style={{ ...monoLabel("var(--muted)"), fontSize: 10 }}>The honest gap</span>
        <div style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5 }}>
          Nothing above adds a claim you cannot back. If the roles you want ask
          for something this document does not contain, no rewrite closes that;
          the work does. Marcus will not suggest wording that raises a score
          without changing what you actually did, and if you ask him to, he will
          say no once and move on.
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowKillList((v) => !v)}
        style={{
          width: "100%",
          textAlign: "left",
          padding: "13px 16px",
          borderTop: "1px solid var(--hairline)",
          background: "transparent",
          cursor: "pointer",
          ...monoLabel("var(--accent)"),
          fontSize: 10,
        }}
        aria-expanded={showKillList}
      >
        {showKillList ? "Hide" : "Show"} what people get sold about this
      </button>
      {showKillList &&
        KILL_LIST.map((k, i) => (
          <div key={i} style={{ ...row, color: "var(--muted)" }}>
            <span style={{ ...monoLabel("var(--muted)"), fontSize: 10 }}>"{k.claim}"</span>
            <div style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5 }}>{k.correction}</div>
          </div>
        ))}
    </div>
  );
}

/* ---------- Kitchen menu accordion ---------- */

function KitchenMenuBlock({
  d,
  box,
  labelRow,
}: {
  d: Deliverable;
  box: React.CSSProperties;
  labelRow: React.CSSProperties;
}) {
  const menu = d.menu ?? [];
  const scheduled = menu.filter((m: MenuDay) => m.day !== "UNSCHEDULED");
  const unscheduled = menu.filter((m: MenuDay) => m.day === "UNSCHEDULED");
  const [openKey, setOpenKey] = useState<string | null>(null);

  const rowKey = (m: MenuDay, i: number) => `${m.day}-${i}`;

  const renderRow = (m: MenuDay, i: number, keyPrefix: string) => {
    const key = keyPrefix + rowKey(m, i);
    const open = openKey === key;
    // Static, non-clickable note row (e.g. leftover night filler).
    if (!m.recipe) {
      return (
        <div
          key={key}
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 14,
            padding: "14px 16px",
            background: i % 2 === 1 ? "var(--raised)" : "transparent",
            borderTop: "1px solid var(--hairline)",
            fontSize: 14,
            lineHeight: 1.5,
            minHeight: 44,
          }}
        >
          <span
            style={{
              flex: "0 0 84px",
              fontFamily: "var(--mono)",
              fontSize: 11,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--muted)",
              paddingTop: 2,
            }}
          >
            {m.day}
          </span>
          <span style={{ flex: 1, minWidth: 0, color: "var(--muted)" }}>
            {m.note}
          </span>
        </div>
      );
    }
    const recipe = m.recipe;
    return (
      <div key={key} style={{ borderTop: "1px solid var(--hairline)" }}>
        <button
          type="button"
          onClick={() => setOpenKey(open ? null : key)}
          aria-expanded={open}
          aria-controls={`${key}-body`}
          style={{
            display: "flex",
            alignItems: "flex-start",
            width: "100%",
            gap: 14,
            padding: "14px 16px",
            background: i % 2 === 1 ? "var(--raised)" : "transparent",
            border: "none",
            color: "inherit",
            textAlign: "left",
            cursor: "pointer",
            fontSize: 14,
            lineHeight: 1.5,
            minHeight: 44,
          }}
        >
          <span
            style={{
              flex: "0 0 84px",
              fontFamily: "var(--mono)",
              fontSize: 11,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent)",
              paddingTop: 2,
            }}
          >
            {m.day}
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", color: "var(--text)", fontWeight: 500 }}>
              {recipe.dish}
            </span>
            <span
              style={{
                display: "block",
                fontFamily: "var(--mono)",
                fontSize: 10.5,
                letterSpacing: ".14em",
                textTransform: "uppercase",
                color: "var(--muted)",
                marginTop: 4,
              }}
            >
              Serves {recipe.serves} · {recipe.minutes} min
              {m.isBatch ? " · Batch cook" : ""}
            </span>
          </span>
          <span
            aria-hidden
            style={{
              fontFamily: "var(--mono)",
              fontSize: 14,
              color: "var(--accent)",
              paddingTop: 2,
              transform: open ? "rotate(90deg)" : "rotate(0deg)",
              transition: REDUCED ? "none" : "transform .18s ease-out",
            }}
          >
            ›
          </span>
        </button>
        {open && (
          <div
            id={`${key}-body`}
            style={{
              background: "var(--card)",
              color: "var(--card-text)",
              padding: "16px 18px 18px",
              borderTop: "1px solid var(--hairline)",
            }}
          >
            <RecipePanel recipe={recipe} />
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={box}>
      <div style={labelRow}>{d.label}</div>
      {scheduled.map((m, i) => renderRow(m, i, "s-"))}
      {unscheduled.length > 0 && (
        <>
          <div
            style={{
              padding: "10px 16px",
              borderTop: "1px solid var(--hairline)",
              fontFamily: "var(--mono)",
              fontSize: 11,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent)",
              background: "var(--raised)",
            }}
          >
            Unscheduled / Cook when you like
          </div>
          {unscheduled.map((m, i) => renderRow(m, i, "u-"))}
        </>
      )}
      {d.note && (
        <div
          style={{
            padding: "10px 16px",
            fontSize: 12.5,
            color: "var(--muted)",
            borderTop: "1px solid var(--hairline)",
          }}
        >
          {d.note}
        </div>
      )}
    </div>
  );
}

function RecipePanel({ recipe }: { recipe: Recipe }) {
  return (
    <div>
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 10.5,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--card-muted)",
          marginBottom: 12,
        }}
      >
        Serves {recipe.serves} · {recipe.minutes} min
      </div>
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 10.5,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--accent-on-paper, #7A3F0F)",
          marginBottom: 6,
        }}
      >
        Ingredients
      </div>
      <ul style={{ margin: "0 0 14px", padding: "0 0 0 18px", fontSize: 14, lineHeight: 1.55 }}>
        {recipe.ingredients.map((ing, i) => (
          <li key={i} style={{ marginBottom: 3 }}>{ing}</li>
        ))}
      </ul>
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 10.5,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: "var(--accent-on-paper, #7A3F0F)",
          marginBottom: 6,
        }}
      >
        Method
      </div>
      <ol style={{ margin: "0 0 14px", padding: "0 0 0 22px", fontSize: 14, lineHeight: 1.55 }}>
        {recipe.method.map((step, i) => {
          const teach = recipe.teachingLines?.filter((t) => t.step === i + 1) ?? [];
          return (
            <li key={i} style={{ marginBottom: teach.length ? 3 : 6 }}>
              {step}
              {teach.map((t, ti) => (
                <div
                  key={ti}
                  style={{
                    marginTop: 4,
                    marginBottom: 6,
                    fontFamily: "var(--serif)",
                    fontStyle: "italic",
                    fontSize: 13,
                    lineHeight: 1.55,
                    color: "var(--card-muted)",
                  }}
                >
                  {t.text}
                </div>
              ))}
            </li>
          );
        })}
      </ol>
      <div
        style={{
          padding: "10px 12px",
          border: "1px solid rgba(26,25,22,0.15)",
          borderRadius: 8,
          background: "rgba(240,168,103,0.08)",
          fontFamily: "var(--serif)",
          fontStyle: "italic",
          fontSize: 14,
          lineHeight: 1.5,
        }}
      >
        <span
          style={{
            fontFamily: "var(--mono)",
            fontStyle: "normal",
            fontSize: 10,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--accent-on-paper, #7A3F0F)",
            marginRight: 8,
          }}
        >
          Done when
        </span>
        {recipe.doneWhen}
      </div>
      {recipe.followOns && recipe.followOns.length > 0 && (
        <div style={{ marginTop: 14 }}>
          {recipe.followOns.map((f, i) => (
            <div
              key={i}
              style={{
                marginTop: i === 0 ? 0 : 10,
                padding: "10px 12px",
                border: "1px solid rgba(26,25,22,0.15)",
                borderRadius: 8,
                background: "rgba(26,25,22,0.03)",
                fontSize: 14,
                lineHeight: 1.55,
              }}
            >
              <div
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 10,
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: "var(--accent-on-paper, #7A3F0F)",
                  marginBottom: 6,
                }}
              >
                {f.label}
              </div>
              {f.body}
            </div>
          ))}
        </div>
      )}
      {recipe.variant && (
        <div
          style={{
            marginTop: 12,
            padding: "10px 12px",
            border: "1px solid rgba(26,25,22,0.15)",
            borderRadius: 8,
            fontSize: 14,
            lineHeight: 1.55,
          }}
        >
          <div
            style={{
              fontFamily: "var(--mono)",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent-on-paper, #7A3F0F)",
              marginBottom: 6,
            }}
          >
            {recipe.variant.label}
          </div>
          {recipe.variant.body}
        </div>
      )}
      {recipe.oneMistake && (
        <div
          style={{
            marginTop: 12,
            padding: "10px 12px",
            border: "1px dashed rgba(26,25,22,0.25)",
            borderRadius: 8,
            fontFamily: "var(--mono)",
            fontSize: 12,
            lineHeight: 1.5,
            color: "var(--card-text)",
          }}
        >
          <span
            style={{
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent-on-paper, #7A3F0F)",
              marginRight: 8,
            }}
          >
            One mistake to skip
          </span>
          {recipe.oneMistake}
        </div>
      )}
      {recipe.aside && (
        <p
          style={{
            marginTop: 14,
            marginBottom: 0,
            fontFamily: "var(--serif)",
            fontStyle: "italic",
            fontSize: 13.5,
            lineHeight: 1.6,
            color: "var(--card-muted)",
          }}
        >
          <span
            style={{
              fontFamily: "var(--mono)",
              fontStyle: "normal",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--card-muted)",
              marginRight: 8,
            }}
          >
            {recipe.aside.label}
          </span>
          {recipe.aside.body}
        </p>
      )}
      {recipe.whereFrom && (
        <p
          style={{
            marginTop: 14,
            marginBottom: 0,
            fontFamily: "var(--serif)",
            fontStyle: "italic",
            fontSize: 13.5,
            lineHeight: 1.6,
            color: "var(--card-muted)",
          }}
        >
          <span
            style={{
              fontFamily: "var(--mono)",
              fontStyle: "normal",
              fontSize: 10,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--card-muted)",
              marginRight: 8,
            }}
          >
            Where this comes from
          </span>
          {recipe.whereFrom}
        </p>
      )}
    </div>
  );
}

/* ---------- Kitchen list, aisle/meal toggle ---------- */

function KitchenListBlock({
  d,
  box,
  labelRow,
}: {
  d: Deliverable;
  box: React.CSSProperties;
  labelRow: React.CSSProperties;
}) {
  const groups = d.ingredientGroups ?? [];
  const mealOrder = d.mealOrder ?? [];
  const [view, setView] = useState<"aisle" | "meal">("aisle");

  const allItems: IngredientItem[] = groups.flatMap((g) => g.items);

  // Group by meal: each item appears under every dish that uses it (same data,
  // re-projected). Meal headings follow the recipe order.
  const byMeal: { heading: string; items: IngredientItem[] }[] = mealOrder.map((dish) => ({
    heading: dish,
    items: allItems.filter((it) => it.meals.includes(dish)),
  }));

  const rendered: IngredientGroup[] = view === "aisle" ? groups : byMeal;

  const shortLabel = (dish: string) => {
    const first = dish.split(/[:,]/)[0].trim();
    return first.split(/\s+/).slice(0, 3).join(" ");
  };

  const tagFor = (meals: string[]): string => {
    if (meals.length === 0) return "";
    if (meals.length >= mealOrder.length && mealOrder.length > 0) return "ALL WEEK";
    return meals.map(shortLabel).join(" + ").toUpperCase();
  };

  return (
    <div style={box}>
      <div style={{ ...labelRow, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <span>{d.label}</span>
        <div style={{ display: "inline-flex", border: "1px solid var(--hairline)", borderRadius: 99, overflow: "hidden" }}>
          <button
            type="button"
            onClick={() => setView("aisle")}
            aria-pressed={view === "aisle"}
            style={toggleBtn(view === "aisle")}
          >
            By aisle
          </button>
          <button
            type="button"
            onClick={() => setView("meal")}
            aria-pressed={view === "meal"}
            style={toggleBtn(view === "meal")}
          >
            By meal
          </button>
        </div>
      </div>
      {rendered.map((g, si) => (
        <div key={si} style={{ borderBottom: "1px solid var(--hairline)" }}>
          <div
            style={{
              padding: "10px 16px",
              fontFamily: "var(--mono)",
              fontSize: 11,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--accent)",
              background: si % 2 === 1 ? "var(--raised)" : "transparent",
            }}
          >
            {g.heading}
          </div>
          {g.items.length === 0 && (
            <div style={{ padding: "10px 16px", fontSize: 13, color: "var(--muted)" }}>
              Nothing new for this dish. Uses staples covered elsewhere.
            </div>
          )}
          {g.items.map((it, ii) => (
            <div
              key={ii}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                padding: "10px 16px",
                borderTop: "1px solid var(--hairline)",
                background: ii % 2 === 1 ? "var(--raised)" : "transparent",
                fontSize: 13.5,
                lineHeight: 1.5,
              }}
            >
              <span style={{ flex: 1, minWidth: 0 }}>{it.text}</span>
              {view === "aisle" && (
                <span
                  style={{
                    flexShrink: 0,
                    fontFamily: "var(--mono)",
                    fontSize: 10,
                    letterSpacing: ".14em",
                    textTransform: "uppercase",
                    color: "var(--muted)",
                    textAlign: "right",
                    maxWidth: 220,
                  }}
                >
                  {tagFor(it.meals)}
                </span>
              )}
            </div>
          ))}
        </div>
      ))}
      {d.note && (
        <div style={{ padding: "10px 16px", fontSize: 12.5, color: "var(--muted)" }}>
          {d.note}
        </div>
      )}
    </div>
  );
}

function toggleBtn(active: boolean): React.CSSProperties {
  return {
    background: active ? "rgba(240,168,103,0.14)" : "transparent",
    color: active ? "var(--accent)" : "var(--muted)",
    border: "none",
    padding: "6px 12px",
    fontFamily: "var(--mono)",
    fontSize: 10,
    letterSpacing: ".14em",
    textTransform: "uppercase",
    cursor: "pointer",
    lineHeight: 1,
    minHeight: 32,
  };
}