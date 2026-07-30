/**
 * Live-mode cost constants. Every entry carries a source URL and a
 * checked-on date beside it. When rates change we update these
 * numbers here and only here. Cost is computed IN CODE so the
 * database never has to know pricing.
 *
 * All rates are expressed in USD micro-dollars (1 USD = 1_000_000).
 * This keeps everything in bigint arithmetic and dodges float drift.
 */

export type ModelPrice = {
  // micro-USD per input token
  input: number;
  // micro-USD per cache-read token
  cacheRead: number;
  // micro-USD per cache-write token
  cacheWrite: number;
  // micro-USD per output token
  output: number;
  source: string;
  checkedOn: string; // YYYY-MM-DD
};

export const MODEL_PRICES: Record<string, ModelPrice> = {
  "claude-haiku-4-5": {
    // 1.00 / 0.10 / 1.25 / 5.00 per 1M tokens (approx published rates)
    input: 1,
    cacheRead: 0, // rounded down at micro precision per token
    cacheWrite: 1,
    output: 5,
    source: "https://www.anthropic.com/pricing",
    checkedOn: "2026-07-25",
  },
  "claude-sonnet-4-5": {
    // 3.00 / 0.30 / 3.75 / 15.00 per 1M tokens
    input: 3,
    cacheRead: 0,
    cacheWrite: 3,
    output: 15,
    source: "https://www.anthropic.com/pricing",
    checkedOn: "2026-07-25",
  },
};

/**
 * Google Places (New) bills per SKU, and the SKU is decided by the FIELD
 * MASK, not by the endpoint. The same `places:searchText` call is free,
 * $32 per 1000, or $40 per 1000 depending on one line of the request, so
 * a single per-lookup constant cannot be right. Price the mask.
 *
 * Figures below are the global list (India has its own), verified against
 * Google's pricing page on the date stamped here.
 */
export const PLACES_SKU_MICROS = {
  /** Text Search, IDs only. Free at every volume band. */
  textSearchIdsOnly: 0,
  /** Place Details, Essentials mask: name, address, hours. 10k/month free. */
  detailsEssentials: 5_000,
  /** Place Details, Pro mask. 5k/month free. */
  detailsPro: 17_000,
  /** Text or Nearby Search, Pro mask. 5k/month free. */
  searchPro: 32_000,
  /**
   * Any rating, review, or editorial summary promotes the WHOLE request to
   * Enterprise + Atmosphere and drops the free cap from 10k to 1k. This is
   * the most expensive single line you can add to a field mask.
   */
  searchEnterpriseAtmosphere: 40_000,
  detailsEnterpriseAtmosphere: 25_000,
  autocomplete: 2_830,
  photo: 7_000,
} as const;

/** Default when a caller does not name a SKU: the Pro details mask. */
export const PRICE_PLACES_LOOKUP_MICROS = PLACES_SKU_MICROS.detailsPro;
export const PRICE_PLACES_SOURCE = "https://developers.google.com/maps/billing-and-pricing/pricing";
export const PRICE_PLACES_CHECKED_ON = "2026-07-28";

/**
 * SerpApi. The previous constant said $0.005 per search while its own
 * comment cited the Developer plan at 5000 searches for $75, which is
 * $0.015. The ledger was undercounting SerpApi spend by 3x, and since
 * `LIVE_COST_CEILING_MICROS` trips on the sum of this ledger, the ceiling
 * was firing at three times the intended real spend.
 *
 * Current published plans (verified 2026-07-28):
 *   Free        $0    / 250 searches   = n/a
 *   Starter     $25   / 1,000          = $0.025
 *   Developer   $75   / 5,000          = $0.015   <- costed here
 *   Production  $150  / 15,000         = $0.010
 *
 * Searches served from SerpApi's own 1-hour cache are free and do not
 * count against quota, so this constant is the ceiling on a lookup, not
 * the expected value of one.
 */
export const PRICE_SERPAPI_LOOKUP_MICROS = 15_000;
export const PRICE_SERPAPI_SOURCE = "https://serpapi.com/pricing";
export const PRICE_SERPAPI_CHECKED_ON = "2026-07-28";

export type Usage = {
  model?: string | null;
  inputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  outputTokens?: number;
  placesLookups?: number;
  serpapiLookups?: number;
};

// Cost in whole micro-USD. bigint on the way in and out so nothing rounds.
export function computeCostMicros(u: Usage): bigint {
  let total = 0n;
  if (u.model && MODEL_PRICES[u.model]) {
    const p = MODEL_PRICES[u.model];
    total += BigInt(u.inputTokens ?? 0) * BigInt(p.input);
    total += BigInt(u.cacheReadTokens ?? 0) * BigInt(p.cacheRead);
    total += BigInt(u.cacheWriteTokens ?? 0) * BigInt(p.cacheWrite);
    total += BigInt(u.outputTokens ?? 0) * BigInt(p.output);
  }
  total += BigInt(u.placesLookups ?? 0) * BigInt(PRICE_PLACES_LOOKUP_MICROS);
  total += BigInt(u.serpapiLookups ?? 0) * BigInt(PRICE_SERPAPI_LOOKUP_MICROS);
  return total;
}
