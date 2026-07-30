// SimPlaces: verifies scripted stays for the three curated cities.
// Deliberately marks ONE stay per destination as permanently closed
// so the verification receipt has something to say.

import type { PlaceVerification, PlacesProvider } from "../types";

const CLOSED_BY_CITY: Record<string, string> = {
  Tokyo: "Compact hotel, Shibuya",
  Lisbon: "Miradouro rooftop hotel",
  "Mexico City": "Coyoacán casa",
};

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

export function createSimPlaces(): PlacesProvider {
  return {
    async verify({ query }): Promise<PlaceVerification | null> {
      // Basic single-venue verification. Never returns closed unless
      // the query happens to match one of our marked closures.
      const closed = Object.values(CLOSED_BY_CITY).some((v) => v.toLowerCase() === query.toLowerCase());
      return {
        name: query,
        verified: true,
        closed,
        rating: 4.4,
        checkedAt: hoursAgoIso(3),
        simulated: true,
      };
    },
    async verifyStaysForCity(city: string): Promise<PlaceVerification[]> {
      const { TRAVEL_DATA } = await import("@/data/travel");
      const stays = TRAVEL_DATA[city]?.stay ?? [];
      const closedName = CLOSED_BY_CITY[city];
      return stays.map((s: any, i: number) => ({
        name: s.title,
        verified: true,
        closed: closedName ? s.title === closedName : false,
        rating: 4.2 + ((i * 7) % 9) / 10,
        checkedAt: hoursAgoIso(2 + (i % 4)),
        simulated: true,
      }));
    },
  };
}