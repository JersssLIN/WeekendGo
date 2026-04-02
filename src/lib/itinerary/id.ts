import "server-only";

import { hashString } from "@/lib/utils";
import type { GenerationInput } from "@/lib/types";

const idPrefix = "wg1";
const algorithmVersion = 7;

function normalizeForId(input: GenerationInput) {
  return {
    av: algorithmVersion,
    c: input.city,
    d: input.date,
    b: input.budget,
    p: input.people,
    f: [...input.preferences].sort(),
    t: input.transport,
    w: input.timeWindow,
    v: input.variant ?? 0,
  };
}

export function buildCacheKey(input: GenerationInput) {
  const normalized = normalizeForId(input);
  return `cache_${hashString(JSON.stringify(normalized)).toString(16)}`;
}

export function buildItineraryId(input: GenerationInput) {
  const payload = JSON.stringify(normalizeForId(input));
  return `${idPrefix}_${Buffer.from(payload, "utf8").toString("base64url")}`;
}

export function parseItineraryId(id: string): GenerationInput {
  if (!id.startsWith(`${idPrefix}_`)) {
    throw new Error("Invalid itinerary id.");
  }

  const encoded = id.slice(idPrefix.length + 1);
  const decoded = Buffer.from(encoded, "base64url").toString("utf8");
  const payload = JSON.parse(decoded) as {
    av?: number;
    c: GenerationInput["city"];
    d: string;
    b: GenerationInput["budget"];
    p: GenerationInput["people"];
    f: GenerationInput["preferences"];
    t: GenerationInput["transport"];
    w: GenerationInput["timeWindow"];
    v: number;
  };

  return {
    city: payload.c,
    date: payload.d,
    budget: payload.b,
    people: payload.p,
    preferences: payload.f,
    transport: payload.t,
    timeWindow: payload.w,
    variant: payload.v,
  };
}
