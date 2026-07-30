import { useEffect, useMemo, useState } from "react";
import { hasCityPlaces, loadCityPlaces, rankPlaces, type CityPlaces } from "../../data/places/registry";
import { clockLabel, composeVariants, type AgendaVariant, type DayPlan } from "../../lib/dayPlan";
import { mapsUrl } from "../../lib/mapsLink";

/**
 * The day-by-day agenda.
 *
 * The plan used to show a rail of one-line prose per day and, separately, a
 * flat list of six places. Neither said which day anything happened on, so the
 * scheduling was left to the reader, which is the work they came here to hand
 * over.
 *
 * Composition is deterministic and happens in `lib/dayPlan`. Nothing here
 * invents a time: every hour on screen comes from the entry's own `timeOfDay`
 * and `durationHours` in the researched file.
 */
export function DayAgenda({
  city,
  days,
  next,
  dates,
  styles,
  profile,
  party,
  pace,
  firstLegOfTrip,
}: {
  city: string;
  days: number;
  next: string | null;
  /** Real dates when the traveller picked a departure, else null. */
  dates?: string[] | null;
  styles?: string[];
  profile?: string[];
  party?: string;
  pace?: number;
  firstLegOfTrip?: boolean;
}) {
  const [data, setData] = useState<CityPlaces | null>(null);
  const [variantId, setVariantId] = useState("yours");
  const [openDay, setOpenDay] = useState<number | null>(0);

  useEffect(() => {
    let cancelled = false;
    if (!hasCityPlaces(city)) {
      setData(null);
      return;
    }
    loadCityPlaces(city).then((d) => {
      if (!cancelled) setData(d);
    });
    return () => {
      cancelled = true;
    };
  }, [city]);

  // Scoring the file and composing three eight-day agendas ran on every
  // render: opening a day, switching a tab, any store update, once per leg.
  // It was never slow, but it was work done for nothing, and the city files
  // have roughly doubled. Keyed on content because styles and profile are
  // fresh arrays each render.
  // Above the early return, and null-guarded inside, because hooks must run in
  // the same order on every render. Sitting below `if (!data) return null` it
  // ran three hooks before the city file loaded and four after, which crashed
  // the whole plan the moment the fetch resolved. Neither tsc nor the verify
  // suites can see this: they never render.
  const variants: AgendaVariant[] = useMemo(
    () =>
      !data
        ? []
        : composeVariants(
            rankPlaces(data, { styles, profile, party }),
            { city, days, next },
            { pace, party, firstLegOfTrip },
          ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      data,
      city,
      days,
      next,
      pace,
      party,
      firstLegOfTrip,
      JSON.stringify(styles ?? []),
      JSON.stringify(profile ?? []),
    ],
  );
  if (!data || variants.length === 0) return null;
  const active = variants.find((v) => v.id === variantId) ?? variants[0];

  return (
    <div id={`leg-${city.toLowerCase().replace(/\s+/g, "-")}`} style={{ marginTop: 16 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 6,
          marginBottom: 10,
        }}
      >
        {variants.map((v) => {
          const on = v.id === active.id;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setVariantId(v.id)}
              aria-pressed={on}
              style={{
                background: on ? "var(--accent)" : "transparent",
                color: on ? "#0E0E10" : "var(--muted)",
                border: on ? "none" : "1px solid var(--hairline)",
                borderRadius: 8,
                padding: "7px 11px",
                fontFamily: "var(--mono)",
                fontSize: 9.5,
                letterSpacing: ".1em",
                textTransform: "uppercase",
                cursor: "pointer",
                minWidth: 0,
              }}
            >
              {v.label}
            </button>
          );
        })}
      </div>
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 9.5,
          letterSpacing: ".12em",
          textTransform: "uppercase",
          color: "var(--muted)",
          marginBottom: 12,
        }}
      >
        {active.blurb}
      </div>

      <div style={{ border: "1px solid var(--hairline)", borderRadius: 12, overflow: "hidden" }}>
        {active.days.map((d, i) => (
          <DayRow
            key={`${active.id}-${i}`}
            day={d}
            city={city}
            dateLabel={dates?.[i] ?? null}
            last={i === active.days.length - 1}
            open={openDay === i}
            onToggle={() => setOpenDay(openDay === i ? null : i)}
          />
        ))}
      </div>

      {/*
        The panel this replaced carried the provenance stamp, and it has to
        travel with the data rather than with the layout: an old file must
        still tell on itself.
      */}
      <div
        style={{
          marginTop: 10,
          fontFamily: "var(--mono)",
          fontSize: 9,
          letterSpacing: ".12em",
          textTransform: "uppercase",
          color: "var(--muted)",
          lineHeight: 1.6,
        }}
      >
        {`Nadia's notes on ${city}, checked ${checkedLabel(data.checkedOn)}. Times are a suggested shape, not opening hours.`}
      </div>
    </div>
  );
}

function checkedLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

const SHAPE_NOTE: Record<DayPlan["shape"], string> = {
  arrive: "Arrival, kept light",
  full: "",
  depart: "Last day",
};

function DayRow({
  day,
  city,
  dateLabel,
  last,
  open,
  onToggle,
}: {
  day: DayPlan;
  city: string;
  dateLabel: string | null;
  last: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const note = SHAPE_NOTE[day.shape];
  return (
    <div style={{ borderBottom: last ? "none" : "1px solid var(--hairline)" }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        style={{
          width: "100%",
          display: "flex",
          gap: 12,
          alignItems: "flex-start",
          textAlign: "left",
          padding: "12px 14px",
          background: open ? "var(--raised)" : "transparent",
          border: "none",
          cursor: "pointer",
          color: "var(--text)",
        }}
      >
        <span
          style={{
            flexShrink: 0,
            minWidth: dateLabel ? 74 : 30,
            fontFamily: "var(--mono)",
            fontSize: 10,
            letterSpacing: ".1em",
            textTransform: "uppercase",
            color: "var(--accent)",
            paddingTop: 3,
          }}
        >
          {dateLabel ?? `D${day.index + 1}`}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 13.5, lineHeight: 1.45 }}>{day.title}</span>
          <span
            style={{
              display: "block",
              marginTop: 3,
              fontFamily: "var(--mono)",
              fontSize: 9,
              letterSpacing: ".12em",
              textTransform: "uppercase",
              color: "var(--muted)",
            }}
          >
            {[note, `${day.stops.length} ${day.stops.length === 1 ? "stop" : "stops"}`]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        <span
          aria-hidden
          style={{
            flexShrink: 0,
            fontFamily: "var(--mono)",
            fontSize: 11,
            color: "var(--muted)",
            transform: open ? "rotate(90deg)" : "none",
            transition: "transform 180ms ease",
            paddingTop: 2,
          }}
        >
          &#8250;
        </span>
      </button>

      {open && (
        <div style={{ padding: "0 14px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
          {day.stops.length === 0 && (
            <div style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.5 }}>
              Nothing booked. A day to repeat whatever earned it earlier in the week.
            </div>
          )}
          {day.stops.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span
                style={{
                  flexShrink: 0,
                  minWidth: 44,
                  fontFamily: "var(--mono)",
                  fontSize: 10,
                  color: "var(--accent-soft)",
                  paddingTop: 2,
                }}
              >
                {clockLabel(s.startHour)}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                {/*
                  Out to a map rather than an embedded one. Our note says which
                  six of eighty and why, and admits it did not check the hours.
                  The map has exactly the part we do not keep: the address,
                  whether it is open now, and how to walk there.
                */}
                <a
                  href={mapsUrl(s.place.name, s.place.area, city)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "baseline",
                    gap: 6,
                    fontSize: 13,
                    fontWeight: 500,
                    lineHeight: 1.4,
                    color: "var(--text)",
                    textDecoration: "none",
                  }}
                >
                  <span style={{ textDecoration: "underline", textUnderlineOffset: 3, textDecorationColor: "var(--hairline)" }}>
                    {s.place.name}
                  </span>
                  <span
                    aria-hidden
                    style={{ fontFamily: "var(--mono)", fontSize: 8.5, letterSpacing: ".1em", color: "var(--muted)" }}
                  >
                    MAP
                  </span>
                  <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
                    opens in Google Maps
                  </span>
                </a>
                <span
                  style={{
                    display: "block",
                    marginTop: 2,
                    fontFamily: "var(--mono)",
                    fontSize: 9,
                    letterSpacing: ".1em",
                    textTransform: "uppercase",
                    color: "var(--muted)",
                  }}
                >
                  {[s.place.area, s.link].filter(Boolean).join(" · ")}
                </span>
                <p
                  style={{
                    margin: "5px 0 0",
                    fontFamily: "var(--serif)",
                    fontSize: 12.5,
                    lineHeight: 1.5,
                    color: "var(--muted)",
                    maxWidth: 520,
                  }}
                >
                  {s.place.why}
                </p>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
