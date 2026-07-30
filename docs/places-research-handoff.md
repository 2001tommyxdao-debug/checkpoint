# Places dataset — handoff KB

Self-contained. A new conversation needs only this file plus the repo at
`~/Downloads/checkpoint-repo`. Supersedes the notes from the aborted run of
2026-07-28.

---

# 1. City status

## Already shipped — do NOT redo (9)

Tokyo · Bangkok · New York · Lisbon · Mexico City · Paris · Rome · London ·
Barcelona

All nine are in `src/data/places/`, validated, 6 openers each, comfortably under
the fragile ceiling. Entry counts run 48 to 58.

## Still needed (21)

**Asia (9):** Busan · Shanghai · Beijing · Ho Chi Minh City · Da Nang · Hanoi ·
Bali · Kyoto · Osaka

**United States (12):** Honolulu · Los Angeles · San Francisco · Las Vegas ·
Seattle · Denver · Houston · Dallas · Minneapolis · Chicago · Atlanta · Miami

Slugs are lowercase-hyphenated: `ho-chi-minh-city.json`, `los-angeles.json`,
`san-francisco.json`, `las-vegas.json`, `da-nang.json`.

Countries: South Korea · China · China · Vietnam · Vietnam · Vietnam · Indonesia
· Japan · Japan, then United States for all twelve.

Bali is an island, not a city. `area` should say where on the island (Ubud,
Canggu, Uluwatu and the Bukit, Sanur, Amed, Sidemen, North Bali, Nusa islands).

---

# 2. Read this before orchestrating — the run that failed

**WebSearch has a session-wide budget of 200 calls, shared by every agent
including sub-agents.** One city at this brief's depth needs roughly 125 (63
candidates plus an adversarial pass).

Fourteen city agents were launched concurrently. They drained the pool in
minutes and starved each other; six got zero searches and no city completed.

**Rules for the rerun:**

1. Raise the budget first: `CLAUDE_CODE_MAX_WEB_SEARCHES_PER_SESSION`. Twenty-one
   cities needs on the order of 2,600 calls.
2. **Run three or four cities at a time.** More concurrency does not buy speed
   here, it just splits a fixed pool into slivers too small to verify anything.
3. **Never tell an agent "do not return until the validator passes."** Once
   search dies that is direct pressure to fabricate, and the validator checks
   structure, not truth — an invented city passes `OK` cleanly.
4. **Forbid city agents from spawning their own lens sub-agents.** They compete
   for the same pool and orphan themselves mid-run. There is also a hard cap of
   20 concurrent sub-agents.
5. WebFetch is not a substitute for search. It confirms a page exists, not that a
   business is trading, and it biases toward places already believed to exist, so
   it cannot surface a closure only local press reported.
6. Search engines reached over `curl` or WebFetch (DuckDuckGo HTML, Bing, Mojeek)
   start serving CAPTCHAs. Do not attempt to solve them. This should stay a
   standing rule.

---

# 3. The validator, from source

`node scripts/ingest-places.mjs src/data/places/<slug>.json --file`

It refuses to write a failing file. It also regenerates `registry.ts`, so a
passing city is live with no further wiring. Concurrent runs race on that
regeneration — run it once more at the end to settle the registry.

## Hard rejections

- ⚠ **`why` must contain no digit character at all** (`/\d/` over the whole
  string). No "7-Eleven", no "Studio 54", no years, no "24 hours". A place whose
  *name* has a digit can still be listed — `name` is unchecked — but that name
  cannot appear inside `why`.
- ⚠ **No em dash or en dash in `why`** (`/[—–]/`). Hyphens are fine.
- ⚠ **No exclamation mark in `why`.**
- ⚠ **Two sentences maximum, naive counter**: it counts every `.` or `?`
  followed by whitespace or end-of-string. `St.`, `Mt.`, `Dr.`, `etc.` and `...`
  each register as a sentence boundary. Write "Saint", "Mount", "Doctor".
- `tag`: uppercase, 14 chars max. Use only `MORNING` `EVENING` `LATE` `FREE`
  `BOOK AHEAD` `RAINY DAY` `DAY TRIP` `CHEAP`.
- `evidence`: string, must exceed 40 chars after trim. **Never invent a URL** —
  name the kind of source instead.
- `kind`: one of `restaurant` `bar` `cafe` `market` `sight` `museum` `park`
  `trail` `viewpoint` `experience` `shop` `neighbourhood` `day-trip`.
- `durability`: `institution` | `stable` | `fragile`.
- `priceBand`: `free` | `cheap` | `mid` | `splurge`.
- `timeOfDay`: `morning` | `afternoon` | `evening` | `late` | `any`.
- `styles` from `Food first` `Nature` `Museums` `Nightlife` `With kids` only;
  `hobbies` from `food` `wine` `music` `museums` `photo` `hike` `spa` only. Both
  must be arrays, may be empty.
- Names unique within the file, case-insensitively.
- At least 25 entries (target 50-60).
- **Fragile at most 30 percent.** Shipped cities run 55-80 percent institution.

## Entry shape

```json
{
  "name": "Kanda Yabu Soba",
  "kind": "restaurant",
  "area": "Kanda-Awajicho, Chiyoda",
  "why": "Most soba in Tokyo is fine and forgettable, and this is the room that set the template the rest of the city works from. The rebuild after the fire kept the manner intact, down to the singsong calls from the till.",
  "tag": "RAINY DAY",
  "styles": ["Food first"],
  "hobbies": ["food"],
  "durability": "institution",
  "priceBand": "mid",
  "timeOfDay": "afternoon",
  "durationHours": 1.5,
  "bookAhead": false,
  "evidence": "Confirmed open by web search in July 2026: Tabelog English listing places it at Kanda-Awajicho, Chiyoda; a Japan Times feature describes the shop founded in the Meiji era, destroyed by fire and rebuilt on the same site.",
  "opener": false
}
```

## File shape

```json
{
  "city": "Osaka",
  "country": "Japan",
  "checkedOn": "YYYY-MM-DD",
  "entries": [ /* 50-60 entries, exactly 6 with "opener": true */ ],
  "coverage": {
    "byStyle": { "Food first": 0, "Nature": 0, "Museums": 0, "Nightlife": 0, "With kids": 0, "no style chip": 0 },
    "byPriceBand": { "free": 0, "cheap": 0, "mid": 0, "splurge": 0 },
    "byDurability": { "institution": 0, "stable": 0, "fragile": 0 },
    "byKind": {}, "byTimeOfDay": {}, "byTag": {},
    "openers": 6, "bookAhead": 0, "total": 0
  },
  "thin": ["coverage gaps worth filling later, rather than inventing an entry to fill them"],
  "dropped_note": "one sentence on what verification removed and why"
}
```

Compute `coverage` counts from the actual entries with a node one-liner, not by
hand.

## Whole-dataset check

Add the new city to the `CITIES` array at `scripts/verify-places.ts:11`, then:

```
npx esbuild scripts/verify-places.ts --bundle --platform=node --format=esm --alias:@=./src --outfile=/tmp/vp.mjs && node /tmp/vp.mjs
```

---

# 4. The three phases

**1. Research, five lenses, separately.** Food 16 · Nightlife 11 · Nature 12 ·
Culture 12 · Experiences 12. Roughly 63 candidates. One general pass asking for
sixty things returns a listicle; separate lenses force depth. **Web search behind
every single entry before it goes on the list.**

**2. Verify adversarially, in batches of about twelve.** Assume every entry is
wrong. Does it exist under this name in this city? Is it permanently closed? Is
the neighbourhood right? Is every claim in `why` supported? Is the durability
grade honest? An entry you are only *fairly* sure of is a drop, not a hedge.
**Expect to drop ten to twenty percent. A pass that drops nothing did not
happen.** Track dropped names with one reason each, and claims stripped.

**3. Assemble.** Dedupe across lenses, mark six openers, write, validate.

## Voice

One or two sentences, first person, plain English, warm but dry. Say **why this
one over the obvious alternative**. Never describe what a thing is when the name
already says it. Never claim something is open, currently running, or bookable.

Good: *"Everyone gets sent out to Toyosu for the auction and comes back hungry
and stranded. I come here instead, because the outer market never moved."*

## Durability

`institution` — decades old, or a public thing that cannot close. `stable` — an
established business with a long track record. `fragile` — good but young, tiny,
trendy or chef-dependent.

**Prefer the durable form.** "Golden Gai" outlives any bar inside it. "Jimbocho"
outlives any bookshop. A district cannot close. When a scene matters more than a
venue, name the street.

---

# 5. Closure findings — the highest-value carryover

Every one of these is a place a memory-written file would ship confidently, and
every one would send someone to a shuttered building. Carry this list forward.

| Place | City | Finding |
| --- | --- | --- |
| **Honke Owariya** | Kyoto | Soba since 1465. Restaurant closed for an extended period from January 2026, confectionery ceased. Pandemic debt plus renovation costs. |
| **Cole's French Dip** | Los Angeles | Closed March 2026. |
| **The Original Pantry Cafe** | Los Angeles | Closed 2 March 2025. |
| **La Brea Tar Pits** | Los Angeles | Closed for renovation until 2028. |
| **Eaton Canyon / Sam Merrill / Echo Mountain** | Los Angeles | Closed after the Eaton Fire, roughly a two-year rebuild. |
| **Space Shuttle Endeavour** | Los Angeles | Not viewable; new centre opens November 2026. |
| **Hotville Chicken** | Los Angeles | Closed December 2022, truck only. |
| **Post and Beam** | Los Angeles | Closed. |
| **El Sombrero** | Las Vegas | Defunct since 2014. On every "oldest restaurant in Las Vegas" list. |
| **Hanoi Opera House** | Hanoi | Closed since 31 January 2026, two-year renovation. |
| **Vietnam Military History Museum** | Hanoi | Relocated. New Nam Tu Liem site opened Nov 2024; old Dien Bien Phu site closed Sep 2024. |
| **Savage** | Hanoi | Closed 31 December 2025, forced out by development. |
| **Shanghai Science and Technology Museum** | Shanghai | Closed 2023, reopened January 2026 after a full overhaul. |
| **Tangjiawan wet market** | Shanghai | Oldest indoor wet market, built 1903. Closed Feb 2017, demolished. Still in listicles. |
| **Shouning Lu crayfish street** | Shanghai | Gutted by a licensing crackdown, lanes demolished. |
| **Shelter · Cotton Club · Bar Rouge · ALL Club · Yongkang Lu** | Shanghai | All closed. Yongkang Lu was sealed with cement by the district in 2016. |
| **Sam Wo** | San Francisco | Closed Jan 2025, reopened Sept 2025 under new management. Not the institution grade it looks. |
| **Double Play** | San Francisco | Closed 2022 after a fire. |
| **Dongtai Road Antiques Market** | Shanghai | Could not confirm it survived demolition. Drop unless cleared. |
| **Yang's Fry Dumpling** | Shanghai | Real, but past two hundred branches. Fails the no-chains test. |

**Needs a closure check before use:** Aloha Stadium Swap Meet · Maunawili Falls ·
Haiku Stairs (Honolulu) · Kurama Onsen (Kyoto) · Found158 (Shanghai) · Tadioto
(Hanoi, founder died 2023) · Banh Mi 25 (Hanoi, rumours denied by one source).

**Contested facts to resolve rather than assert:** Golden Steer founding year
(own site 1958, Wikipedia 1962) · Fukutaro Honten founding year · Usami-tei
Matsubaya's area.

## Name-collision traps

- **Pho Thin** (Hanoi) — two unrelated brands, Lo Duc vs Bo Ho, plus overseas
  licensees. Insist on Lo Duc.
- **Cha Ca La Vong** (Hanoi) — a same-name operation trades at 7-9 Ho Xuan Huong.
- **Bun Cha Dac Kim** (Hanoi) — two overlapping listings at 1 Hang Manh.
- **Cha Ca Thang Long** (Hanoi) — three branches on Duong Thanh; Michelin says 6B.
- **Cafe Giang / Cafe Dinh** (Hanoi) — one family, two businesses.
- **Kem Trang Tien** (Hanoi) — corporately owned now, widely imitated beyond No. 35.
- **Gia** (Hanoi) — moved. Any pre-2024 address is wrong; use 61 Van Mieu.
- **Jia Jia Tang Bao** (Shanghai) — moved from 90 to 127 Huanghe Road, and a
  copycat now occupies the old unit.
- **Shanghai Museum** — People's Square lost most thematic galleries to the East
  branch. Name the branch.

## Administrative changes that break `area`

- **Quang Nam merged into Da Nang City, 1 July 2025.** Hoi An and My Son are now
  administratively inside Da Nang; districts replaced by wards.
- **Vietnam's 2025 restructuring**: HCMC District 4 renders as Khanh Hoi Ward,
  District 6 as Binh Tay Ward; Hanoi's Gia is now Van Mieu-Quoc Tu Giam ward.
  Use the familiar district name a map search still resolves.
- **Yunnan Road food street, Shanghai** relocated Feb 2026 across South Shanxi,
  Middle Fujian and Middle Jiangxi Roads. Do not send anyone to the old strip.

---

# 6. Salvaged research, per city

Status key: `CONFIRMED` = a real WebSearch confirmed existence, location and
trading status, but **the adversarial pass never ran on any of it**.
`FETCH-ONLY` = evidence from WebFetch against a canonical publication; a lead,
weaker on closure.

## Hanoi — 43 candidates across four lenses, furthest along

**Food (16, a dedicated search behind each — the strongest lens produced):**
Pho Gia Truyen (49 Bat Dan, split service hours only) · Pho Thin Lo Duc · Bun Cha
Dac Kim · Bun Cha Huong Lien · Cha Ca Thang Long (6B Duong Thanh) · Cha Ca La
Vong (14 Cha Ca; the preparation was inscribed on Vietnam's national intangible
heritage list in 2025) · Mien Luon Dong Thinh · Banh Cuon Ba Hanh · Xoi Yen ·
Cafe Giang (1946, egg coffee's origin) · Cafe Dinh · Banh Mi 25 · Kem Trang Tien
(1958) · Dong Xuan Market and its food alley · Quang Ba flower market · Gia
(61 Van Mieu, one star, the splurge).

**Nature (10):** Long Bien Bridge and the Bai Giua sandbank · Bach Thao botanical
garden · Ninh Binh · Duong Lam ancient village · Ba Vi National Park · Perfume
Pagoda · Quang Ba flower market · West Lake and Truc Bach · Thong Nhat Park
(fencing removed Dec 2025, now free) · Cuc Phuong — **fails the two-hour day-trip
rule at 2.5 to 3 hours**.

**Culture (6):** Vietnam Military History Museum (new site) · Museum of Ethnology
· Fine Arts Museum · Imperial Citadel of Thang Long · Hoa Lo Prison · National
Museum of History.

**Nightlife (11):** Ta Hien bia hoi corner · Hoan Kiem weekend walking streets ·
Xuan Dieu and To Ngoc Van · Binh Minh Jazz Club · Hanoi Rock City · Swing Lounge
· Hanoi Social Club · Standing Bar · Ne Cocktail Bar · Polite and Co · Tadioto.

**Missing:** Experiences, zero searches. No bakery in the food set — Maison Marou
is the candidate to re-verify.

## Shanghai — 42 candidates across three lenses

**Culture (15, CONFIRMED single-source):** Shanghai Museum (People's Square) ·
Shanghai Museum East · Power Station of Art · Rockbund Art Museum · Natural
History Museum · Longhua Temple and Pagoda · Saint Ignatius Cathedral · Science
and Technology Museum · Astronomy Museum, Lingang · M50 Creative Park · Jewish
Refugees Museum · Propaganda Poster Art Centre (relocated to Yan'an West Road) ·
Wukang Road and Wukang Mansion · Shikumen Open House Museum · Long Museum West
Bund.

**Nightlife (11, FETCH-ONLY but well sourced against dated SmartShanghai
guides):** Peace Hotel Jazz Bar · JZ Club (moved to Hengshan 8, Dec 2024) · House
of Blues and Jazz (1995) · Yuyintown Cube at C·PARK · MAO Livehouse · Time
Passage (1994) · C's Bar (2000) · Specters (fragile) · C·PARK Haisu as a
neighbourhood entry · Wuyuan Lu and Anfu Lu strip · Fumin Lu and Changle Lu.

**Food (16, FETCH-ONLY):** Da Hu Chun · Nanxiang Mantou Dian · Jia Jia Tang Bao ·
Fuchun Xiao Long Bao · Wan Shou Zhai · Xiao Yang Zhou scallion pancakes · Lai Lai
Xiao Long · Wuzhong Market · Fu Zhong Market · Huxi Mosque Friday market ·
Huxinting Teahouse (reopened July 2025) · Yunnan Road cluster · Deda · Shao Wan
Sheng · Wang Bao He · Taian Table.

**Missing:** Nature (twelve-candidate list exists, unverified — Century Park went
free and round-the-clock in 2024) and Experiences.

## Busan — 21 CONFIRMED, Food lens complete

Jagalchi Market · Gukje Market · Bupyeong Kkangtong Market · Haeundae Traditional
Market · Gijang Market · Gaegeum Milmyeon · Choryang Milmyeon · Dongnae Halmae
Pajeon · Haeundae Amso Galbijip · Geumsu Bokguk · Samjin Eomuk (Yeongdo) · Millak
Raw Fish Town · Momos Coffee · Jeonpo Cafe Street · BIFF Square ssiat hotteok ·
Busan Chinatown and Texas Street · Seomyeon dwaeji gukbap alley · Songjeong 3 Dae
Gukbap · Ssangdungi Dwaeji Gukbap (**main branch is Daeyeon-dong, Nam-gu, not
Seomyeon**) · B and C Bakery.

**Missing:** Nature and Culture sketched but unsearched, Nightlife barely
started, Experiences not started.

## Da Nang — 18 CONFIRMED, Food lens complete

Banh Xeo Ba Duong · Bun Cha Ca 109 · Be Man · Madame Lan · Nen Danang (Michelin
Green Star) · Mi Quang Ba Mua · Quan Tran · Banh Mi Ba Lan · Cho Con · Cho Han ·
Che Xuan Trang · Tran Ke Xuong bun mam street · Goi ca Nam O · Banh Mi Phuong
(Hoi An) · Com Ga Ba Buoi (Hoi An) · Ba Le Well (Hoi An) · Hoi An Central Market
food court · Banh trang kep Di Hoa.

Too thin to keep: Com Ga A.Hai · Bun mam Ba Thuyen.

**Missing:** all four other lenses. Food alone reaches ~18, below the floor of
25. This is the city most likely to come in short — that is useful signal, not
failure, and should go in `thin` rather than be padded.

## Ho Chi Minh City — 16 candidates, one lens of five

**Strongest (Michelin listings retrieved directly):** Pho Le (413-415 Nguyen
Trai, Cholon) · Com Tam Ba Ghien (84 Dang Van Ngu, Phu Nhuan) · Anan Saigon (89
Ton That Dam, one star) · Banh Xeo 46A (Tan Dinh).

**Via named press features:** Cheo Leo Cafe (District 3) · Ha Ton Quyen dumpling
street (District 11) · Che Ha Ky (District 5) · Banh Mi Hoa Ma (District 3) · Ba
Chieu Market (Binh Thanh) · Cho Ba Hoa (Bay Hien) · Vinh Khanh seafood street
(District 4) · Binh Tay Market (Cholon) · Ho Thi Ky night market.

**Weak, re-check before shipping:** Hai Ky Mi Gia · Com Ga Dong Nguyen · Ben
Thanh Market · Banh Xeo 46A.

**Rejected for cause, do not re-add:** Oc Dao · Le Van Sy · Banh Mi Huynh Hoa ·
several Thao Dien fine-dining rooms as too young.

## Osaka — 15 CONFIRMED, Food lens

Kuromon Ichiba · Tenjinbashisuji Shotengai · Kushikatsu Daruma (Shinsekai honten)
· Yaekatsu · Aizuya Honten · Hokkyokusei Shinsaibashi · Jiyuken Namba · Marufuku
Coffee Sennichimae · Endo Sushi (Central Market) · Negiyaki Yamamoto Honten ·
Ikuno Korea Town · Usami-tei Matsubaya (**area unresolved**) · Harijyu Dotonbori
· Fukutaro Honten (**founding year contested, strip the claim**) · Osaka
Municipal Central Wholesale Market.

## Los Angeles — 12 searches, plus the closure table above

**CONFIRMED as existing (Food):** Park's BBQ · Soban · Han Bat Sul Lung Tang ·
Mariscos Jalisco · Guisados · El Tepeyac · Chengdu Taste · Newport Seafood ·
Jitlada · Sapp Coffee Shop · Meals by Genet · Rahel · Grand Central Market ·
Sonoratown · Republique · Bay Cities Italian Deli · Original Farmers Market ·
Brent's Deli · Casa Vega · Gjusta and Gjelina · Providence · n/naka · Alta Adams
· Langer's (committed through 2028) · Musso and Frank · Philippe the Original.

Also: Getty Villa reopened June 2025 · LACMA's Geffen Galleries opened May 2026 ·
Will Rogers ranch house destroyed, park reopened Nov 2025 · Temescal Gateway
reopened ~July 2026 but the waterfall trail is still closed.

**Missing:** Nightlife barely started (Tiki-Ti, Frolic Room, Baked Potato,
Highland Park Bowl), Experiences not started.

## Honolulu — 4 CONFIRMED, all institution

Helena's Hawaiian Food (Kalihi, North School Street) · Leonard's Bakery
(Kapahulu) · Liliha Bakery (moved from Liliha Street to Kuakini Street, kept the
name) · Diamond Head State Monument.

Diamond Head note: non-residents need an advance reservation, residents do not.
The "never claim it is bookable" rule bites — describe the two-tier system.

## San Francisco — FETCH-ONLY (6)

Swan Oyster Depot · Tadich Grill · House of Prime Rib · Zuni Cafe · La Taqueria ·
plus twelve historic bars from a Wikipedia list with founding years and an
open/closed column (Old Ship Saloon, Elixir, The Saloon, Northstar, Shotwells,
Little Shamrock, Bus Stop, The Homestead, Cafe Du Nord, Comstock, Hotel Utah,
House of Shields).

## Seattle — FETCH-ONLY (2)

Maneki (Japantown, 1904, owned by InterIm CDA) · Tai Tung
(Chinatown-International District, 1935).

## Kyoto, Beijing, Bali, Las Vegas — nothing usable

Zero real searches each. Bali got a dozen single-channel food leads worth
re-checking: Warung Babi Guling Ibu Oka · Nasi Ayam Kedewatan Ibu Mangku · Ayam
Betutu Men Tempeh · Warung Mak Beng · Warung Wardani · Babi Guling Pak Malen ·
Pasar Ubud · Pasar Malam Gianyar · Tirta Empul.

Kyoto has candidate lists but no searches: Nishiki counters, Demachi Futaba,
Ichiwa and the old counters for Food; Pontocho, Kiyamachi, Yamatoya, Metro,
Takutaku, Urbanguild for Nightlife; Kamo delta, Kurama-to-Kibune, Daimonji,
Fushimi Inari back loop, Hozugawa for Nature; Daitoku-ji sub-temples, Tofuku-ji's
Hojo gardens, the free great halls at the two Hongan-ji for Culture; Funaoka
Onsen, Kobo-san, Tenjin-san, Nishijin, Fushimi's sake district for Experiences.

Beijing and Las Vegas have model-recall pools only, which are worth nothing and
are deliberately not recorded here.

## Never started

Denver · Houston · Dallas · Minneapolis · Chicago · Atlanta · Miami

---

# 7. Per-city steers worth reusing

- **Osaka** — push past Dotonbori to Shinsekai, Tenma, Kyobashi, Fukushima,
  Nakazakicho. Day trips: Nara, Koya-san, Kobe, Himeji.
- **Kyoto** — failure mode is a temple listicle. Say which hall, which garden,
  which hour. Nightlife is the genuinely hard lens.
- **Busan** — coast city, water lens should be strong. Igidae and Galmet-gil
  trails, Taejongdae. Day trips: Gyeongju, Tongyeong, Geoje.
- **Shanghai** — turns over faster than almost any city here and English
  listicles are years stale. Lean on the Concession streets, the Bund, Yuyuan,
  West Bund, Qibao and Zhujiajiao.
- **Beijing** — the hutong bar scene has been repeatedly cleared by facade
  campaigns; many famous names in old guides are gone. Verify small venues hard.
- **Hanoi** — street stalls are the fragile end. Prefer the street or the market
  when the stall is one person.
- **HCMC** — get out of District One. Cholon, District Three's alleys, Binh
  Thanh, Phu Nhuan.
- **Da Nang** — smallest city in the run, most tempting to invent. Hoi An can
  carry several entries.
- **Bali** — most listicle-poisoned destination in the set. Beach clubs and
  jungle cafes are exactly the fragile churn to avoid.
- **Honolulu** — escape Waikiki. Nature is the strongest lens. Several named
  hikes have permit or access rules.
- **Los Angeles** — `area` matters more than anywhere; wrong area is an hour in
  traffic. Check anything in Pacific Palisades or Altadena against the January
  wildfires.
- **San Francisco** — unusual number of well-known closures recently. Verify hard.
- **Las Vegas** — the no-hotel-restaurants rule removes most of the Strip. Go to
  Spring Mountain Road, the Arts District, Fremont East. Nature is excellent and
  underrated.
- **Seattle** — rainy-day coverage should be genuinely strong. Live music has
  real lineage.
- **Denver** — day trips are its superpower; two hours reaches Boulder, Golden,
  Rocky Mountain National Park, Colorado Springs.
- **Houston** — nature is the weak lens, work it harder. Buffalo Bayou, Memorial
  Park, Brazos Bend, Galveston.
- **Dallas** — the honest answer includes Fort Worth and the metroplex.
- **Minneapolis** — smallest US city here; Saint Paul is fair game. Seasons
  matter enormously.
- **Chicago** — deepest neighbourhood bench of any US city. Architecture is the
  culture spine. Blues and jazz rooms with decades behind them.
- **Atlanta** — civil rights history is the strongest culture spine, handle with
  specificity. Buford Highway is a durable district entry.
- **Miami** — nightlife is the most fragile in the US set, and the
  no-hotel-restaurants rule removes much of South Beach.
