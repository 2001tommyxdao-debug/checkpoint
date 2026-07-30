# Where the data comes from, and what it costs

Verified 2026-07-28 against vendor pricing pages. Every figure here has a
primary source; anything that could not be confirmed from the vendor's own page
is marked `unconfirmed` rather than printed. **Re-verify before committing to
unit economics** — three of the vendors below changed materially in the last
eight weeks.

## The load-bearing fact

**There is no Google API that returns flight prices. There is no Google API that
returns third-party hotel rates.** Not at a high price, not at any price.

- Google's live API Discovery directory (`googleapis.com/discovery/v1/apis`)
  lists 523 self-serve APIs and the string `flight` appears in none of them.
  QPX Express, the last self-serve airfare API, shut down 10 April 2018; its
  endpoint returns 404 today.
- `developers.google.com/hotels` ships only inbound products. The Travel
  Partner API returns *your own account's* rates
  (`GET /v3/{name=accounts/*/priceViews/*}`) and is reachable only through a
  Google-assigned account manager.

The direction of flow is inverted from what people assume: those APIs exist so
Google can pull rates *from* partners. Even an approved, NDA-signed partner
never receives a "read Google's fares" endpoint.

So every product marketed as a "Google Flights API" — SerpApi, SearchApi,
Bright Data, Apify actors, flightapi.io — is an unaffiliated scraper reselling
scraped results. There is no middleman to cut out, because there is no upstream
to reach. Budget an intermediary as a permanent line item.

Scraping Google directly is not an escape hatch: `google.com/robots.txt`
carries `Disallow: /travel/flights/search` (and `/booking`, `/s/`), and the
current Google ToS prohibits automated access "in violation of the
machine-readable instructions on our web pages."

> The widely-quoted "you may not send automated queries of any sort to Google's
> system" is from the **archived 2002 terms**, not the current ones. Cite the
> robots.txt clause instead.

## Fares

| Vendor | Cost per lookup | Approval | Caching |
| --- | --- | --- | --- |
| **Travelpayouts Aviasales Data API** | **$0** (referral-monetized) | none, instant token | **encouraged**; vendor caches 7 days itself |
| SerpApi `google_flights` | $0.025 Starter → $0.015 Dev → $0.010 Production; 250 free/mo | none | permitted; its own 1h cache is free and off-quota |
| SearchApi.io | $0.004 at $40/mo | none | `unconfirmed` |
| Bright Data SERP | $0.0015 PAYG; 5,000 free/mo | none for SERP (KYC scoped to proxies) | `unconfirmed` (ToS URL 404s) |
| Apify flights actor | ~$0.0165 per 50 flights | none | `unconfirmed` (per-actor terms) |
| Duffel | $0.005/search, and a non-booking app gets **zero** free searches | none | no stated prohibition |
| Skyscanner Partners | free, and ships an Indicative Prices API | **hard human gate**; publicly refuses students, idea-stage startups, low-traffic sites | **no caching at all** — rules it out for us |
| Amadeus Self-Service | **gone** | Self-Service was decommissioned **2026-07-17**; Enterprise only, NDA before pricing | n/a |

**Amadeus was the obvious answer until eleven days ago.** Any tutorial or
recommendation predating 2026-07-17 points at a dead portal.

## Stay rates

No free indicative hotel-rate source exists. Google sells nothing here and
Travelpayouts' free tier is flights-only.

- **Bright Data SERP** — hotels *is* in the documented parsed set (flights is
  not): 5,000 records/month free, then $0.0015.
- **SerpApi `google_hotels`** — 250 free/month, then $0.025 → $0.010. Better
  documented, published SLA, month-to-month.

## Places and things-to-do

| Source | Free allowance | Above it | Caching |
| --- | --- | --- | --- |
| **Foursquare OS Places** (bulk dataset) | unlimited, Apache 2.0 | your storage only | **unrestricted** — the only unambiguously safe caching licence in the set |
| **Google Places (New)** | per-SKU, not shared: Text Search **IDs-only is free and unlimited**; Details Essentials 10k; Search/Details Pro 5k; Enterprise+Atmosphere 1k | Details Essentials $5/1k · Details Pro $17/1k · Search Pro $32/1k · Enterprise+Atmosphere $40/1k search, $25/1k details · Autocomplete $2.83/1k · Photos $7/1k | **almost none** — see below |
| **Geoapify** | 3,000 credits/**day**, commercial use permitted | $59/mo tier | permitted, with mandatory Geoapify + OSM attribution |
| Mapbox Search Box | 50k/mo preview, 25k standard | $1.70/1k standard | only on the **Permanent** tier, $5/1k, **no free allowance** |
| Foursquare hosted API | 500 Pro calls/mo (a demo, not a tier) | $15/1k Pro, $18.75/1k Premium | `unconfirmed` — 24h vs 30d, a 30x spread |
| OpenTripMap | 5,000/day but labelled **non-commercial** | `unconfirmed` | moot for us |
| HERE, TomTom | TomTom 5–10k/mo | `unconfirmed` for both | `unconfirmed` |

### Two Google Places traps worth their own headings

**One atmosphere field promotes the entire request.** Ask for any rating,
review, or editorial summary and the whole call bills at Enterprise+Atmosphere
rates — 8x the Essentials price — and the free cap drops from 10,000 to 1,000.
That is why `PLACES_SKU_MICROS` in `prices.server.ts` prices the field mask
rather than the endpoint, and why the field mask deserves an assertion in code
rather than a comment.

**Our weekly places cache is not compatible with Google's terms.** Google
permits caching `place_id` indefinitely and lat/lng for 30 days. Names,
addresses, hours, ratings, reviews and photos may not be cached at all.
`places_cache` currently stores name, address, rating, types and raw payload on
a 7-day TTL (`places-verify.functions.ts`). Before any Google Places key goes
live, that table has to become place_id-keyed with content re-fetched on
demand, or the provider has to change to Foursquare OS Places or Geoapify.
This is the one open compliance item in the live path.

## Other traps

- **Attribution.** Google requires the logo even when Places data is shown
  without a map, and photo/review credit with a path back to Maps. Foursquare's
  hosted API wants "Powered by Foursquare" on any screen where its data *may*
  appear. Geoapify's free plan requires Geoapify **and** OSM credit. SerpApi
  requires nothing.
- **Monthly floors turn a spend ceiling into a spend floor.** SearchApi $40,
  ScraperAPI $49, Oxylabs $49, Zenserp $49.99, FlightAPI $49, Geoapify $59,
  DataForSEO $50 minimum top-up. Prefer pay-as-you-go until volume justifies a
  plan, because our `LIVE_COST_CEILING_MICROS` can only bite on PAYG.
- **Google's free caps come off the bottom of the ladder**, not the top, and
  volume discounts aggregate across all projects on a billing account. Splitting
  traffic across projects does not multiply free caps.
- **SerpApi automatic early renewal** can bill again mid-cycle and move the
  renewal date the moment quota is exhausted. Turn it off unless wanted.
- **Physics beats contracts.** Fares move within minutes. A TTL long enough to
  save real money is long enough to serve a wrong price, which is why the card
  carries the pull timestamp and the word indicative.

## Recommendation for this app

1. **Fares: Travelpayouts Aviasales Data API, $0.** Free, instant token, no
   approval, explicitly designed to be cached, and it sells exactly what we
   show: indicative prices. Set `currency=usd` explicitly — the default is RUB,
   which is the single likeliest integration bug. Freshness is 48 hours to 7
   days, so the card must say so. Do **not** design toward their real-time
   Flight Search API: it has an absolute 50,000 MAU gate and a conversion
   covenant.
2. **Fares, paid upgrade when staleness becomes a complaint:** SerpApi
   `google_flights` — already implemented behind our seam. $25/month for 1,000
   searches, and its 1-hour cache is free and off-quota, which lines up exactly
   with our own 1-hour TTL.
3. **Stays: Bright Data's free 5,000/month**, SerpApi as fallback.
4. **Places: Foursquare OS Places as a free, freely cacheable base layer**, with
   Google Places (New) inside the free caps as the live layer, or Geoapify if a
   cacheable live layer is non-negotiable.
5. **Activities stay on Haiku.** At roughly 1,800 input and 260 output tokens a
   call, a generation costs about a third of a cent, which is cheaper than every
   POI API in this document and is the only one that produces prose.

Total monthly cost of 1, 3, 4 and 5 at demo scale: **$0.00.**
