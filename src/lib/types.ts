export const supportedCities = ["shenzhen"] as const;
export const upcomingCities = ["guangzhou", "shanghai", "beijing"] as const;

export const budgetLevels = ["light", "balanced", "treat"] as const;
export const peopleOptions = ["solo", "pair", "small-group", "family"] as const;
export const transportOptions = ["metro", "taxi", "drive", "mixed"] as const;
export const timeWindowOptions = ["early", "classic", "slow", "night"] as const;

export type SupportedCity = (typeof supportedCities)[number];
export type UpcomingCity = (typeof upcomingCities)[number];
export type BudgetLevel = (typeof budgetLevels)[number];
export type PeopleOption = (typeof peopleOptions)[number];
export type TransportOption = (typeof transportOptions)[number];
export type TimeWindowOption = (typeof timeWindowOptions)[number];

export type PreferenceTag =
  | "waterfront"
  | "greenery"
  | "coffee"
  | "art"
  | "food"
  | "photo"
  | "nightlife"
  | "family-friendly"
  | "shopping"
  | "walkable";

export interface GenerationInput {
  city: SupportedCity | UpcomingCity;
  date: string;
  budget: BudgetLevel;
  people: PeopleOption;
  preferences: PreferenceTag[];
  transport: TransportOption;
  timeWindow: TimeWindowOption;
  variant?: number;
}

export interface SupportedGenerationInput
  extends Omit<GenerationInput, "city"> {
  city: SupportedCity;
}

export interface Poi {
  id: string;
  name: string;
  city: SupportedCity;
  district: string;
  zone: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  avgCost: number;
  durationMin: number;
  tags: PreferenceTag[];
  bestFor: TimeWindowOption[];
  transportFit: TransportOption[];
  note: string;
}

export interface RouteLeg {
  fromId: string;
  toId: string;
  distanceKm: number;
  durationMin: number;
  mode: string;
  note: string;
}

export interface ItineraryStop {
  id: string;
  name: string;
  district: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  startTime: string;
  endTime: string;
  durationMin: number;
  estimatedCost: number;
  reason: string;
  tags: PreferenceTag[];
}

export interface ItineraryResult {
  id: string;
  cacheKey: string;
  city: SupportedCity;
  date: string;
  variant: number;
  vibe: string;
  title: string;
  summary: string;
  shareBlurb: string;
  budgetLabel: string;
  estimatedBudgetMin: number;
  estimatedBudgetMax: number;
  routeStrategy: string;
  transportSummary: string;
  notes: string[];
  source: "rules" | "live" | "cache" | "ai";
  stops: ItineraryStop[];
  legs: RouteLeg[];
}

export interface GenerateResponse {
  ok: boolean;
  result?: ItineraryResult;
  error?: string;
}
