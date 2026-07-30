// SimFares: deterministic 2026 economy round-trip fares for curated
// city-origin pairs, with a distance-banded fallback. Every quote is
// stamped simulated:true and checkedAt a few hours old so the data-age
// stamp renders "checked 3h ago".

import type { FareProvider, FareResult, StayResult } from "../types";

// USD, round-trip economy, hand-tuned to plausible 2026 levels.
const FARE_TABLE: Record<string, Record<string, number>> = {
  Tokyo: { MSP: 1180, ORD: 1080, JFK: 1240, LAX: 940 },
  Lisbon: { MSP: 820, ORD: 760, JFK: 640, LAX: 980 },
  "Mexico City": { MSP: 460, ORD: 380, JFK: 420, LAX: 340 },
};

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

function seededHours(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return 1 + (h % 8); // 1..8h old
}

function fallbackFare(from: string, to: string): number {
  // Distance-banded fallback keyed by string hash. Deterministic.
  let h = 0;
  const key = `${from}->${to}`;
  for (let i = 0; i < key.length; i++) h = (h * 33 + key.charCodeAt(i)) >>> 0;
  return 480 + (h % 900); // 480..1379 USD
}

export function createSimFares(): FareProvider {
  return {
    async searchFlights({ from, to }): Promise<FareResult> {
      const origin = (from ?? "MSP").toUpperCase();
      const base = FARE_TABLE[to]?.[origin] ?? fallbackFare(origin, to);
      const ageH = seededHours(`${origin}|${to}`);
      return {
        simulated: true,
        checkedAt: hoursAgoIso(ageH),
        ageMs: ageH * 3600_000,
        quotes: [
          { price_usd: base, carrier: "One stop", note: "best value" },
          { price_usd: Math.round(base * 1.28), carrier: "Nonstop", note: "premium comfort" },
        ],
      };
    },
    async searchStays({ city }): Promise<StayResult | null> {
      const { TRAVEL_DATA } = await import("@/data/travel");
      const stays = TRAVEL_DATA[city]?.stay;
      if (!Array.isArray(stays)) return null;
      const ageH = seededHours(`stays|${city}`);
      return {
        simulated: true,
        checkedAt: hoursAgoIso(ageH),
        ageMs: ageH * 3600_000,
        stays: stays.map((s: any) => ({
          name: s.title,
          price_usd: s.night ?? 100,
          district: (s.data?.[0]?.[0] ?? "").toString(),
          closed: false,
        })),
      };
    },
  };
}