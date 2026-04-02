import "server-only";

import type { ItineraryResult, SupportedGenerationInput } from "@/lib/types";

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return null;
  }

  return {
    restUrl: `${url.replace(/\/$/, "")}/rest/v1`,
    serviceRoleKey,
  };
}

export function supabaseReady() {
  return Boolean(getSupabaseConfig());
}

function buildHeaders() {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error("Supabase is not configured.");
  }

  return {
    apikey: config.serviceRoleKey,
    Authorization: `Bearer ${config.serviceRoleKey}`,
    "Content-Type": "application/json",
  };
}

export async function getSupabaseCachedItinerary(cacheKey: string) {
  const config = getSupabaseConfig();
  if (!config) {
    return null;
  }

  const url = new URL(`${config.restUrl}/itineraries`);
  url.searchParams.set("cache_key", `eq.${cacheKey}`);
  url.searchParams.set("select", "result");
  url.searchParams.set("limit", "1");

  try {
    const response = await fetch(url.toString(), {
      headers: buildHeaders(),
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as Array<{ result?: ItineraryResult }>;
    return data[0]?.result ?? null;
  } catch {
    return null;
  }
}

export async function persistSupabaseItinerary(
  params: SupportedGenerationInput,
  result: ItineraryResult,
) {
  const config = getSupabaseConfig();
  if (!config) {
    return false;
  }

  const url = new URL(`${config.restUrl}/itineraries`);
  url.searchParams.set("on_conflict", "cache_key");

  try {
    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        ...buildHeaders(),
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify([
        {
          id: result.id,
          cache_key: result.cacheKey,
          city: result.city,
          date: result.date,
          params,
          result,
        },
      ]),
      cache: "no-store",
    });

    return response.ok;
  } catch {
    return false;
  }
}
