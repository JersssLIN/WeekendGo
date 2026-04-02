import {
  budgetLevels,
  peopleOptions,
  supportedCities,
  timeWindowOptions,
  transportOptions,
  upcomingCities,
  type BudgetLevel,
  type PeopleOption,
  type PreferenceTag,
  type SupportedGenerationInput,
  type SupportedCity,
  type TimeWindowOption,
  type TransportOption,
} from "@/lib/types";

const allowedPreferences = new Set<PreferenceTag>([
  "waterfront",
  "greenery",
  "coffee",
  "art",
  "food",
  "photo",
  "nightlife",
  "family-friendly",
  "shopping",
  "walkable",
]);

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function validateGenerationInput(raw: unknown):
  | { ok: true; data: SupportedGenerationInput }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "请求体为空。" };
  }

  const input = raw as Record<string, unknown>;
  const city = input.city;
  const date = input.date;
  const budget = input.budget;
  const people = input.people;
  const transport = input.transport;
  const timeWindow = input.timeWindow;
  const preferences = Array.isArray(input.preferences)
    ? input.preferences.filter((item): item is PreferenceTag =>
        typeof item === "string" && allowedPreferences.has(item as PreferenceTag),
      )
    : [];
  const variant = typeof input.variant === "number" ? input.variant : 0;

  if (
    typeof city !== "string" ||
    ([...supportedCities, ...upcomingCities] as string[]).includes(city) === false
  ) {
    return { ok: false, error: "城市参数缺失或暂不支持。" };
  }

  if ((upcomingCities as readonly string[]).includes(city)) {
    return {
      ok: false,
      error: "该城市仍在规划中，当前 MVP 只支持深圳。",
    };
  }

  if (typeof date !== "string" || !isIsoDate(date)) {
    return { ok: false, error: "日期格式必须为 YYYY-MM-DD。" };
  }

  if (typeof budget !== "string" || !(budgetLevels as readonly string[]).includes(budget)) {
    return { ok: false, error: "预算参数无效。" };
  }

  if (typeof people !== "string" || !(peopleOptions as readonly string[]).includes(people)) {
    return { ok: false, error: "人数参数无效。" };
  }

  if (
    typeof transport !== "string" ||
    !(transportOptions as readonly string[]).includes(transport)
  ) {
    return { ok: false, error: "出行方式参数无效。" };
  }

  if (
    typeof timeWindow !== "string" ||
    !(timeWindowOptions as readonly string[]).includes(timeWindow)
  ) {
    return { ok: false, error: "时间段参数无效。" };
  }

  return {
    ok: true,
    data: {
      city: city as SupportedCity,
      date,
      budget: budget as BudgetLevel,
      people: people as PeopleOption,
      preferences,
      transport: transport as TransportOption,
      timeWindow: timeWindow as TimeWindowOption,
      variant,
    },
  };
}
