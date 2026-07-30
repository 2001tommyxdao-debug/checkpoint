# Building a city places file

Each city in `src/data/places/` is researched offline and shipped as JSON. No
API sits behind it at runtime: no per-call bill, no rate limit, no caching
prohibition, no attribution obligation. The tradeoff is staleness, and the whole
design is built around managing that one tradeoff.

## The pipeline

Three phases, run as a workflow. The Tokyo pilot used 13 agents and about 900k
tokens end to end.

1. **Research, six lenses in parallel.** Food institutions, markets and daytime
   eating, nightlife, nature and hiking, culture, experiences and
   neighbourhoods. Each lens returns 10 to 14 entries with web search behind
   every one. Six lenses rather than one general pass, because a single agent
   asked for "60 things to do" returns a listicle: the same twelve famous sights
   plus filler. Separate lenses force depth in categories a generalist skips.
2. **Verify, adversarially, in batches.** Each batch is told to assume the
   entries are wrong: does it exist under this name, is it permanently closed,
   is the neighbourhood right, does the description overclaim, is the durability
   grade honest. Dropping is the correct outcome when unsure.
3. **Assemble.** Dedupe across lenses, check coverage across every brief the app
   can produce, mark six openers, and report what is thin rather than inventing
   entries to fill a gap.

## The rules that matter

**Durability is the most important field.** Restaurants close constantly and
nothing re-checks this data at runtime, so every entry is graded:

- `institution` — a market, a park, a trail, a temple, a whole neighbourhood, a
  hundred-year-old shop. Cannot really go away.
- `stable` — an established business with a long track record.
- `fragile` — good, but young or tiny or chef-dependent.

Target at least 70 percent non-fragile. Tokyo came in at 40 institution, 16
stable, 2 fragile. `selectPlaces` demotes fragile entries once a file passes a
year old and stable entries at two years, so an unmaintained file degrades
toward the things that cannot close instead of degrading toward wrong.

**Prefer the durable form of a recommendation.** "Golden Gai" outlives any bar
inside it. "Jimbocho" outlives any bookshop. A district cannot close.

**No numbers in `why`, ever.** Same lint the generated path uses: no prices, no
hours, no ratings, no distances. We are not checking those at runtime, so we do
not print them.

**Evidence is required per entry** and is never shown to the user. It exists so
a later reviewer can tell a researched entry from a remembered one.

## Adding a city

1. Run the workflow for the city (see the pilot script in the session workflow
   directory, or re-run with `resumeFromRunId` and a changed `CITY`).
2. Save the assembled JSON to `src/data/places/<city>.json`.
3. Add one line to `LOADERS` in `src/data/places/registry.ts`.
4. Run `scripts/verify-places.ts` and add the city to its `CITIES` list.

Nothing else changes. The panel picks the file up automatically and stamps it
with the file's own `checkedOn` date.

## Refresh cadence

Annual for `fragile` entries, every two years for the rest, or whenever a city's
file is reported wrong. The `checkedOn` date renders in the UI, so an old file
tells on itself rather than quietly lying.

## What this does not cover

Flight prices and nightly stay rates. Those move by the hour and cannot be
shipped as a file. See `docs/data-vendors.md`.
