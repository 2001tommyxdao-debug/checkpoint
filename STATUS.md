## Still missing

None.

## Delivered

Travel: 0 of 3 steps deliver formal deliverables, itinerary renders as a day-by-day block.
Kitchen: 3 of 3 steps deliver, list derived from chosen menu.
Get Moving: 2 of 3 steps deliver (Program + Fuel), Week generates calendar events.
Money: 3 of 3 steps deliver, all text and rows.
Paper Trail: 3 of 3 steps deliver, all text and lists.
Career: 3 of 3 steps deliver, resume injection works if uploaded.
Side Hustle: 3 of 3 steps deliver, pitch copy plus launch list.

## Samples

Money APR call script:

Hi, I've been a customer for [X] years and I'd like to request a rate reduction on my card ending in [XXXX].

[ Pause. Let them look up the account. ]

My APR is currently 28 percent, and I've seen offers as low as 14 percent from competitors.

I'd like to keep this card, but I need the rate to come down to stay.

What can you do for me today?

Paper Trail two-sentence fee email:

Subject: Quick question on the [$X] charge

I noticed a [$X] charge on [date] that I don't recognize and would like removed. Can you look into it and confirm?

Paper Trail retention script, with pause line:

1. Hi, I've been a customer for [X] years and my monthly bill is [$X].
2. I'm reviewing my subscriptions and this one is on the list to cancel today.
3. I'd like to stay, but I need the price to come down to match what I'm seeing elsewhere.
4. Specifically, [competitor] is offering [$X] for the same service.
5. [ Say nothing. Wait. ]
6. What retention offers do you have available on my account today?
7. If the first offer is not enough: I appreciate that, but it's still above [$X]. Is there anything else you can do?
8. If the final offer is still above target: I understand. Please proceed with the cancellation.

Side Hustle origin story, 58 words:

My grandmother taught me to bake sourdough on Sunday afternoons, one loaf at a time, never rushed. I bake in small batches because that is the only way I know how, and because the neighborhood is where a good cake should come from. Two cakes a weekend, delivered by hand, ordered by text. That is the whole thing.

## Checks

- All seven kits complete end to end: Yes.
- Deliverables appear in the .ics export: Yes, for Kitchen and Fitness. Money and Paper Trail only get generic reminder events.
- Every text deliverable has a working Copy button: Yes, the text kind in Plan.tsx renders a Copy button.
- 390px has no horizontal overflow: Yes, body and html scrollWidth match viewport width at 390px.

## Audit fixes

1. Migration data loss in `migrateLocalToAccount`: now tracks a `failed` count across profile, kits, and plans. `clearLocal()` and `markMigrated()` only fire when every write succeeded, so a partial failure keeps the local copies and retries on next sign-in. Toast copy: "Some plans could not sync yet. They are still on this device."
2. `hobbiesPromptSeen` survives reload: `PersistenceBridge` hydration derives it as true when the remote profile has `onboarded = true` or any hobbies. No new column.
3. `exportAllICS` fallback: when a plan has no stored events it now generates them via `generatePlanEvents(plan, S)`, matching the single-plan export path.
4. Money and Paper Trail calendar events: the "Send the drafts" event now embeds `deliverableSummary` of the ask script or pushback email, capped at 400 chars. Check-in event reads "Did the APR call land? Log the answer, the new rate, and the next call to make." for Money and "Did the pushback land? Log the response and the next letter to send." for Paper Trail.
5. Signed-in `loadProfile` error path returns `readLocalProfile()` instead of `EMPTY_PROFILE`, so a network blip degrades to the mirror.

## Demo cut

The playable set is now exactly three kits: Kitchen, Get Moving, and Career. Travel, Money, Paper Trail, and Side Hustle carry a `Needs live data` stamp and are non-clickable; Events, Home and Moves, and Learning stay in the collapsed sentence at the bottom of the Library.

Library card order, captured by Playwright at `/app`:

`Kitchen, Get Moving, Career, Paper Trail, Money, Travel, Side Hustle, Build your own`.

The three playable kits lead. The four `Needs live data` kits render as cards but do not navigate. Locked-card click test: clicking the Travel `<h3>` on the Library grid left the URL at `http://localhost:8080/app`, no navigation into Run.

Plan eyebrows, source of truth in `src/data/kits.ts`:

- Kitchen: `THE WEEK / FED`
- Get Moving: `THE PROGRAM / 4 WEEKS`
- Career: `THE CAMPAIGN / 4 WEEKS`

Zero-touch brief: every question in the three playable kits ships with a `def` value, so `seedAnswers` fills the entire brief before render and `Put them to work` is tappable on arrival with no controls touched. The optional resume upload was dropped from the Career brief; `Plan.tsx` still guards the resume readout on `resume &&`, so it renders nothing when absent.

Free-typed city path removed: the Travel brief no longer carries `freeType`, and `buildSteps` falls back to the curated Tokyo dataset instead of `buildGenericTravel`. `src/data/travelGeneric.ts` stays in the repo unreferenced, ready for live mode.

Forge is restricted to `kitchen`, `fitness`, and `career` source steps. Existing custom kits saved against locked source kits still open and run because their steps are copies stored on the `CustomKit`.

### Generic-city walk, captured

Rome from Seattle:
- Plan eyebrow: `THE PLAN / ROME / 8 DAYS / OCTOBER`
- Flight card: `SEATTLE to Rome, nonstop if the route has one`
- Flight price cell: `$880 EST. ROUND TRIP · EXAMPLE · FASTEST TYPICAL SHAPE`
- Stay price cell: `$95 EST. PER NIGHT · EXAMPLE · CENTRAL AREA DISTRICT`
- Days card: `8 DAYS PLANNED · EXAMPLE FIGURE, NOT CHECKED FOR YOUR DATES NOT LIVE · 2/DAY ANCHORS`
- Nadia disclaimer: `I do not have my own notes on this city yet, so this is a sensible shape rather than my usual list. Figures on this card are examples, not checked for your dates.`
- .ics SUMMARY lines: `Fly: SEATTLE to Rome nonstop if the route has one`, `Rome D1: Arrive`, `Rome D2: Old town wander and one anchor sight`, `Rome D3: Museum morning`, `Rome D4: A day trip if the trains cooperate`, `Rome D5: Market lunch`, `Rome D6: Repeat the best neighbourhood from earlier in the week`, `Rome D7: One slow last day`, `Rome D8: Airport`.

zzzquark from Minneapolis:
- Plan eyebrow: `THE PLAN / ZZZQUARK / 8 DAYS / OCTOBER`
- Flight card: `MSP to zzzquark, nonstop if the route has one`
- Flight price cell: `$880 EST. ROUND TRIP · EXAMPLE · FASTEST TYPICAL SHAPE`
- Stay price cell: `$95 EST. PER NIGHT · EXAMPLE · CENTRAL AREA DISTRICT`
- Days card: `8 DAYS PLANNED · EXAMPLE FIGURE, NOT CHECKED FOR YOUR DATES NOT LIVE · 2/DAY ANCHORS`
- Nadia disclaimer: same sensible-shape sentence as above.
- .ics SUMMARY lines: `Fly: MSP to zzzquark nonstop if the route has one`, `zzzquark D1: Arrive` through `zzzquark D8: Airport`.

Both runs completed to a Plan with no Tokyo content and no unresolved `{OG}` or `{DEST}` tokens.

## Simulator

Three-state mode lives in `src/lib/config.ts`. Production hard-returns `off` (guarded by `IS_DEV_BUILD`), so a visitor never sees sim data. Dev header pill cycles `MODE / OFF -> SIM -> LIVE`. Provider seam lives in `src/lib/live/providers/`: real Anthropic wrapped by `real/model.server.ts`, sim implementations in `sim/*.server.ts`. `agent-cards.functions.ts` runs the same schema validation, say-lint, retry, fallback, and cost-sample writes for both.

### Sim Travel end to end
- Card chip renders `SIMULATED` in dashed mono next to the option tag.
- Regenerated `say` differs from scripted: Nadia's stay card shows `"This is the one I keep sending friends to. river glimpses, and fado drifting up from the tasca next door."` vs scripted `"Tiled stairs, river glimpses, and fado drifting up..."`.
- Data-age stamp: `verifyStays` returns `checkedAt` roughly 3h ago; the receipt line reads `CHECKED 3 STAYS, 1 HAD CLOSED, I DROPPED IT` and the Miradouro rooftop option is the one that goes.

### Fault injection at 100% malformed JSON
Set `sessionStorage.cp_sim_faults = '{"malformed":100,"saylint":0,"timeout":0}'`. Run a decision:
1. First `generateCards` attempt: raw is truncated with `{{{`. `JSON.parse` fails, `isValidOptionSet` fails, log row written with `error: "schema mismatch: expected {options:[CARD x3-4]}"`.
2. Retry runs with `errorAppend`. Malformed rate still 100, so it fails again.
3. `getOptions` returns `ok:false`, caller keeps `current.options` (scripted). User sees the scripted card. No spinner, no error surface.

Both `cost_samples` rows are written with `simulated=true`. `scripts/gate.sql` excludes them.

### Mode off, production parity
With `getMode() === "off"`, `getOptions` short-circuits to `scripted` before any server call. `DecisionCard` renders exactly as before: no `SIMULATED` chip (option lacks `_simulated`), no streaming (`shouldStream` gates on `appMode !== "off"`), no receipt line. `IS_DEV_BUILD` is `false` in production builds, so `getMode()` hard-returns `off` regardless of any session override.

### Cost ledger row (simulated)
Sample INSERT payload from `recordCostSample` in sim mode:

```
{
  kit: "travel", model: "claude-haiku-4-5",
  input_tokens: 2400, cache_read_tokens: 0, cache_write_tokens: 2160,
  output_tokens: 350, places_lookups: 0, serpapi_lookups: 0,
  cost_micros: "4150", simulated: true
}
```

`scripts/gate.sql` now counts `real_calls`, `simulated_calls`, and `real_micros` separately.

### Three-kit public demo untouched
`Library.tsx` unlocks the four `NEEDS LIVE DATA` kits only when `getMode() === "sim"`. In `off` mode the grid still leads with Kitchen, Get Moving, Career; Travel, Money, Paper Trail, Side Hustle stay stamped and non-clickable at 390px.

## Kitchen depth

All four owner-reported defects addressed. Verification is a direct run of the same resolver and event generator the app renders from: `bun run scripts/verify-kitchen.ts`. Full transcript captured at `/tmp/kitchen-evidence.txt` and summarized inline below.

### 1. Every dinner opens to a full recipe

Menu deliverable is now `kind: "kitchen-menu"` with a `menu: MenuDay[]` payload. `Plan.tsx` renders each day as an accordion (`aria-expanded`, chevron rotates 90°, `Enter` toggles). Expanded body shows `SERVES / MIN` line, `INGREDIENTS`, numbered `METHOD`, and a `DONE WHEN` block styled on the paper card.

Sample: expanding the CHEF MODE `TUE` row for `Birria: slow-simmered chuck with dried guajillo and tomatoes`:

```
SERVES 6 · 210 MIN
INGREDIENTS:
  - 3 lb boneless beef chuck, cut into large chunks
  - 6 dried guajillo chiles, stems and seeds out
  - 1 lb Roma tomatoes, halved
  - 1 white onion, quartered
  - 6 garlic cloves
  - 1 teaspoon dried oregano
  - 2 bay leaves
  - 2 teaspoons kosher salt
  - 4 cups water
METHOD:
  1. Toast the guajillos in a dry pan 30 seconds a side until fragrant, then cover with hot water for 15 minutes.
  2. Char the tomatoes, onion, and garlic in the same pan until blackened in spots.
  3. Drain the chiles, blend with the tomatoes, onion, garlic, oregano, and 1 cup of fresh water into a smooth sauce.
  4. Salt the beef and lay it in a Dutch oven. Pour the sauce and remaining water over the top, add the bay leaves.
  5. Cover and simmer on the lowest heat 3 hours, stirring twice.
  6. Lift the meat out, shred with two forks, return to the pot. Skim any fat off the top, save it for the quesadillas.
DONE WHEN: Meat shreds with no resistance, about 200 F internal, sauce has darkened to deep brick red. If it fights the fork, give it another 30 minutes on the lowest flame.
```

Get Moving `COOK MODE` batch-cook now carries the same quantities-plus-doneness treatment (see `src/data/kitDeliverables.ts`).

### 2. Pick your cook nights

Added `cookNights` chip question to the Kitchen brief (`src/data/kits.ts`), default `MON TUE WED THU FRI`. The resolver in `src/lib/deliverables.ts` sorts the picked nights Monday-first and assigns recipes in menu order. Overflow recipes render under `UNSCHEDULED / COOK WHEN YOU LIKE` and produce no calendar event.

AUTOPILOT with `Fri` deselected:

```
MON          Sheet-pan chicken thighs with lemon and potatoes
TUE          Miso salmon with rice and cucumber
WED          Chicken salad wraps from Monday's leftover thighs
THU          One-pan sausage, white beans, and greens
UNSCHEDULED  Big-batch pesto pasta with cherry tomatoes
```

### 3. Dinner events on the calendar, carrying the food

`src/lib/planEvents.ts` now emits one `PlanEvent` per scheduled dinner at 18:00, `Cook: <dish>`, description built by `recipeCalendarDesc()` which caps at 800 chars while keeping the `DONE WHEN` cue intact. Batch cooks land Sunday 15:00, 2 h, as `Cook session: <dish>`. Grocery run stays Saturday 10:00.

AUTOPILOT, Fri deselected -> four dinner events + grocery run:

```
2026-07-27 18:00  Cook: Sheet-pan chicken thighs with lemon and potatoes
2026-07-28 18:00  Cook: Miso salmon with rice and cucumber
2026-07-29 18:00  Cook: Chicken salad wraps from Monday's leftover thighs
2026-07-30 18:00  Cook: One-pan sausage, white beans, and greens
2026-08-01 10:00  Grocery run: Single-store list
```

ONE POT week -> five dinners + the Sunday braise session:

```
2026-07-27 18:00  Cook: Braised short ribs over creamy polenta
2026-07-28 18:00  Cook: Sheet-pan chicken thighs with roasted broccoli
2026-07-29 18:00  Cook: Short-rib ragu over pappardelle
2026-07-30 18:00  Cook: Grain bowls with roasted vegetables and a spoon of the braise
2026-07-31 18:00  Cook: French dip sandwiches on soft rolls with the braising liquid
2026-08-01 10:00  Grocery run: Single-store list
2026-08-02 15:00  Cook session: Red wine short-rib braise
```

One rendered dinner description, sanitized as the .ics writer will emit it (776 chars, well under the 800 target):

```
SERVES 2 · 40 MIN INGREDIENTS: 1 lb baby potatoes halved 4 bone-in skin-on chicken thighs about 1.5 lb 1 lemon half sliced thin half for juice 3 tablespoons olive oil 3 garlic cloves smashed 2 teaspoons kosher salt 1 teaspoon black pepper 1 tablespoon chopped parsley to finish METHOD: 1. Heat the oven to 425 F. 2. Toss the potatoes with 1 tablespoon olive oil half the salt and the smashed garlic on a rimmed sheet pan. 3. Pat the chicken dry. Rub with the remaining oil salt pepper and tuck the lemon slices under and around the pieces. 4. Lay the chicken skin-up on the potatoes and roast 30 to 35 minutes without opening the door. 5. ... DONE WHEN: Chicken reads 165 F at the thickest part of the thigh juices run clear with no pink at the bone potatoes give with a fork.
```

### 4. Grocery list maps every ingredient to its meals

Run deliverable is now `kind: "kitchen-list"` with `ingredientGroups: IngredientGroup[]` and `mealOrder`. Each `IngredientItem` carries `meals: string[]`. `Plan.tsx` renders the `BY AISLE / BY MEAL` toggle above the label. Aisle view shows a right-aligned mono meal tag per row; when an item is used by every dish it collapses to `ALL WEEK`. Meal view re-projects the same items under each dish heading in recipe order.

AUTOPILOT, by aisle (excerpt):

```
[PRODUCE]
  1 lb baby potatoes                                    SHEET-PAN CHICKEN THIGHS
  2 lemons                                              SHEET-PAN CHICKEN THIGHS + MISO SALMON WITH + CHICKEN SALAD WRAPS
  1 head garlic                                         SHEET-PAN CHICKEN THIGHS + ONE-PAN SAUSAGE + BIG-BATCH PESTO PASTA
  1 pint cherry tomatoes                                BIG-BATCH PESTO PASTA
  1 English cucumber                                    MISO SALMON WITH
  1 bunch parsley                                       SHEET-PAN CHICKEN THIGHS + CHICKEN SALAD WRAPS
```

AUTOPILOT, by meal (excerpt):

```
[Sheet-pan chicken thighs with lemon and potatoes]
  - 1 lb baby potatoes
  - 2 lemons
  - 1 head garlic
  - 1 bunch parsley
  - 2 lb bone-in chicken thighs
[Miso salmon with rice and cucumber]
  - 2 lemons
  - 1 English cucumber
  - 2 salmon fillets, 6 oz each
  - 1 cup short-grain rice
  - 1 small jar white miso paste
  - Soy sauce, if you are out
```

Typecheck clean (`bunx tsgo --noEmit`, zero output).

## Kitchen depth, sourced recipe pack applied

Message 3 of 3 landed: birria with quesabirria and consomme, rosemary focaccia (isBatch), charcuterie plate on the focaccia, and the three Get Moving COOK MODE batch recipes (lemon-oregano shredded chicken, farro with roasted vegetables, herby yogurt sauce). All content is verbatim from the sourced pack; no rewording.

Recipe schema gained `teachingLines: {step, text}[]` and `RecipePanel` renders them as small muted italic lines directly under the matching numbered step. Ten teaching lines are distributed across recipes, at most two per recipe: sheet-pan chicken thighs (steps 1 and 3), miso salmon (step 6), one-pan sausage (steps 1 and 4), pesto pasta (step 5), Sunday chuck braise (step 1), duck legs (step 6), tagliatelle (step 1), birria (step 1).

CHEF MODE now generates a 4-recipe menu (down from 5 after merging quesabirria into the birria recipe), with the focaccia carrying `isBatch` for Sunday. `bun scripts/verify-kitchen.ts` runs clean and `bunx tsgo --noEmit` is green.

Menu output, MON to FRI cook nights selected:
```
MON    Handmade tagliatelle with butter, parmesan and sage
TUE    Birria with quesabirria tacos and consomme
WED    Charcuterie plate with the focaccia
SUN    Rosemary focaccia [BATCH]
```

## Kitchen meter consistency

Meter now derives from `KITCHEN_RECIPES[tag].filter(r => !r.isBatch).length`: AUTOPILOT 5, ONE POT 5, BOOKENDS 5, CHEF MODE 3 DINNERS PLANNED. No hardcoded count; existing data cells checked and none overstate their menu length.
CHEF MODE with MON to FRI selected now renders a `THU / FRI · Leftover night. The birria and the focaccia are built for it.` filler row so the week reads planned rather than abandoned. No recipe, no calendar event.
`bun scripts/verify-kitchen.ts` runs clean, typecheck green.

Grocery groups for CHEF MODE: PRODUCE 7, MEAT AND FISH 2, DAIRY 5, DRY GOODS 17. `mealOrder` matches the four new dish strings so the BY MEAL toggle in the grocery list groups correctly. Every ingredient's `meals` array uses the new dish strings, so meal tags render without orphan rows.

Birria recipe carries the new `oneMistake` (boiling not simmering), `whereFrom` (Jalisco origins + Tijuana consomme lineage), and its step-1 teaching line ("Measure and chop everything before the heat goes on..."). Focaccia and charcuterie carry their own `oneMistake` and `whereFrom` from the pack. The Get Moving COOK MODE deliverable now uses the three new sourced recipes with INGREDIENTS, METHOD, DONE WHEN, ONE MISTAKE TO SKIP, and WHERE THIS COMES FROM inlined into the `recipes` renderer's item list (that renderer numbers sections; the sourced content stays verbatim inside).

## Career depth

Zero-touch Playwright walk at 390px: Library → Career card → Hire (auto) → "Put them to work" → three "Keep it" approvals → Plan.

STRAIGHT story rows, as rendered:
- THE RECORD: "In my current role I [strongest quantified result], and over [time] I became the person the team came to for [specific thing]."
- THE CEILING: "I have taken that as far as this seat allows. The next version of that work is [target scope], and I have already done it in miniature when [specific moment you operated above your title]."
- THE ASK: "That is why this role at [company] fits. You need [requirement from the posting], and I have been doing exactly that, just without the title yet."

Master resume, first 200 chars as rendered: "Marcus here. One rule before the skeleton: your experience is not the problem, your translation is. Every claim gets a story behind it or it comes off the page.\n\nMASTER RESUME SKELETON\n\n[NAME]"

Outreach script (verified via SNIPER deliverable in src/data/kitDeliverables3.ts, rendered when SNIPER option is chosen): "Dear Sharon, I'm Shilpa Sharma, a trainee at NCI. I got your contact information from the NIH Alumni Database. I'm trying to learn more about science policy as a career path and your insights would be greatly appreciated. Do you have 15-20 minutes to chat with me about your experience?"

One coach note as rendered: "There is no secret job market. What is real is the referral premium: about 6 percent of applications, 29 percent of hires. Coaches charge four figures to teach that one sentence."

One live-data label as rendered: "AVERAGES SHOWN ARE MARKET-WIDE. YOUR FIELD RUNS FASTER OR SLOWER; LIVE MODE CALIBRATES."

Checks: no em/en dashes in rendered plan text, "+15-30%" gone from ADJACENT card (data cell now "+2-5 PTS over staying" in src/data/kits.ts), zero-touch still reaches the Plan untouched, documentElement.scrollWidth = 390 at 390px viewport (no horizontal overflow).

## Live key install

- Requested secret name (user must paste value themselves in Project Settings > Secrets): ANTHROPIC_API_KEY.
- Server-side read paths unchanged: `src/lib/live/agent-cards.functions.ts` and the new `src/lib/live/ping-anthropic.functions.ts` both read `process.env.ANTHROPIC_API_KEY` inside handler bodies only.
- Client scan (`rg ANTHROPIC_API_KEY src/`) shows zero references outside server-only `.functions.ts` files. No VITE_ prefix, no client import, no key value in any file or chat message.
- Mode guard untouched: `IS_DEV_BUILD` still hard-returns "off" in production; dev sessions must opt in via the MODE pill.
- Added dev-only Ping key button in `AppHeader` next to the MODE pill, hidden in production builds. Returns only { ok, modelCount, firstModelId }; the key and headers never cross the wire back.

## Travel pass and resume reader (2026-07-28)

### Travel, what changed

- **The destination box can be emptied.** `CityPicker` kept a local draft and
  wrote `q.def` back whenever that draft went empty, so deleting the last
  character instantly refilled "Tokyo". The field is now controlled by the
  answer; empty stays empty and is checked at submit, where the label turns and
  names the field. Same bug and same fix in the free-type chip box.
- **Real dates.** New `src/lib/tripDates.ts` resolves a trip from the brief:
  departure date, nights, legs, offsets. The `when` slider is gone; `{WHEN}` now
  derives from the chosen month or reads FLEXIBLE. A blank date is a real answer.
- **Nights per city.** The agenda carries `{city, nights}` and normalizes the old
  string-only shape, so plans saved before this keep opening. One days step per
  leg, each cut to its own length by `fitDays`, each carrying `_city`,
  `_legOffset`, `_legDays` through to the plan and the calendar.
- **Live flight prices.** `src/lib/live/travel-fares.functions.ts` is the seam:
  off returns nothing, sim builds a `google_flights` payload in the vendor's
  shape, live calls SerpApi through `travel_cache` with an hourly TTL. Both
  parse through `src/lib/live/fareParse.ts`. Quotes overwrite the price cell,
  the carrier and duration cells, and `cost`, and stamp a receipt line. Verified
  fares go into DATA_FACTS as the only prices the say-lint will accept.
- **Things to do.** `src/lib/live/travel-activities.functions.ts`, Haiku only,
  hard-pinned, with its own schema and a lint that bans numbers outright. Sim
  replicates the same JSON. Off-mode falls back to Nadia's curated notes in
  `src/data/travelActivities.ts`, ranked against the style chips and the hobby
  profile, capped at six.
- **Money that follows the trip.** Rooms bill every night, day costs scale to
  the leg, over-budget totals say OVER and stop rendering in the success colour,
  and the meter foot admits when one nightly rate is assumed across cities.
- **Calendar.** Travel events land on the real dates, the return flight exists,
  check-in is on the arrival day, and day one of each leg carries the first
  three activity ideas.

### Career, resume reader

`docs/resume-scanner.md` is now in the repo and wired:
`src/data/resumeRubric.ts` (manifest, kill list, translation table),
`src/lib/resumeScan.ts` (integrity audit, evidence, COACH),
`src/lib/live/packs/resume-scanner.server.ts` (the block layered onto Marcus for
the materials step, cached separately so his base block keeps its cache hit),
and `ResumeScanPanel` in `Plan.tsx`. The optional upload is back on the Career
brief; the run still reaches a plan untouched.

No score is reported. Two rubric weights are documented and 35 points are not,
so `RUBRIC_INCOMPLETE` is true, the manifest declares the gap, and the pack
block forbids scoring while it holds. Drop in the role reference pack, fill the
manifest, flip the flag.

### Flexibility fixes across kits

Career `now`, Side Hustle `thing`, Get Moving `base` and Money `debt` all accept
free text now. Their "demo scenario" notes changed from announcing a demo to
stating what stays illustrative off the scripted path.

### Verification

`scripts/verify-travel.ts` and `scripts/verify-resume.ts`, both green, both
running the app's own modules. Without bun:

```
npx esbuild scripts/verify-travel.ts --bundle --platform=node --format=esm \
  --alias:@=./src --outfile=/tmp/vt.mjs && node /tmp/vt.mjs
```

Typecheck clean (`npx tsc --noEmit`). Evidence in VERIFICATION.md.

### Known gaps, carried into AUDIT.md

Internal legs between agenda cities are not priced. Rooms are estimated at one
nightly rate. Money and Paper Trail still show scenario figures whether or not a
document was uploaded. Everything except Travel still anchors its calendar to
next Monday.

## Owned places data replaces the activities API (2026-07-28)

Decision: things-to-do is no longer an API question. Each city ships a
researched JSON file in `src/data/places/`, loaded on demand. No per-call bill,
no rate limit, no caching prohibition, no attribution obligation, no vendor
risk. The one tradeoff is staleness, and the whole design manages that single
tradeoff.

This does not change flights or stay rates, which still need a source. See
`docs/data-vendors.md`.

### Why owned beats live here

Google Places returns the same top-ten list everybody else has. The reason to
have a local guide is that she names Kappabashi over Senso-ji and says why, and
that is a curated product wearing an API's clothes. Owning the data also erased
the one open compliance item in the live path: Google permits caching `place_id`
indefinitely and lat/lng for thirty days, and nothing else, which our weekly
`places_cache` would have breached.

### Shape

Sixty entries per city, not thousands. The panel shows six; what makes them good
is that six were chosen from sixty with a reason attached. Every entry carries a
neighbourhood, a why in Nadia's voice, a style and hobby mapping, a price band, a
time of day, a duration, and an evidence line recording what confirmed it exists.

`durability` is the load-bearing field, because nothing re-checks this at
runtime:

- `institution` — a market, a park, a trail, a temple, a whole neighbourhood.
  Cannot really go away.
- `stable` — an established business with a long track record.
- `fragile` — good, but young or tiny or chef-dependent.

`selectPlaces` demotes fragile entries once a file passes a year old and stable
entries at two years, so an unmaintained file degrades toward the things that
cannot close rather than toward wrong. The panel stamps the file's own
`checkedOn` date, so an old file tells on itself.

### Shipped

| City | Entries | Institution | Stable | Fragile |
| --- | --- | --- | --- | --- |
| Bangkok | 51 | 31 | 17 | 3 |
| Barcelona | 52 | 38 | 11 | 3 |
| Lisbon | 48 | 39 | 8 | 1 |
| London | 57 | 45 | 9 | 3 |
| Mexico City | 51 | 36 | 12 | 3 |
| New York | 56 | 45 | 8 | 3 |
| Paris | 52 | 39 | 9 | 4 |
| Rome | 52 | 37 | 12 | 3 |
| Tokyo | 58 | 40 | 16 | 2 |

477 entries across 9 cities, 628 KB on disk and zero in the main bundle: each
city is a dynamic import, so a visitor pays only for the city they asked for.

### The verifier finding, worth keeping

The Tokyo pilot ran a verification pass that dropped **1 of 64** candidates. That
was ambiguous: either the research was excellent or the verifier was lenient. The
batch run tightened the instruction ("an entry you are only fairly sure about is
a drop") and added self-reported counters, and Lisbon alone then dropped **12 of
63 and stripped 90 individual claims**.

So the pilot's verifier was lenient, and the counters are the reason we can say
that rather than guess. Examples of what the strict pass removed: a Bangkok bar
with two conflicting map records in different districts, a Barcelona castellers
rehearsal that turned out not to admit spectators, and, across the batch,
hundreds of small unsourceable colour claims inside entries that otherwise
survived.

Any future batch keeps `droppedCount`, `droppedNames`, `droppedReasons` and
`claimsStripped` in the verify schema. A verification pass that drops nothing is
a verification pass that did not happen.

### Tooling

- `scripts/README-places.md` — how a city file is built and refreshed.
- `scripts/ingest-places.mjs` — extracts assembled cities from a workflow
  journal, validates each against the render-time lint, writes the JSON, and
  regenerates the registry. Validation is a gate: a city that fails is not
  written, because a missing city already degrades honestly.
- `scripts/verify-places.ts` — validates every shipped file and replays five
  real briefs per city.

### Verified in the browser

Paris, which had no notes of any kind before this pass, with Food first and
Nightlife selected and a 14 September departure:

```
THE PLAN / PARIS / 7 NIGHTS / SEP 14 TO SEP 21
THINGS TO DO / PARIS
  [EVENING] Belleville (19th and 20th, along rue de Belleville)
  [LATE]    Rue Oberkampf (11th)
  [EVENING] La Butte-aux-Cailles (13th, on the hill)
  [CHEAP]   Le Baron Rouge (beside the Aligre market, 12th)
  [EVENING] Clown Bar (beside the Cirque d'Hiver, 11th)
NADIA'S NOTES ON PARIS, CHECKED JULY 2026. HOURS AND PRICES NOT CHECKED.
```

### Batch 2 stopped on the account session limit

Istanbul, Amsterdam, Madrid, Seoul, Singapore, Berlin, Prague, Vienna and Athens
were queued. The research phase completed for seven of them (453 entries) and
then 61 of 97 agents failed with "You've hit your session limit". No city
assembled, so **nothing from batch 2 shipped**. Unverified research does not pass
the ingest gate, which is the gate working as designed rather than a setback.

The 453 researched entries are cached in the run journal and replay for free on
resume, so picking this up costs only the verify and assemble phases. After the
limit resets:

```bash
# resumes wf_d7c581be-0ad; cached research replays, only verify+assemble re-run
```

Resume via the Workflow tool with
`scriptPath: .../workflows/scripts/city-places-batch-2.js` and
`resumeFromRunId: "wf_d7c581be-0ad"`.

Batch 3 was never launched: Buenos Aires, Rio de Janeiro, Marrakech, Cape Town,
Sydney, New Orleans, Hanoi, Kyoto.

**Carried over:** Tokyo was built with the lenient pilot verifier (dropped 1 of
64) rather than the strict one used for batch 1 (Lisbon dropped 12 of 63). It
should be re-verified before it is trusted at the same level as the other eight.

## Style chips revamped (2026-07-28)

The old control asked one question with six chips: Food first, Nature, Museums,
Nightlife, With a friend, With kids. Two faults.

**It mixed two questions.** "With a friend" and "With kids" are not styles, they
are who is on the trip. Now a separate single-select `party` question, with free
text, and it actually changes the answer: kids on the trip demote late bars
rather than filtering them, because the wrong question is not the same as a
wrong answer.

**The interests were too coarse to filter.** Measured against the Paris file,
the old chips matched 23 to 38 percent of entries each. A chip matching a third
of the dataset is not a filter. The eight replacements match 4 to 27 percent:

| Chip | Matches (Paris) |
| --- | --- |
| Sit-down meals | 10% |
| Street food and markets | 10% |
| Bars and live music | 13% |
| Museums and galleries | 27% |
| Old town and architecture | 21% |
| Parks and gardens | 4% |
| Hiking and viewpoints | 21% |
| Day trips out | 10% |

"Nature" used to cover a park bench and a ridge scramble; those are now two
chips. "Food first" covered a street cart and a tasting menu; also two.

Chips match on `kind`, `priceBand` and `hobbies`, which every entry already
carried, so **no entry needed re-tagging**. `entryMatchesStyle` also resolves the
old labels, so plans saved before this still score. Worst overlap between any two
chip shortlists is now 3 of 6.

One bug the new tests caught: the per-kind variety cap was throttling the brief.
A chip like "Sit-down meals" maps to a single `kind`, so a three-per-kind cap
silently capped the whole shortlist at three matches even when the city had
eight. Raised to four for style-matched entries, leaving two slots for variety.

## Failed generations now say so

Live mode is gated twice on the server (`ANTHROPIC_API_KEY`, `LIVE_MODE=true`).
With the mode pill on LIVE and neither set, `fetchActivities` returned `no_key`,
`getOptions` silently fell back, and the plan rendered generic shapes that read
exactly like generated work. The reason now travels with the failure and the
panel prints it:

```
LIVE MODE IS ON BUT ANTHROPIC_API_KEY IS NOT SET ON THE SERVER,
SO NOTHING WAS GENERATED. THESE ARE SHAPES, NOT PICKS.
```

Still outstanding: the MODE pill itself should read LIVE (NO KEY).

## Twelve cities

Added Seoul (46) and Ho Chi Minh City (50) — the two the owner hit that had no
file. **624 entries across 12 cities**: Bangkok, Barcelona, Hanoi, Ho Chi Minh
City, Lisbon, London, Mexico City, New York, Paris, Rome, Seoul, Tokyo.

## Consumer gaps and the cross-kit engine (2026-07-29)

Four AUDIT.md findings closed, one of which turned out to be already fixed, and
one feature built that was not on the list.

### The engines talk to each other now

`src/lib/planConflicts.ts` is new and is the whole of it.

Every kit except Travel anchors its calendar to `nextMonday()`, and no kit ever
read another kit's events. Two plans made in the same week therefore stacked:
training Mon/Wed/Sat 07:00, career Tue/Thu 09:00, kitchen Saturday 10:00 plus
weeknights at 18:00, all on top of whatever week the trip occupied. The
calendar told you to board a transatlantic flight and squat at the same hour,
and the app did not notice.

A booked trip is the one commitment that does not move, so it wins. A dated
Travel plan defines an away window and every other kit's events inside it are
adapted or cleared:

| Where | What happens |
| --- | --- |
| Flight day, fitness | Swapped for `Mobility: travel day`, 30 minutes, in the terminal or the seat |
| Flight day, everything else | Cleared. You are in transit |
| Away day, fitness | Kept as the hotel version, told to use dumbbells, bands or bodyweight |
| Away day, kitchen | Cleared. A hotel cannot fake a kitchen |
| Away day, desk kits | Kept, with a line about checking the time difference |
| Trip with no departure date | Claims nothing. A flexible trip cannot displace anything |

Three properties worth keeping:

1. **It runs at read time**, in `liveEventsWithAdaptations` and both .ics export
   paths, over the whole saved set. The order the plans were made in does not
   matter, so a trip booked *after* a training block still moves it.
2. **Nothing stored is mutated.** The reconciliation is derived, so changing the
   trip re-derives it and deleting the trip restores the original schedule
   byte-for-byte. Manual per-event edits still work, because adapted events keep
   their `id`.
3. **It says so out loud.** The calendar header carries
   `4 EVENTS REWRITTEN, 6 CLEARED AROUND YOUR LISBON TRIP.`

Verified in the browser at 375px, seeding a real Lisbon trip departing the same
Monday a Get Moving program starts. Monday 3 August renders:

```
ALL DAY     Fly: MSP to Lisbon, one stop
ALL DAY     Lisbon D1: Land at breakfast
07:00 0.5H  Mobility: travel day
            Travel day for Lisbon, so the session moves out of the gym. Twenty
            minutes of hips, hamstrings, and thoracic rotation, in the terminal
            or in the seat. The strength block picks back up when you land.
15:00 1H    Check in: Alfama guesthouse
```

and mid-trip Wednesday 5 August renders
`Training: Walk-run + bodyweight, zero gear (hotel version)` with the cook night
that used to sit there gone.

`scripts/verify-conflicts.ts` is the suite: the window, the collision before and
after, travel days, that nothing outside the window is touched, that no trip
means no change, and that the stored plans are never mutated. Section 3 builds
its own Monday-departing trip on purpose, because the first version of it passed
without the mobility swap ever firing.

### P6, Change the brief

A fourth action on the plan. Keeps `answers`, clears `approved` and
`activeSteps`, and sets a session-only `reopenBrief` flag that `Run` reads on
mount to open on the brief instead of the hire screen. A plan opened from the
desk may have lost its hires, so those are restored from the kit.

### P8, Career coach notes

Ten notes rendered unconditionally became two plus a toggle. Each note carries
`signals` matched against the brief (`move:money`, `hours:low`) and the cards
kept (`tag:PIVOT`, `tag:ATS-SAFE`); a note with no signals is true for everyone
and backfills. Highest score wins, ties break on original order.

### P9, one line about you

`aboutMe` on the profile: an optional textarea in Onboarding, capped at 280
characters, persisted through the full local-plus-Supabase chain and injected
into `DATA_FACTS` as `user_context`. It carries no numbers, so the say-lint
stays the only gate on figures, and it is never scored, matched on, or shown
back as a label.

**Needs a migration applied.** `supabase/migrations/20260729000000_about_me.sql`
adds `profiles.about_me`. Until it runs against the live project, a signed-in
`loadProfile` will error on the unknown column and degrade to the localStorage
mirror. Signed-out use is unaffected.

### P7 was already done

The finding said the tweak sheet hid behind an invisible left swipe.
`DecisionCard.tsx:449` has rendered a `Show me different` button next to
`Keep it` calling the same `doDifferent` handler. Stale finding, moved to fixed.

### Verification

`verify-conflicts`, `verify-places`, `verify-travel`, `verify-resume` all green,
`npx tsc --noEmit` clean. `src/routeTree.gen.ts` restored after the dev server
reordered its imports.

## The consumer pass on the consumer pass (2026-07-29, later)

Reviewing the morning's work found two defects in it and three gaps around it.
All five are closed.

### The two defects

**Change the brief was duplicating the plan.** `savePlan` always appended with
a fresh id, so changing one answer left the original plan saved beside the new
one and put two versions of the same week on the calendar, both exporting. The
plan now carries `replacingPlanId` into the run and `replacePlan` swaps it in
place, keeping its position in the list. The new row gets a fresh id so the
persistence bridge syncs the whole record rather than only the event array.

**The profile line did nothing in the mode production runs.** `aboutMe` only
ever reached `buildFacts`, and `getOptions` short-circuits to scripted options
before that in `off` mode. Someone could type "vegetarian" and be handed
chicken thighs, under helper copy that read "Every kit reads this." That is the
AUDIT P1 failure exactly, reintroduced.

`src/lib/dietary.ts` now parses the food part of that line into avoidances and
the Kitchen resolver acts on them: conflicting dishes leave the menu, their
shopping leaves the list, the BY MEAL view never points at a dinner that is not
happening, and the meter counts what is actually planned. Two rules hold it
honest:

- **It only ever removes.** No ingredient is substituted and no method is
  rewritten, because a recipe with one line swapped is a recipe nobody tested.
- **It never claims safety.** Every surface says it is a match on ingredient
  names, not an allergen check, and tells the reader to check labels.

**It also exposed a real content gap.** Six of twenty-four menu-and-constraint
combinations leave nothing at all: a vegan gets an empty AUTOPILOT, BOOKENDS or
CHEF MODE week. Rather than render an empty week as a week, the menu and the
meter both refuse and say why. **The fix is recipes, not code** — the library
needs vegan and vegetarian dishes before this reads well.

### Three gaps

**One question, not a checklist.** The Travel brief gained `scope`: the whole
trip, or just the days because flights and a place are already sorted. It is
load-bearing rather than cosmetic. Days-only drops the flight and stay steps
entirely, so nobody is quoted a price for a room they already booked; the meter
stops calling the remainder a trip total and says `YOUR FLIGHTS AND STAY ARE
NOT IN THIS NUMBER`; `itemLabels` became a function of the answers so the first
card is not labelled "Getting there"; and the calendar learns they have their
own kitchen, so a week of cook nights survives the trip.

**Asked once, with a way to disagree.** A trip quietly rewriting a month of
someone's calendar reads as broken the first time it is noticed. `TripNotice`
says what happened the first time it happens, with two buttons and no
checklist: `Looks right`, or `Leave my times alone`, which restores every
original event so the user can move their own cooking and gym times. The answer
is stored per trip in `tripAdaptations`, so it never asks twice and answering
for Lisbon says nothing about the next trip. `kept` and `ignored` are different
answers: only `ignored` exempts a trip, which is why `ignoredTripIds` exists
rather than a truthiness check.

**A cleared week gets picked back up.** When a trip clears cook nights,
`KitchenReturnNudge` offers a menu for the week they land, or Not now. Its
memory is separate from the notice, because accepting the rewrite and wanting
dinner sorted are different questions.

Both live on the Calendar. Verified at 375px: the two cards render, `Leave my
times alone` restores the full schedule (training back across all four weeks,
cook nights back on Aug 4 to 8), the prompt does not return, and the choice
persists as `tripAdaptations: {"seed-travel": "ignored"}`.

`tripAdaptations` and `tripKitchenNudge` are local-only, like
`hobbiesPromptSeen`. A preference about one device's calendar view does not
need a column.

### Verification

`scripts/verify-conflicts.ts` grew to ten sections and `scripts/verify-dietary.ts`
is new, six sections. Both green, alongside `verify-places`, `verify-travel`,
`verify-resume` and `npx tsc --noEmit`.

## Day-by-day agenda, and a mobile pass (2026-07-29, later still)

### The agenda is now a schedule, not two lists

The plan used to show a rail of one prose line per day and, separately, a flat
panel of six places. Neither said which day anything happened on, so the
scheduling was left to the reader, which is the work they came to hand over.

`src/lib/dayPlan.ts` composes real days. It is deterministic and runs in code,
not in the model, for the same reason prices do: the researched files already
carry `timeOfDay` and `durationHours` for every entry, so a day is built from
facts rather than invented. `selectPlaces` was throwing all of that away at its
return, so `rankPlaces` now exposes the scored entries intact and `selectPlaces`
is a thin shortlist on top of it.

The rules that make a day read like a holiday:

- **One daytime anchor.** An evening-only entry cannot be the anchor; when one
  was, the day had nowhere left to put dinner.
- **Food follows exertion**, claimed the moment the walk is placed rather than
  after the day fills, or the evening slot is already gone.
- **Meals do not compete for the day's hours.** You eat either way. Counting
  lunch against the activity budget pushed the meal off the end of a long day.
- **A time budget with a travel allowance.** Nine hours for a full day, plus an
  hour per stop for getting there. Without it the composer put a far-western
  mountain trail and an eastern bayside park on the same day, which is not a
  day, it is a dare.
- **Anything five hours or longer owns the day**; only food joins it.
- **Arrival days start after lunch** and departure days are morning only.
- **Nothing repeats** across the trip, and no day doubles a non-food kind.
- **Kids on the trip** removes every late slot and every bar.

Three agendas, switchable on the plan: built on your brief, the ones that
cannot close (institutions first), and slower days. Pace counts *activities*,
not stops, because a slow day is one with less to do, not less to eat; when it
counted stops, slow and normal both came out at three and the control did
nothing you could see.

Rendered by `DayAgenda.tsx`: each day is a row with its own title and stop
count, expanding to the stops with real clock times, the area, why it follows
the one before it, and Nadia's note. A city with no researched file keeps the
prose rail, because a shape is the honest answer when there are no notes.

Verified in the browser at 375px. Tokyo, food-first brief, eight nights:

```
D1  Land, then Kanda Yabu Soba          ARRIVAL, KEPT LIGHT · 2 STOPS
      12:30  Kanda Yabu Soba     KANDA-AWAJICHO, CHIYODA
      14:30  Kanda Matsuya       KANDA, CHIYODA · SAME PART OF TOWN
D3  Mount Takao (Inariyama Trail), then Isetan Shinjuku Depachika   4 STOPS
D8  Koffee Mameya, then the airport     LAST DAY · 1 STOP
```

Kyoto, showing the sequencing rule doing its job:

```
D1   9:00  Fushimi Inari Back Loop   [trail]
    12:30  Ichiwa                    [cafe]  (food after the walk)
    14:30  Fushimi Sake District     [neighbourhood]
    19:00  Kazariya                  [cafe]
```

`scripts/verify-dayplan.ts`, eight sections, all green. One honest limit it
measures rather than hides: Tokyo carries fifteen food entries and an eight day
trip wants about sixteen, so the tail of a long trip can run dry. The suite
distinguishes "no meal was available" from "a meal was available and we did not
use it", and only the second is a failure.

### Mobile and layout

Four defects, all confirmed by reading the code and reproducing at 375px:

1. **Nothing ever scrolled back to the top.** Screens are zustand state on one
   route, so the router's scroll restoration never fired. Advancing a card left
   the viewport where it was and the new card sat below the fold, which reads as
   the app ignoring the tap. Fixed in `Run.tsx` on phase and step, and in
   `App.tsx` on screen.
2. **`PlanRail` covered the top right.** It is `fixed; top:0; right:0;
   z-index:5`, above the header. The header reserved 58px for it; the progress
   row and the cards did not, so between 641px and roughly 900px it sat on top
   of them. All three now reserve the same width.
3. **The progress tracker rendered its desktop layout on the server.** It read
   `window.matchMedia` inline during render, so SSR fell through to the wide
   branch and shipped a `nowrap` chain of labels to every phone, and it never
   updated on rotate. New `useMediaQuery` hook, SSR-safe with a listener; three
   call sites converted.
4. **The whole run flow had no way back.** Hire, brief and work were one-way;
   the only exit was the wordmark, which is styled as a logo and throws the run
   away. There is now a labelled back control on every phase. Going back a card
   drops that card's approval, because the next card was chosen in response to
   it.

### The simulated model was not a faithful stand-in

`rephrase` in the sim provider took only the second sentence of the scripted
`say` and dropped everything after it. Simulated copy was therefore shorter than
the real thing, which quietly under-tested both the say-lint and the layout it
has to fit. It now keeps every sentence after the first.

Two things that looked like model defects were not: a card's `say` appears
truncated or empty mid-stream because the card streams. Checked before claiming.

### Two follow-ups after the agenda landed

The flat things-to-do panel kept rendering under the new schedule, listing the
same six places a second time. That is the original two-lists problem wearing a
new coat, so it is suppressed whenever a day agenda rendered. Its provenance
stamp moved onto the agenda rather than being lost with it, and now reads
`Nadia's notes on Tokyo, checked July 2026. Times are a suggested shape, not
opening hours.` The times are ours, not the venue's, and the line says so.

Toast now clears the home indicator (`env(safe-area-inset-bottom)`), which a
flat 28px did not on a notched phone.

### Not done, and worth knowing

- **Nadia has not been taught to compose a day.** Composition is entirely
  deterministic. That is the right default, and it is also why live mode adds
  nothing to the agenda today: `activityLint` bans every number in `why`, so
  times and durations cannot travel in prose and would need structured fields
  plus a matching sim before a model could contribute.
- **The AI QA pass is partial.** The sim `rephrase` truncation is fixed and the
  travel path was walked end to end in sim. The other kits' generation paths,
  the fault-injection matrix and the retry chain were not re-run this session.

## Rail overlap, meals, kit order (2026-07-29, session 3)

### The rail overlap was a dead CSS rule

`body[data-cp-rail="on"] .cp-app-header { padding-right: ... }` had been in the
tree and had never once applied. The header sets its padding as an *inline
style*, and an inline style beats a stylesheet rule, so the computed
padding-right was 30.4px against the 88.4px the rule intended and the fixed rail
painted straight over the right-hand pills. `!important` on that rule and on the
two added for the progress row and main. Measured after: header 88.4px, main and
tracker 78px, rail edge at 702px, nothing crossing it.

Worth remembering: a CSS rule that targets an element styled inline is dead on
arrival. Everything in this app styles inline.

### A day out is now fed

Two sit-down meals and one small thing per full day. The small thing is
deliberately a coffee, a pastry or a market stall rather than a third
restaurant, because nobody eats three big meals while walking a city.

This needed a sixth slot. A full day is three activities plus lunch and dinner,
which is every slot spoken for, so the snack was always the item squeezed out.
`early` at 08:00 is the coffee-before-you-set-out slot; only snacks are ever
placed there, because `slotsFor` never returns it and the general fill cannot
reach it.

The coverage test counts per day rather than in aggregate. The first version
passed while two days had no snack at all, because a different day had
legitimately run dry and the totals cancelled out.

### Kits run 01 to 10 again

`KIT_ORDER` in `Library.tsx` had been reordered for the demo cut and `num` was
never updated with it, so the grid read 04, 07, 09, 06, 05, 01, 08. Renumbered
to match the order the cards actually appear in: Kitchen, Get Moving, Career,
Paper Trail, Money, Travel, Side Hustle, then the three locked ones.

## The trip on a globe, and maps instead of an embed (2026-07-29, session 4)

### Why a globe here and nowhere else

A long-haul route reads as going over the top of the world, and a flat map
actively lies about that: Minneapolis to Tokyo peaks at latitude 62, well north
of either end. Inside a single city the same instrument would be six dots on one
pixel, so tapping a city hands off to that city's day list instead of zooming.

Nothing in the repo was geographic. Place entries carry an `area` string and no
coordinates; `airports.ts` is city to IATA. `src/data/cityCoords.ts` adds city
centres for the researched cities and common origins, which is the right
precision for placing a dot and drawing an arc between two of them. It is
deliberately not per-place: a pin on an individual restaurant needs lat/lng for
every entry, which is a geocoding project and walks straight back into the
caching rules that owning this data was meant to avoid.

Drawn as a graticule rather than continents. No landmass dataset ships with the
app and one is tens of kilobytes, so the sphere shows exactly what we know.

### Maps by link, not by embed

Every stop's name links out to a Google Maps search. No API key, no billing, no
coordinates, and no thirty-day caching clock. It is also the better division of
labour: our file says which six of eighty and why, and stamps that hours were
not checked; the map has the part we deliberately do not keep, which is the
address, whether it is open now, and how to walk there.

### What the checks caught

`scripts/verify-globe.ts`, six sections. Two real defects before it went green:

1. **The latitude tilt had an inverted sign.** Facing Tokyo put it two thirds of
   the way up the disc instead of at the centre. Longitude is negated to bring a
   point to the meridian, but latitude is not, because `project` tilts by +phi;
   negating both looked symmetric and was wrong.
2. **A hooks-order crash that only the browser could see.** The memo added last
   session sat below `if (!data) return null`, so `DayAgenda` ran three hooks
   before the city file loaded and four after, and the whole plan died the
   moment the fetch resolved. `tsc` was clean and no verify suite renders React.
   Worth remembering: the suites cover logic, not rendering.

Two more found by looking at it rather than by a test:

3. **Labels collided.** Tokyo and Kyoto are 370km apart, which at this scale is
   very nearly the same pixel, and the pair rendered as `KTYOOKTYOO`. Labels now
   run in a second pass, nearest first, skipping any that would overlap one
   already placed. The first fix let the active city ignore collisions, which
   put its label straight back on top of its neighbour's; it now claims its
   space first and everything else yields.
4. **`scrollIntoView({behavior:"smooth"})` is a no-op in some engines.** The tap
   was firing and appeared to do nothing. It now checks whether the page
   actually moved and jumps if it did not.

### Continents and zoom (2026-07-29, later)

Both were fair complaints. Without land the globe was a wire grid and you could
not tell which way up it was, and there was no zoom at all, which mattered
because Tokyo and Kyoto sit on nearly the same pixel at 1x.

**Land.** Natural Earth 110m, public domain, decoded and simplified offline by
`scripts/build-coastline.mjs` into `src/data/coastline.json`: 84 rings, 2,047
points, 21.4 KB, lazy-imported so a visitor who never opens a trip never pays
for it. The claim in the last commit that a landmass dataset costs tens of
kilobytes was true of the raw file and wrong about the finished one.

**Zoom.** Buttons, wheel, and two-finger pinch, 1x to 6x, with the canvas
clipped to the panel so a zoomed globe cannot spill over the card. Wheel and
touch are bound natively rather than through React, because React's handlers are
passive and cannot `preventDefault`, so the page would scroll under the gesture.

Three bugs on the way, all visual rather than logical:

1. **Douglas-Peucker collapsed every ring to two points**, so the first build
   wrote an empty file. The algorithm is defined for an open polyline; a closed
   ring has an identical first and last point, so the baseline chord has zero
   length and every perpendicular distance measures against nothing. Fixed by
   cutting each ring at its farthest point, simplifying the halves, and sewing
   it shut.
2. **A bright wedge across the Pacific.** A landmass half over the horizon was
   drawn as several disconnected runs and then filled, and `fill()` closed the
   path straight across the gap. Partly visible land now gets its coast stroked
   and no fill.
3. **A second wedge, from the antimeridian.** Russia and Antarctica run past
   180 degrees, so consecutive points jump from +179 to -179 and joined up as a
   line clean across the planet. Those seams are now cut.

`verify-globe.ts` gained a coastline section: ring integrity, coordinate range,
global span, byte budget, and a point-in-polygon check that four inland cities
actually land on a landmass rather than in the sea.

## Named hotels on the stay card (2026-07-29, session 5)

The owner wired in `src/data/hotels/` (311 hotels, 41 cities, every record with an
`area`, `priceBand` and `why`) plus `scripts/ingest-hotels.mjs`. The stay card
previously showed "Tower hotel, Shinjuku, $263 per night", none of which came
from anywhere.

Now: `pickStays` in `src/lib/stayPick.ts` orders by the brief's budget band
(0/1/2 to budget/mid/luxury, falling one band out rather than showing a stub),
spreads the shortlist across areas, and flags hotels sitting where the composed
days already go. `StayPanel` renders three named properties with area, band, why
and a Maps link. **No nightly rate**, because the dataset grades but does not
price, and a figure here would be one nobody checked.

### A false-proximity bug of mine

`areaTokens` split on non-alphanumerics and kept any word over three letters, so
`"city centre"` shared the token `city` with `"City Road, on the Old Street and
Shoreditch borders"`. St. Pancras Renaissance was therefore reported as being
where the reader's days already were, three miles from any of them. A false
proximity claim is worse than none, because the reader books on it.

`GENERIC_AREA_WORDS` now drops city, centre, central, downtown, district, area,
town, quarter, street, road, avenue. `isVagueArea` is exported so `pickStays`
refuses to make any proximity claim for a placeholder area at all.

### Three data problems, reported rather than silently absorbed

`scripts/verify-hotels.ts` counts these every run:

- **43 of 311 `why` lines are loyalty-programme prose** carried over from the
  award-atlas import: "Cat 7, book off-peak weekdays at 25k when cash spikes
  past $600". Meaningless to a traveller who is not collecting Hyatt points.
- **14 quote a price** nobody verified, which is the thing this card exists to
  stop doing.
- **104 have `area: "city centre"`**, a placeholder. Those cities silently lose
  the proximity feature. Some are also wrong: Moxy London ExCeL is twelve
  kilometres east in Docklands.

Two suite checks fail on purpose until the data is cleaned. They are the honest
signal, not noise.

### The differentiator does not yet differentiate

Proximity currently *labels* correctly and *reorders* nothing: across eight
cities the shortlist is identical with and without the itinerary, because band
rank dominates and the near hotels already sat first. The panel's framing
implies more than the ranking delivers. Either proximity needs real weight
inside a band, or the copy needs to stop implying it drove the order.

### Housing for every city on the agenda

The mount read `legs[0]`, so a Tokyo-plus-Kyoto trip came back with housing for
Tokyo and silence for Kyoto. It now maps over every leg in travel order.

Two branches, because the two runs have different shapes. The whole-trip run has
a Stay card, so all the bases live there. The days-only run has no Stay card at
all, so each leg's housing rides along with that leg's days. Without the second
branch, choosing "just the days" lost housing entirely, which the earlier scope
question had quietly made possible.

Each leg passes its own `nights`, so a two-night stop and a five-night stop
compose different day areas and can get different answers.

`verify-hotels.ts` section 7 walks a real three-leg agenda:

```
Tokyo(5n) -> Kyoto(3n) -> Osaka(2n)
Tokyo   Park Hotel Tokyo, Onyado Nono Asakusa Hot Springs, Conrad Tokyo
Kyoto   Dusit Thani Kyoto, Momoyama Ryokan, Moxy Kyoto Nijo
Osaka   W Osaka, The Boly Osaka, The St. Regis Osaka
```

Confirmed in the browser: a Tokyo plus Kyoto plan renders both
`WHERE TO STAY / TOKYO` and `WHERE TO STAY / KYOTO`.

## UX psychology, audited rather than applied wholesale (2026-07-29)

Six principles came in as a list to implement. Three were already shipped, one
was a real gap, and two would have undone work this project spent weeks on.

**Already here.** *Smart defaults*: 27 `def:` values, the brief arrives filled
and `Put them to work` is tappable on arrival. *Reciprocity*: there is no auth
gate anywhere, the whole plan is produced before sign-in is ever mentioned.
*The IKEA effect*: the run is nothing but the user approving cards, so the plan
is built by them by construction.

**The gap: the button never said what it would produce.** The brief was
pre-filled and then asked for a leap of faith. `lib/briefPreview.ts` names the
outcome, counted from data we hold:

```
Tokyo, 7 nights          "Plan 8 days in Tokyo"            OWN NOTES ON IT
Tokyo + Kyoto            "Plan 9 days in Tokyo and Kyoto"  OWN NOTES ON ALL OF THEM
Tokyo + Reykjavik        "Plan 9 days in ..."              OWN NOTES ON 1 OF 2
Reykjavik alone          "Plan 5 days in Reykjavik"        NO NOTES ON THESE YET, SO EXPECT A SHAPE
```

The last row is the point. A preview that overstates is worse than no preview,
because it is the first promise the kit makes, so an unresearched city says so
rather than going vague. Any failure falls back to the plain label; a courtesy
must never block a submit.

**Declined: contrast and anchoring.** The technique is to control which number
the reader sees first so a cost feels smaller than it is. This app has spent
several sessions doing the opposite on purpose: the money meters were rewritten
to say "on the example figures" precisely because they made invented savings
feel real. Adding an anchor to make a real cost feel small would undo that for
the same reason it worked.

**Adapted: loss aversion.** The illustration was a countdown on files that are
not actually at risk, which is manufactured urgency. Two real losses already
exist and are worth surfacing honestly instead: a city file ages and the panel
already stamps `checkedOn`, and plans made while signed out live only in this
browser. Those are true, so they can be said plainly. Neither needs a timer.
