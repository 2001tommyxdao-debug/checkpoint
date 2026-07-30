# DIAGNOSIS

Evidence-only pass. Nothing built. Nothing edited except this file.

## Defect 1: "the cities are not dynamic"

**Verdict: no bug.** The Travel run produces distinct destination-specific,
origin-specific content on every pass. Captured verbatim from the rendered
DOM by walking the app three times in Playwright with a fresh
`localStorage` each run. Raw text dumps saved under
`/tmp/browser/travel/*.txt`; screenshots under `/tmp/browser/travel/*.png`.

### Plan-page eyebrow

- Tokyo from Minneapolis: `THE PLAN / TOKYO / 8 DAYS / OCTOBER`
- Lisbon from Los Angeles: `THE PLAN / LISBON / 8 DAYS / OCTOBER`
- Mexico City from Chicago: `THE PLAN / MEXICO CITY / 8 DAYS / OCTOBER`

### Plan-page item 01 ("Getting there") title + first data cell

- Tokyo / MSP: `MSP to Tokyo, one stop, late` — `$864 ROUND TRIP`
- Lisbon / LAX: `LAX to Lisbon via Newark, late` — `$822 ROUND TRIP`
- Mexico City / ORD: `ORD to CDMX, midday nonstop` — `$408 ROUND TRIP`

Fares shift with origin as expected. `TRAVEL_DATA[dest].offsets[origin]`
is applied to `base` in `src/data/kits.ts:28`.

### Plan-page item 02 ("Your base") title + district cell

- Tokyo: `Compact hotel, Shibuya` — `SHIBUYA DISTRICT`
- Lisbon: `Alfama guesthouse` — `ALFAMA DISTRICT`
- Mexico City: `Roma Norte walk-up` — `ROMA NORTE DISTRICT`

### Plan-page item 03 ("The days") title + first day

- Tokyo: `The gentle classics` — D1 `Land, check in at Asakusa, first ramen around the corner`
- Lisbon: `The tram-pace week` — D1 `Land at breakfast, pasteis still warm`
- Mexico City: `Museums and plazas` — D1 `Land by lunch, first stroll through Roma Norte`

### Trip totals

- Tokyo / MSP: `$2,250 · $1,150 UNDER BUDGET · 66%`
- Lisbon / LAX: `$1,898 · $1,502 UNDER BUDGET · 56%`
- Mexico City / ORD: `$1,306 · $2,094 UNDER BUDGET · 38%`

### Working-line "team is on it" note

During Work→Decide transition, the CARD ZONE shows `The team is on it.`
while options settle. That's the intended interstitial from Run.tsx, not
placeholder text. All three runs then rendered distinct decide cards that
the harness auto-approved via `Keep it`; the plan artifact above is the
downstream evidence that the picked option was destination-specific.

---

## Defect 2: "the Kitchen recipes do not exist"

**Confirmed. Missing deliverable.** The COOK MODE card in the Fitness kit
advertises `3 recipes` in its data cells (`src/data/kits.ts:217`):

```
title: "The batch-cook Sunday"
say:   "Ninety minutes on Sunday, five lunches boxed. You said food is
        your thing, so this one actually tastes good. Recipes attached."
data:  [["90 MIN","sunday"],["5","lunches"],["3","recipes"]]
```

Nothing else in the codebase carries recipe text. `Plan.tsx` renders
`approved.o.data` cells, `approved.o.say`, and (Travel only)
`approved.o.days8` as the itinerary panel. There is no analog of `days8`
for recipes, menus, scripts, or drafts on any non-Travel kit.

Same pattern in the Kitchen kit itself: the Menu step's cards promise
dinners (`5 dinners`, `4 nights covered`, `3 projects`) but no dinner
list ever renders.

---

## Defect 3: systemic — cards promising artifacts they do not deliver

Only the Travel kit carries a real artifact onto the Plan page, via
`approved.o.days8`. Every other kit's Plan item renders exactly what the
Travel kit renders **without** the itinerary: eyebrow, title, three data
cells, one paragraph of agent voice. Any card whose voice or data implies
a list, a menu, a script, a link, a draft, a page, a sheet, a resume, or
a set of recipes is currently making a promise the Plan page cannot keep.

Full catalogue below. Format: **kit · card title · promise phrase (line
in `src/data/kits.ts`) · what actually renders today**.

### Kitchen (`kitchen`)

- **Menu · The 20-minute week** (l.64) · "Five dinners, none over 20 minutes… from the same roast chicken" · one paragraph. No dinner list, no roast-chicken instructions.
- **Menu · The Sunday braise week** (l.65) · "one two-hour Sunday braise becomes three different dinners" · one paragraph. No braise recipe, no three-dinner list.
- **Menu · Date-night bookends** (l.66) · "one wine match June picked" · one paragraph. No wine name, no Mon-Thu menu.
- **Menu · The project week** (l.67) · "Fresh pasta one night, a first attempt at birria, and a bake" · one paragraph. No pasta recipe, no birria recipe, no bake.
- **Balance · Two swaps, one anchor** (l.74) · "Protein anchors breakfast and two sides swap for vegetables you'll actually eat" · one paragraph. No named swaps.
- **Balance · The training-week plate** (l.75) · "one rule total" · that rule is never written down anywhere the user can point at.
- **The run · Single-store list, aisle order** (l.81) · "Everything for the menu in one store, sorted the way the aisles actually run" · no list. No aisles.
- **The run · Produce stop + staples stop** (l.82) · "Two stops, fourteen dollars saved" · no per-stop list.
- **The run · The pantry reset** (l.83) · "the twelve staples you're quietly out of… FLAGGED the dupes" · no staples list, no duplicates named.

### Money (`money`)

- **Order · Smallest balance first / Highest rate first / One quick kill** (l.116–118) · "your first paid-off account lands in about six weeks" / "Every spare dollar attacks the highest-rate card" · no per-account payoff order, no dates, no card names. The Plan lede on l.97 promises "a payoff order you'll stick to."
- **Leaks · The subscription skim** (l.124) · "the same three I always find first… cancel links included" · one paragraph. No three cancel links, no subscription names.
- **Leaks · Fees and premiums** (l.125) · "Two bank fees that waive if you simply ask, and an insurance premium… The requotes are drafted" · no drafts.
- **Leaks · Everything with your name on it** (l.126) · "a card at 28% that wants a balance transfer before we do anything else" · no card, no transfer play, no numbers.
- **The ask · The APR reduction call** (l.132) · "Five minutes, one script" · no script text.
- **The ask · Internet, phone, insurance** (l.133) · "SCRIPTED all three" · no scripts.
- **The ask · The full week of asks** (l.134) · "Five asks sequenced across one week… I draft, you dial" · no five asks, no sequence.

### Paper Trail (`papertrail`)

- **Fine print · The new $150 amenity fee** (l.160) · "I've drafted it; you just hit send" · no email body.
- **Fine print · Counter the 6% increase** (l.161) · "I drafted a counter at 3% with the comps attached" · no counter text, no four comps.
- **Fine print · The full 14-page audit** (l.162) · "All three answers drafted" · no drafts.
- **Fine print · Audit plus counter, together** (l.163) · "2 emails drafted" · no emails.
- **The sweep · The three you forgot** (l.169) · "Cancel links are in the plan" · no links.
- **The sweep · Seven subscriptions, one duplicate** (l.170) · "7 cuts" · no seven names.
- **The sweep · The full account sweep** (l.171) · "11 found" · no list of eleven.
- **Pushback · The two-sentence fee email** (l.177) · "SEND-READY drafted" · no email body.
- **Pushback · The dispute letter** (l.178) · "Cites the exact clause, states the remedy, sets a date" · no letter.
- **Pushback · The retention-call script** (l.179) · "Eight lines, in order, including the pause" · no eight lines.
- Plan lede on l.148 promises "the pushback drafted"; the drafts do not appear.

### Get Moving (`fitness`)

- **Program · Walk-run + bodyweight** (l.206) · "one 25-minute bodyweight circuit" · no circuit, no exercises.
- **Program · 3-day full-body barbell** (l.207) · "Squat, press, pull, three days, forty minutes" · no sets, no reps, no per-day sheet.
- **Program · The trail hybrid** (l.208) · "one weekend trail day at {LOC}" · one paragraph. No trail name (despite `{LOC}` substitution existing in `engine.ts`, no specific trail is picked). No weekday circuits.
- **Program · The 6-week build** (l.209) · "Four days, progressive, with a deload in week four" · no week-by-week program.
- **Fuel · Same breakfast, rotating dinners** (l.215) · "One default breakfast, one default lunch, five dinners on rotation" · no defaults, no rotation.
- **Fuel · The training-day plate** (l.216) · "One rule" · rule is never written.
- **Fuel · The batch-cook Sunday** (l.217) · "5 lunches… 3 recipes… Recipes attached" · **this is Defect 2**. No recipes, no lunches, no ninety-minute plan.
- **Week · anchored / after work / floating** (l.223–225) · "calendar-blocked before anyone else can take them" · Get Moving does not currently emit PlanEvents in the format that would visibly attach the sessions to specific weekday slots on the Plan page. Sessions land on the calendar via `planEvents.ts` but the Plan artifact itself doesn't list them.

### Side Hustle (`hustle`)

- **Angle · Custom birthday cakes** (l.251) · "Two slots a weekend, delivery within two miles" · one paragraph. No pricing sheet, no delivery zip.
- **Angle · Saturday farmers market stall** (l.252) · "40 units, one morning" · no unit mix, no market name.
- **Angle · Sourdough subscription** (l.253) · "twenty households… $640 every month" · no acquisition plan, no route.
- **Angle · Bake-along shorts + preorder drops** (l.254) · "3 shorts a week… monthly drops" · no video topics, no drop calendar.
- **Pitch · The one-liner** (l.260) · "READY to paste" · no line of copy.
- **Pitch · The playful hook** (l.261) · "9 words… A/B tested vs clean" · no hook text.
- **Pitch · The origin story** (l.262) · "Three sentences: who taught you, why small batches, why the neighborhood" · no story.
- **Pitch · The character voice** (l.263) · "playful captions, a running bit about your oven's name" · no captions.
- **Launch · Three FB groups + the school newsletter** (l.269) · "Your zip code's buy-nothing group, the parents' group, and the neighborhood page" · no group names, no channel list.
- **Launch · Reels with local hashtags** (l.270) · "3/WK posts" · no hashtags, no post ideas.
- **Launch · $50 boosted post** (l.271) · "One good photo, $50, two-mile radius" · no photo brief, no ad copy.
- **Launch · Micro-influencer trade** (l.272) · "One local foodie account" · no account name.

### Career (`career`)

- **Story · The senior version of you** (l.301) · "every bullet you need already happened" · no bullets.
- **Story · The one who builds things** (l.302) · "1 proof link needed" · no link, no proof page.
- **Story · The domain hop** (l.303) · "1 why-story drafted" · no draft.
- **Story · The full pivot** (l.304) · "PROJECTS not courses" · no projects named.
- **Materials · One clean master resume** (l.310) · "1 master file" · no resume renders. The brief accepts an upload (l.294) and `Plan.tsx:542` reads it back with a word count and buzzword note, but no rewritten resume is produced.
- **Materials · Three targeted variants, capped** (l.311) · "3 variants max" · no variants.
- **Materials · Resume plus one proof page** (l.312) · "1 proof page, 3 screenshots" · no page, no screenshots.
- **Pipeline · Ten a week, no exceptions** (l.318) · "1 SHEET with a denominator" · no tracking sheet template, no columns.
- **Pipeline · Five targets, researched deep** (l.319) · "5 named humans" · no names, no companies.
- **Pipeline · The referral loop** (l.320) · "3/WK conversations, 1 ask per chat" · no chat targets, no ask template.

### Travel (`travel`) — the one that delivers

- Days step carries `days8: string[]` and the Plan page renders the eight day rows inline (`Plan.tsx:472` `Itinerary`). Flights and stays cards carry destination-specific titles, districts, and prices via `TRAVEL_DATA` + origin offsets. This is the shape every other kit is missing.

---

## Root cause of Defect 3 in one line

`Plan.tsx` renders `approved.o.title`, `approved.o.data[0..2]`, `approved.o.say`, and — only if present — `approved.o.days8`. There is no schema slot for the artifact each card's voice promises: menu rows, subscription-list rows, script text, email body, program sheet, resume file, tracker sheet, pitch copy. Every non-Travel kit ships the promise without the payload.

Fix is a content spec, not a rendering bug: extend `Option` with named artifact fields (`menuRows`, `listRows`, `scriptLines`, `emailBody`, `programRows`, `pitchCopy`, `sheetTemplate`, etc.), populate them in `kits.ts`, and add the corresponding renderers to `Plan.tsx` alongside `Itinerary`. Deferred to the next pass per instructions.
---

## Update: Kitchen deliverables (pass after diagnosis)

The card options now carry an optional `deliverable` slot rendered on the Plan
page under the say line, reusing the Travel itinerary panel's styling
(bordered rounded container, hairline row dividers, alternating raised
background, mono accent label in the left column). Travel's `days8` renderer
is unchanged.

### Menu vs list cross-check, AUTOPILOT (the 20-minute week)

Menu authored in `KITCHEN_MENU_LIST_BY_TAG.AUTOPILOT`:

- MON: Sheet-pan chicken thighs with lemon and potatoes
- TUE: Miso salmon with rice and cucumber
- WED: Chicken salad wraps from Monday's leftover thighs  ← reuses Monday's chicken
- THU: One-pan sausage, white beans, and greens
- FRI: Big-batch pesto pasta with cherry tomatoes

List generated at plan time from `KITCHEN_MENU_INGREDIENTS.AUTOPILOT` in
aisle order:

PRODUCE
- 1 lb baby potatoes            → MON
- 2 lemons                      → MON, TUE
- 1 head garlic                 → MON, THU, FRI
- 1 pint cherry tomatoes        → FRI
- 1 English cucumber            → TUE
- 1 bunch parsley               → WED, FRI
- 1 bag baby spinach or kale    → THU

MEAT AND FISH
- 2 lb bone-in chicken thighs   → MON (leftovers feed WED)
- 2 salmon fillets, 6 oz each   → TUE
- 1 lb mild Italian sausage     → THU

DAIRY
- 1 stick unsalted butter       → MON, FRI
- 4 oz parmesan, block          → FRI

DRY GOODS
- 1 lb short pasta              → FRI
- 1 jar basil pesto, 6 oz       → FRI
- 1 cup short-grain rice        → TUE
- 1 can white beans, 15 oz      → THU
- 1 small jar white miso paste  → TUE
- Soy sauce, if you are out     → TUE
- 6 tortillas or 4 wraps        → WED

FROZEN
- 1 bag frozen peas, 10 oz      → optional side, THU

Every dinner in the menu is covered by the list. The list adds no ingredient
without a dinner behind it. The two named leftover nights (Monday chicken →
Wednesday wraps) are exactly one shared purchase.

The same contract holds for ONE POT (Sunday braise + 4 nights out of it),
BOOKENDS (cheap Mon-Thu + Friday duck legs and a Cotes du Rhone), and
CHEF MODE (fresh pasta, birria, focaccia). Because the list is derived from
the chosen menu tag at plan time, the two can never contradict each other.

## Update: Get Moving deliverables

- `THE PROGRAM` step now ships `kind:"schedule"` rows per option:
  START HERE (walk-run intervals), STRENGTH (Squat/Bench/Row 3x5),
  OUTSIDE (home circuit + long trail day at `{LOC}`, which reads the
  user's home base), THE PUSH (all six weeks including the week-4 deload).
- `Fuel` step ships `kind:"rows"` for the two simple defaults and
  `kind:"recipes"` for COOK MODE with three real recipes: shredded
  lemon-oregano chicken, farro with roasted vegetables, herby yogurt sauce.

## Update: any city, any origin (Travel)

- Destination and origin chips gained a free-type input under the chip row.
  Any typed value overrides the chip; a known city keeps its curated data,
  an unknown city runs through `buildGenericTravel(dest)`.
- Generic plans carry `EXAMPLE FIGURE, NOT CHECKED FOR YOUR DATES` in every
  price cell (card and export), plus the disclaimer in Nadia's say:
  `I do not have my own notes on this city yet, so this is a sensible shape
  rather than my usual list.` Fares derive from a distance band inferred
  from the destination's region (NA, LATAM, EUR, ME, AFRICA, ASIA, OCEANIA).
- Origin unknown → offset zero; the card says the fare is an example.
- Districts and day plans for unknown cities stay abstract on purpose
  (`A walkable central room`, `Old town wander, one anchor sight, long lunch`)
  rather than inventing streets or restaurants that do not exist.

---

## Update: Money, Paper Trail, Career, Side Hustle deliverables (this pass)

All four kits ship deliverables through the same `deliverable` slot rendered
on the Plan page. Text kinds render on a paper surface at 15px with a
working `Copy` button (Plan.tsx:484,534). List and rows render inside the
same bordered/hairline panel as the Travel itinerary. Deliverable summaries
are included in `.ics` event descriptions via `deliverableSummary` wired
through `planEvents.ts`.

### Money · The APR reduction call (ONE CALL)

Rendered body, verbatim, with the pause on its own line:

```
Hi, I've been a customer for [X] years and I'd like to request a rate reduction on my card ending in [XXXX].

[ Pause. Let them look up the account. ]

My APR is currently 28 percent, and I've seen offers as low as 14 percent from competitors.

I'd like to keep this card, but I need the rate to come down to stay.

What can you do for me today?
```

Note: `Not financial advice. Example figures. If a debt is in collections or a shutoff is imminent, talk to a nonprofit credit counselor or legal aid.`

### Paper Trail · The two-sentence fee email (FRIENDLY)

```
Subject: Quick question on the [$X] charge

I noticed a [$X] charge on [date] that I don't recognize and would like removed. Can you look into it and confirm?
```

Two sentences after the subject line. Copy button present.
Note: `Not legal advice. If a deadline is involved, talk to a legal aid or housing service.`

### Paper Trail · The retention-call script (CAMPAIGN)

```
1. Hi, I've been a customer for [X] years and my monthly bill is [$X].
2. I'm reviewing my subscriptions and this one is on the list to cancel today.
3. I'd like to stay, but I need the price to come down to match what I'm seeing elsewhere.
4. Specifically, [competitor] is offering [$X] for the same service.
5. [ Say nothing. Wait. ]
6. What retention offers do you have available on my account today?
7. If the first offer is not enough: I appreciate that, but it's still above [$X]. Is there anything else you can do?
8. If the final offer is still above target: I understand. Please proceed with the cancellation.
```

Line 5 is `[ Say nothing. Wait. ]` on its own. Note: legal-aid line.

### Side Hustle · The one-liner (CLEAN)

`Small batch birthday cakes baked to order and delivered on Saturdays only.`

Word count: 12.

### Side Hustle · The origin story (STORY)

```
My grandmother taught me to bake sourdough on Sunday afternoons, one loaf at a time, never rushed. I bake in small batches because that is the only way I know how, and because the neighborhood is where a good cake should come from. Two cakes a weekend, delivered by hand, ordered by text. That is the whole thing.
```

Word count: 58.

### Coverage confirmation

1. Every card that promised an artifact in Defect 3 now carries one:
   Money Order/Leaks/Ask, Paper Trail Fineprint/Sweep/Pushback,
   Career Story/Materials/Pipeline, Side Hustle Angle/Pitch/Launch.
   No promise cards remain without a deliverable across the seven
   playable kits. Travel keeps `days8` unchanged.

2. `.ics` event descriptions embed the deliverable summary via
   `deliverableSummary(resolveDeliverable(...))` in `planEvents.ts`.
   Every `kind:"text"` deliverable renders a `Copy` button
   (Plan.tsx:519-534) that writes the raw body to clipboard.

3. All seven kits complete end to end after the change. The Plan panel
   uses the same bordered/hairline container as the Travel itinerary,
   so no new overflow modes were introduced at 390px.

4. Legal / financial notes:
   - Every Paper Trail text deliverable carries the legal-aid note.
   - Every Money text deliverable now carries the financial equivalent
     (`Not financial advice. Example figures. If a debt is in
     collections or a shutoff is imminent, talk to a nonprofit credit
     counselor or legal aid.`).
