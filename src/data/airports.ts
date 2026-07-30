/**
 * City to primary IATA code. Used to build fare queries; when a city is
 * not in the table we say so rather than guessing a code, because a wrong
 * airport code returns a confident price for the wrong route.
 */

export const CITY_AIRPORTS: Record<string, string> = {
  // North America
  "minneapolis": "MSP", "chicago": "ORD", "new york": "JFK", "los angeles": "LAX",
  "san francisco": "SFO", "seattle": "SEA", "boston": "BOS", "miami": "MIA",
  "atlanta": "ATL", "dallas": "DFW", "denver": "DEN", "houston": "IAH",
  "washington": "IAD", "philadelphia": "PHL", "phoenix": "PHX", "portland": "PDX",
  "san diego": "SAN", "austin": "AUS", "nashville": "BNA", "las vegas": "LAS",
  "detroit": "DTW", "orlando": "MCO", "tampa": "TPA", "charlotte": "CLT",
  "salt lake city": "SLC", "kansas city": "MCI", "st. louis": "STL", "new orleans": "MSY",
  "honolulu": "HNL", "toronto": "YYZ", "vancouver": "YVR", "montreal": "YUL",
  "calgary": "YYC", "ottawa": "YOW",
  // Latin America
  "mexico city": "MEX", "cancun": "CUN", "guadalajara": "GDL", "monterrey": "MTY",
  "oaxaca": "OAX", "merida": "MID", "panama city": "PTY", "bogota": "BOG",
  "medellin": "MDE", "lima": "LIM", "santiago": "SCL", "buenos aires": "EZE",
  "sao paulo": "GRU", "rio de janeiro": "GIG", "rio": "GIG", "quito": "UIO",
  "san jose": "SJO", "havana": "HAV", "cartagena": "CTG", "montevideo": "MVD",
  "guatemala city": "GUA", "san juan": "SJU",
  // Europe
  "london": "LHR", "paris": "CDG", "rome": "FCO", "madrid": "MAD", "barcelona": "BCN",
  "berlin": "BER", "munich": "MUC", "amsterdam": "AMS", "lisbon": "LIS", "porto": "OPO",
  "dublin": "DUB", "copenhagen": "CPH", "stockholm": "ARN", "oslo": "OSL",
  "helsinki": "HEL", "reykjavik": "KEF", "vienna": "VIE", "prague": "PRG",
  "budapest": "BUD", "warsaw": "WAW", "krakow": "KRK", "athens": "ATH",
  "milan": "MXP", "venice": "VCE", "florence": "FLR", "naples": "NAP",
  "zurich": "ZRH", "geneva": "GVA", "brussels": "BRU", "edinburgh": "EDI",
  "manchester": "MAN", "seville": "SVQ", "valencia": "VLC", "malaga": "AGP",
  "nice": "NCE", "lyon": "LYS", "marseille": "MRS", "hamburg": "HAM",
  "frankfurt": "FRA", "dusseldorf": "DUS", "bucharest": "OTP", "sofia": "SOF",
  "belgrade": "BEG", "zagreb": "ZAG", "tallinn": "TLL", "riga": "RIX", "vilnius": "VNO",
  // Asia
  "tokyo": "HND", "osaka": "KIX", "kyoto": "KIX", "sapporo": "CTS", "fukuoka": "FUK",
  "seoul": "ICN", "busan": "PUS", "beijing": "PEK", "shanghai": "PVG",
  "hong kong": "HKG", "taipei": "TPE", "singapore": "SIN", "bangkok": "BKK",
  "chiang mai": "CNX", "phuket": "HKT", "hanoi": "HAN", "ho chi minh city": "SGN",
  "da nang": "DAD", "kuala lumpur": "KUL", "jakarta": "CGK", "bali": "DPS",
  "manila": "MNL", "cebu": "CEB", "delhi": "DEL", "mumbai": "BOM",
  "bengaluru": "BLR", "chennai": "MAA", "kolkata": "CCU", "goa": "GOI",
  "kathmandu": "KTM", "colombo": "CMB", "male": "MLE", "dhaka": "DAC",
  "phnom penh": "PNH", "vientiane": "VTE", "yangon": "RGN", "ulaanbaatar": "UBN",
  "almaty": "ALA", "tashkent": "TAS", "tbilisi": "TBS", "baku": "GYD", "yerevan": "EVN",
  // Oceania
  "sydney": "SYD", "melbourne": "MEL", "brisbane": "BNE", "perth": "PER",
  "adelaide": "ADL", "auckland": "AKL", "wellington": "WLG", "christchurch": "CHC",
  "queenstown": "ZQN", "nadi": "NAN",
  // Middle East and Africa
  "dubai": "DXB", "abu dhabi": "AUH", "doha": "DOH", "istanbul": "IST",
  "tel aviv": "TLV", "amman": "AMM", "beirut": "BEY", "riyadh": "RUH",
  "jeddah": "JED", "kuwait city": "KWI", "muscat": "MCT", "cairo": "CAI",
  "marrakech": "RAK", "casablanca": "CMN", "fez": "FEZ", "tangier": "TNG",
  "cape town": "CPT", "johannesburg": "JNB", "durban": "DUR", "nairobi": "NBO",
  "addis ababa": "ADD", "dar es salaam": "DAR", "zanzibar": "ZNZ", "accra": "ACC",
  "lagos": "LOS", "dakar": "DSS", "algiers": "ALG", "tunis": "TUN",
};

export type AirportRef = {
  /** IATA code when we know it, otherwise the city name uppercased. */
  code: string;
  /** True when the code came from the table rather than a fallback. */
  exact: boolean;
  city: string;
};

export function airportFor(city: string): AirportRef {
  const key = String(city ?? "").trim().toLowerCase();
  const code = CITY_AIRPORTS[key];
  if (code) return { code, exact: true, city: String(city).trim() };
  return { code: String(city ?? "").trim().toUpperCase(), exact: false, city: String(city ?? "").trim() };
}
