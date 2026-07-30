// Provider factory. Given a mode, returns the bundle. The single seam.

import type { CheckpointMode } from "@/lib/config";
import { createSimFares } from "./sim/fares.server";
import { createSimPlaces } from "./sim/places.server";
import { createSimModel } from "./sim/model.server";
import { createRealModel } from "./real/model.server";
import type { FareProvider, ModelProvider, PlacesProvider, ProviderBundle } from "./types";

export function getModelProvider(
  mode: CheckpointMode,
  realArgs: { apiKey: string; systemBlocks: any[]; userJson: unknown } | null,
): ModelProvider | null {
  if (mode === "sim") return createSimModel();
  if (mode === "live" && realArgs) {
    return createRealModel(realArgs.apiKey, realArgs.systemBlocks, realArgs.userJson);
  }
  return null;
}

export function getFareProvider(mode: CheckpointMode): FareProvider | null {
  if (mode === "sim") return createSimFares();
  // Real fare provider lives in travel-search.functions.ts as a server
  // route; the seam is honored by matching field names and would swap
  // in a real implementation here when keys arrive.
  return null;
}

export function getPlacesProvider(mode: CheckpointMode): PlacesProvider | null {
  if (mode === "sim") return createSimPlaces();
  return null;
}

export function getProviders(
  mode: CheckpointMode,
  realArgs?: { apiKey: string; systemBlocks: any[]; userJson: unknown } | null,
): ProviderBundle | null {
  const model = getModelProvider(mode, realArgs ?? null);
  const fares = getFareProvider(mode);
  const places = getPlacesProvider(mode);
  if (!model || !fares || !places) return null;
  return { model, fares, places, simulated: mode === "sim" };
}