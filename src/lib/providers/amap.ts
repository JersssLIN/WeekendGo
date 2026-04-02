import "server-only";

import { cityLabels } from "@/lib/constants";
import type { Poi, SupportedGenerationInput } from "@/lib/types";
import { haversineKm } from "@/lib/utils";

type TravelMatrix = number[][];

function getAmapKey() {
  return process.env.AMAP_WEB_KEY || process.env.AMAP_SERVER_KEY || null;
}

export function amapRouteReady() {
  return Boolean(getAmapKey());
}

function formatCoord(poi: Poi) {
  return `${poi.lng.toFixed(6)},${poi.lat.toFixed(6)}`;
}

function fallbackDurationMinutes(input: SupportedGenerationInput, left: Poi, right: Poi) {
  const distanceKm = haversineKm(left.lat, left.lng, right.lat, right.lng);
  const speedKmh =
    input.transport === "drive"
      ? 31
      : input.transport === "taxi"
        ? 28
        : input.transport === "metro"
          ? 23
          : 25;

  return Math.max(8, Math.round((distanceKm / speedKmh) * 60 + 8));
}

async function fetchDrivingMatrix(stops: Poi[], input: SupportedGenerationInput) {
  const key = getAmapKey();
  if (!key) {
    return null;
  }

  const origins = stops.map(formatCoord).join("|");
  const matrix: TravelMatrix = stops.map(() => stops.map(() => 0));

  try {
    for (let destinationIndex = 0; destinationIndex < stops.length; destinationIndex += 1) {
      const destination = formatCoord(stops[destinationIndex]);
      const url = new URL("https://restapi.amap.com/v3/distance");
      url.searchParams.set("key", key);
      url.searchParams.set("origins", origins);
      url.searchParams.set("destination", destination);
      url.searchParams.set("type", "1");

      const response = await fetch(url.toString(), {
        cache: "no-store",
      });

      if (!response.ok) {
        return null;
      }

      const payload = (await response.json()) as {
        status?: string;
        results?: Array<{
          duration?: string;
          info?: string;
        }>;
      };

      if (payload.status !== "1" || !Array.isArray(payload.results)) {
        return null;
      }

      payload.results.forEach((result, originIndex) => {
        const durationSeconds = Number(result.duration ?? 0);
        if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
          matrix[originIndex][destinationIndex] = fallbackDurationMinutes(
            input,
            stops[originIndex],
            stops[destinationIndex],
          );
        } else {
          matrix[originIndex][destinationIndex] = Math.max(
            1,
            Math.round(durationSeconds / 60),
          );
        }
      });
    }

    return matrix;
  } catch {
    return null;
  }
}

async function fetchTransitDurationMinutes(
  origin: Poi,
  destination: Poi,
  input: SupportedGenerationInput,
) {
  const key = getAmapKey();
  if (!key) {
    return null;
  }

  try {
    const url = new URL("https://restapi.amap.com/v3/direction/transit/integrated");
    url.searchParams.set("key", key);
    url.searchParams.set("origin", formatCoord(origin));
    url.searchParams.set("destination", formatCoord(destination));
    url.searchParams.set("city", cityLabels[input.city]);
    url.searchParams.set("strategy", "0");

    const response = await fetch(url.toString(), {
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      status?: string;
      route?: {
        transits?: Array<{
          duration?: string;
        }>;
      };
    };

    const durationSeconds = Number(payload.route?.transits?.[0]?.duration ?? 0);
    if (payload.status !== "1" || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      return null;
    }

    return Math.max(1, Math.round(durationSeconds / 60));
  } catch {
    return null;
  }
}

async function fetchTransitMatrix(stops: Poi[], input: SupportedGenerationInput) {
  const matrix: TravelMatrix = stops.map(() => stops.map(() => 0));

  for (let originIndex = 0; originIndex < stops.length; originIndex += 1) {
    for (let destinationIndex = 0; destinationIndex < stops.length; destinationIndex += 1) {
      if (originIndex === destinationIndex) {
        matrix[originIndex][destinationIndex] = 0;
        continue;
      }

      const duration = await fetchTransitDurationMinutes(
        stops[originIndex],
        stops[destinationIndex],
        input,
      );

      matrix[originIndex][destinationIndex] =
        duration ??
        fallbackDurationMinutes(input, stops[originIndex], stops[destinationIndex]);
    }
  }

  return matrix;
}

export async function getTravelDurationMatrix(
  stops: Poi[],
  input: SupportedGenerationInput,
) {
  if (stops.length <= 1) {
    return stops.map(() => stops.map(() => 0));
  }

  if (!amapRouteReady()) {
    return stops.map((left) =>
      stops.map((right) =>
        left.id === right.id ? 0 : fallbackDurationMinutes(input, left, right),
      ),
    );
  }

  if (input.transport === "metro") {
    const transitMatrix = await fetchTransitMatrix(stops, input);
    return transitMatrix;
  }

  if (input.transport === "mixed") {
    const [transitMatrix, drivingMatrix] = await Promise.all([
      fetchTransitMatrix(stops, input),
      fetchDrivingMatrix(stops, input),
    ]);

    if (drivingMatrix) {
      return drivingMatrix.map((row, rowIndex) =>
        row.map((minutes, colIndex) => {
          if (rowIndex === colIndex) {
            return 0;
          }

          const transitMinutes = transitMatrix?.[rowIndex]?.[colIndex];
          if (!transitMinutes || transitMinutes <= 0) {
            return minutes;
          }

          return Math.min(minutes, transitMinutes);
        }),
      );
    }

    if (transitMatrix) {
      return transitMatrix;
    }
  }

  const drivingMatrix = await fetchDrivingMatrix(stops, input);
  if (drivingMatrix) {
    return drivingMatrix;
  }

  return stops.map((left) =>
    stops.map((right) =>
      left.id === right.id ? 0 : fallbackDurationMinutes(input, left, right),
    ),
  );
}
