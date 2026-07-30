/**
 * A SerpApi google_flights payload, replicated.
 *
 * We do not hold a SerpApi key, so sim mode builds the vendor's own
 * response shape and hands it to the same `parseGoogleFlights` the live
 * path uses. Field names, nesting, and the best_flights / other_flights
 * split are copied from the documented google_flights response, so the
 * only difference between sim and live is where the JSON came from.
 *
 * Deterministic: same route and date in, same payload out. No Math.random,
 * no Date.now inside the fare figures, so captures are reproducible.
 */

import { airportFor } from "@/data/airports";

type Seeded = () => number;

function seeded(key: string): Seeded {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13; h >>>= 0;
    h ^= h >> 17;
    h ^= h << 5; h >>>= 0;
    return h / 4294967296;
  };
}

// Rough band by leg length so a replicated payload is not absurd. The
// real API replaces these entirely; the band only shapes the mock.
const REGION_BASE: Record<string, [number, number]> = {
  NA: [240, 420],
  LATAM: [340, 620],
  EUR: [620, 1180],
  ME: [780, 1320],
  AFRICA: [820, 1480],
  ASIA: [880, 1520],
  OCEANIA: [1050, 1780],
};

const CARRIERS_BY_REGION: Record<string, string[]> = {
  NA: ["Delta", "United", "American", "Alaska"],
  LATAM: ["Aeromexico", "United", "Copa", "Volaris"],
  EUR: ["Delta", "KLM", "Lufthansa", "TAP Air Portugal", "British Airways"],
  ME: ["Turkish Airlines", "Qatar Airways", "Emirates", "Lufthansa"],
  AFRICA: ["Royal Air Maroc", "Air France", "Turkish Airlines", "KLM"],
  ASIA: ["ANA", "Japan Airlines", "Korean Air", "United", "Delta"],
  OCEANIA: ["Qantas", "Air New Zealand", "United", "Fiji Airways"],
};

function regionOf(code: string): keyof typeof REGION_BASE {
  const asia = ["HND", "NRT", "KIX", "ICN", "PEK", "PVG", "HKG", "TPE", "SIN", "BKK", "DEL", "BOM", "CGK", "MNL", "KUL", "DPS", "CTS", "FUK", "HAN", "SGN"];
  const eur = ["LHR", "CDG", "FCO", "MAD", "BCN", "BER", "MUC", "AMS", "LIS", "OPO", "DUB", "CPH", "ARN", "OSL", "HEL", "KEF", "VIE", "PRG", "BUD", "WAW", "ATH", "MXP", "ZRH", "BRU", "EDI"];
  const latam = ["MEX", "CUN", "GDL", "BOG", "LIM", "SCL", "EZE", "GRU", "GIG", "PTY", "SJO", "MID", "OAX"];
  const me = ["DXB", "DOH", "IST", "TLV", "AUH", "RUH", "AMM", "BEY"];
  const africa = ["CAI", "RAK", "CMN", "CPT", "JNB", "NBO", "ADD", "ACC", "LOS", "ZNZ"];
  const oceania = ["SYD", "MEL", "BNE", "PER", "AKL", "WLG", "CHC", "ZQN", "NAN"];
  if (asia.includes(code)) return "ASIA";
  if (eur.includes(code)) return "EUR";
  if (latam.includes(code)) return "LATAM";
  if (me.includes(code)) return "ME";
  if (africa.includes(code)) return "AFRICA";
  if (oceania.includes(code)) return "OCEANIA";
  return "NA";
}

function clockAt(dateStr: string, minutesFromMidnight: number, dayShift = 0): string {
  const [y, m, d] = dateStr.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + dayShift);
  const hh = Math.floor(minutesFromMidnight / 60) % 24;
  const mm = minutesFromMidnight % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(hh)}:${pad(mm)}`;
}

function leg(
  fromCode: string, fromName: string, toCode: string, toName: string,
  departMin: number, duration: number, airline: string, flightNumber: string,
  dateStr: string, dayShift: number, arriveDayShift: number, arriveMin: number,
) {
  return {
    departure_airport: { name: fromName, id: fromCode, time: clockAt(dateStr, departMin, dayShift) },
    arrival_airport: { name: toName, id: toCode, time: clockAt(dateStr, arriveMin, arriveDayShift) },
    duration,
    airplane: "Boeing 787",
    airline,
    airline_logo: `https://www.gstatic.com/flights/airline_logos/70px/${airline.slice(0, 2).toUpperCase()}.png`,
    travel_class: "Economy",
    flight_number: flightNumber,
    legroom: "31 in",
    extensions: ["Average legroom (31 in)", "Wi-Fi for a fee", "In-seat power outlet"],
  };
}

/**
 * Build the payload. Three itineraries: a one-stop best-value, a nonstop
 * (when the band supports one), and a pricier comfort option, matching
 * the three or four cards the Flights step deals.
 */
export function simGoogleFlightsPayload(fromCity: string, toCity: string, dateStr: string) {
  const from = airportFor(fromCity);
  const to = airportFor(toCity);
  const rnd = seeded(`${from.code}|${to.code}|${dateStr}`);
  const region = regionOf(to.code);
  const [lo, hi] = REGION_BASE[region];
  const carriers = CARRIERS_BY_REGION[region];

  const cheap = Math.round(lo + rnd() * (hi - lo) * 0.35);
  const nonstop = Math.round(cheap * (1.18 + rnd() * 0.22));
  const comfort = Math.round(nonstop * (1.25 + rnd() * 0.3));

  const baseDuration = region === "NA" ? 200 : region === "LATAM" ? 290 : region === "EUR" ? 545 : 760;
  const hub = region === "EUR" ? "BOS" : region === "ASIA" ? "SEA" : region === "LATAM" ? "IAH" : "ORD";

  const dep1 = 7 * 60 + 5;
  const hop = Math.round(baseDuration * 0.28);
  const layover = 68;
  const leg2 = Math.round(baseDuration * 0.86);

  const oneStop = {
    flights: [
      leg(from.code, `${from.city} International`, hub, `${hub} International`, dep1, hop, carriers[1], `${carriers[1].slice(0, 2).toUpperCase()} 1642`, dateStr, 0, 0, dep1 + hop),
      leg(hub, `${hub} International`, to.code, `${to.city} International`, dep1 + hop + layover, leg2, carriers[0], `${carriers[0].slice(0, 2).toUpperCase()} 7`, dateStr, 0, 1, (dep1 + hop + layover + leg2) % 1440),
    ],
    layovers: [{ duration: layover, name: `${hub} International`, id: hub }],
    total_duration: hop + layover + leg2,
    carbon_emissions: { this_flight: 812000, typical_for_this_route: 845000, difference_percent: -4 },
    price: cheap,
    type: "Round trip",
    airline_logo: "https://www.gstatic.com/flights/airline_logos/70px/multi.png",
    booking_token: "sim_" + from.code + to.code + "_1",
  };

  const direct = {
    flights: [
      leg(from.code, `${from.city} International`, to.code, `${to.city} International`, 11 * 60 + 40, baseDuration, carriers[0], `${carriers[0].slice(0, 2).toUpperCase()} 121`, dateStr, 0, 1, (11 * 60 + 40 + baseDuration) % 1440),
    ],
    layovers: [],
    total_duration: baseDuration,
    carbon_emissions: { this_flight: 764000, typical_for_this_route: 845000, difference_percent: -10 },
    price: nonstop,
    type: "Round trip",
    airline_logo: "https://www.gstatic.com/flights/airline_logos/70px/direct.png",
    booking_token: "sim_" + from.code + to.code + "_2",
  };

  const premium = {
    flights: [
      leg(from.code, `${from.city} International`, to.code, `${to.city} International`, 13 * 60 + 15, baseDuration + 15, carriers[2 % carriers.length], `${carriers[2 % carriers.length].slice(0, 2).toUpperCase()} 44`, dateStr, 0, 1, (13 * 60 + 15 + baseDuration + 15) % 1440),
    ],
    layovers: [],
    total_duration: baseDuration + 15,
    carbon_emissions: { this_flight: 921000, typical_for_this_route: 845000, difference_percent: 9 },
    price: comfort,
    type: "Round trip",
    airline_logo: "https://www.gstatic.com/flights/airline_logos/70px/premium.png",
    booking_token: "sim_" + from.code + to.code + "_3",
  };

  const showNonstop = region !== "AFRICA" && region !== "ME";

  return {
    search_metadata: {
      id: `sim_${from.code}_${to.code}_${dateStr}`,
      status: "Success",
      json_endpoint: "https://serpapi.com/searches/sim/",
      google_flights_url: `https://www.google.com/travel/flights?q=${from.code}+to+${to.code}`,
    },
    search_parameters: {
      engine: "google_flights",
      departure_id: from.code,
      arrival_id: to.code,
      outbound_date: dateStr,
      currency: "USD",
      hl: "en",
      type: "1",
    },
    best_flights: showNonstop ? [oneStop, direct] : [oneStop],
    other_flights: showNonstop ? [premium] : [direct, premium],
    price_insights: {
      lowest_price: cheap,
      price_level: cheap < (lo + hi) / 2 ? "low" : "typical",
      typical_price_range: [Math.round(lo), Math.round(hi)],
    },
    /** Not a SerpApi field. Our own marker so nothing downstream can mistake this for live data. */
    _simulated: true,
  };
}
