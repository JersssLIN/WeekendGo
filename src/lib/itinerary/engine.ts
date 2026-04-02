import "server-only";

import { budgetMeta, timeWindowMeta, transportMeta } from "@/lib/constants";
import { getCachedItinerary, setCachedItinerary } from "@/lib/itinerary/cache";
import { buildCacheKey, buildItineraryId } from "@/lib/itinerary/id";
import { getLivePoiPool } from "@/lib/poi/live";
import { shenzhenPois } from "@/lib/poi/seed";
import { maybeEnhanceCopy } from "@/lib/providers/ai";
import { getTravelDurationMatrix } from "@/lib/providers/amap";
import {
  getSupabaseCachedItinerary,
  persistSupabaseItinerary,
} from "@/lib/providers/supabase";
import type {
  ItineraryResult,
  Poi,
  PreferenceTag,
  RouteLeg,
  SupportedGenerationInput,
} from "@/lib/types";
import {
  clamp,
  compactText,
  formatCurrency,
  hashString,
  haversineKm,
  minutesToClock,
  mulberry32,
} from "@/lib/utils";

const groupWeight = {
  solo: 1,
  pair: 1.05,
  "small-group": 1.12,
  family: 1.08,
} as const;

const zoneAdjacency: Record<string, string[]> = {
  "Bay Line West": ["Inner City Core"],
  "Inner City Core": ["Bay Line West", "Old City East"],
  "Old City East": ["Inner City Core", "Coastal Escape"],
  "Coastal Escape": ["Old City East"],
};

const cityTextLabel: Record<SupportedGenerationInput["city"], string> = {
  shenzhen: "深圳",
};

const preferenceTextLabel: Record<PreferenceTag, string> = {
  waterfront: "海边",
  greenery: "绿地",
  coffee: "咖啡",
  art: "展览",
  food: "吃饭",
  photo: "拍照",
  nightlife: "夜生活",
  "family-friendly": "亲子",
  shopping: "逛街",
  walkable: "步行友好",
};

const timeWindowTextLabel: Record<SupportedGenerationInput["timeWindow"], string> = {
  early: "早出门",
  classic: "经典日程",
  slow: "慢节奏",
  night: "夜场版",
};

const transportTextLabel: Record<SupportedGenerationInput["transport"], string> = {
  metro: "地铁优先",
  taxi: "打车优先",
  drive: "自驾",
  mixed: "混合出行",
};

const transportModeTextLabel: Record<SupportedGenerationInput["transport"], string> = {
  metro: "地铁 + 步行",
  taxi: "打车",
  drive: "自驾",
  mixed: "地铁 / 打车",
};

type TravelLookup = {
  minutes: number[][];
  indexById: Map<string, number>;
};

function overlapCount(tags: PreferenceTag[], preferences: PreferenceTag[]) {
  return tags.filter((tag) => preferences.includes(tag)).length;
}

function getPoiScore(input: SupportedGenerationInput, poi: Poi, random: () => number) {
  const preferenceScore = input.preferences.length
    ? overlapCount(poi.tags, input.preferences) * 7
    : poi.tags.includes("photo") || poi.tags.includes("walkable")
      ? 4
      : 2;
  const budgetScore =
    poi.avgCost <= budgetMeta[input.budget].targetMax / timeWindowMeta[input.timeWindow].stopCount
      ? 4
      : poi.avgCost <= budgetMeta[input.budget].targetMax * 0.55
        ? 1
        : -5;
  const timeScore = poi.bestFor.includes(input.timeWindow) ? 5 : 0;
  const transportScore = poi.transportFit.includes(input.transport) ? 3 : -8;
  const familyScore =
    input.people === "family" && poi.tags.includes("family-friendly") ? 5 : 0;
  const nightlifeScore =
    input.timeWindow === "night" && poi.tags.includes("nightlife") ? 4 : 0;
  const walkableScore =
    input.preferences.includes("walkable") && poi.tags.includes("walkable") ? 3 : 0;

  return (
    preferenceScore +
    budgetScore +
    timeScore +
    transportScore +
    familyScore +
    nightlifeScore +
    walkableScore +
    random() * 1.5
  );
}

function chooseZone(scored: Array<{ poi: Poi; score: number }>, variant: number) {
  const zoneScores = new Map<string, number>();

  for (const item of scored) {
    zoneScores.set(item.poi.zone, (zoneScores.get(item.poi.zone) ?? 0) + item.score);
  }

  const ordered = [...zoneScores.entries()].sort((left, right) => right[1] - left[1]);
  return ordered[Math.min(variant, Math.max(ordered.length - 1, 0))]?.[0] ?? "Inner City Core";
}

function getPhaseProfile(timeWindow: SupportedGenerationInput["timeWindow"], poi: Poi) {
  const isFood = poi.tags.includes("food") || poi.tags.includes("coffee");
  const isNature = poi.tags.includes("greenery") || poi.tags.includes("waterfront");
  const isArt = poi.tags.includes("art");
  const isNight = poi.tags.includes("nightlife");

  if (timeWindow === "night") {
    if (isArt || poi.tags.includes("coffee")) return "start";
    if (poi.tags.includes("photo") || poi.tags.includes("shopping")) return "mid";
    if (isFood || isNight || isNature) return "end";
  }

  if (timeWindow === "slow") {
    if (poi.tags.includes("coffee") || isArt) return "start";
    if (isNature || poi.tags.includes("photo")) return "mid";
    if (isFood || isNight) return "end";
  }

  if (timeWindow === "early") {
    if (isNature || poi.tags.includes("coffee")) return "start";
    if (isArt || poi.tags.includes("photo")) return "mid";
    if (isFood || poi.tags.includes("shopping") || isNight) return "end";
  }

  if (poi.tags.includes("coffee") || isNature) return "start";
  if (isArt || poi.tags.includes("walkable")) return "mid";
  if (isFood || poi.tags.includes("waterfront") || poi.tags.includes("photo") || isNight) {
    return "end";
  }

  return "mid";
}

function phaseRank(timeWindow: SupportedGenerationInput["timeWindow"], poi: Poi) {
  const profile = getPhaseProfile(timeWindow, poi);
  if (profile === "start") return 1;
  if (profile === "mid") return 2;
  return 3;
}

function permutePois(pois: Poi[]): Poi[][] {
  if (pois.length <= 1) {
    return [pois];
  }

  const results: Poi[][] = [];

  pois.forEach((poi, index) => {
    const rest = pois.filter((_, restIndex) => restIndex !== index);
    for (const tail of permutePois(rest)) {
      results.push([poi, ...tail]);
    }
  });

  return results;
}

async function buildTravelLookup(
  input: SupportedGenerationInput,
  stops: Poi[],
): Promise<TravelLookup> {
  const minutes = await getTravelDurationMatrix(stops, input);
  return {
    minutes,
    indexById: new Map(stops.map((stop, index) => [stop.id, index])),
  };
}

function fallbackLegDurationMinutes(
  input: SupportedGenerationInput,
  left: Poi,
  right: Poi,
) {
  const rawDuration =
    (haversineKm(left.lat, left.lng, right.lat, right.lng) /
      transportMeta[input.transport].speedKmh) *
    60;
  return clamp(Math.round(rawDuration + 8), 8, 70);
}

function lookupLegDurationMinutes(
  input: SupportedGenerationInput,
  lookup: TravelLookup,
  left: Poi,
  right: Poi,
) {
  const leftIndex = lookup.indexById.get(left.id);
  const rightIndex = lookup.indexById.get(right.id);
  const minutes =
    leftIndex == null || rightIndex == null
      ? null
      : lookup.minutes[leftIndex]?.[rightIndex];

  if (typeof minutes === "number" && Number.isFinite(minutes) && minutes > 0) {
    return Math.max(1, Math.round(minutes));
  }

  return fallbackLegDurationMinutes(input, left, right);
}

function routeDurationMinutes(
  input: SupportedGenerationInput,
  stops: Poi[],
  lookup: TravelLookup,
) {
  let total = 0;
  for (let index = 0; index < stops.length - 1; index += 1) {
    total += lookupLegDurationMinutes(input, lookup, stops[index], stops[index + 1]);
  }
  return total;
}

function routeBacktrackPenalty(stops: Poi[]) {
  let penalty = 0;
  const lngs = stops.map((stop) => stop.lng);
  const lats = stops.map((stop) => stop.lat);

  for (let index = 1; index < lngs.length - 1; index += 1) {
    const previousDelta = lngs[index] - lngs[index - 1];
    const nextDelta = lngs[index + 1] - lngs[index];
    if (previousDelta !== 0 && nextDelta !== 0 && Math.sign(previousDelta) !== Math.sign(nextDelta)) {
      penalty += 1.4;
    }
  }

  for (let index = 1; index < lats.length - 1; index += 1) {
    const previousDelta = lats[index] - lats[index - 1];
    const nextDelta = lats[index + 1] - lats[index];
    if (previousDelta !== 0 && nextDelta !== 0 && Math.sign(previousDelta) !== Math.sign(nextDelta)) {
      penalty += 0.8;
    }
  }

  return penalty;
}

function routePhasePenalty(input: SupportedGenerationInput, stops: Poi[]) {
  let penalty = 0;
  const phaseRanks = stops.map((stop) => phaseRank(input.timeWindow, stop));

  for (let index = 0; index < phaseRanks.length - 1; index += 1) {
    const delta = phaseRanks[index + 1] - phaseRanks[index];
    if (delta < 0) {
      penalty += Math.abs(delta) * 4.5;
    }
  }

  const firstProfile = getPhaseProfile(input.timeWindow, stops[0]);
  const lastProfile = getPhaseProfile(input.timeWindow, stops[stops.length - 1]);
  if (firstProfile === "end") {
    penalty += 5;
  }
  if (lastProfile === "start") {
    penalty += 5;
  }

  return penalty;
}

async function orderStops(input: SupportedGenerationInput, selected: Poi[]) {
  const travelLookup = await buildTravelLookup(input, selected);
  const permutations = permutePois(selected);
  let bestOrder = permutations[0];
  let bestScore = Number.POSITIVE_INFINITY;

  for (const permutation of permutations) {
    const durationScore = routeDurationMinutes(input, permutation, travelLookup);
    const backtrackPenalty = routeBacktrackPenalty(permutation);
    const phasePenalty = routePhasePenalty(input, permutation);
    const score = durationScore + backtrackPenalty * 12 + phasePenalty * 3.5;

    if (score < bestScore) {
      bestScore = score;
      bestOrder = permutation;
    }
  }

  return {
    orderedStops: bestOrder,
    travelLookup,
  };
}

function buildReason(preferences: PreferenceTag[], poi: Poi) {
  const leadTag =
    preferences.find((preference) => poi.tags.includes(preference)) ?? poi.tags[0];
  const label = leadTag ? preferenceTextLabel[leadTag] : "轻松出门";
  return compactText(
    `这一站更贴合当天的“${label}”偏好，建议停留约 ${poi.durationMin} 分钟，能让节奏保持顺滑，不至于为了打卡硬拐弯。`,
  );
}

function estimateLegs(
  input: SupportedGenerationInput,
  orderedStops: Poi[],
  travelLookup: TravelLookup,
): RouteLeg[] {
  const legs: RouteLeg[] = [];

  for (let index = 0; index < orderedStops.length - 1; index += 1) {
    const current = orderedStops[index];
    const next = orderedStops[index + 1];
    const distanceKm = haversineKm(current.lat, current.lng, next.lat, next.lng);
    const durationMin = lookupLegDurationMinutes(input, travelLookup, current, next);
    const mode = distanceKm < 1.2 ? "步行" : transportModeTextLabel[input.transport];

    legs.push({
      fromId: current.id,
      toId: next.id,
      distanceKm: Number(distanceKm.toFixed(1)),
      durationMin,
      mode,
      note:
        distanceKm < 1.2
          ? `步行约 ${durationMin} 分钟可达。`
          : `${mode} 预计 ${durationMin} 分钟，区间直线距离约 ${distanceKm.toFixed(
              1,
            )} 公里。`,
    });
  }

  return legs;
}

function zoneVibe(zone: string) {
  if (zone === "Bay Line West") return "海边散步感和设计街区穿插";
  if (zone === "Inner City Core") return "城市核心密度高，换点更省力";
  if (zone === "Old City East") return "老城纹理更重，街区层次更明显";
  return "更像去海边透口气，停留也更松弛";
}

function zoneLabel(zone: string) {
  if (zone === "Bay Line West") return "深圳西湾线";
  if (zone === "Inner City Core") return "福田核心区";
  if (zone === "Old City East") return "东部老城线";
  return "盐田海岸线";
}

function resolvePrimaryZone(selected: Poi[], fallbackZone: string) {
  const zoneCounts = new Map<string, number>();

  for (const poi of selected) {
    zoneCounts.set(poi.zone, (zoneCounts.get(poi.zone) ?? 0) + 1);
  }

  const resolved = [...zoneCounts.entries()].sort((left, right) => {
    if (right[1] !== left[1]) {
      return right[1] - left[1];
    }

    if (left[0] === fallbackZone) {
      return -1;
    }

    if (right[0] === fallbackZone) {
      return 1;
    }

    return left[0].localeCompare(right[0]);
  })[0]?.[0];

  return resolved ?? fallbackZone;
}

function buildTitle(input: SupportedGenerationInput, orderedStops: Poi[]) {
  const lead = orderedStops[0];
  const closer = orderedStops[orderedStops.length - 1];
  const mood =
    input.preferences[0] && preferenceTextLabel[input.preferences[0]]
      ? preferenceTextLabel[input.preferences[0]]
      : "城市漫游";

  return `${cityTextLabel[input.city]}${mood}一日线：从 ${lead.name} 到 ${closer.name}`;
}

function buildSummary(
  input: SupportedGenerationInput,
  orderedStops: Poi[],
  zone: string,
  budgetMin: number,
  budgetMax: number,
) {
  return compactText(
    `这条${timeWindowTextLabel[input.timeWindow]}路线主要压在${zoneLabel(
      zone,
    )}，共安排 ${orderedStops.length} 个站点，优先减少折返和转场负担。人均预算约 ${formatCurrency(
      budgetMin,
    )} - ${formatCurrency(budgetMax)}，整体氛围偏向${zoneVibe(zone)}。`,
  );
}

function buildRouteStrategy(zone: string, input: SupportedGenerationInput) {
  if (zone === "Bay Line West") {
    return `这次把路线压在深圳西湾线，保证“${transportTextLabel[input.transport]}”不会被拉得太碎，整天的移动感更连贯。`;
  }
  if (zone === "Inner City Core") {
    return "这条线用福田核心区的高密度点位来控节奏，就算中途临时删掉一站，整条路线也不容易散。";
  }
  if (zone === "Old City East") {
    return "这次刻意往东边走一点，减少千篇一律的商场感，让街区层次更明显，同时保持整条动线完整。";
  }
  return "海岸线方案会牺牲一点点密度，但换来更明显的“真出来玩了一天”的感觉。";
}

function buildNotes(input: SupportedGenerationInput, zone: string) {
  return [
    `这份结果基于已筛过的深圳 POI 池生成，主区域围绕${zoneLabel(zone)}展开，站点顺序和转场时长优先使用高德真实路线数据。`,
    "预算按人均估算，实际花费会因为吃饭选择、打车频率和停留时长浮动。",
    input.transport === "metro"
      ? "地铁优先的线路会更强调密度和步行顺畅度，不会刻意拉得太散。"
      : "如果当天路况突然变差，优先删掉中间一站，通常比把整条线路完全打乱更稳。",
  ];
}

function buildGenerationNotes(
  input: SupportedGenerationInput,
  zone: string,
  source: "rules" | "live",
) {
  const trailingNotes = buildNotes(input, zone).slice(1);

  return [
    source === "live"
      ? `这份结果优先使用高德实时地点数据，主区域围绕${zoneLabel(zone)}展开，站点顺序和转场时长也按真实路线计算。`
      : `这份结果基于已筛过的深圳 POI 池生成，主区域围绕${zoneLabel(zone)}展开，站点顺序和转场时长优先使用高德真实路线数据。`,
    ...trailingNotes,
  ];
}

async function pickStops(input: SupportedGenerationInput) {
  const livePoiPool = await getLivePoiPool(input);
  const poiPool = livePoiPool?.pois ?? shenzhenPois;
  const seed = hashString(JSON.stringify(input));
  const random = mulberry32(seed);
  const scored = poiPool
    .map((poi) => ({
      poi,
      score: getPoiScore(input, poi, random),
    }))
    .sort((left, right) => right.score - left.score);

  const primaryZone = livePoiPool ? chooseZone(scored, 0) : chooseZone(scored, input.variant ?? 0);
  const candidateZones = new Set([primaryZone, ...(zoneAdjacency[primaryZone] ?? [])]);
  const pool = scored.filter(({ poi }) => candidateZones.has(poi.zone));
  const desiredCount = timeWindowMeta[input.timeWindow].stopCount;
  const topCandidates = pool.slice(0, Math.max(desiredCount * 3, 10));
  const anchorIndex = Math.min(input.variant ?? 0, Math.max(topCandidates.length - 1, 0));
  const anchor = topCandidates[anchorIndex]?.poi ?? pool[0].poi;
  const compactPool = topCandidates
    .map((item) => ({
      poi: item.poi,
      compactScore:
        item.score -
        haversineKm(anchor.lat, anchor.lng, item.poi.lat, item.poi.lng) * 1.9,
    }))
    .sort((left, right) => right.compactScore - left.compactScore);

  const selected: Poi[] = [anchor];
  const categoryCounts = new Map<string, number>();
  categoryCounts.set(anchor.category, 1);

  for (const item of compactPool) {
    if (selected.length >= desiredCount) {
      break;
    }

    if (selected.some((selectedPoi) => selectedPoi.id === item.poi.id)) {
      continue;
    }

    const categoryCount = categoryCounts.get(item.poi.category) ?? 0;
    if (categoryCount >= 2) {
      continue;
    }

    const distanceFromAnchor = haversineKm(anchor.lat, anchor.lng, item.poi.lat, item.poi.lng);
    const distanceCapKm = input.transport === "drive" ? 13 : input.transport === "taxi" ? 11 : 8;
    if (distanceFromAnchor > distanceCapKm) {
      continue;
    }

    selected.push(item.poi);
    categoryCounts.set(item.poi.category, categoryCount + 1);
  }

  if (selected.length < desiredCount) {
    for (const item of compactPool) {
      if (selected.length >= desiredCount) {
        break;
      }

      if (selected.some((selectedPoi) => selectedPoi.id === item.poi.id)) {
        continue;
      }

      const categoryCount = categoryCounts.get(item.poi.category) ?? 0;
      if (categoryCount >= 2) {
        continue;
      }

      selected.push(item.poi);
      categoryCounts.set(item.poi.category, categoryCount + 1);
    }
  }

  if (selected.length < desiredCount) {
    for (const item of compactPool) {
      if (selected.length >= desiredCount) {
        break;
      }

      if (selected.some((selectedPoi) => selectedPoi.id === item.poi.id)) {
        continue;
      }

      selected.push(item.poi);
    }
  }

  const hasMealStop = selected.some(
    (poi) => poi.tags.includes("food") || poi.tags.includes("coffee"),
  );
  if (!hasMealStop) {
    const mealCandidate = compactPool.find(
      ({ poi }) =>
        (poi.tags.includes("food") || poi.tags.includes("coffee")) &&
        !selected.some((selectedPoi) => selectedPoi.id === poi.id),
    );
    if (mealCandidate) {
      selected[selected.length - 1] = mealCandidate.poi;
    }
  }

  const { orderedStops, travelLookup } = await orderStops(input, selected);
  return {
    source: livePoiPool ? ("live" as const) : ("rules" as const),
    primaryZone: resolvePrimaryZone(orderedStops, primaryZone),
    selected: orderedStops,
    travelLookup,
  };
}

async function buildRuleItinerary(input: SupportedGenerationInput): Promise<ItineraryResult> {
  const { selected, primaryZone, source, travelLookup } = await pickStops(input);
  const legs = estimateLegs(input, selected, travelLookup);
  const startMinutes = timeWindowMeta[input.timeWindow].startMinutes;
  const costMultiplier = groupWeight[input.people];
  let cursor = startMinutes;

  const stops = selected.map((poi, index) => {
    const startTime = minutesToClock(cursor);
    cursor += poi.durationMin;
    const endTime = minutesToClock(cursor);
    if (index < legs.length) {
      cursor += legs[index].durationMin;
    }
    return {
      id: poi.id,
      name: poi.name,
      district: poi.district,
      category: poi.category,
      address: poi.address,
      lat: poi.lat,
      lng: poi.lng,
      startTime,
      endTime,
      durationMin: poi.durationMin,
      estimatedCost: Math.round(poi.avgCost * costMultiplier),
      reason: buildReason(input.preferences, poi),
      tags: poi.tags,
    };
  });

  const baseBudget = stops.reduce((sum, stop) => sum + stop.estimatedCost, 0);
  const budgetMin = Math.round(baseBudget * 0.9);
  const budgetMax = Math.round(baseBudget * 1.15 + 20);
  const title = buildTitle(input, selected);
  const summary = buildSummary(input, selected, primaryZone, budgetMin, budgetMax);

  return {
    id: buildItineraryId(input),
    cacheKey: buildCacheKey(input),
    city: input.city,
    date: input.date,
    variant: input.variant ?? 0,
    vibe: zoneVibe(primaryZone),
    title,
    summary,
    shareBlurb: `${title}。${summary}`,
    budgetLabel: `${formatCurrency(budgetMin)} - ${formatCurrency(budgetMax)} / 人`,
    estimatedBudgetMin: budgetMin,
    estimatedBudgetMax: budgetMax,
    routeStrategy: buildRouteStrategy(primaryZone, input),
    transportSummary: `${transportTextLabel[input.transport]}，共 ${selected.length} 站，转场总时长约 ${legs.reduce(
      (sum, leg) => sum + leg.durationMin,
      0,
    )} 分钟。`,
    notes: buildGenerationNotes(input, primaryZone, source),
    source,
    stops,
    legs,
  };
}

export async function generateItinerary(input: SupportedGenerationInput) {
  const cacheKey = buildCacheKey(input);
  const cached = getCachedItinerary(cacheKey);

  if (cached) {
    return {
      ...cached,
      source: "cache",
    } satisfies ItineraryResult;
  }

  const persisted = await getSupabaseCachedItinerary(cacheKey);
  if (persisted) {
    setCachedItinerary(cacheKey, persisted);
    return {
      ...persisted,
      source: "cache",
    } satisfies ItineraryResult;
  }

  const ruleDraft = await buildRuleItinerary(input);
  const aiEnhancement = await maybeEnhanceCopy(ruleDraft);
  const result: ItineraryResult = aiEnhancement
    ? {
        ...ruleDraft,
        ...aiEnhancement,
      }
    : ruleDraft;

  setCachedItinerary(cacheKey, result);
  void persistSupabaseItinerary(input, result);
  return result;
}
