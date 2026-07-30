import type { CardOption } from "../types";

type Region = "NA" | "LATAM" | "EUR" | "ASIA" | "OCEANIA" | "AFRICA" | "ME";

const CITY_REGION: Record<string, Region> = {};
const CITY_NAMES: string[] = [];
function reg(cities: string[], region: Region) {
  for (const c of cities) {
    CITY_REGION[c.toLowerCase()] = region;
    if (!CITY_NAMES.includes(c)) CITY_NAMES.push(c);
  }
}
// Roughly the 200 largest metropolitan areas worldwide, plus the smaller
// cities the kit already carried notes for.
reg(["New York","Boston","Miami","Seattle","San Francisco","Portland","Toronto","Vancouver","Montreal","Austin","Denver","Nashville","San Diego","Honolulu","Los Angeles","Chicago","Minneapolis","Washington","Philadelphia","Atlanta","Houston","Dallas","Phoenix","San Antonio","San Jose","Jacksonville","Charlotte","Columbus","Indianapolis","Fort Worth","Detroit","Las Vegas","Memphis","Baltimore","Milwaukee","Sacramento","Kansas City","Tucson","Raleigh","Omaha","Miami Beach","Orlando","Tampa","New Orleans","Pittsburgh","Cleveland","Cincinnati","St. Louis","Salt Lake City","Calgary","Edmonton","Ottawa","Winnipeg","Quebec City","Halifax"],"NA");
reg(["Buenos Aires","Rio de Janeiro","Rio","Sao Paulo","Lima","Bogota","Santiago","Quito","Havana","San Jose","Cartagena","Panama City","Medellin","Guadalajara","Oaxaca","Merida","Mexico City","Monterrey","Puebla","Tijuana","Leon","Cancun","Brasilia","Salvador","Fortaleza","Belo Horizonte","Manaus","Curitiba","Recife","Porto Alegre","Belem","Goiania","Campinas","Cali","Barranquilla","Cordoba","Rosario","Mendoza","Montevideo","Asuncion","La Paz","Santa Cruz","Caracas","Maracaibo","Guayaquil","Arequipa","Santo Domingo","San Juan","Kingston","Guatemala City","San Salvador","Tegucigalpa","Managua"],"LATAM");
reg(["London","Paris","Rome","Madrid","Berlin","Amsterdam","Barcelona","Prague","Vienna","Athens","Dublin","Copenhagen","Stockholm","Reykjavik","Munich","Milan","Florence","Nice","Zurich","Budapest","Krakow","Oslo","Helsinki","Edinburgh","Porto","Lisbon","Seville","Bruges","Brussels","Ljubljana","Tallinn","Moscow","Saint Petersburg","Kyiv","Bucharest","Warsaw","Hamburg","Frankfurt","Cologne","Stuttgart","Dusseldorf","Naples","Turin","Palermo","Venice","Bologna","Valencia","Zaragoza","Malaga","Bilbao","Marseille","Lyon","Toulouse","Bordeaux","Rotterdam","The Hague","Antwerp","Geneva","Basel","Salzburg","Manchester","Birmingham","Glasgow","Leeds","Liverpool","Bristol","Belfast","Cardiff","Gothenburg","Bergen","Aarhus","Riga","Vilnius","Minsk","Sofia","Belgrade","Zagreb","Sarajevo","Skopje","Tirana","Bratislava","Brno","Gdansk","Wroclaw","Poznan","Thessaloniki","Malta","Luxembourg","Nicosia","Kazan","Novosibirsk","Yekaterinburg"],"EUR");
reg(["Tokyo","Seoul","Bangkok","Singapore","Hong Kong","Shanghai","Beijing","Osaka","Kyoto","Taipei","Manila","Hanoi","Ho Chi Minh City","Kuala Lumpur","Jakarta","Delhi","Mumbai","Bengaluru","Bali","Chiang Mai","Kathmandu","Guangzhou","Shenzhen","Chengdu","Chongqing","Tianjin","Wuhan","Xian","Hangzhou","Nanjing","Shenyang","Qingdao","Suzhou","Harbin","Dalian","Kunming","Macau","Kaohsiung","Yokohama","Nagoya","Sapporo","Fukuoka","Kobe","Busan","Incheon","Daegu","Pyongyang","Ulaanbaatar","Kolkata","Chennai","Hyderabad","Ahmedabad","Pune","Surat","Jaipur","Lucknow","Kanpur","Goa","Kochi","Karachi","Lahore","Islamabad","Faisalabad","Dhaka","Chittagong","Colombo","Male","Yangon","Phnom Penh","Vientiane","Da Nang","Hue","Surabaya","Bandung","Medan","Cebu","Davao","Phuket","Osh","Tashkent","Almaty","Astana","Bishkek","Baku","Tbilisi","Yerevan","Kabul"],"ASIA");
reg(["Sydney","Melbourne","Auckland","Wellington","Brisbane","Perth","Queenstown","Adelaide","Canberra","Gold Coast","Hobart","Christchurch","Suva","Port Moresby","Noumea","Papeete"],"OCEANIA");
reg(["Cape Town","Marrakech","Cairo","Nairobi","Casablanca","Johannesburg","Fez","Lagos","Kinshasa","Luanda","Khartoum","Alexandria","Abidjan","Kano","Ibadan","Addis Ababa","Dar es Salaam","Accra","Dakar","Algiers","Tunis","Rabat","Tangier","Durban","Pretoria","Kampala","Lusaka","Harare","Maputo","Windhoek","Gaborone","Antananarivo","Port Louis","Tripoli","Bamako","Ouagadougou","Conakry","Kigali","Mogadishu","Zanzibar"],"AFRICA");
reg(["Dubai","Istanbul","Tel Aviv","Doha","Amman","Beirut","Abu Dhabi","Riyadh","Jeddah","Mecca","Medina","Dammam","Kuwait City","Manama","Muscat","Sharjah","Baghdad","Basra","Tehran","Mashhad","Isfahan","Shiraz","Tabriz","Ankara","Izmir","Antalya","Bursa","Jerusalem","Sanaa","Damascus","Aleppo"],"ME");

function regionOf(city: string): Region {
  return CITY_REGION[city.toLowerCase()] ?? "EUR";
}

// Suggestion list for the destination and origin type-aheads.
export const CITY_SUGGESTIONS: string[] = [...CITY_NAMES].sort((a, b) => a.localeCompare(b));

export function suggestCities(query: string, limit = 8): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return CITY_SUGGESTIONS.slice(0, limit);
  const starts = CITY_SUGGESTIONS.filter((c) => c.toLowerCase().startsWith(q));
  const contains = CITY_SUGGESTIONS.filter(
    (c) => !c.toLowerCase().startsWith(q) && c.toLowerCase().includes(q),
  );
  return [...starts, ...contains].slice(0, limit);
}

type Band = [number, number, number];
function bandFor(dest: string): Band {
  const r = regionOf(dest);
  switch (r) {
    case "NA":       return [240, 280, 380];
    case "LATAM":    return [420, 500, 640];
    case "EUR":
    case "ME":
    case "AFRICA":   return [780, 880, 1180];
    case "ASIA":
    case "OCEANIA":  return [980, 1080, 1380];
    default:         return [520, 620, 820];
  }
}

function bandLabel(dest: string): string {
  const r = regionOf(dest);
  if (r === "NA" || r === "LATAM") return "~5 to 7 hours travel day";
  if (r === "EUR" || r === "ME" || r === "AFRICA") return "~10 to 13 hours travel day";
  return "~14 to 18 hours travel day";
}

const EXAMPLE = "EXAMPLE FIGURE, NOT CHECKED FOR YOUR DATES";

export type GenericTravel = {
  offsets: Record<string, number>;
  flights: CardOption[];
  stay: CardOption[];
  days: CardOption[];
  __generic: true;
};

export function buildGenericTravel(dest: string): GenericTravel {
  const band = bandFor(dest);
  const disclaim = "I do not have my own notes on this city yet, so this is a sensible shape rather than my usual list. Figures on this card are examples, not checked for your dates.";

  const flights: CardOption[] = [
    { a: 20, b: 30, tag: "BEST VALUE", tags: [], title: "{OG} to " + dest + ", best-value one-stop", base: band[0],
      data: [["$" + band[0].toLocaleString() + " EST.", "round trip"], [EXAMPLE, "not live"], [bandLabel(dest), "typical"]],
      say: "Cheapest common shape on this route. " + disclaim },
    { a: 40, b: 60, tag: "NONSTOP IF ANY", tags: [], title: "{OG} to " + dest + ", nonstop if the route has one", base: band[1],
      data: [["$" + band[1].toLocaleString() + " EST.", "round trip"], [EXAMPLE, "not live"], ["FASTEST TYPICAL", "shape"]],
      say: "The nonstop shape when it exists on this route, otherwise a one-stop rebuilt as tight as the network allows. " + disclaim },
    { a: 75, b: 55, tag: "COMFORT+", tags: [], title: "{OG} to " + dest + ", comfort seat", base: band[2],
      data: [["$" + band[2].toLocaleString() + " EST.", "round trip"], [EXAMPLE, "not live"], ["FRONT CABIN", "seat"]],
      say: "Same flight, front cabin. Worth it only on longer hauls. " + disclaim },
  ];

  const stay: CardOption[] = [
    { a: 25, b: 70, tag: "IN THE MIX", tags: [], title: "A walkable central room", night: 95,
      data: [["$95 EST.", "per night"], ["CENTRAL AREA", "district"], [EXAMPLE, "not live"]],
      say: "Aim for a walkable central neighbourhood. Anything more specific needs a local read. " + disclaim },
    { a: 30, b: 30, tag: "QUIETER", tags: [], title: "A quieter street one stop out", night: 78,
      data: [["$78 EST.", "per night"], ["NEAR THE CENTRE", "district"], [EXAMPLE, "not live"]],
      say: "Cheaper, still on foot from the main things. Same caveat: example figure, not a live pick." },
    { a: 75, b: 60, tag: "BOUTIQUE", tags: [], title: "A boutique inn on a residential block", night: 155,
      data: [["$155 EST.", "per night"], ["QUIETER STREET", "district"], [EXAMPLE, "not live"]],
      say: "The nice version once you know the neighbourhoods. Example figure only." },
  ];

  const days: CardOption[] = [
    { a: 30, b: 30, tag: "SENSIBLE", tags: [], title: "A sensible shape for the stay",
      days8: [
        "Arrive, first walk near your base, easy dinner",
        "Old town wander and one anchor sight, long lunch",
        "Museum morning, park afternoon",
        "A day trip if the trains cooperate",
        "Market lunch, long afternoon walk",
        "Repeat the best neighbourhood from earlier in the week",
        "One slow last day",
        "Airport, home",
      ],
      say: disclaim, cost: 380,
      data: [["8 DAYS", "planned"], [EXAMPLE, "not live"], ["2/DAY", "anchors"]] },
    { a: 25, b: 20, tag: "SLOWER", tags: [], title: "The slower version",
      days8: [
        "Arrive, coffee near your base, early night",
        "One anchor sight, long lunch, sit somewhere with a book",
        "Cafe morning, a park in the afternoon",
        "A neighbourhood you walked past that looked good",
        "One museum, one long meal",
        "A market and a hill or a river walk",
        "Rest day. Truly.",
        "Airport, home",
      ],
      say: "Half the anchors of the sensible shape, more sitting still. " + disclaim, cost: 320,
      data: [["8 DAYS", "planned"], [EXAMPLE, "not live"], ["1/DAY", "anchor"]] },
    { a: 75, b: 60, tag: "MORE ACTIVE", tags: [], title: "The more active version",
      days8: [
        "Arrive, walk somewhere hilly before dinner",
        "Two anchor sights, one long walk between",
        "Day trip to whatever is a short train away",
        "A morning market, an afternoon museum",
        "Neighbourhood day: one on foot end to end",
        "Another day trip, a shorter one",
        "One last hill or river walk",
        "Airport, home",
      ],
      say: "Denser without being frantic. " + disclaim, cost: 460,
      data: [["8 DAYS", "planned"], [EXAMPLE, "not live"], ["3/DAY", "anchors"]] },
  ];

  return { offsets: {}, flights, stay, days, __generic: true };
}
