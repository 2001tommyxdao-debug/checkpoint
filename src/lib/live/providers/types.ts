// Provider seam. Real and sim implementations of the three vendor calls
// share these types so the rest of the live pipeline is provider-agnostic.

export type TokenUsage = {
  input_tokens: number;
  cache_read_input_tokens: number;
  cache_creation_input_tokens: number;
  output_tokens: number;
};

export type CardRequest = {
  kit: string;
  stepId: string;
  stepLabel?: string;
  stepType?: string;
  agent: string;
  axisA?: string;
  axisB?: string;
  briefAnswers?: Record<string, unknown>;
  profile?: string[];
  prefs?: number[];
  userName?: string | null;
  optionCount: number;
  scriptedOptions: any[]; // sim reads these; real ignores
  model: string;
  errorAppend?: string;
  faults?: { malformed: number; saylint: number; timeout: number };
};

export type ModelResult = {
  raw: string;              // JSON string, possibly malformed by sim faults
  usage: TokenUsage;
  model: string;
  latency_ms: number;
};

export interface ModelProvider {
  generateCards(req: CardRequest): Promise<ModelResult>;
}

// Fares
export type FareRequest = { from?: string; to: string; date?: string };
export type FareResult = {
  simulated: boolean;
  checkedAt: string;
  ageMs: number;
  quotes: Array<{ price_usd: number; carrier: string; note: string }>;
};
export type StayRequest = { city: string };
export type StayResult = {
  simulated: boolean;
  checkedAt: string;
  ageMs: number;
  stays: Array<{ name: string; price_usd: number; district: string; closed: boolean }>;
};
export interface FareProvider {
  searchFlights(req: FareRequest): Promise<FareResult | null>;
  searchStays(req: StayRequest): Promise<StayResult | null>;
}

// Places
export type PlaceRequest = { query: string };
export type PlaceVerification = {
  name: string;
  verified: boolean;
  closed: boolean;
  rating?: number | null;
  checkedAt: string;
  simulated: boolean;
};
export interface PlacesProvider {
  verify(req: PlaceRequest): Promise<PlaceVerification | null>;
  // Sim-friendly bulk helper used by the Travel stay-step receipt.
  verifyStaysForCity?(city: string): Promise<PlaceVerification[]>;
}

export type ProviderBundle = {
  model: ModelProvider;
  fares: FareProvider;
  places: PlacesProvider;
  simulated: boolean;
};