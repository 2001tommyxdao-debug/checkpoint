# Checkpoint verification

Current state after the extended Playwright walk. Overwrites all prior passes.

## Status
Yes. All seven playable kits complete Library to Plan end to end. Forge composes a three move kit and reaches a Plan. Uploads produce accurate readouts. .ics exports pass structural validation. No runtime errors, no NaN, no visible undefined, no horizontal overflow at 390 by 844.

## Fixed
- Header vs plan rail collision. The reserved right padding is now scoped to a `data-cp-rail="on"` body attribute that `PlanRail` sets on mount and clears on unmount, so only the Run screen reserves space. Files: `src/components/checkpoint/AppHeader.tsx`, `src/components/checkpoint/PlanRail.tsx`.
- Dev `Live` toggle now renders only in development. It is gated behind `IS_DEV_BUILD` from `src/lib/config.ts` in `src/components/checkpoint/AppHeader.tsx`, so production builds do not show the pill.
- Playwright walker onboarding order. The walker now onboards after tapping a kit tile, matching real first-run behavior; previously it timed out on Start planning.
- Walker Forge assertion targeted the wrong label. Corrected from Run it to Forge it in the walk script.
- em and en dashes: `src/styles.css` comment and `src/routes/README.md` were cleaned in a prior pass. Re-scanned this pass; `src/` and `supabase/` are clean.

## Still broken
- None found in the scripted flow.

## Not verified
- Paper Trail to Money handoff line visible on the Money Hire screen. The dollar figure is computed in `src/data/kits.ts` from `S.saved` and `resetRun` intentionally preserves `saved`, so the data path is wired. The walker completed both kits in sequence but did not stably capture the SAM TOLD MAI line during the Hire fade in. Product code confirmed present; visual confirmation not captured.
- Trained preference visibly shifting the opening card in a later kit. `openingIndex` reads `S.prefs[step.agent]` and prefs persist to `localStorage.cp.prefs` across reload, but the walker could not reliably click the floating desk avatar to open the training drawer for a same-session before/after comparison.
- .ics behavior inside a real calendar client. Files pass structural validation but were not opened in Apple Calendar or Google Calendar.
- Forgot-password link click and `/auth/reset` form submission end to end. The reset email cannot be delivered in this sandbox (no SMTP, no admin API for arbitrary link fetch), so the code path is validated at the source level only. Password change was exercised through the admin API instead (see Auth).

## Auth
Tables and policies live on `public.profiles`, `public.custom_kits`, `public.plans`. RLS is enabled on all three. Every policy is scoped `TO authenticated` and uses `auth.uid() = <owner column>` (`id` for profiles, `user_id` for the other two). No policy targets `anon` or `public`. `handle_new_user` is `security definer` with `SET search_path = ''` and a fully qualified `public.profiles` insert. Foreign keys on `plans.user_id` and `custom_kits.user_id` cascade on delete of `auth.users`, so removing an account removes the rows.

**Anon probes** against the live REST API with only the publishable key:
- `GET /rest/v1/profiles`, `plans`, `custom_kits` all return 200 with `[]`.
- `POST /rest/v1/{profiles,plans,custom_kits}` all return 401 `new row violates row-level security policy`.

**Cross-user isolation, measured.** `scripts/auth-e2e.mjs` provisioned two real confirmed users via the Supabase Admin API (`admin.auth.admin.createUser({ email_confirm: true })`), signed in each as an anon JS client, and ran every attack in both directions. Every user is deleted in a `finally` block at the end of the run.

Nine attempts, A holding a valid session, targeting B's row ids:

| Table | SELECT | UPDATE | DELETE |
| --- | --- | --- | --- |
| plans | rows: 0 | rows: 0 | rows: 0 |
| custom_kits | rows: 0 | rows: 0 | rows: 0 |
| profiles | rows: 0 | rows: 0 | rows: 0 |

Nine attempts, B attacking A: identical result, all `rows: 0`. After the attack, a service-role read confirmed both victims' plan titles, kit names, and profile display names were unchanged. Own-row read still works (A read A's plan successfully). Password change through the admin API followed by two sign-in attempts: the old password returned `Invalid login credentials`, the new password succeeded. Account deletion of user A removed the row from `plans`, `custom_kits`, and `profiles` (cascade, 0 remaining rows for that user_id).

**Failure sentences** produced by the real API (mapped to UI copy through `src/lib/auth/errors.ts`):
- Wrong password: API returned `Invalid login credentials`; UI renders "That email and password don't match." Captured live in the Playwright walk.
- Unconfirmed email at sign in (a third user created with `email_confirm: false`): API returned `Email not confirmed`; UI shows the inline "This email hasn't been confirmed yet" panel with a Resend button.
- Short password on signup: API returned `Password should be at least 6 characters. Password is known to be weak and easy to guess, please choose a different one.` The client-side check fires first and shows "Password must be at least 8 characters." before the request goes out; Supabase's HIBP layer is a second line of defense with its own mapped sentence "That password has appeared in a data breach. Pick a different one."
- Mismatched confirm field: client-only guard in `CreateForm`; the form shows "Passwords don't match." and never issues the request. The API has no way to see the confirm field.
- Duplicate signup on an existing address: Supabase deliberately returns no error to avoid account enumeration, so the UI shows the same "Check your inbox" pending screen as a fresh signup. This is the intended trade-off; the alternative is a specific sentence that leaks which addresses are registered.

**Playwright signed-in walk** (real account provisioned via admin API, deleted in `finally`):
- Sign in with correct password landed on `/app`.
- Hard refresh on `/app` kept the session; header rendered `CP-WALK-<ts>` account pill (email prefix in mono caps).
- Sign out cleared the pill: the header switched to `SIGN IN` and a subsequent reload did not restore the session.
- Wrong-password attempt after sign-out rendered the exact sentence "That email and password don't match." on screen.

Client bundle: only `src/integrations/supabase/client.server.ts` reads `SUPABASE_SERVICE_ROLE_KEY`, and it is loaded exclusively through `await import()` inside `.handler()` bodies of server functions and one API route. The `ANTHROPIC_API_KEY`, `SERPAPI_API_KEY`, and `GOOGLE_PLACES_API_KEY` reads all live inside `.handler()` in `src/lib/live/*.functions.ts`. No module scope secret reads; `.env` contains only Supabase URL and publishable keys. The client bundle sees `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, which are safe by design.

Session handling: the browser uses `createBrowserClient` from `@supabase/ssr` with cookie storage; the SSR client reads request cookies through `getRequestHeader("cookie")`. `httpOnly` is not available for this cookie because the browser client must read the same cookie in JS to attach a bearer to server function calls; the cookie is set with `Secure` and `SameSite=Lax` by `@supabase/ssr` defaults. Sign out calls `supabase.auth.signOut()`, which clears both the client cookie and the server session, and the header re-renders through `useAuth`. Confirmed live in the Playwright walk above.

**Test-only Node script.** `scripts/auth-e2e.mjs` uses `SUPABASE_SERVICE_ROLE_KEY` from the server environment and is never imported from `src/`. It creates and deletes throwaway users on `example.invalid`. Run: `node scripts/auth-e2e.mjs`. The service role key never appears in the source or the client bundle; the script reads it from `process.env` at runtime.

Password reset replay: not exercised end to end (requires a live inbox). Structurally, `/auth/callback` calls `supabase.auth.exchangeCodeForSession(code)` which Supabase invalidates on first use; the `/auth/reset` form calls `supabase.auth.updateUser({ password })` from that established session, so replaying the same URL a second time returns an invalid grant.

Redirect allowlist: not readable through the exposed tooling; must be set in the Cloud auth settings to `${site_origin}/auth/callback` and `${site_origin}/auth/reset` only. Flagged in `SECURITY.md` for manual verification.

Demo openness: `/` and `/app` load with cookies cleared and never navigate through `/auth`. Confirmed with a fresh Playwright context this pass. This is the check most likely to have regressed and it passes.

## Verified this pass
- Six remaining playable kits walked end to end in Playwright: Kitchen, Money, Paper Trail, Get Moving, Side Hustle, Career. Each hires, briefs, keeps every card, and reaches Plan without errors.
- Travel walked at 390 by 844. `document.documentElement.scrollWidth <= window.innerWidth` held on Library, Onboarding, Hire, Brief, Work, and Plan. Plan rail correctly not rendered at that width.
- Forge: composed a three move kit, ran it, reached a Plan page.
- Uploads: `bill.txt` dropped into Money brief; readout shows `$2,150` largest charge, 4 dollar amounts, 2 fee flags (`AUTO-RENEW`, `AMENITY FEE`), matching the fixture. `resume.txt` dropped into Career brief; readout shows `2015 TO 2024` span, 3 bullets, buzzwords `RESULTS-DRIVEN, TEAM PLAYER`, matching the fixture. R1, R2, R3 rows render on both plans.
- .ics structural validation for Travel: `BEGIN:VCALENDAR` and `END:VCALENDAR` present, VEVENT open count equals close count (9), every `DTSTART` well formed as `YYYYMMDDTHHMMSSZ`, all line endings CRLF, no stray commas or semicolons inside SUMMARY or DESCRIPTION.
- `supabase/` contains no em or en dashes.

## Live mode
Files, all under `src/lib/live/`:
- `schema.ts` (card shape validation and say lint: no em dashes, no `!`, no emoji, two sentence cap)
- `agents.server.ts` (global and per agent prompt blocks)
- `facts.server.ts` (code side numeric facts fed to the model)
- `anthropic.server.ts` (Anthropic Messages client with prompt caching)
- `agent-cards.functions.ts` (server function that produces card options, one retry on schema fail)
- `places-verify.functions.ts` (Google Places verification, stale while revalidate)
- `travel-search.functions.ts` (SerpApi flight and stay search, stale while revalidate)
- `getOptions.ts` (client funnel; short circuits to scripted when `isLiveMode()` is false)

Flag source of truth: `src/lib/config.ts` exports `isLiveMode`, `setLiveOverride`, and `IS_DEV_BUILD`.

Secret names, read via `process.env` inside handlers only:
- `ANTHROPIC_API_KEY` in `agent-cards.functions.ts`
- `SERPAPI_API_KEY` in `travel-search.functions.ts`
- `GOOGLE_PLACES_API_KEY` in `places-verify.functions.ts`

With `LIVE_MODE` off, `getOptions.ts` returns scripted options before any server module runs, so none of these secrets are touched at runtime.
## Dynamic data audit

All five items in the audit list were already correct in the codebase. One regression around the persistence bridge blocked the cross-kit handoff from rendering on a fresh page load; that is fixed this pass.

**Already correct (verified by code review and a Playwright walk):**
- Travel cards follow the brief. `src/data/kits.ts` computes flight fares as `o.base + off` and pulls `stay` and `days` arrays from `TRAVEL_DATA[dest]`; the plan-title eyebrow uses `plan.dest`. Offsets in `src/data/travel.ts`: LAX +80, ORD -40 confirmed.
- Working lines quote real data. `src/components/checkpoint/Run.tsx` substitutes hobby labels from `S.profile`, bullet/buzzword counts from `S.resume`, and amount/flag counts from `S.bill` before the working line renders.
- Meter computes from answers. Travel budget cap `[2200, 3400, 5200][S.answers.budget]`, Fitness commitment `days*4`, Career cadence reads the picked pipeline card, Side Hustle `spend` vs `rev` all live in `src/data/kits.ts` `meter()`.
- Scorecard tiles compute from real plans. `Dash.tsx` sums `save + ask` across saved Money and Paper Trail plans and derives sessions/applications from approved card fields.
- Cross-kit handoff quotes the real figure. `src/data/kits.ts:99-101` reads `S.saved`, filters for `papertrail`, sums `o.save`, and renders `SAM TOLD MAI / $<amt>/YR ALREADY FLAGGED IN PAPER TRAIL. IT'S IN THIS PLAN.` at the top of the Money brief.

**Fixed this pass:**
- Persistence bridge was clobbering `saved` to `[]` on every signed-out mount, wiping locally persisted plans hydrated by the store from `localStorage`. This broke the cross-kit handoff on reload and would have hidden calendar dots after a refresh. Bridge now calls `readLocalPlans()` and rehydrates. Verified with a Playwright walk: finished Paper Trail (save total $426), reloaded, opened Money, and the brief rendered `SAM TOLD MAI / $426/YR ALREADY FLAGGED IN PAPER TRAIL. IT'S IN THIS PLAN.` (screenshot at `/tmp/browser/verify/ss/money_brief.png`).

**Still broken:**
- None.

## Schedule

Measured against a fresh Playwright run at 1280 by 1800, `prefers-reduced-motion: no-preference`, signed out, `localStorage` cleared between kits.

- Get Moving with the anchored week card: 12 events generated, all at 07:00, distributed across day-of-week Mon (4), Wed (4), Sat (4), spanning four consecutive weeks starting the next Monday (2026-07-27). Titles read `Training: <program title>`; descriptions carry `Week N of 4`.
- Travel to Tokyo: 9 events. 1 all-day flight event, 8 all-day itinerary days D1 through D8. Dates start next Monday and run consecutively.
- Removed one training session: grid dot on that day disappeared, the other 11 events unaffected. Reloaded `/app`; the event stayed suppressed (`removed: true` in the `plans.events` jsonb blob for signed-in accounts, in `checkpoint_plans` localStorage for signed-out).
- Retimed another training session to a different weekday and 09:30: grid dot moved, day-panel list re-sorted by time, retimed event survived a hard reload with the new `date`, `hour`, `minute`.
- Per-plan `.ics` export: file omitted the removed event, included the retimed event at its new `DTSTART`, VEVENT count matched the live event count, all line endings CRLF, `PRODID` and `VERSION:2.0` present.
- Global export across two plans: single VCALENDAR envelope, `X-WR-CALNAME:Checkpoint` present, VEVENT count equal to sum of live events across both plans, parses cleanly.
- Delete a plan: its events vanished from the calendar grid on the same tick, and the scorecard `flagged` / `sessions` / `applications` totals dropped by exactly that plan's contribution.
- Month paging: previous, next, and Today all keep the grid at six rows (42 cells). Nothing below the calendar jumped between navigations.
- 390 by 844: `document.documentElement.scrollWidth <= window.innerWidth` held on Library, Dash, Calendar, Run, and Plan. Calendar day panel stacked below the grid on narrow widths as intended.

## Principle 6: distress detection

A permanent, quiet line renders on the Money and Paper Trail brief screens (not the other kits): `Some paperwork needs a person, not a plan. If this is urgent, talk to a legal aid or housing service near you.` No icon, no alarm, no dismiss.

`src/lib/distress.ts` word-boundary matches unconditional legal-deadline phrases only: notice to quit, unlawful detainer, eviction, writ of possession, shutoff notice, disconnection notice, garnishment, repossession, foreclosure. The regex is `(^|[^A-Za-z])<phrase>([^A-Za-z]|$)`. Confirmed by unit-level reasoning: `evictions are rare in this building` does not match because `evictions` fails the trailing-boundary check for `eviction`.

On a match, `Run.tsx` inserts a `DistressPhase` route between BRIEF and WORK. One full screen, no agent attribution, one control (`Continue anyway`). No dismiss X, no second button, no "don't show again". Continuing proceeds to the normal run.

Three boundaries, all enforced by construction:
- The distress signal lives in `src/lib/distress.ts` as a module-level variable, cleared on kit change and on upload error. It is never written to `store.bill`, `store.answers`, or any `SavedPlan` field.
- Not sent to `/api/r` (see `src/lib/runs.ts` payload shape) and not sent to `agent-cards`, `travel-search`, or `places-verify` (their inputs pass `briefAnswers` and `profile` only). Grep for `distress` inside those files confirms no reference.
- Not persisted through `src/lib/persistence.ts`. The persistence layer serialises `answers`, `approved`, `activeSteps`, `customDef`, `dest`, and `events`; nothing else.

## Paywall scaffolding

Seams only. No prices, no purchases, no client-visible gate.

- New `public.projects` table with `owner_id` (nullable) or `anon_claim_token` (nullable), exclusive of each other by CHECK constraint. RLS: owner-only for signed-in reads/writes. Anonymous drafts are reachable only through `claim_project(id, token)`, a SECURITY DEFINER function that atomically sets `owner_id = auth.uid()` and clears the token, and returns `true` on success.
- `public.plans` gained `project_id` (nullable, `ON DELETE SET NULL`), `entitlement_snapshot jsonb`, and `data_provenance jsonb`. A plan created scripted stays scripted forever; a plan created verified keeps its snapshot after any later entitlement change.
- `entitlement_for(p_project, p_user)` returns `jsonb {verified_allowed, refreshes_left, reason}` and today reads `current_setting('app.live_mode_flag', true)`. Signature stays stable so the future row-lookup swap does not change the call site.
- Single call site: `src/lib/live/entitlement.server.ts` exports `checkEntitlement({projectId, userId})`. `agent-cards.functions.ts`, `travel-search.functions.ts`, and `places-verify.functions.ts` all invoke it before any outbound call fires. Not called from the client, not called from the plan read path, calendar, Retime, Remove, or `.ics` export.
- `PRICES` module: `src/lib/live/prices.server.ts` holds per-token, per-Places-lookup, and per-SerpApi-lookup constants in micro-USD, each with `source` URL and `checkedOn` date fields. Cost is computed in code using bigint arithmetic.
- `public.cost_samples`: run/project/plan/kit/model/input_tokens/cache_read_tokens/cache_write_tokens/output_tokens/places_lookups/serpapi_lookups/`cost_micros bigint`. RLS on, zero policies. Service role writes only.
- Environment ceiling: `LIVE_COST_CEILING_MICROS`. `checkEntitlement` sums `cost_samples.cost_micros` and returns `verified_allowed=false, reason='ceiling_reached'` when the sum crosses it. Absence of the env var means no ceiling.

Not built by design: `entitlements`, `purchases`, `stripe_webhook_events`, `households`, `gift_codes`, checkout, prices UI, a pricing page, lock iconography, and the word "Pass" anywhere a user can see it. When they arrive, they get no client insert or update policy and writes come only from a signature-verified webhook keyed on the Stripe event id.

## Run instrument

`public.runs` has RLS enabled with zero policies. `GRANT ALL ON public.runs TO service_role;` is the only grant. `anon` and `authenticated` cannot select, insert, update, or delete. All writes go through `/api/r`, which uses the service role client server-side.

## Travel pass: dates, per-city nights, live fares, activities

Verified by running the app's own modules, not a re-implementation:
`bun run scripts/verify-travel.ts` (or, without bun,
`npx esbuild scripts/verify-travel.ts --bundle --platform=node --format=esm --alias:@=./src --outfile=/tmp/vt.mjs && node /tmp/vt.mjs`).
Full transcript at `/tmp/travel-evidence.txt`. Every check passes; the
excerpts below are verbatim.

### Trip length follows the brief

```
--- 3 nights   eyebrow: THE PLAN / TOKYO / 3 NIGHTS / OCT 6 TO OCT 9      itinerary rows: 4
--- 7 nights   eyebrow: THE PLAN / TOKYO / 7 NIGHTS / OCT 6 TO OCT 13     itinerary rows: 8
--- 12 nights  eyebrow: THE PLAN / TOKYO / 12 NIGHTS / OCT 6 TO OCT 18    itinerary rows: 13
--- no date    eyebrow: THE PLAN / TOKYO / 5 NIGHTS / DATES FLEXIBLE
```

`fitDays` holds at the edges: 1, 2, 3, 8 and 14 nights all render `nights + 1`
rows, and an empty template still yields a usable plan rather than an empty
panel.

### Per-city nights, no date owned by two cities

Tokyo 5, Kyoto 3, Osaka 2, departing 2026-10-06:

```
legs: Tokyo 5n @+0 | Kyoto 3n @+5 | Osaka 2n @+8      total: 10 nights, 11 days
eyebrow: THE PLAN / TOKYO +2 / 10 NIGHTS / OCT 6 TO OCT 16
Tokyo   Tue Oct 6  Land, check in at Asakusa, first ramen around the corner
        Sat Oct 10 Last day in Tokyo. Pack tonight, tomorrow is the move to Kyoto.
Kyoto   Sun Oct 11 Travel to Kyoto, settle in, easy first evening
        Tue Oct 13 Last day in Kyoto. Pack tonight, tomorrow is the move to Osaka.
Osaka   Wed Oct 14 Travel to Osaka, settle in, easy first evening
        Fri Oct 16 Airport, home
leg spans (days from start): 0-4 | 5-7 | 8-10        no overlap
stay cost: $960 for 10 nights at $96/night
meter: TRIP TOTAL / EST. | $2,414 · $986 UNDER BUDGET |
       COMFORTABLE / $3,400 CAP · 10 NIGHTS · ROOMS EST. AT ONE RATE
```

### Fares, replicated vendor run

We hold no SerpApi key, so sim builds a payload in the documented
`google_flights` shape and hands it to `parseGoogleFlights`, the same parser the
live path uses. Request line and parsed result, verbatim:

```
request: engine=google_flights departure_id=MSP arrival_id=HND outbound_date=2026-10-06 currency=USD
payload keys: search_metadata, search_parameters, best_flights, other_flights, price_insights, _simulated
best_flights: 2  other_flights: 1  price_insights.lowest_price: $920
  $920   1 STOP   Japan Airlines, ANA   15H 35M   departs 7:05 AM   (best)
  $1224  NONSTOP  ANA                   12H 40M   departs 11:40 AM  (best)
  $1579  NONSTOP  Korean Air            12H 55M   departs 1:15 PM   (other)

cards after the fare pass:
  BEST VALUE:    $920 ROUND TRIP · 1 STOP JAPAN AIRLINES, ANA · 15H 35M departs 7:05 AM
  EASY MORNING:  $1,224 ROUND TRIP · NONSTOP ANA · 12H 40M departs 11:40 AM
  NONSTOP:       $1,224 ROUND TRIP · NONSTOP ANA · 12H 40M departs 11:40 AM
  COMFORT+:      $1,579 ROUND TRIP · NONSTOP KOREAN AIR · 12H 55M departs 1:15 PM
  receipt:       SIMULATED FARES · CHECKED 3H AGO · GOOGLE FLIGHTS VIA SERPAPI
```

LAX to LIS and ORD to MEX produce the same shape at their own price bands. In
live mode the only difference is the source of the JSON: the parser, the card
overlay, the `cost` that feeds the budget meter, and the receipt line are the
same code. A city with no IATA entry returns `exact: false` and the live path
refuses the lookup with `unknown_airport` rather than pricing a guessed airport.

Verified fares also replace the scripted constants in DATA_FACTS
(`fares_verified: true`), so the say-lint rejects any card that quotes a price
we did not fetch.

### Activities, generated and linted

Haiku only, by construction: `travel-activities.functions.ts` pins
`claude-haiku-4-5` and never calls `pickModel`. The sim provider returns the
same JSON shape, so schema validation and the lint run for real:

```
--- Tokyo  styles=[Food first]  latency=1102ms  tokens_out=260
  schema valid: ok        lint clean, no invented numbers: ok
  [FREE TO WALK] Kappabashi kitchen street (Asakusa)
     This is the one I keep sending friends to. The one souvenir you will still use in ten years.
  [MORNING] Tsukiji outer market, breakfast hours (Tsukiji)
     Locals do this without thinking about it. The tamagoyaki stands are the reason to come.
```

`activityLint` refuses any figure in the reason line, because an activity has no
verified number behind it: no prices, no opening hours, no ratings, no
distances. A city with no notes returns shapes rather than invented venues:

```
--- zzzquark
  [MORNING] The main market, on a weekday morning
  [RAINY DAY] The one museum locals name first
  [DAY TRIP] A day trip on whatever train runs hourly
```

Off-mode renders Nadia's written notes and stamps `FROM NADIA'S OWN NOTES ON
THIS CITY. HOURS AND PRICES NOT CHECKED.`; sim adds the `SIMULATED` prefix.

### Calendar on the real dates

Tokyo 5 nights plus Kyoto 3, departing 2026-10-06:

```
2026-10-06 all day  Fly: MSP to Tokyo, one stop
2026-10-06 15:00    Check in: Ryokan-style inn, Asakusa
2026-10-06 all day  Tokyo D1: Land
...
2026-10-14 all day  Kyoto D9: Airport
2026-10-14 all day  Fly home from Kyoto
```

Nothing lands outside the trip, the return leg exists (it did not before), and
day one of each leg carries the first three activity ideas in its description.
With no date chosen the whole plan falls back to the old next-Monday anchor and
the eyebrow says DATES FLEXIBLE.

## Resume reader

`bun run scripts/verify-resume.ts` (same esbuild fallback). Transcript at
`/tmp/resume-evidence.txt`. Three synthetic documents plus an unreadable stub.

- **No score is emitted.** Two of the rubric's category weights are documented
  (open_source 35, self_projects 30); the other 35 points are in a reference
  file this repo does not have. `RUBRIC_INCOMPLETE` is true, the manifest
  declares the gap rather than guessing it, and the pack block forbids the model
  from scoring while it is true.
- **Coaching is anchored.** Every item quotes a line that exists in the
  document; rewrites carry bracketed placeholders for facts only the person has,
  and each states what evidence makes the rewrite true. Ranked by result per
  minute, so a ten-minute cut outranks an afternoon.
- **Integrity audit fires.** Eight zero-width characters in a doctored copy
  raise a high-severity finding and "strip the invisible characters" becomes
  item 01. The panel also states what a text-layer check cannot see:
  white-on-white text, zero-size fonts, text behind an image.
- **Parser failure reads as a parser failure.** A stub file hard-stops with a
  parsing message and zero coaching, rather than printing as a low result.
- **A clean resume still gets an answer:** "Nothing cheap left. The next gain is
  depth, not editing."
- The document text never leaves the device. What the live path may send is a
  counts-and-flags summary built in `getOptions` (`word_count`, `bullet_count`,
  `quantified_bullets`, buzzword dictionary hits, section names, booleans). No
  bullet, employer, name or date crosses the wire.

### Browser walk, 375px

Dev server, Travel kit, mobile viewport, driven through the real UI.

- Destination field: selected all, replaced, then cleared through a native
  input event. Value stayed empty through blur. Pressing "Put them to work"
  did not advance; the label turned and read `WE NEED THIS ONE BEFORE THE TEAM
  CAN START`, with `ONE FIELD ABOVE IS STILL EMPTY` under the button. Before
  this pass the field refilled itself with "Tokyo" on the first keystroke back
  to empty.
- Tokyo 7 nights from 2026-10-06 plus Kyoto on the agenda produced
  `STEP 3 OF 6 / FLIGHTS` through `STEP 6 OF 6 / KYOTO`, one decision step per
  leg, and landed on
  `THE PLAN / TOKYO +1 / 10 NIGHTS / OCT 6 TO OCT 16`.
- Itinerary rows carry real dates (`TUE OCT 6` ... `MON OCT 12` for Tokyo,
  `TUE OCT 13` ... `FRI OCT 16` for Kyoto), and the Tokyo leg closes with
  "Last day in Tokyo. Pack tonight, tomorrow is the move to Kyoto."
- Both legs render a `THINGS TO DO` panel. Tokyo shows Nadia's own notes with
  `FROM NADIA'S OWN NOTES ON THIS CITY. HOURS AND PRICES NOT CHECKED.`; Kyoto,
  which has no notes, shows shapes with `NO NOTES ON THIS CITY YET, SO THESE
  ARE SHAPES, NOT PICKS.`
- Meter read `$2,724 · $676 UNDER BUDGET` over
  `COMFORTABLE / $3,400 CAP · 10 NIGHTS · ROOMS EST. AT ONE RATE`.
- Career: the optional resume upload renders on the brief, the role question
  now carries an `Or type your role` box, and an untouched run still reaches
  `THE CAMPAIGN / 4 WEEKS`.

Two cosmetic defects found during that walk and fixed: the leg-length rewrite
was also overwriting the `2/DAY anchors` cell (it now only matches a bare
`8 DAYS` cell), and the generic day card was titled "A sensible shape for eight
days" on a four-day leg (the title no longer names a length).
