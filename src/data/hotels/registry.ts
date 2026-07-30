/**
 * Lean per-city hotel picks. A handful of currently-real, spot-checked
 * hotels per city spanning budget/mid/luxury — not an exhaustively
 * researched corpus like src/data/places. Kept intentionally light.
 */
export type Hotel = {
  name: string;
  area: string;
  priceBand: "budget" | "mid" | "luxury";
  why: string;
  bookAhead: boolean;
};

export type CityHotels = {
  city: string;
  checkedOn: string;
  hotels: Hotel[];
};

const LOADERS: Record<string, () => Promise<{ default: CityHotels }>> = {
  "atlanta": () => import("./atlanta.json") as unknown as Promise<{ default: CityHotels }>,
  "austin": () => import("./austin.json") as unknown as Promise<{ default: CityHotels }>,
  "bali": () => import("./bali.json") as unknown as Promise<{ default: CityHotels }>,
  "bangkok": () => import("./bangkok.json") as unknown as Promise<{ default: CityHotels }>,
  "barcelona": () => import("./barcelona.json") as unknown as Promise<{ default: CityHotels }>,
  "beijing": () => import("./beijing.json") as unknown as Promise<{ default: CityHotels }>,
  "boston": () => import("./boston.json") as unknown as Promise<{ default: CityHotels }>,
  "busan": () => import("./busan.json") as unknown as Promise<{ default: CityHotels }>,
  "chicago": () => import("./chicago.json") as unknown as Promise<{ default: CityHotels }>,
  "da nang": () => import("./da-nang.json") as unknown as Promise<{ default: CityHotels }>,
  "dallas": () => import("./dallas.json") as unknown as Promise<{ default: CityHotels }>,
  "denver": () => import("./denver.json") as unknown as Promise<{ default: CityHotels }>,
  "hanoi": () => import("./hanoi.json") as unknown as Promise<{ default: CityHotels }>,
  "ho chi minh city": () => import("./ho-chi-minh-city.json") as unknown as Promise<{ default: CityHotels }>,
  "honolulu": () => import("./honolulu.json") as unknown as Promise<{ default: CityHotels }>,
  "houston": () => import("./houston.json") as unknown as Promise<{ default: CityHotels }>,
  "kansas city": () => import("./kansas-city.json") as unknown as Promise<{ default: CityHotels }>,
  "kyoto": () => import("./kyoto.json") as unknown as Promise<{ default: CityHotels }>,
  "las vegas": () => import("./las-vegas.json") as unknown as Promise<{ default: CityHotels }>,
  "lisbon": () => import("./lisbon.json") as unknown as Promise<{ default: CityHotels }>,
  "london": () => import("./london.json") as unknown as Promise<{ default: CityHotels }>,
  "los angeles": () => import("./los-angeles.json") as unknown as Promise<{ default: CityHotels }>,
  "mexico city": () => import("./mexico-city.json") as unknown as Promise<{ default: CityHotels }>,
  "miami": () => import("./miami.json") as unknown as Promise<{ default: CityHotels }>,
  "minneapolis": () => import("./minneapolis.json") as unknown as Promise<{ default: CityHotels }>,
  "nashville": () => import("./nashville.json") as unknown as Promise<{ default: CityHotels }>,
  "new orleans": () => import("./new-orleans.json") as unknown as Promise<{ default: CityHotels }>,
  "new york": () => import("./new-york.json") as unknown as Promise<{ default: CityHotels }>,
  "osaka": () => import("./osaka.json") as unknown as Promise<{ default: CityHotels }>,
  "paris": () => import("./paris.json") as unknown as Promise<{ default: CityHotels }>,
  "phoenix": () => import("./phoenix.json") as unknown as Promise<{ default: CityHotels }>,
  "portland": () => import("./portland.json") as unknown as Promise<{ default: CityHotels }>,
  "rome": () => import("./rome.json") as unknown as Promise<{ default: CityHotels }>,
  "san antonio": () => import("./san-antonio.json") as unknown as Promise<{ default: CityHotels }>,
  "san diego": () => import("./san-diego.json") as unknown as Promise<{ default: CityHotels }>,
  "san francisco": () => import("./san-francisco.json") as unknown as Promise<{ default: CityHotels }>,
  "seattle": () => import("./seattle.json") as unknown as Promise<{ default: CityHotels }>,
  "seoul": () => import("./seoul.json") as unknown as Promise<{ default: CityHotels }>,
  "shanghai": () => import("./shanghai.json") as unknown as Promise<{ default: CityHotels }>,
  "tokyo": () => import("./tokyo.json") as unknown as Promise<{ default: CityHotels }>,
  "washington, d.c.": () => import("./washington-dc.json") as unknown as Promise<{ default: CityHotels }>,
};

export function hasCityHotels(city: string): boolean {
  return Object.prototype.hasOwnProperty.call(LOADERS, String(city ?? "").trim().toLowerCase());
}

export async function loadCityHotels(city: string): Promise<CityHotels | null> {
  const loader = LOADERS[city.toLowerCase()];
  if (!loader) return null;
  return (await loader()).default;
}
