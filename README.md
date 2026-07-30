# Checkpoint

Seven planning tools that turn a short brief into something you can put on a
calendar. Pick a kit, answer a few questions that arrive pre-filled, approve a
handful of cards, and you get a week of dinners with recipes and one shopping
list, or a four week training block, or a trip planned hour by hour. It all
exports to `.ics`.

Built with TanStack Start, React, TypeScript and Supabase. Runs with no API keys
at all.

```bash
npm install && npm run dev     # http://localhost:8080/app
```

## The constraint I set, and what it cost

The rule for this codebase is that **it never states a number it has not
verified.** That sounds obvious and it is expensive, because the dishonest
version of almost every feature is easier to build.

I found this out the hard way. Early on the Money kit told you it would recover
"$1,127 back if you run the plan." The brief never asks for a balance, an APR or
an income, and uploading a bank statement changes nothing on the card. The
number came from a demo scenario. Worse, the dashboard summed those invented
dollars across every saved plan and labelled the total "flagged to recover."

Nothing was broken. It read as real and it was not. Every one of those figures
now says it is an example, which is less impressive on screen and true.

The same rule drove harder decisions elsewhere:

- **Travel fares.** I researched the vendor landscape and found there is no
  Google flight or hotel API at any price, and Amadeus killed its self serve tier
  in July 2026. What is available is indicative pricing. So a price that cannot
  be checked is labelled as an example instead of a quote.
- **Places.** Rather than call an API for things to do, I built an owned dataset:
  3,264 researched entries across 41 cities. Each carries a neighbourhood, a
  price band, a duration and a line recording what confirmed it exists. This also
  removed a compliance problem, since Google only permits caching a `place_id`
  indefinitely and coordinates for thirty days.
- **Staleness.** Every entry has a durability grade and every file has a checked
  date, so an unmaintained file decays toward the markets and parks that cannot
  close rather than toward restaurants that quietly did.

A city with no research says so and offers a rough shape. A generation failure
prints the reason instead of degrading into filler that looks like real work.

## The hardest thing in here

The travel plan used to show a rail of one line per day and, separately, a flat
list of six places. Neither said which day anything happened on, so the reader
had to do the scheduling. That is the work they came to hand over.

`lib/dayPlan.ts` composes real days from the researched entries. It runs in code
rather than through a model, because the files already hold the facts a day
needs, and a model would have to invent the times.

Getting it to feel like a holiday instead of a task list took several passes,
and the interesting part was that each rule came from looking at output that was
technically correct and obviously wrong:

- **A nine hour ceiling with a travel allowance.** Without it the composer put a
  mountain trail in far western Tokyo and a bayside park in the east on the same
  day. Both were high scoring. Together they are not a day, they are a dare.
- **Food follows exertion, claimed immediately.** My first version ran the rule
  after the day filled up, by which point the evening slot was taken. It has to
  fire the moment the walk is placed.
- **Meals do not compete for the activity budget.** You eat either way. When they
  counted against it, lunch got pushed off the end of a long day.
- **A dedicated 08:00 slot.** Three activities plus lunch and dinner is every
  slot spoken for, so the coffee was always the thing that got squeezed out.
- **The anchor must be a daytime thing.** An evening only entry winning that slot
  left nowhere for dinner.

Arrival days start after lunch, departure days are morning only, and nothing
repeats across a trip.

## Bugs worth describing

These are the ones I would want to be asked about.

**A projection that looked plausible and was wrong.** Facing a city on the globe
put it two thirds up the disc instead of centred. Longitude gets negated to bring
a point to the meridian, latitude does not, because the projection tilts by
positive phi. Negating both looked symmetric. A test that asserted "the city we
face sits dead centre" caught it.

**A simplifier that emptied its own output.** The coastline build wrote a file
with zero rings. Douglas Peucker is defined for an open polyline, and a closed
ring has an identical first and last point, so the baseline chord has zero length
and every perpendicular distance measures against nothing. All 125 continents
simplified to two points each. The fix is to cut each ring at its farthest point,
simplify the halves, and sew it shut.

**A crash no test could see.** Adding a `useMemo` below an early return made a
component run three hooks before its data loaded and four after. `tsc` was clean
and none of the verification suites render React, so only opening the page in a
browser found it. That taught me what my test coverage actually was.

**A test that passed while the feature was broken.** My first meal coverage check
counted in aggregate, so two days with no food at all hid behind a different day
that had legitimately run out of entries. It counts per day now.

**A CSS rule that had never once applied.** A fixed sidebar was painting over the
header. The rule reserving space for it had been in the tree for weeks. Every
element in this app sets its padding as an inline style, and an inline style beats
a stylesheet rule, so the computed value was 30.4px against the 88.4px intended.

## Verification

Ten suites, each running the app's own modules rather than mocks:

```bash
npx esbuild scripts/verify-dayplan.ts --bundle --platform=node \
  --format=esm --alias:@=./src --outfile=/tmp/v.mjs && node /tmp/v.mjs
```

`verify-dayplan`, `verify-globe`, `verify-hotels`, `verify-places`,
`verify-dietary`, `verify-conflicts`, `verify-travel`, `verify-resume`,
`verify-kitchen`, `verify-national-parks`.

They are written to fail on the class of bug that looks fine on screen. Several
sections exist specifically because they caught one.

Where a suite cannot hold a guarantee, it says so rather than lowering the bar.
Tokyo carries fifteen sit down meals and an eight day trip wants about sixteen,
so the tail of a long trip genuinely runs dry. The suite distinguishes "no meal
was available" from "a meal was available and we did not use it," and only the
second is a failure.

## How this was built

I used AI heavily, and I think that is worth being direct about rather than
hiding.

What it was good for: writing code fast, and closing gaps in things I did not
know. I had not written an orthographic projection before, or a TopoJSON decoder,
or a polyline simplifier. I do not have a sports science background, so before
touching the fitness kit I had the evidence researched properly and wrote up what
it found in `docs/training-evidence.md`, including the parts that contradicted my
own assumptions. I had believed fat loss meant mostly cardio. The literature says
diet drives fat loss and resistance training decides whether what you lose is fat
or muscle. I would rather find that out before shipping a program than after.

What I brought: the product judgement and the decision to keep looking. The
invented money figures, the sidebar overlap, the missing zoom, the flat grey
globe with no continents, housing that only covered the first city on a multi
city trip. Those were all found by using the thing and not accepting the first
answer.

The instinct that mattered most was distrusting output that looked finished. A
plan full of confident numbers, a globe that renders, a test suite that passes.
All three were wrong at some point here, and none of them looked wrong.

## Where the detail lives

`STATUS.md` is the engineering log: what shipped, what broke, and why each rule
is shaped the way it is. It is the most honest picture of how this was actually
built. `AUDIT.md` lists the open gaps, including the ones I have not fixed.

Known and unfixed: 43 of 311 hotel entries carry loyalty programme jargon in
their description, 104 have a placeholder neighbourhood, and the stay shortlist
labels proximity without yet ranking on it. Those are written down rather than
quietly left.

```bash
node scripts/build-places-kb.mjs --clean   # regenerates the browsable KB
```

## Built with

TanStack Start, React, TypeScript, Tailwind, Supabase for auth and persistence.
Scaffolded with [Lovable](https://lovable.dev), which still owns the Vite config.
Coastlines are Natural Earth, public domain, simplified offline to 21 KB.
