import "server-only";

import type { ItineraryResult } from "@/lib/types";

declare global {
  var __weekendGoCache: Map<string, ItineraryResult> | undefined;
}

function getCacheStore() {
  if (!globalThis.__weekendGoCache) {
    globalThis.__weekendGoCache = new Map<string, ItineraryResult>();
  }

  return globalThis.__weekendGoCache;
}

export function getCachedItinerary(cacheKey: string) {
  return getCacheStore().get(cacheKey);
}

export function setCachedItinerary(cacheKey: string, result: ItineraryResult) {
  getCacheStore().set(cacheKey, result);
}
