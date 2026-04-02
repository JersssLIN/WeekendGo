import "server-only";

import type {
  Poi,
  PreferenceTag,
  SupportedGenerationInput,
  TimeWindowOption,
  TransportOption,
} from "@/lib/types";

type ZoneName = "Bay Line West" | "Inner City Core" | "Old City East" | "Coastal Escape";

type ZoneProfile = {
  zone: ZoneName;
  center: {
    lat: number;
    lng: number;
  };
  radiusMeters: number;
  districts: string[];
  biasTags: PreferenceTag[];
  baseQueries: string[];
};

type AmapPoi = {
  id?: string;
  name?: string;
  type?: string;
  location?: string;
  address?: string | string[];
  adname?: string;
  distance?: string;
  biz_ext?: {
    cost?: string | string[];
    rating?: string | string[];
  };
  photos?: Array<{
    url?: string;
  }>;
};

type RankedPoi = {
  poi: Poi;
  score: number;
};

const zoneAdjacency: Record<ZoneName, ZoneName[]> = {
  "Bay Line West": ["Inner City Core"],
  "Inner City Core": ["Bay Line West", "Old City East"],
  "Old City East": ["Inner City Core", "Coastal Escape"],
  "Coastal Escape": ["Old City East"],
};

const zoneProfiles: Record<ZoneName, ZoneProfile> = {
  "Bay Line West": {
    zone: "Bay Line West",
    center: {
      lat: 22.5238,
      lng: 113.949,
    },
    radiusMeters: 6500,
    districts: ["南山区", "宝安区"],
    biasTags: ["waterfront", "photo", "food", "nightlife", "walkable"],
    baseQueries: ["海滨公园", "创意园", "古城"],
  },
  "Inner City Core": {
    zone: "Inner City Core",
    center: {
      lat: 22.5431,
      lng: 114.0596,
    },
    radiusMeters: 5200,
    districts: ["福田区"],
    biasTags: ["coffee", "art", "shopping", "walkable", "food"],
    baseQueries: ["公园", "美术馆", "购物中心"],
  },
  "Old City East": {
    zone: "Old City East",
    center: {
      lat: 22.5549,
      lng: 114.1236,
    },
    radiusMeters: 7000,
    districts: ["罗湖区", "龙岗区"],
    biasTags: ["art", "food", "photo", "nightlife", "walkable"],
    baseQueries: ["步行街", "古城", "创意园"],
  },
  "Coastal Escape": {
    zone: "Coastal Escape",
    center: {
      lat: 22.5984,
      lng: 114.3111,
    },
    radiusMeters: 8200,
    districts: ["盐田区"],
    biasTags: ["waterfront", "greenery", "family-friendly", "photo"],
    baseQueries: ["海滩", "海滨步道", "观景公园"],
  },
};

const preferenceQueries: Record<PreferenceTag, string> = {
  waterfront: "海滨公园",
  greenery: "公园",
  coffee: "咖啡馆",
  art: "美术馆",
  food: "美食",
  photo: "观景",
  nightlife: "酒吧",
  "family-friendly": "亲子公园",
  shopping: "购物中心",
  walkable: "步行街",
};

const defaultCosts: Record<string, number> = {
  Cafe: 32,
  Park: 0,
  Museum: 50,
  Plaza: 0,
  "Historic District": 68,
  "Creative District": 58,
  "Theme Park": 180,
  "Waterfront Mall": 110,
  "City Walk": 0,
  "Food Street": 88,
  "Retail District": 96,
  "Culture Walk": 36,
  "Pedestrian District": 82,
  "Botanical Garden": 22,
  Beach: 18,
  Promenade: 0,
  "Viewpoint Park": 0,
  Boardwalk: 0,
};

const defaultDurations: Record<string, number> = {
  Cafe: 55,
  Park: 70,
  Museum: 90,
  Plaza: 60,
  "Historic District": 95,
  "Creative District": 95,
  "Theme Park": 150,
  "Waterfront Mall": 100,
  "City Walk": 65,
  "Food Street": 85,
  "Retail District": 90,
  "Culture Walk": 75,
  "Pedestrian District": 90,
  "Botanical Garden": 105,
  Beach: 100,
  Promenade: 65,
  "Viewpoint Park": 70,
  Boardwalk: 55,
};

const blockedNamePatterns = [
  /停车场/u,
  /出入口/u,
  /入口/u,
  /出口/u,
  /公厕/u,
  /卫生间/u,
  /洗手间/u,
  /无障碍/u,
  /充电站/u,
  /公交站/u,
  /地铁站/u,
  /电梯/u,
  /客服中心/u,
  /售票处/u,
  /游客中心/u,
  /门岗/u,
  /接驳/u,
];

function getAmapKey() {
  return process.env.AMAP_WEB_KEY || process.env.AMAP_SERVER_KEY || null;
}

function parseNumber(value: unknown) {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeText(value: string | string[] | undefined) {
  if (typeof value === "string") {
    return value.trim();
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => item.trim())
      .filter(Boolean)
      .join(" ");
  }

  return "";
}

function parseLocation(value: string | undefined) {
  if (!value) {
    return null;
  }

  const [lng, lat] = value.split(",").map((item) => Number(item));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  return { lat, lng };
}

function scoreZone(input: SupportedGenerationInput, zone: ZoneName) {
  let score = 0;
  const profile = zoneProfiles[zone];

  for (const preference of input.preferences) {
    if (profile.biasTags.includes(preference)) {
      score += 3;
    }
  }

  if (input.transport === "metro") {
    score += zone === "Inner City Core" ? 4 : zone === "Bay Line West" ? 2 : zone === "Old City East" ? 1 : -2;
  }

  if (input.transport === "drive" || input.transport === "taxi") {
    score += zone === "Coastal Escape" ? 3 : zone === "Bay Line West" ? 1 : 0;
  }

  if (input.timeWindow === "night") {
    score += zone === "Bay Line West" || zone === "Old City East" ? 2 : zone === "Inner City Core" ? 1 : 0;
  }

  if (input.timeWindow === "slow") {
    score += zone === "Inner City Core" || zone === "Coastal Escape" ? 1 : 0;
  }

  if (input.people === "family") {
    score += zone === "Coastal Escape" ? 2 : zone === "Bay Line West" ? 1 : 0;
  }

  return score;
}

function rankZones(input: SupportedGenerationInput) {
  return (Object.keys(zoneProfiles) as ZoneName[]).sort((left, right) => {
    const delta = scoreZone(input, right) - scoreZone(input, left);
    if (delta !== 0) {
      return delta;
    }

    return left.localeCompare(right);
  });
}

function pushQuery(target: string[], keyword: string) {
  if (!keyword || target.includes(keyword)) {
    return;
  }

  target.push(keyword);
}

function buildZoneQueries(input: SupportedGenerationInput, zone: ZoneName) {
  const profile = zoneProfiles[zone];
  const queries: string[] = [];

  for (const preference of input.preferences.slice(0, 2)) {
    pushQuery(queries, preferenceQueries[preference]);
  }

  if (input.people === "family") {
    pushQuery(queries, "亲子公园");
  }

  if (input.timeWindow === "night") {
    pushQuery(queries, "美食");
  } else if (input.timeWindow === "slow") {
    pushQuery(queries, "咖啡馆");
  } else if (input.timeWindow === "early") {
    pushQuery(queries, "公园");
  } else {
    pushQuery(queries, "美食");
  }

  for (const keyword of profile.baseQueries) {
    pushQuery(queries, keyword);
  }

  return queries.slice(0, 3);
}

function isBlockedPoi(rawPoi: AmapPoi) {
  const haystack = [
    rawPoi.name,
    rawPoi.type,
    normalizeText(rawPoi.address),
  ]
    .filter(Boolean)
    .join(" ");

  return blockedNamePatterns.some((pattern) => pattern.test(haystack));
}

function inferCategory(text: string, zone: ZoneName) {
  const lower = text.toLowerCase();

  if (/咖啡|coffee|茶饮/u.test(text)) return "Cafe";
  if (/创意园|文创园|艺术区/u.test(text)) return "Creative District";
  if (/美术馆|博物馆|展览馆|画廊|规划馆/u.test(text)) return "Museum";
  if (/古城|古镇|历史街区/u.test(text)) return "Historic District";
  if (/步行街/u.test(text)) return "Pedestrian District";
  if (/海滩|沙滩/u.test(text)) return "Beach";
  if (/海滨|滨海|栈道|步道/u.test(text)) {
    return zone === "Coastal Escape" ? "Promenade" : "City Walk";
  }
  if (/公园|植物园/u.test(text)) {
    return text.includes("观景") ? "Viewpoint Park" : "Park";
  }
  if (/商场|购物中心|万象|coco|mall|书城/u.test(lower)) return "Retail District";
  if (/酒吧|夜市|美食|餐厅|小吃/u.test(text)) return "Food Street";
  return zone === "Bay Line West" ? "City Walk" : "Plaza";
}

function addTag(target: Set<PreferenceTag>, tag: PreferenceTag) {
  target.add(tag);
}

function inferTags(category: string, text: string, zone: ZoneName) {
  const tags = new Set<PreferenceTag>();

  if (/海|湾|滨|沙滩/u.test(text)) addTag(tags, "waterfront");
  if (/公园|植物园|山|绿道/u.test(text)) addTag(tags, "greenery");
  if (/咖啡|coffee|茶饮/u.test(text)) addTag(tags, "coffee");
  if (/美术馆|博物馆|展览馆|画廊|艺术|创意/u.test(text)) addTag(tags, "art");
  if (/美食|餐厅|小吃|饭店|酒吧|夜市/u.test(text)) addTag(tags, "food");
  if (/观景|创意|海景|古城|地标|书城/u.test(text)) addTag(tags, "photo");
  if (/酒吧|夜市|live/u.test(text.toLowerCase())) addTag(tags, "nightlife");
  if (/亲子|儿童|乐园/u.test(text)) addTag(tags, "family-friendly");
  if (/商场|购物|书城|步行街/u.test(text)) addTag(tags, "shopping");
  if (/步行|步道|街区|公园|古城|创意园|书城/u.test(text)) addTag(tags, "walkable");

  if (category === "Cafe") {
    addTag(tags, "coffee");
    addTag(tags, "walkable");
  }
  if (category === "Museum" || category === "Creative District") {
    addTag(tags, "art");
    addTag(tags, "photo");
  }
  if (category === "Historic District") {
    addTag(tags, "art");
    addTag(tags, "food");
    addTag(tags, "photo");
    addTag(tags, "walkable");
  }
  if (category === "Park" || category === "Viewpoint Park") {
    addTag(tags, "greenery");
    addTag(tags, "photo");
    addTag(tags, "walkable");
  }
  if (category === "Beach" || category === "Promenade" || category === "Boardwalk") {
    addTag(tags, "waterfront");
    addTag(tags, "photo");
    addTag(tags, "walkable");
  }
  if (category === "Food Street") {
    addTag(tags, "food");
    addTag(tags, "photo");
  }
  if (category === "Retail District" || category === "Waterfront Mall") {
    addTag(tags, "shopping");
    addTag(tags, "food");
    addTag(tags, "photo");
    addTag(tags, "walkable");
  }
  if (zone === "Coastal Escape" || zone === "Bay Line West") {
    if (category === "Park" || category === "City Walk" || category === "Promenade") {
      addTag(tags, "waterfront");
    }
  }

  const normalized = [...tags];
  return normalized.length > 0 ? normalized.slice(0, 4) : (["walkable", "photo"] as PreferenceTag[]);
}

function inferBestFor(category: string, tags: PreferenceTag[]) {
  const bestFor = new Set<TimeWindowOption>(["classic"]);

  if (tags.includes("coffee") || tags.includes("greenery")) {
    bestFor.add("early");
    bestFor.add("slow");
  }

  if (tags.includes("art")) {
    bestFor.add("slow");
    bestFor.add("night");
  }

  if (tags.includes("food") || tags.includes("shopping")) {
    bestFor.add("night");
  }

  if (category === "Beach" || category === "Promenade" || category === "Viewpoint Park") {
    bestFor.add("early");
    bestFor.add("night");
  }

  return [...bestFor];
}

function inferTransportFit(zone: ZoneName) {
  const all: TransportOption[] = ["metro", "taxi", "drive", "mixed"];
  if (zone === "Coastal Escape") {
    return ["taxi", "drive", "mixed", "metro"] satisfies TransportOption[];
  }
  return all;
}

function inferDuration(category: string, tags: PreferenceTag[]) {
  const base = defaultDurations[category] ?? 70;
  if (tags.includes("family-friendly")) {
    return base + 10;
  }

  if (tags.includes("coffee") && category === "Cafe") {
    return 50;
  }

  return base;
}

function inferCost(rawPoi: AmapPoi, category: string) {
  const liveCost = parseNumber(rawPoi.biz_ext?.cost);
  if (liveCost != null && liveCost >= 0) {
    return Math.round(liveCost);
  }

  return defaultCosts[category] ?? 40;
}

function buildLiveNote(name: string, category: string, rating: number | null) {
  const ratingLabel = rating ? `高德评分约 ${rating.toFixed(1)}` : "高德实时地点";
  return `${name} 属于${category}类地点，${ratingLabel}，适合放进周末动线里。`;
}

function normalizePoi(rawPoi: AmapPoi, zone: ZoneName, keyword: string): RankedPoi | null {
  if (!rawPoi.id || !rawPoi.name || isBlockedPoi(rawPoi)) {
    return null;
  }

  const location = parseLocation(rawPoi.location);
  if (!location) {
    return null;
  }

  const district = normalizeText(rawPoi.adname);
  if (district && !zoneProfiles[zone].districts.includes(district)) {
    return null;
  }

  const text = [rawPoi.name, rawPoi.type, keyword, normalizeText(rawPoi.address)]
    .filter(Boolean)
    .join(" ");
  const category = inferCategory(text, zone);
  const tags = inferTags(category, text, zone);
  const rating = parseNumber(rawPoi.biz_ext?.rating);
  if (rating != null && rating < 3.4) {
    return null;
  }

  const distance = parseNumber(rawPoi.distance) ?? zoneProfiles[zone].radiusMeters;
  const poi: Poi = {
    id: `amap-${rawPoi.id}`,
    name: rawPoi.name.trim(),
    city: "shenzhen",
    district: district || "深圳",
    zone,
    category,
    address: normalizeText(rawPoi.address) || `${district}${rawPoi.name}`.trim(),
    lat: location.lat,
    lng: location.lng,
    avgCost: inferCost(rawPoi, category),
    durationMin: inferDuration(category, tags),
    tags,
    bestFor: inferBestFor(category, tags),
    transportFit: inferTransportFit(zone),
    note: buildLiveNote(rawPoi.name.trim(), category, rating),
  };

  const photoBoost = Array.isArray(rawPoi.photos) && rawPoi.photos.length > 0 ? 6 : 0;
  const ratingBoost = rating != null ? rating * 8 : 24;
  const distancePenalty = distance / 350;
  const score = ratingBoost + photoBoost - distancePenalty;

  return {
    poi,
    score,
  };
}

async function searchZoneKeyword(zone: ZoneName, keyword: string) {
  const key = getAmapKey();
  if (!key) {
    return [];
  }

  const profile = zoneProfiles[zone];
  const url = new URL("https://restapi.amap.com/v3/place/around");
  url.searchParams.set("key", key);
  url.searchParams.set("location", `${profile.center.lng},${profile.center.lat}`);
  url.searchParams.set("radius", String(profile.radiusMeters));
  url.searchParams.set("keywords", keyword);
  url.searchParams.set("sortrule", "distance");
  url.searchParams.set("offset", "8");
  url.searchParams.set("page", "1");
  url.searchParams.set("extensions", "all");

  try {
    const response = await fetch(url.toString(), {
      cache: "no-store",
    });

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as {
      status?: string;
      pois?: AmapPoi[];
    };

    if (payload.status !== "1" || !Array.isArray(payload.pois)) {
      return [];
    }

    return payload.pois;
  } catch {
    return [];
  }
}

async function fetchZonePois(input: SupportedGenerationInput, zone: ZoneName) {
  const queries = buildZoneQueries(input, zone);
  const responses = await Promise.all(
    queries.map(async (keyword) => ({
      keyword,
      pois: await searchZoneKeyword(zone, keyword),
    })),
  );

  const rankedById = new Map<string, RankedPoi>();

  for (const response of responses) {
    for (const rawPoi of response.pois) {
      const ranked = normalizePoi(rawPoi, zone, response.keyword);
      if (!ranked) {
        continue;
      }

      const existing = rankedById.get(ranked.poi.id);
      if (!existing || ranked.score > existing.score) {
        rankedById.set(ranked.poi.id, ranked);
      }
    }
  }

  return [...rankedById.values()]
    .sort((left, right) => right.score - left.score)
    .map((item) => item.poi)
    .slice(0, 14);
}

export async function getLivePoiPool(
  input: SupportedGenerationInput,
): Promise<{ primaryZone: ZoneName; pois: Poi[] } | null> {
  const primaryZoneThreshold = 5;
  const mergedZoneThreshold = 6;

  if (!getAmapKey()) {
    return null;
  }

  const rankedZones = rankZones(input);
  const startIndex = Math.min(input.variant ?? 0, rankedZones.length - 1);

  for (let offset = 0; offset < rankedZones.length; offset += 1) {
    const primaryZone = rankedZones[(startIndex + offset) % rankedZones.length];
    const primaryPool = await fetchZonePois(input, primaryZone);

    if (primaryPool.length >= primaryZoneThreshold) {
      return {
        primaryZone,
        pois: primaryPool,
      };
    }

    const candidateZones = zoneAdjacency[primaryZone] ?? [];
    const zonePools = await Promise.all(candidateZones.map((zone) => fetchZonePois(input, zone)));
    const deduped = new Map<string, Poi>();

    for (const poi of primaryPool) {
      if (!deduped.has(poi.id)) {
        deduped.set(poi.id, poi);
      }
    }

    for (const zonePool of zonePools) {
      for (const poi of zonePool) {
        if (!deduped.has(poi.id)) {
          deduped.set(poi.id, poi);
        }
      }
    }

    const pois = [...deduped.values()];
    if (pois.length >= mergedZoneThreshold) {
      return {
        primaryZone,
        pois,
      };
    }
  }

  return null;
}
