# City places research — contributor brief

Hand this file (or the prompt block at the bottom) to another agent or another
session to add cities to `src/data/places/` in parallel. It is self-contained:
everything needed to produce a file that passes the validator is here.

## Claim a slice first

Nine cities are done. Do not redo them:

> Tokyo · Lisbon · Mexico City · Paris · Rome · London · Barcelona · New York · Bangkok

Open slices, one per agent. Take exactly one and say which in your first message
so two agents do not collide:

| Slice | Cities |
| --- | --- |
| **A** | Istanbul, Amsterdam, Madrid, Seoul, Singapore |
| **B** | Berlin, Prague, Vienna, Athens |
| **C** | Buenos Aires, Rio de Janeiro, Marrakech, Cape Town |
| **D** | Sydney, New Orleans, Hanoi, Kyoto |

## What you are building

One JSON file per city of roughly **50 to 60 entries**: the things a genuinely
good local guide would send a visitor to. Restaurants, bars, markets, museums,
parks, hikes, viewpoints, workshops, whole neighbourhoods, day trips.

The app shows **six** of them per plan, chosen against the traveller's brief. So
the target is depth per entry, not row count. Sixty entries with a real reason
attached beats a thousand names, and a thousand names is a thousand rows of
decay with no editorial voice.

**There is no live API behind this.** Nothing re-checks the data at runtime.
Everything you write has to survive on its own for a couple of years, and that
single fact drives every rule below.

## The three phases

Run all three. Skipping the verification phase is the one shortcut that ruins
the dataset.

### 1. Research, five lenses

Do these as five separate passes (in parallel if you can). One general pass
asking for sixty things returns a listicle: the same twelve famous sights plus
filler. Separate lenses force depth where a generalist skips.

| Lens | Count | Must include |
| --- | --- | --- |
| Food | 16 | Restaurants, counters, cafes, bakeries, markets, food halls. Span the price range. At least five genuinely cheap. At least one splurge that is worth it, and say why. No hotel restaurants, no chains a visitor has at home. |
| Nightlife | 11 | Bars with a point of view, listening rooms, live music, late streets. At least two whole districts or streets rather than single venues. At least two genuine live music rooms, not only cocktail bars. |
| Nature | 12 | Named hikes, trails, parks, gardens, waterfront, viewpoints, and day trips that actually leave the city within about two hours each way. At least three named day trips, at least one thing on or by water. |
| Culture | 12 | Museums, galleries, religious buildings, architecture. At least two rainy-day options that work with children, at least two free, at least one contemporary space rather than only historic ones. Say which wing or which hour, because "go to the big museum" is not advice. |
| Experiences | 12 | Baths, workshops, sports, shopping streets, seasonal things, districts to spend an afternoon in. Things you *do*, not things you look at. At least three that are a neighbourhood rather than an address. At least one splurge that is not food or drink. |

**Use web search on every single entry before you include it.** A confidently
invented restaurant is the worst failure this dataset can have, far worse than a
short list. If you cannot confirm a place exists, leave it out and find another.

### 2. Verify, adversarially, in batches of about twelve

Assume every entry is WRONG until you re-confirm it. For each:

1. **Does it exist** under this name, in this city?
2. **Is it permanently closed?** A closed place is worse than an omitted one.
3. **Is the neighbourhood right?** Wrong area sends someone across a city.
4. **Is every claim in `why` supported?** Strip any claim you cannot source, and
   strip any number that crept in.
5. **Is the durability grade honest?** Downgrade anything graded `institution`
   that is actually a recent business.

**Be strict.** You are the only thing standing between a confident invention and
a user standing on a street corner looking at a shuttered building. An entry you
are only *fairly* sure about is a drop. Do not keep it with a hedge.

Report `droppedCount`, `droppedNames`, one short reason each, and
`claimsStripped`. This is not bookkeeping: our first pilot dropped 1 of 64 and
looked great until the counters showed the verifier was simply being lenient.
The strict version then dropped 12 of 63 on one city and stripped 90 claims.
**A verification pass that drops nothing is a verification pass that did not
happen.** Expect to drop somewhere around 10 to 20 percent.

### 3. Assemble

Dedupe across lenses (they overlap), check coverage, mark six openers, and write
the file.

## The entry schema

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

| Field | Rule |
| --- | --- |
| `kind` | one of `restaurant` `bar` `cafe` `market` `sight` `museum` `park` `trail` `viewpoint` `experience` `shop` `neighbourhood` `day-trip` |
| `area` | neighbourhood, or how far out for a day trip |
| `why` | **one or two sentences. No numbers of any kind.** See below. |
| `tag` | one uppercase label, 14 characters max: `MORNING` `EVENING` `LATE` `FREE` `BOOK AHEAD` `RAINY DAY` `DAY TRIP` `CHEAP` |
| `styles` | any of `Food first` `Nature` `Museums` `Nightlife` `With kids` (may be empty) |
| `hobbies` | any of `food` `wine` `music` `museums` `photo` `hike` `spa` |
| `durability` | `institution` \| `stable` \| `fragile`. See below. |
| `priceBand` | `free` \| `cheap` \| `mid` \| `splurge` |
| `timeOfDay` | `morning` \| `afternoon` \| `evening` \| `late` \| `any` |
| `durationHours` | rough hours it eats, including getting there |
| `bookAhead` | boolean |
| `evidence` | what confirmed it exists and roughly how current. Never invent a URL. Not shown to users. |
| `opener` | true for the six you would show someone with no stated preference |

## The two rules that matter most

### Voice, enforced by a lint that will reject your file

- One or two sentences, first person, plain English, warm but dry.
- **No numbers of any kind in `why`.** No prices, no hours, no ratings, no
  distances, no counts. We do not check those at runtime, so we do not print
  them. Spelled-out numbers are fine ("six blocks of knife shops").
- No em dashes, no exclamation marks, no emoji.
- Say **why this one over the obvious alternative**. Never describe what a thing
  is when the name already says it.
- Never claim something is open, currently running, or bookable. You have not
  checked today.

Good: *"Everyone gets sent out to Toyosu for the auction and comes back hungry
and stranded. I come here instead, because the outer market never moved."*

Bad: *"A famous market with over 400 stalls — a must-see!"* (number, em dash,
exclamation, and it says nothing a reader could act on)

### Durability, the load-bearing field

Restaurants close constantly and nothing re-checks this data, so every entry is
graded on how likely it is to still be true in two years:

- **`institution`** — been there decades, or is a public thing that cannot close.
  Markets, parks, trails, viewpoints, temples, museums, whole neighbourhoods.
- **`stable`** — an established business with a long track record.
- **`fragile`** — genuinely good but young, trendy, tiny, or chef-dependent.

**Target at least 70 percent institution or stable. The validator rejects any
file over 30 percent fragile.** Shipped cities run 60 to 80 percent institution.

**Prefer the durable form of a recommendation.** "Golden Gai" outlives any bar
inside it. "Jimbocho" outlives any bookshop. A district cannot close. When a
scene matters more than a venue, name the street.

The app demotes fragile entries once a file passes a year old and stable ones at
two years, so an unmaintained file degrades toward things that cannot close
instead of degrading toward wrong.

## Output

Write to `src/data/places/<slug>.json`, slug lowercased with hyphens
(`mexico-city.json`):

```json
{
  "city": "Istanbul",
  "country": "Turkey",
  "checkedOn": "YYYY-MM-DD",
  "entries": [ ... ],
  "coverage": { "byStyle": {}, "byPriceBand": {}, "byDurability": {}, "byKind": {} },
  "thin": ["any coverage gap worth filling later, rather than inventing an entry to fill it"],
  "dropped_note": "one sentence on what verification removed and why"
}
```

## Validate before you hand it back

```bash
node scripts/ingest-places.mjs src/data/places/istanbul.json --file
```

It checks every rule above and **refuses to write a file that fails**, because a
missing city already degrades honestly to generic shapes while a bad city does
not. Fix what it reports and run it again. It also regenerates the loader
registry, so a passing city is live with no further wiring.

Then run the whole-dataset check (add your city to its `CITIES` list first):

```bash
npx esbuild scripts/verify-places.ts --bundle --platform=node --format=esm --alias:@=./src --outfile=/tmp/vp.mjs && node /tmp/vp.mjs
```

## Report back

Per city: entries kept, dropped count, claims stripped, the durability split,
and anything in `thin` you could not fill. Flag any city where you struggled to
reach fifty entries you were confident in — that is useful signal, not failure.

---

## Copy-paste prompt

> You are contributing to a curated travel dataset in the repo at
> `~/Downloads/checkpoint-repo`. Read `docs/places-research-brief.md` first and
> follow it exactly.
>
> Take slice **[A / B / C / D]** and say which you took before starting.
>
> For each city in your slice, run all three phases: five research lenses with
> web search behind every entry, then a strict adversarial verification pass in
> batches of about twelve, then assembly. Write each city to
> `src/data/places/<slug>.json` and validate it with
> `node scripts/ingest-places.mjs src/data/places/<slug>.json --file` before
> moving on. Do not hand back a city that has not passed the validator.
>
> Three things decide whether this is any good: every entry is a real place you
> confirmed by search, the `why` reads like a person with an opinion and
> contains no numbers, and the durability grades are honest. Expect your
> verification pass to drop ten to twenty percent of candidates. If it drops
> nothing, it did not happen.
>
> Report per city: entries kept, dropped, claims stripped, durability split, and
> any coverage gap you could not fill honestly.
