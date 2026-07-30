import { useEffect, useMemo, useState } from "react";
import { hasCityHotels, loadCityHotels, type CityHotels } from "../../data/hotels/registry";
import { hasCityPlaces, loadCityPlaces, rankPlaces } from "../../data/places/registry";
import { composeDays } from "../../lib/dayPlan";
import { BAND_LABEL, bandForBudget, pickStays, type StayPick } from "../../lib/stayPick";
import { mapsUrl } from "../../lib/mapsLink";

/**
 * Where to stay, by name.
 *
 * The card above this one used to say "Tower hotel, Shinjuku, $263 per night",
 * and none of that came from anywhere: the brief never asked, and no dataset
 * held a hotel. These are real properties, and the ones listed first are the
 * ones sitting where the composed days already go.
 *
 * There is no nightly figure on purpose. The dataset grades a hotel budget, mid
 * or luxury and does not price it, so a number here would be one nobody checked
 * and everybody would plan around.
 */
export function StayPanel({
  city,
  nights,
  budget,
  styles,
  profile,
  party,
  pace,
}: {
  city: string;
  nights: number;
  budget?: number;
  styles?: string[];
  profile?: string[];
  party?: string;
  pace?: number;
}) {
  const [hotels, setHotels] = useState<CityHotels | null>(null);
  const [dayAreas, setDayAreas] = useState<string[]>([]);

  useEffect(() => {
    let off = false;
    if (!hasCityHotels(city)) {
      setHotels(null);
      return;
    }
    loadCityHotels(city).then((d) => {
      if (!off) setHotels(d);
    });
    return () => {
      off = true;
    };
  }, [city]);

  // The same composition the itinerary renders, read only for its areas, so the
  // hotel shortlist and the day list cannot disagree about where the week goes.
  useEffect(() => {
    let off = false;
    if (!hasCityPlaces(city)) {
      setDayAreas([]);
      return;
    }
    loadCityPlaces(city).then((data) => {
      if (off || !data) return;
      const days = composeDays(
        rankPlaces(data, { styles, profile, party }),
        { city, days: Math.max(1, nights), next: null },
        { pace, party },
      );
      setDayAreas(days.flatMap((d) => d.stops.map((s) => s.place.area)));
    });
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, nights, pace, party, JSON.stringify(styles ?? []), JSON.stringify(profile ?? [])]);

  const picks: StayPick[] = useMemo(
    () => (hotels ? pickStays(hotels, { budget, dayAreas, limit: 3 }) : []),
    [hotels, budget, dayAreas.join("|")],
  );

  if (!hotels || picks.length === 0) return null;
  const band = bandForBudget(budget);

  return (
    <div style={{ marginTop: 16 }}>
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 9.5,
          letterSpacing: ".12em",
          textTransform: "uppercase",
          color: "var(--muted)",
          marginBottom: 10,
        }}
      >
        {`Where to stay / ${city} · ${BAND_LABEL[band].toLowerCase()} first`}
      </div>

      <div style={{ border: "1px solid var(--hairline)", borderRadius: 12, overflow: "hidden" }}>
        {picks.map((h, i) => (
          <div
            key={h.name}
            style={{
              padding: "12px 14px",
              borderBottom: i === picks.length - 1 ? "none" : "1px solid var(--hairline)",
              background: h.nearYourDays ? "var(--raised)" : "transparent",
            }}
          >
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
              <a
                href={mapsUrl(h.name, h.area, city)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: 13.5,
                  fontWeight: 500,
                  lineHeight: 1.35,
                  color: "var(--text)",
                  textDecoration: "underline",
                  textUnderlineOffset: 3,
                  textDecorationColor: "var(--hairline)",
                }}
              >
                {h.name}
              </a>
              <span
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: 8.5,
                  letterSpacing: ".1em",
                  textTransform: "uppercase",
                  color: "var(--muted)",
                }}
              >
                {BAND_LABEL[h.priceBand]}
                {h.bookAhead ? " · book ahead" : ""}
              </span>
            </div>
            <div
              style={{
                marginTop: 3,
                fontFamily: "var(--mono)",
                fontSize: 9,
                letterSpacing: ".1em",
                textTransform: "uppercase",
                color: h.nearYourDays ? "var(--accent-soft)" : "var(--muted)",
              }}
            >
              {h.area}
              {h.nearYourDays ? " · where your days already are" : ""}
            </div>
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
              {h.why}
            </p>
          </div>
        ))}
      </div>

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
        {`Spot-checked ${checkedLabel(hotels.checkedOn)}. No nightly rate here because nobody checked one; price band only.`}
      </div>
    </div>
  );
}

function checkedLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}
