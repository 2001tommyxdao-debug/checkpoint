#!/usr/bin/env node
/**
 * Explode the city places dataset into a browsable knowledge base.
 *
 * The JSON files in src/data/places/ are one blob per city, which suits the
 * app and suits nothing else. This writes docs/places-kb/, one folder per
 * city, one markdown file per entry, so a human can read, diff and edit a
 * single restaurant without scrolling through a sixty-entry array.
 *
 * The JSON remains the source of truth. This output is DERIVED: regenerate
 * it rather than hand-editing it, or your edits die on the next run.
 *
 *   node scripts/build-places-kb.mjs [--clean]
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLACES_DIR = join(ROOT, "src/data/places");
const HOTELS_DIR = join(ROOT, "src/data/hotels");
const KB_DIR = join(ROOT, "docs/places-kb");
const clean = process.argv.includes("--clean");

/** Filename-safe slug. Strips accents so Café becomes cafe, not caf. */
const slugify = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "entry";

const yamlList = (arr) =>
  !arr?.length ? "[]" : `[${arr.map((v) => (/[:,\[\]]/.test(v) ? `"${v}"` : v)).join(", ")}]`;

const yamlStr = (s) => (/[:#\[\]{}|>*&!%@`"']/.test(s) ? JSON.stringify(s) : s);

/**
 * Cities we have not built yet. Research that survived the aborted run of
 * 2026-07-28, so every city gets a folder and nothing has to be rediscovered.
 * Everything here is FIRST PASS ONLY: no adversarial verification ran on any
 * of it, so none of it is shippable as-is.
 */
const PENDING = {
  hanoi: {
    city: "Hanoi", country: "Vietnam", searches: "16 plus two completed lens sub-agents",
    state: "43 candidates across four of five lenses. Furthest along of any pending city.",
    lenses: {
      "Food (16, a dedicated search behind each, strongest lens of the run)": [
        "Pho Gia Truyen, 49 Bat Dan, split service hours only",
        "Pho Thin Lo Duc", "Bun Cha Dac Kim", "Bun Cha Huong Lien",
        "Cha Ca Thang Long, Michelin lists 6B Duong Thanh",
        "Cha Ca La Vong, 14 Cha Ca, preparation inscribed on Vietnam's national intangible heritage list in 2025",
        "Mien Luon Dong Thinh", "Banh Cuon Ba Hanh", "Xoi Yen",
        "Cafe Giang, 1946, egg coffee's origin", "Cafe Dinh", "Banh Mi 25",
        "Kem Trang Tien, 1958", "Dong Xuan Market and its food alley",
        "Quang Ba flower market", "Gia, 61 Van Mieu, one star, the splurge",
      ],
      "Nature (10)": [
        "Long Bien Bridge and the Bai Giua sandbank", "Bach Thao botanical garden",
        "Ninh Binh", "Duong Lam ancient village", "Ba Vi National Park",
        "Perfume Pagoda", "Quang Ba flower market", "West Lake and Truc Bach",
        "Thong Nhat Park, fencing removed Dec 2025, now free",
        "Cuc Phuong, FAILS the two-hour day-trip rule at 2.5 to 3 hours",
      ],
      "Culture (6)": [
        "Vietnam Military History Museum, new Nam Tu Liem site",
        "Museum of Ethnology", "Fine Arts Museum",
        "Imperial Citadel of Thang Long", "Hoa Lo Prison", "National Museum of History",
      ],
      "Nightlife (11)": [
        "Ta Hien bia hoi corner", "Hoan Kiem weekend walking streets",
        "Xuan Dieu and To Ngoc Van", "Binh Minh Jazz Club", "Hanoi Rock City",
        "Swing Lounge", "Hanoi Social Club", "Standing Bar", "Ne Cocktail Bar",
        "Polite and Co", "Tadioto",
      ],
    },
    missing: ["Experiences, zero searches", "No bakery in the food set, Maison Marou is the candidate to re-verify"],
    traps: [
      "Pho Thin: two unrelated Hanoi brands, Lo Duc vs Bo Ho, plus overseas licensees. Insist on Lo Duc.",
      "Cha Ca La Vong: a same-name operation trades at 7-9 Ho Xuan Huong.",
      "Bun Cha Dac Kim: two overlapping listings at 1 Hang Manh, a family split.",
      "Cha Ca Thang Long: three branches on Duong Thanh, cited as both 6B and 21-29.",
      "Cafe Giang and Cafe Dinh: one family, two businesses.",
      "Kem Trang Tien: corporately owned now, widely imitated beyond No. 35.",
      "Gia has moved. Any pre-2024 address (Ngo Bao Khanh) is wrong.",
      "Banh Mi 25: active closure rumours that one source explicitly denies. Live check needed.",
      "DEAD: Hanoi Opera House closed since 31 Jan 2026, two-year renovation. On most Hanoi lists.",
      "DEAD: Savage closed 31 Dec 2025, forced out by development.",
      "MOVED: Vietnam Military History Museum. Old Dien Bien Phu site closed Sep 2024.",
      "Tadioto is the weakest hold, founder died Nov 2023.",
      "Vietnam restructured Hanoi's administration in 2025, so ward names now appear where districts used to. Use what a map search resolves.",
    ],
    steer: "Street stalls are the fragile end. The ones with real lineage are worth naming, but prefer the street or the market when the stall is one person.",
  },
  shanghai: {
    city: "Shanghai", country: "China", searches: "14 plus two completed lens sub-agents",
    state: "42 candidates across three of five lenses.",
    lenses: {
      "Culture (15, confirmed by real search, single-source)": [
        "Shanghai Museum, People's Square", "Shanghai Museum East, Pudong",
        "Power Station of Art", "Rockbund Art Museum", "Shanghai Natural History Museum",
        "Longhua Temple and Pagoda", "Saint Ignatius Cathedral, Xujiahui",
        "Shanghai Science and Technology Museum", "Shanghai Astronomy Museum, Lingang",
        "M50 Creative Park", "Shanghai Jewish Refugees Museum",
        "Shanghai Propaganda Poster Art Centre, relocated to Yan'an West Road, Changning",
        "Wukang Road and Wukang Mansion", "Shikumen Open House Museum",
        "Long Museum West Bund",
      ],
      "Nightlife (11, FETCH-ONLY, sourced against dated SmartShanghai guides)": [
        "Peace Hotel Jazz Bar", "JZ Club, moved to Hengshan 8 in Dec 2024",
        "House of Blues and Jazz, 1995", "Yuyintown Cube at C-PARK", "MAO Livehouse",
        "Time Passage, 1994", "C's Bar, 2000", "Specters, fragile",
        "C-PARK Haisu as a neighbourhood entry", "Wuyuan Lu and Anfu Lu strip",
        "Fumin Lu and Changle Lu corner",
      ],
      "Food (16, FETCH-ONLY)": [
        "Da Hu Chun", "Nanxiang Mantou Dian", "Jia Jia Tang Bao", "Fuchun Xiao Long Bao",
        "Wan Shou Zhai", "Xiao Yang Zhou scallion pancakes", "Lai Lai Xiao Long",
        "Wuzhong Market", "Fu Zhong Market", "Huxi Mosque Friday market",
        "Huxinting Teahouse, reopened July 2025 after a two-year restoration",
        "Yunnan Road time-honored cluster", "Deda", "Shao Wan Sheng", "Wang Bao He",
        "Taian Table",
      ],
    },
    missing: ["Nature, a twelve-candidate list exists but is unverified", "Experiences, never ran"],
    traps: [
      "DEAD: Tangjiawan wet market, built 1903, closed Feb 2017 and demolished. Still in listicles.",
      "DEAD: Shelter, Cotton Club, Bar Rouge, ALL Club. Yongkang Lu was sealed with cement by the district in 2016.",
      "GUTTED: Shouning Lu crayfish street, licensing crackdown, lanes demolished.",
      "REOPENED: Science and Technology Museum closed 2023, reopened January 2026 after a full overhaul.",
      "MOVED: Yunnan Road food street relocated Feb 2026 across South Shanxi, Middle Fujian and Middle Jiangxi Roads. Do not send anyone to the old strip.",
      "MOVED: Jia Jia Tang Bao went from 90 to 127 Huanghe Road, and a copycat now occupies the old unit.",
      "AMBIGUOUS: Shanghai Museum People's Square lost most thematic galleries to the East branch. Name the branch.",
      "UNCONFIRMED: Dongtai Road Antiques Market, could not confirm it survived demolition. Drop unless cleared.",
      "EXCLUDED: Yang's Fry Dumpling is past two hundred branches. Fails the no-chains test.",
      "Found158 shows strong decline signals. JZ Club moved out of it.",
      "Century Park went free and round-the-clock in 2024, so fee-quoting listings are stale.",
    ],
    steer: "Turns over faster than almost any city here and English listicles are years stale. Lean on the Concession streets, the Bund, Yuyuan, West Bund, Qibao and Zhujiajiao.",
  },
  busan: {
    city: "Busan", country: "South Korea", searches: "20",
    state: "Food lens complete, 21 candidates. Four lenses outstanding.",
    lenses: {
      "Food (21, confirmed by real search)": [
        "Jagalchi Market", "Gukje Market", "Bupyeong Kkangtong Market",
        "Haeundae Traditional Market", "Gijang Market", "Gaegeum Milmyeon",
        "Choryang Milmyeon", "Dongnae Halmae Pajeon", "Haeundae Amso Galbijip",
        "Geumsu Bokguk", "Samjin Eomuk, Yeongdo, has its own history museum",
        "Millak Raw Fish Town", "Momos Coffee", "Jeonpo Cafe Street",
        "BIFF Square ssiat hotteok", "Busan Chinatown and Texas Street",
        "Seomyeon dwaeji gukbap alley", "Songjeong 3 Dae Gukbap",
        "Ssangdungi Dwaeji Gukbap, main branch is Daeyeon-dong Nam-gu NOT Seomyeon",
        "B and C Bakery",
      ],
    },
    missing: ["Nature and Culture roughly two-thirds sketched but unsearched", "Nightlife barely started", "Experiences not started"],
    traps: ["Korean romanisation varies. Confirm the name a visitor will actually see on a sign."],
    steer: "Coast city, so the water lens should be strong. Igidae and Galmet-gil coastal trails, Taejongdae. Day trips: Gyeongju, Tongyeong, Geoje.",
  },
  "da-nang": {
    city: "Da Nang", country: "Vietnam", searches: "21",
    state: "Food lens complete, 18 candidates. Four lenses outstanding.",
    lenses: {
      "Food (18, confirmed by real search)": [
        "Banh Xeo Ba Duong", "Bun Cha Ca 109", "Be Man", "Madame Lan",
        "Nen Danang, Michelin Green Star", "Mi Quang Ba Mua", "Quan Tran",
        "Banh Mi Ba Lan", "Cho Con", "Cho Han", "Che Xuan Trang",
        "Tran Ke Xuong bun mam street", "Goi ca Nam O",
        "Banh Mi Phuong, Hoi An", "Com Ga Ba Buoi, Hoi An", "Ba Le Well, Hoi An",
        "Hoi An Central Market food court", "Banh trang kep Di Hoa",
      ],
    },
    missing: ["Nightlife, Nature, Culture, Experiences: zero searches"],
    traps: [
      "Too thin to keep: Com Ga A.Hai, Bun mam Ba Thuyen.",
      "Quang Nam merged into Da Nang City on 1 July 2025. Hoi An and My Son are now administratively inside Da Nang, and districts were replaced by wards. Decide how `area` should read.",
    ],
    steer: "Smallest city in the run and the one where invention is most tempting. If you cannot reach fifty confident entries, ship above the floor of twenty-five and say so in `thin`. Hoi An can carry several entries.",
  },
  "ho-chi-minh-city": {
    city: "Ho Chi Minh City", country: "Vietnam", searches: "about 31 in one lens agent",
    state: "Food lens only, 16 candidates. Four lenses never dispatched.",
    lenses: {
      "Food, strongest, Michelin listings retrieved directly (4)": [
        "Pho Le, 413-415 Nguyen Trai, Cholon, District 5",
        "Com Tam Ba Ghien, 84 Dang Van Ngu, Phu Nhuan",
        "Anan Saigon, 89 Ton That Dam, District 1, one star",
        "Banh Xeo 46A, Tan Dinh",
      ],
      "Food, via named press features (9)": [
        "Cheo Leo Cafe, alley off Nguyen Thien Thuat, District 3",
        "Ha Ton Quyen dumpling street, District 11",
        "Che Ha Ky, Chau Van Liem, District 5", "Banh Mi Hoa Ma, Cao Thang, District 3",
        "Ba Chieu Market, Binh Thanh", "Cho Ba Hoa, Bay Hien, Tan Binh",
        "Vinh Khanh seafood street, District 4", "Binh Tay Market, Cholon",
        "Ho Thi Ky night market",
      ],
      "Food, WEAK, do not ship without a re-check (3)": [
        "Hai Ky Mi Gia, the three-generations claim is review-site copy not press",
        "Com Ga Dong Nguyen, 1945 founding rests on a Tripadvisor description and sources disagree on the address",
        "Ben Thanh Market, verified by fetch rather than search",
      ],
    },
    missing: ["Nightlife, Nature, Culture, Experiences: never dispatched"],
    traps: [
      "Rejected for cause, do not re-add: Oc Dao (no retrieval succeeded), Le Van Sy (could not confirm as a recognised food street), Banh Mi Huynh Hoa (excluded rather than included on recall), several Thao Dien fine-dining rooms as too young.",
      "The 2025 reorganisation is live in sources: District 4 renders as Khanh Hoi Ward, District 6 as Binh Tay Ward. Use the familiar district name a map search still resolves.",
    ],
    steer: "Get out of District One. Cholon in District Five, District Three's alleys, Binh Thanh, Phu Nhuan and Thao Dien all deserve entries.",
  },
  osaka: {
    city: "Osaka", country: "Japan", searches: "15",
    state: "Food lens all but complete, 15 candidates. Four lenses outstanding.",
    lenses: {
      "Food (15, confirmed by real search)": [
        "Kuromon Ichiba Market", "Tenjinbashisuji Shotengai",
        "Kushikatsu Daruma, Shinsekai honten", "Yaekatsu", "Aizuya Honten",
        "Hokkyokusei Shinsaibashi", "Jiyuken Namba", "Marufuku Coffee Sennichimae",
        "Endo Sushi, Central Market", "Negiyaki Yamamoto Honten", "Ikuno Korea Town",
        "Usami-tei Matsubaya, AREA UNRESOLVED", "Harijyu Dotonbori",
        "Fukutaro Honten, founding year contested so strip the claim",
        "Osaka Municipal Central Wholesale Market",
      ],
    },
    missing: ["Nightlife, Nature, Culture, Experiences: unsearched"],
    traps: [
      "Usami-tei Matsubaya: area never pinned down beyond Chuo-ku. Resolve before use.",
      "Fukutaro Honten: sources conflict on the founding year. Strip the claim rather than pick one.",
    ],
    steer: "Push past Dotonbori to Shinsekai, Tenma, Kyobashi, Fukushima, Nakazakicho. Day trips: Nara, Koya-san, Kobe, Himeji.",
  },
  "los-angeles": {
    city: "Los Angeles", country: "United States", searches: "12",
    state: "Food lens substantially done. The closure findings are the real value here.",
    lenses: {
      "Food, confirmed as existing (26)": [
        "Park's BBQ", "Soban", "Han Bat Sul Lung Tang", "Mariscos Jalisco", "Guisados",
        "El Tepeyac", "Chengdu Taste", "Newport Seafood", "Jitlada", "Sapp Coffee Shop",
        "Meals by Genet", "Rahel", "Grand Central Market", "Sonoratown", "Republique",
        "Bay Cities Italian Deli", "Original Farmers Market", "Brent's Deli", "Casa Vega",
        "Gjusta and Gjelina", "Providence", "n/naka", "Alta Adams",
        "Langer's Deli, confirmed open and committed through 2028", "Musso and Frank",
        "Philippe the Original",
      ],
      "Nightlife, barely started (4)": [
        "Tiki-Ti", "Frolic Room", "Baked Potato", "Highland Park Bowl",
      ],
    },
    missing: ["Experiences not started", "Nightlife needs roughly seven more"],
    traps: [
      "DEAD: Cole's French Dip closed March 2026.",
      "DEAD: The Original Pantry Cafe closed 2 March 2025.",
      "DEAD: Hotville Chicken closed Dec 2022, truck only.",
      "DEAD: Post and Beam closed.",
      "CLOSED: La Brea Tar Pits, renovation until 2028.",
      "CLOSED: Eaton Canyon, Sam Merrill and Echo Mountain trails after the Eaton Fire, roughly a two-year rebuild.",
      "NOT VIEWABLE: Space Shuttle Endeavour. New centre opens November 2026.",
      "PARTIAL: Temescal Gateway reopened around July 2026 but the waterfall trail is still closed.",
      "CHANGED: Will Rogers ranch house destroyed, park reopened Nov 2025.",
      "OPEN: Getty Villa survived the fire and reopened June 2025. LACMA's Geffen Galleries opened May 2026.",
    ],
    steer: "`area` matters more here than anywhere, wrong area is an hour in traffic. Check anything in Pacific Palisades or Altadena against the January wildfires before including it.",
  },
  honolulu: {
    city: "Honolulu", country: "United States", searches: "3",
    state: "Four confirmed entries. Effectively unstarted.",
    lenses: {
      "Food and sights (4, all institution grade)": [
        "Helena's Hawaiian Food, Kalihi, North School Street",
        "Leonard's Bakery, Kapahulu Avenue",
        "Liliha Bakery, moved from Liliha Street to Kuakini Street and kept the name",
        "Diamond Head State Monument",
      ],
    },
    missing: ["All five lenses substantially unstarted"],
    traps: [
      "Diamond Head: non-residents need an advance reservation, residents do not. The never-claim-it-is-bookable rule bites here, so describe the two-tier system rather than instruct.",
      "NEEDS CLOSURE CHECK before use: Aloha Stadium Swap Meet, Maunawili Falls, Haiku Stairs (was slated for removal).",
    ],
    steer: "Escape Waikiki. Nature is the strongest lens. Several named hikes have permit or access rules.",
  },
  "san-francisco": {
    city: "San Francisco", country: "United States", searches: "0, fetch only",
    state: "Six fetch-only leads. Effectively unstarted.",
    lenses: {
      "Food, FETCH-ONLY (5)": [
        "Swan Oyster Depot", "Tadich Grill", "House of Prime Rib", "Zuni Cafe", "La Taqueria",
      ],
      "Nightlife, FETCH-ONLY, from a Wikipedia list with founding years and an open/closed column (12)": [
        "Old Ship Saloon", "Elixir", "The Saloon", "Northstar", "Shotwells",
        "Little Shamrock", "Bus Stop", "The Homestead", "Cafe Du Nord", "Comstock",
        "Hotel Utah", "House of Shields",
      ],
    },
    missing: ["Nature, Culture, Experiences: nothing"],
    traps: [
      "DOWNGRADE: Sam Wo closed Jan 2025 on the owner's retirement and reopened Sept 2025 under new management. Not the institution grade it looks like.",
      "DEAD: Double Play closed 2022 after a fire.",
    ],
    steer: "Unusual number of well-known closures in recent years. Verify hard. This is a city where a stale listicle hands you a shuttered building.",
  },
  seattle: {
    city: "Seattle", country: "United States", searches: "0, fetch only",
    state: "Two fetch-only leads. Effectively unstarted.",
    lenses: {
      "Food, FETCH-ONLY (2)": [
        "Maneki, Japantown, 1904, owned by InterIm CDA",
        "Tai Tung, Chinatown-International District, 1935",
      ],
    },
    missing: ["All five lenses substantially unstarted"],
    traps: [],
    steer: "Rainy-day coverage should be genuinely strong, it is the city's defining condition. Live music has real lineage, name the long-running rooms.",
  },
  kyoto: {
    city: "Kyoto", country: "Japan", searches: "0, all refused",
    state: "Candidate lists only, nothing searched.",
    lenses: {
      "Food, UNSEARCHED candidates": ["Nishiki counters", "Demachi Futaba", "Ichiwa", "the old kissaten counters"],
      "Nightlife, UNSEARCHED candidates": ["Pontocho", "Kiyamachi", "Yamatoya", "Metro", "Takutaku", "Urbanguild", "Kamogawa summer yuka terraces"],
      "Nature, UNSEARCHED candidates": ["Kamo delta", "Kurama-to-Kibune", "Daimonji", "Fushimi Inari back loop", "Hozugawa", "day trips: Uji, Nara, Hikone, Amanohashidate"],
      "Culture, UNSEARCHED candidates": ["Daitoku-ji sub-temples", "Tofuku-ji Hojo gardens", "the free great halls at the two Hongan-ji"],
      "Experiences, UNSEARCHED candidates": ["Funaoka Onsen", "Kobo-san", "Tenjin-san", "Nishijin", "Fushimi sake district", "a ryokan night as the non-food splurge"],
    },
    missing: ["Everything. No entry here has a search behind it."],
    traps: [
      "DEAD: Honke Owariya, soba since 1465, closed its restaurant for an extended period from January 2026 and ceased confectionery production, citing pandemic debt and the cost of renovating the aging building. This is the single best argument for the search-behind-every-entry rule: it would have shipped as a flagship institution entry in any memory-written file.",
      "NEEDS CLOSURE CHECK: Kurama Onsen.",
    ],
    steer: "The failure mode is a temple listicle. Temples are institutions and belong, but say which hall, which garden or which hour. Nightlife is genuinely the hard lens here.",
  },
  bali: {
    city: "Bali", country: "Indonesia", searches: "0, all refused",
    state: "A dozen single-channel food leads, none properly searched.",
    lenses: {
      "Food, single-channel leads only (9)": [
        "Warung Babi Guling Ibu Oka, Jalan Tegal Sari, Ubud",
        "Nasi Ayam Kedewatan Ibu Mangku, Jl Raya Kedewatan, Ubud",
        "Ayam Betutu Men Tempeh, old terminal, Gilimanuk",
        "Warung Mak Beng, Jl Hang Tuah, Sanur",
        "Warung Wardani, Jl Yudistira, North Denpasar",
        "Babi Guling Pak Malen, Jl Sunset Road, Badung",
        "Pasar Ubud", "Pasar Malam Gianyar", "Tirta Empul, Tampaksiring",
      ],
    },
    missing: ["Nightlife, Nature, Culture, Experiences: never started"],
    traps: [
      "Not confirmed and dropped at the CAPTCHA wall: Bu Dobiel (sources disagreed between Sanur and Nusa Dua), Pasar Badung, the Jimbaran seafood strip, Locavore, Naughty Nuri's.",
      "Bali is an island, not a city. `area` should say where on the island, and cross-island runs are day trips.",
    ],
    steer: "The most listicle-poisoned destination in the set. The beach clubs and jungle cafes that dominate search results are exactly the fragile, high-turnover businesses to avoid. Lean on temples, rice terraces, named treks, waterfalls, warungs with lineage, and craft villages.",
  },
  beijing: {
    city: "Beijing", country: "China", searches: "0, all refused",
    state: "Nothing usable. Model-recall candidates were deliberately discarded.",
    lenses: {},
    missing: ["Everything. Zero real searches."],
    traps: [
      "The hutong bar scene has been repeatedly cleared by street-facade campaigns, so many famous names in older guides are simply gone. Verify small venues hard.",
      "No Wikipedia article exists for Duyichu, Guijie/Ghost Street, Chaoyang Theatre, Drum Tower of Beijing, M Woods, Red Brick Art Museum or Yanqi Lake. Several are real, so absence there is not evidence of closure either way.",
    ],
    steer: "Durable forms: the hutong districts themselves, Temple of Heaven, Ritan/Jingshan/Beihai parks, the restored and wild Great Wall sections as day trips, the Ming Tombs. Say which gate, which hall, which hour. Food should reach past duck into lineage houses, halal Niujie and the Guijie late strip.",
  },
  "las-vegas": {
    city: "Las Vegas", country: "United States", searches: "0, all refused",
    state: "Nothing usable. Model-recall candidates were deliberately discarded.",
    lenses: {},
    missing: ["Everything. Zero real searches."],
    traps: [
      "DEAD: El Sombrero, defunct since 2014. It appears on essentially every oldest-restaurant-in-Las-Vegas listicle and is exactly the trap this brief exists to catch.",
      "CONTESTED: Golden Steer founding year. Its own site says 1958, Wikipedia says 1962. Either supports an institution grade, but do not assert a year without resolving it.",
    ],
    steer: "The no-hotel-restaurants rule removes most of what any Las Vegas search returns, so Food and Nightlife need far more searches per surviving entry than a normal city. Go to Spring Mountain Road, the Arts District, Fremont East, downtown. Nature is excellent and underrated: Red Rock, Valley of Fire, Mount Charleston, Lake Mead.",
  },
  denver: {
    city: "Denver", country: "United States", searches: "0, never launched",
    state: "Never started. Hit the concurrency cap.",
    lenses: {}, missing: ["Everything."], traps: [],
    steer: "Day trips are its superpower and two hours reaches Boulder, Golden, Idaho Springs, Georgetown, Rocky Mountain National Park, Mount Blue Sky, Colorado Springs. In the city: Red Rocks is both venue and park and the most durable thing here. Federal Boulevard for Vietnamese and Mexican food.",
  },
  houston: {
    city: "Houston", country: "United States", searches: "0, never launched",
    state: "Never started. Hit the concurrency cap.",
    lenses: {}, missing: ["Everything."], traps: [],
    steer: "The real story is food and the Museum District; the real weakness in this schema is nature, so work that lens harder. Buffalo Bayou, Hermann, Memorial and the Seymour Lieberman trail, Brazos Bend, plus Galveston and the Big Thicket. Food: Vietnamese on Bellaire, Chinatown in Alief, Nigerian and Indian on Hillcroft. Houston sprawls, so `area` must be precise.",
  },
  dallas: {
    city: "Dallas", country: "United States", searches: "0, never launched",
    state: "Never started. Hit the concurrency cap.",
    lenses: {}, missing: ["Everything."], traps: [],
    steer: "The honest answer includes Fort Worth and the wider metroplex, so use day trips properly: the Stockyards, the Kimbell and Amon Carter. In Dallas: Deep Ellum, Bishop Arts, Oak Cliff. Verify hard, restaurant turnover is fast and search skews to new openings.",
  },
  minneapolis: {
    city: "Minneapolis", country: "United States", searches: "0, never launched",
    state: "Never started. Hit the concurrency cap.",
    lenses: {}, missing: ["Everything."], traps: [],
    steer: "Smallest US city in the run, so shipping short with an honest `thin` note beats padding. Saint Paul is fair game and should be marked as such in `area`. Culture is unusually strong for the size. Seasons matter enormously, so use `tag` and `timeOfDay` honestly.",
  },
  chicago: {
    city: "Chicago", country: "United States", searches: "0, never launched",
    state: "Never started. Hit the concurrency cap.",
    lenses: {}, missing: ["Everything."], traps: [],
    steer: "Deepest neighbourhood bench of any US city here, so spread hard: Pilsen, Bridgeport, Chinatown, Devon, Albany Park, Bronzeville, Hyde Park, Andersonville. Architecture is the culture spine. Blues and jazz rooms with decades behind them, not just cocktail bars. Verify hard, several famous rooms closed recently.",
  },
  atlanta: {
    city: "Atlanta", country: "United States", searches: "0, never launched",
    state: "Never started. Hit the concurrency cap.",
    lenses: {}, missing: ["Everything."], traps: [],
    steer: "Civil rights history is the strongest culture spine and should be handled with specificity. Buford Highway is a durable district entry. The BeltLine works at neighbourhood scale. Verify hard, several famous Atlanta restaurants closed recently.",
  },
  miami: {
    city: "Miami", country: "United States", searches: "0, never launched",
    state: "Never started. Hit the concurrency cap.",
    lenses: {}, missing: ["Everything."], traps: [],
    steer: "Heavily listicle-poisoned, and its nightlife and restaurant scene is the most fragile in the US set. The no-hotel-restaurants rule removes much of South Beach. Go to Little Havana, Little Haiti, Allapattah, Overtown, Coconut Grove, Hialeah, Key Biscayne. Water and nature are strong.",
  },
};

if (clean && existsSync(KB_DIR)) rmSync(KB_DIR, { recursive: true });
mkdirSync(KB_DIR, { recursive: true });

// ---------------------------------------------------------------- shipped

const files = readdirSync(PLACES_DIR).filter((f) => f.endsWith(".json")).sort();
const summary = [];

for (const file of files) {
  const data = JSON.parse(readFileSync(join(PLACES_DIR, file), "utf8"));
  const citySlug = file.replace(/\.json$/, "");
  const dir = join(KB_DIR, citySlug);
  mkdirSync(dir, { recursive: true });

  const used = new Set();
  const byKind = {};

  for (const e of data.entries) {
    let slug = slugify(e.name);
    // Names are unique per city but two can still slugify the same.
    if (used.has(slug)) { let n = 2; while (used.has(`${slug}-${n}`)) n++; slug = `${slug}-${n}`; }
    used.add(slug);
    (byKind[e.kind] ??= []).push({ name: e.name, slug, area: e.area, durability: e.durability, opener: e.opener });

    const body = [
      "---",
      `name: ${yamlStr(e.name)}`,
      `city: ${yamlStr(data.city)}`,
      `country: ${yamlStr(data.country ?? "")}`,
      `kind: ${e.kind}`,
      `area: ${yamlStr(e.area)}`,
      `tag: ${yamlStr(e.tag)}`,
      `styles: ${yamlList(e.styles)}`,
      `hobbies: ${yamlList(e.hobbies)}`,
      `durability: ${e.durability}`,
      `priceBand: ${e.priceBand}`,
      `timeOfDay: ${e.timeOfDay}`,
      `durationHours: ${e.durationHours}`,
      `bookAhead: ${e.bookAhead}`,
      `opener: ${e.opener}`,
      `checkedOn: ${data.checkedOn}`,
      "---",
      "",
      `# ${e.name}`,
      "",
      `**${e.kind}** in ${e.area} · ${e.priceBand} · ${e.timeOfDay} · \`${e.tag}\`` +
        (e.opener ? " · **opener**" : ""),
      "",
      "## Why",
      "",
      e.why,
      "",
      "## Evidence",
      "",
      e.evidence,
      "",
      "---",
      "",
      `Derived from \`src/data/places/${file}\`. Edit the JSON, not this file.`,
      "",
    ].join("\n");

    writeFileSync(join(dir, `${slug}.md`), body);
  }

  const counts = (fn) => data.entries.reduce((a, e) => ((a[fn(e)] = (a[fn(e)] ?? 0) + 1), a), {});
  const dur = counts((e) => e.durability);
  const band = counts((e) => e.priceBand);
  const openers = data.entries.filter((e) => e.opener);

  const hotelsPath = join(HOTELS_DIR, `${citySlug}.json`);
  const hotelsData = existsSync(hotelsPath) ? JSON.parse(readFileSync(hotelsPath, "utf8")) : null;
  const hotelSection = hotelsData
    ? [
        `## Hotels (${hotelsData.hotels.length})`,
        "",
        "Lean pick list, not adversarially verified like the entries above.",
        `Source: \`src/data/hotels/${citySlug}.json\` · checked ${hotelsData.checkedOn}.`,
        "",
        "| Hotel | Area | Band | Est. price | Book ahead |",
        "| --- | --- | --- | --- | --- |",
        ...hotelsData.hotels.map(
          (h) =>
            `| ${h.name} | ${h.area} | ${h.priceBand} | ${h.priceEstimate ?? "—"} | ${h.bookAhead ? "yes" : "no"} |`,
        ),
        "",
        ...hotelsData.hotels.map((h) => `**${h.name}** — ${h.why}`),
        "",
      ]
    : [];

  const index = [
    `# ${data.city}`,
    "",
    `${data.country ?? ""} · ${data.entries.length} entries · checked ${data.checkedOn}`,
    "",
    "**Status: SHIPPED.** Validated and live. This folder is derived from",
    `\`src/data/places/${file}\`, which is the source of truth.`,
    "",
    "## Durability",
    "",
    `institution ${dur.institution ?? 0} · stable ${dur.stable ?? 0} · fragile ${dur.fragile ?? 0}` +
      ` (${Math.round(((dur.fragile ?? 0) / data.entries.length) * 100)}% fragile, ceiling is 30%)`,
    "",
    "## Price",
    "",
    `free ${band.free ?? 0} · cheap ${band.cheap ?? 0} · mid ${band.mid ?? 0} · splurge ${band.splurge ?? 0}`,
    "",
    "## The six openers",
    "",
    ...openers.map((e) => `- [${e.name}](${slugify(e.name)}.md) — ${e.area}`),
    "",
    "## All entries by kind",
    "",
    ...Object.keys(byKind).sort().flatMap((kind) => [
      `### ${kind} (${byKind[kind].length})`,
      "",
      ...byKind[kind].map((e) =>
        `- [${e.name}](${e.slug}.md) — ${e.area} · \`${e.durability}\`${e.opener ? " · opener" : ""}`),
      "",
    ]),
    ...hotelSection,
    "## Known gaps",
    "",
    ...(data.thin ?? []).map((t) => `- ${t}`),
    "",
    "## What verification removed",
    "",
    data.dropped_note ?? "not recorded",
    "",
  ].join("\n");

  writeFileSync(join(dir, "_city.md"), index);
  summary.push({ slug: citySlug, city: data.city, n: data.entries.length, dur, status: "shipped" });
  console.log(`  ${data.city}: ${data.entries.length} entry files`);
}

// ---------------------------------------------------------------- pending

const shippedSlugs = new Set(files.map((f) => f.replace(/\.json$/, "")));

for (const [slug, p] of Object.entries(PENDING)) {
  // A city that has since been built is no longer pending. Its research notes
  // are superseded by the JSON, so do not write a stale _research.md beside it.
  if (shippedSlugs.has(slug)) {
    console.log(`  ${p.city}: now shipped, pending notes skipped`);
    continue;
  }
  const dir = join(KB_DIR, slug);
  mkdirSync(dir, { recursive: true });
  const total = Object.values(p.lenses).reduce((a, l) => a + l.length, 0);

  const body = [
    `# ${p.city}`,
    "",
    `${p.country} · **NOT BUILT YET**`,
    "",
    "> Everything in this file is FIRST-PASS RESEARCH ONLY. No adversarial",
    "> verification pass ran on any of it. Nothing here is shippable as-is, and",
    "> nothing here should be copied into a city JSON without being re-checked",
    "> for closure, correct neighbourhood and an honest durability grade.",
    "",
    `**Searches that actually ran:** ${p.searches}`,
    "",
    `**State:** ${p.state}`,
    "",
    ...(total ? [
      `## Candidates (${total})`,
      "",
      ...Object.entries(p.lenses).flatMap(([lens, items]) => [
        `### ${lens}`, "", ...items.map((i) => `- ${i}`), "",
      ]),
    ] : ["## Candidates", "", "None. Nothing survived that is worth recording.", ""]),
    "## Still missing",
    "",
    ...p.missing.map((m) => `- ${m}`),
    "",
    ...(p.traps.length ? ["## Traps, closures and corrections", "", ...p.traps.map((t) => `- ${t}`), ""] : []),
    "## Steer for the rerun",
    "",
    p.steer,
    "",
  ].join("\n");

  writeFileSync(join(dir, "_research.md"), body);
  summary.push({ slug, city: p.city, n: total, status: "pending" });
  console.log(`  ${p.city}: pending, ${total} candidates`);
}

// ---------------------------------------------------------------- readme

const shipped = summary.filter((s) => s.status === "shipped");
const pending = summary.filter((s) => s.status === "pending");

writeFileSync(join(KB_DIR, "README.md"), [
  "# Places knowledge base",
  "",
  "One folder per city. Shipped cities have one markdown file per entry plus a",
  "`_city.md` index. Cities not built yet have a single `_research.md` holding",
  "whatever survived the aborted run of 2026-07-28.",
  "",
  "**This tree is DERIVED.** Regenerate it, do not hand-edit it:",
  "",
  "```bash",
  "node scripts/build-places-kb.mjs --clean",
  "```",
  "",
  "The source of truth for shipped cities is `src/data/places/<slug>.json`. Edit",
  "there and rerun. The spec, validator rules and orchestration notes live in",
  "`docs/places-research-handoff.md`.",
  "",
  "Three files here are worth reading before you touch anything:",
  "",
  "- `_INSTRUCTIONS.md` — hand this to an agent adding one city.",
  "- `_LESSONS.md` — what the earlier runs cost us to learn, and why the rules",
  "  in the instructions are shaped the way they are. Read it if you are",
  "  changing the pipeline rather than adding a city.",
  "- any shipped `<city>/_city.md` — the house voice and the level of detail an",
  "  evidence string should carry.",
  "",
  `## Shipped (${shipped.length})`,
  "",
  "| City | Entries | institution | stable | fragile |",
  "| --- | --- | --- | --- | --- |",
  ...shipped.map((s) =>
    `| [${s.city}](${s.slug}/_city.md) | ${s.n} | ${s.dur.institution ?? 0} | ${s.dur.stable ?? 0} | ${s.dur.fragile ?? 0} |`),
  "",
  `## Not built yet (${pending.length})`,
  "",
  "Candidate counts are first-pass research, not entries. None has been through",
  "verification.",
  "",
  "| City | Candidates held |",
  "| --- | --- |",
  ...pending.map((s) => `| [${s.city}](${s.slug}/_research.md) | ${s.n || "none"} |`),
  "",
].join("\n"));

// ------------------------------------------------------- contributor prompt

writeFileSync(join(KB_DIR, "_INSTRUCTIONS.md"), [
  "# Instructions for a contributing agent",
  "",
  "Hand this file to an agent that is adding one city. It is self-contained",
  "except for the two links at the bottom.",
  "",
  "## Claim exactly one city",
  "",
  "Say which city you took before you start. Take one from the *not built yet*",
  "table in `README.md`. **Do not touch a city that already has a JSON file** in",
  "`src/data/places/` and do not edit another city's file.",
  "",
  "## Where your output goes",
  "",
  "You write exactly one file:",
  "",
  "```",
  "src/data/places/<slug>.json",
  "```",
  "",
  "You do NOT hand-write anything under `docs/places-kb/`. That tree is derived.",
  "Once your JSON validates, regenerate it with:",
  "",
  "```bash",
  "node scripts/build-places-kb.mjs --clean",
  "```",
  "",
  "You also do NOT hand-edit `src/data/places/registry.ts`. The ingest script",
  "rewrites it for you.",
  "",
  "## Before you write anything",
  "",
  "1. Read `docs/places-research-handoff.md` end to end. It carries the validator",
  "   rules taken from source, the entry schema, the voice rules and the closure",
  "   findings from the previous run.",
  "2. Open your city's `docs/places-kb/<slug>/_research.md`. It may already hold",
  "   first-pass candidates, known closures and name-collision traps. **None of it",
  "   has been verified.** Treat it as a head start on phase one, never as done.",
  "3. Look at `docs/places-kb/tokyo/` for the house voice and the level of detail",
  "   an evidence string should carry.",
  "",
  "## The three phases, all of them",
  "",
  "**1. Research, five lenses, run separately.** Food 16, Nightlife 11, Nature 12,",
  "Culture 12, Experiences 12. About sixty-three candidates. **A web search behind",
  "every single candidate before it goes on the list.** One general pass asking for",
  "sixty things returns a listicle.",
  "",
  "**2. Verify adversarially, in batches of about twelve.** Assume every entry is",
  "wrong. Does it exist under this name in this city? Is it permanently closed? Is",
  "the neighbourhood right? Is every claim in `why` sourced? Is the durability",
  "grade honest? An entry you are only *fairly* sure of is a drop, not a hedge.",
  "**Expect to drop ten to twenty percent. A pass that drops nothing did not",
  "happen.**",
  "",
  "**3. Assemble.** Dedupe across lenses, mark exactly six openers, compute the",
  "coverage block from your actual entries with a node one-liner, write, validate.",
  "",
  "## Validate before you hand back",
  "",
  "```bash",
  "node scripts/ingest-places.mjs src/data/places/<slug>.json --file",
  "```",
  "",
  "It must print `OK <City>`. It refuses to write a file that fails.",
  "",
  "## Four things that will get you rejected",
  "",
  "- **Any digit character in `why`.** No years, no prices, no \"24 hours\". A place",
  "  whose name contains a digit can be listed, but that name cannot appear in",
  "  `why`.",
  "- **Em dash or en dash in `why`.** Hyphens are fine.",
  "- **Exclamation mark in `why`.**",
  "- **More than two sentences in `why`**, counted naively: every `.` or `?`",
  "  followed by a space counts. `St.`, `Mt.`, `Dr.` and `etc.` each register as a",
  "  sentence boundary. Write \"Saint\", \"Mount\", \"Doctor\".",
  "",
  "Also: `tag` uppercase and at most fourteen characters, `evidence` longer than",
  "forty characters, and **fragile at most thirty percent** of entries.",
  "",
  "## `kind` and `priceBand` are the filter now, not `styles`",
  "",
  "The app matches a user\'s chosen chips against `kind`, `priceBand` and",
  "`hobbies`. It no longer reads `styles` except to keep old saved plans working.",
  "So a careless `kind` is not cosmetic: tagging a market as `restaurant`, or a",
  "two-hour ridge walk as `park`, puts your entry in front of the wrong person",
  "and hides it from the right one. Same for `priceBand`, which is what splits",
  "street food from a sit-down meal. See `_LESSONS.md` for the mapping.",
  "",
  "## The rule that matters most",
  "",
  "**The validator checks structure, not truth.** A confidently invented city",
  "passes `OK` cleanly. Nothing re-checks this data at runtime, so a fabricated",
  "entry survives for years and puts someone on a street corner looking at a",
  "shuttered building.",
  "",
  "If you lose web search partway through, **stop and report what you actually",
  "confirmed**. Do not finish the file from memory, and never write an `evidence`",
  "string claiming a search you did not run. A missing city degrades honestly to",
  "generic shapes. A bad one does not. Shipping short with an honest note in",
  "`thin` is a good outcome, not a failure.",
  "",
  "## Watch the shared search budget",
  "",
  "WebSearch has a **session-wide budget shared by every agent, including",
  "sub-agents**. One city at this depth needs roughly a hundred and twenty-five",
  "calls. Do not run more than three or four cities concurrently, and do not spawn",
  "your own lens sub-agents: they compete for the same pool and strand you",
  "mid-run. A previous attempt launched fourteen cities at once and finished none.",
  "",
  "## Report back",
  "",
  "Entries kept, dropped count with each name and a one-line reason, claims",
  "stripped, the durability split, and any coverage gap you could not fill",
  "honestly. Plus the literal validator output line.",
  "",
  "---",
  "",
  "Spec: `docs/places-research-handoff.md` · Original brief:",
  "`docs/places-research-brief.md`",
  "",
].join("\n"));

// ------------------------------------------------------------- lessons

// Everything here was paid for once. It is written into the generator rather
// than the tree so a --clean run cannot quietly delete it.
writeFileSync(join(KB_DIR, "_LESSONS.md"), [
  "# What building this cost us to learn",
  "",
  "Findings from the runs that produced this tree, kept because each one was",
  "expensive and none of them is obvious from the outside. `_INSTRUCTIONS.md`",
  "tells a contributor what to do; this says why those rules exist and what the",
  "data is for once it lands.",
  "",
  "## 1. A verification pass that drops nothing did not happen",
  "",
  "The first city ran with a verifier told to check entries. It dropped **1 of",
  "64**. That reads like excellent research and it was not: the same pipeline,",
  "with the instruction tightened to *an entry you are only fairly sure about is",
  "a drop, not a hedge*, dropped **12 of 63 on the very next city** and stripped",
  "90 individual claims from entries that survived.",
  "",
  "One lenient adjective in a prompt was the whole difference. The fix that",
  "makes it detectable is not a better instruction, it is **making the verifier",
  "report its own counters**: `droppedCount`, `droppedNames`, `droppedReasons`,",
  "`claimsStripped`. Without those numbers there is no way to tell a clean",
  "dataset from a lazy audit, because both look identical from the outside.",
  "",
  "Sample drop reasons worth recognising, all real:",
  "",
  "- a bar with two conflicting map records in different districts, so the",
  "  neighbourhood could not be pinned and the entry would have sent someone to",
  "  the wrong side of the city",
  "- a castellers rehearsal that turned out not to admit spectators at all",
  "- a mountain hermitage route whose stated access contradicted the confirmed",
  "  trailhead",
  "",
  "Most of the value was **claims stripped, not entries dropped**: an oldest",
  "wooden building claim, an Edo-period sake trade, a seat charge, a morning",
  "practice open to visitors. The place was real every time. The colour was not.",
  "",
  "## 2. Get `kind` and `priceBand` right, they are now the filter",
  "",
  "The app used to filter on the `styles` array. It does not any more. The style",
  "chips a user picks are matched against **`kind`, `priceBand` and `hobbies`**,",
  "because the old chips were too broad to be filters: measured against one city",
  "file, each of Food first, Nature, Museums and Nightlife matched 23 to 38",
  "percent of entries. A chip matching a third of the dataset does not narrow",
  "anything.",
  "",
  "The replacements match 4 to 27 percent, and they are derived, not stored:",
  "",
  "| Chip | Derived from |",
  "| --- | --- |",
  "| Sit-down meals | `kind` restaurant or cafe, `priceBand` mid or splurge |",
  "| Street food and markets | `kind` market, or restaurant/cafe at cheap or free |",
  "| Bars and live music | `kind` bar, or `hobbies` music |",
  "| Museums and galleries | `kind` museum, or `hobbies` museums |",
  "| Old town and architecture | `kind` sight, neighbourhood or shop |",
  "| Parks and gardens | `kind` park |",
  "| Hiking and viewpoints | `kind` trail or viewpoint, or `hobbies` hike |",
  "| Day trips out | `kind` day-trip |",
  "",
  "So a lazy `kind` is no longer cosmetic. Tagging a market as `restaurant`, or",
  "a two-hour ridge walk as `park`, now puts the entry in front of the wrong",
  "person. `styles` is kept only so plans saved before the change still resolve.",
  "",
  "## 3. Variety fights the brief, and it wins by default",
  "",
  "Two separate bugs, same root cause: a rule that spreads results across `kind`",
  "will quietly override what the user asked for.",
  "",
  "First version capped every kind at two. Someone asking for nightlife got two",
  "bars and then a cathedral, because the bars were used up and the cap let",
  "anything else in. Fixed by exempting entries that match a chosen chip.",
  "",
  "Second version capped matched entries at three. A chip like Sit-down meals",
  "maps to a single `kind`, so the cap silently limited the whole shortlist to",
  "three matches even in a city holding eight. Raised to four, leaving two slots",
  "for genuine variety.",
  "",
  "The general rule: **variety is a tiebreaker, never a filter.** Someone who",
  "asked for bars wants a fourth bar before they want a church.",
  "",
  "## 4. Durability is what makes an offline dataset survivable",
  "",
  "Nothing re-checks this data at runtime, so the honest question is not *is it",
  "right today* but *what does it look like when it is two years stale*. That is",
  "the entire reason for the grade:",
  "",
  "- `institution` — a market, a park, a trail, a whole district. Cannot close.",
  "- `stable` — an established business with a long record.",
  "- `fragile` — good, but young, tiny, or chef-dependent.",
  "",
  "Selection demotes `fragile` once a file passes twelve months and `stable` at",
  "twenty-four, so an unmaintained city **degrades toward the things that cannot",
  "close** rather than degrading toward wrong. That only works if the grades are",
  "honest, which is why the verifier is told to downgrade anything marked",
  "`institution` that is really a recent business.",
  "",
  "Prefer the durable *form* of a recommendation wherever there is a choice: a",
  "district outlives every bar inside it. Naming the alley rather than the stall",
  "is not vagueness, it is the entry aging well.",
  "",
  "## 5. Who is on the trip is a different question from what they like",
  "",
  "The brief used to mix them in one chip row: Food first, Nature, Museums,",
  "Nightlife, With a friend, With kids. The last two are not styles. They are",
  "now a separate question, and the effect on selection is a **demotion, not a",
  "filter**: kids on the trip push late venues and bars down the list rather",
  "than removing them, because the wrong question is not the same as a wrong",
  "answer.",
  "",
  "## 6. A failed generation must say so out loud",
  "",
  "Live generation is gated on server keys. With the mode toggle on and no key",
  "installed, the call failed, the app fell back to generic placeholder shapes,",
  "and the page rendered them with no explanation. A reader had every reason to",
  "believe a model wrote them.",
  "",
  "Silence is the worst option available. The failure reason now travels back",
  "with the failure and the panel prints it, naming the blocker. The same",
  "principle governs this whole dataset: **a missing city degrades honestly to",
  "generic shapes and says so; a fabricated one does not.**",
  "",
  "## 7. Coverage gaps that recur in every city",
  "",
  "Assembled cities self-report what is thin. The same holes turn up",
  "everywhere, so target them during research rather than patching later:",
  "",
  "- **Day trips that actually leave the city.** The commonest gap by far.",
  "- **Rainy day with children.** Usually one or two indoor options, not enough.",
  "- **Splurge that is not food.** Nearly every splurge entry is a restaurant.",
  "- **Late night outside one district.** Nightlife clusters in a single area.",
  "- **Live music rooms**, as opposed to cocktail bars.",
  "",
  "## 8. Scale notes",
  "",
  "- One city at this depth is roughly nine agents and about a hundred and",
  "  twenty-five web searches.",
  "- Nine cities at once exhausted an account session limit partway through and",
  "  assembled **none of them**, though the research phase survived in cache and",
  "  replayed for free on resume. Batch in small groups and ingest as they land.",
  "- Validation is a gate, not a warning. A city that fails is not written,",
  "  because a missing city is recoverable and a bad one is not.",
  "",
].join("\n"));

const entryFiles = shipped.reduce((a, s) => a + s.n, 0);
console.log(`\n${shipped.length} shipped cities (${entryFiles} entry files), ${pending.length} pending -> docs/places-kb/`);
console.log(`contributor prompt -> docs/places-kb/_INSTRUCTIONS.md`);
console.log(`lessons             -> docs/places-kb/_LESSONS.md`);
