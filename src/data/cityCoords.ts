/**
 * City centre coordinates, for drawing a trip on a globe.
 *
 * Nothing else in the dataset is geographic: place entries carry an `area`
 * string and no coordinates at all, and `airports.ts` is city to IATA code.
 * This table exists only to place a city dot and draw the arc between two of
 * them, so city-centre precision is the right precision. It is deliberately
 * NOT per-place: putting a pin on an individual restaurant would need lat/lng
 * for every entry, which is a geocoding project and walks back into the
 * caching rules that owning the data was meant to avoid.
 *
 * Keys are lowercased city names exactly as the brief writes them, matching
 * the convention in `places/registry.ts` and `airports.ts`.
 */

export type LatLng = { lat: number; lng: number };

export const CITY_COORDS: Record<string, LatLng> = {
  // North America
  "atlanta": { lat: 33.75, lng: -84.39 },
  "austin": { lat: 30.27, lng: -97.74 },
  "boston": { lat: 42.36, lng: -71.06 },
  "charlotte": { lat: 35.23, lng: -80.84 },
  "chicago": { lat: 41.88, lng: -87.63 },
  "dallas": { lat: 32.78, lng: -96.8 },
  "denver": { lat: 39.74, lng: -104.99 },
  "detroit": { lat: 42.33, lng: -83.05 },
  "honolulu": { lat: 21.31, lng: -157.86 },
  "houston": { lat: 29.76, lng: -95.37 },
  "kansas city": { lat: 39.1, lng: -94.58 },
  "las vegas": { lat: 36.17, lng: -115.14 },
  "los angeles": { lat: 34.05, lng: -118.24 },
  "miami": { lat: 25.76, lng: -80.19 },
  "minneapolis": { lat: 44.98, lng: -93.27 },
  "nashville": { lat: 36.16, lng: -86.78 },
  "new orleans": { lat: 29.95, lng: -90.07 },
  "new york": { lat: 40.71, lng: -74.01 },
  "orlando": { lat: 28.54, lng: -81.38 },
  "philadelphia": { lat: 39.95, lng: -75.17 },
  "phoenix": { lat: 33.45, lng: -112.07 },
  "portland": { lat: 45.52, lng: -122.68 },
  "salt lake city": { lat: 40.76, lng: -111.89 },
  "san antonio": { lat: 29.42, lng: -98.49 },
  "san diego": { lat: 32.72, lng: -117.16 },
  "san francisco": { lat: 37.77, lng: -122.42 },
  "seattle": { lat: 47.61, lng: -122.33 },
  "st. louis": { lat: 38.63, lng: -90.2 },
  "tampa": { lat: 27.95, lng: -82.46 },
  "washington": { lat: 38.91, lng: -77.04 },
  "washington, d.c.": { lat: 38.91, lng: -77.04 },
  // Canada
  "calgary": { lat: 51.05, lng: -114.07 },
  "montreal": { lat: 45.5, lng: -73.57 },
  "ottawa": { lat: 45.42, lng: -75.7 },
  "toronto": { lat: 43.65, lng: -79.38 },
  "vancouver": { lat: 49.28, lng: -123.12 },
  // Latin America
  "bogota": { lat: 4.71, lng: -74.07 },
  "cancun": { lat: 21.16, lng: -86.85 },
  "guadalajara": { lat: 20.67, lng: -103.35 },
  "merida": { lat: 20.97, lng: -89.62 },
  "mexico city": { lat: 19.43, lng: -99.13 },
  "monterrey": { lat: 25.69, lng: -100.32 },
  "oaxaca": { lat: 17.07, lng: -96.72 },
  "panama city": { lat: 8.98, lng: -79.52 },
  // Europe
  "barcelona": { lat: 41.39, lng: 2.17 },
  "lisbon": { lat: 38.72, lng: -9.14 },
  "london": { lat: 51.51, lng: -0.13 },
  "paris": { lat: 48.86, lng: 2.35 },
  "rome": { lat: 41.9, lng: 12.5 },
  // Asia
  "bali": { lat: -8.65, lng: 115.22 },
  "bangkok": { lat: 13.76, lng: 100.5 },
  "beijing": { lat: 39.9, lng: 116.41 },
  "busan": { lat: 35.18, lng: 129.08 },
  "da nang": { lat: 16.05, lng: 108.2 },
  "hanoi": { lat: 21.03, lng: 105.85 },
  "ho chi minh city": { lat: 10.82, lng: 106.63 },
  "kyoto": { lat: 35.01, lng: 135.77 },
  "osaka": { lat: 34.69, lng: 135.5 },
  "seoul": { lat: 37.57, lng: 126.98 },
  "shanghai": { lat: 31.23, lng: 121.47 },
  "tokyo": { lat: 35.68, lng: 139.69 },
};

/** Coordinates for a city as the brief spells it, or null when we do not know. */
export function cityCoords(city: string): LatLng | null {
  const key = String(city ?? "").trim().toLowerCase();
  return CITY_COORDS[key] ?? null;
}

export function hasCityCoords(city: string): boolean {
  return cityCoords(city) !== null;
}
