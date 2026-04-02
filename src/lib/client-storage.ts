"use client";

import type { ItineraryResult } from "@/lib/types";

const historyKey = "weekendgo:history";
const savedKey = "weekendgo:saved";

function parseJson<T>(value: string | null, fallback: T) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function readHistory() {
  if (typeof window === "undefined") {
    return [] as ItineraryResult[];
  }

  return parseJson<ItineraryResult[]>(window.localStorage.getItem(historyKey), []);
}

export function storeHistory(result: ItineraryResult) {
  if (typeof window === "undefined") {
    return;
  }

  const history = readHistory();
  const next = [result, ...history.filter((item) => item.id !== result.id)].slice(0, 12);
  window.localStorage.setItem(historyKey, JSON.stringify(next));
}

export function readSavedIds() {
  if (typeof window === "undefined") {
    return [] as string[];
  }

  return parseJson<string[]>(window.localStorage.getItem(savedKey), []);
}

export function toggleSavedId(id: string) {
  if (typeof window === "undefined") {
    return [];
  }

  const current = new Set(readSavedIds());
  if (current.has(id)) {
    current.delete(id);
  } else {
    current.add(id);
  }

  const next = [...current];
  window.localStorage.setItem(savedKey, JSON.stringify(next));
  return next;
}
