"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { ItineraryResult } from "@/lib/types";

interface MapPreviewProps {
  result: ItineraryResult;
}

declare global {
  interface Window {
    AMap?: {
      Map: new (container: HTMLDivElement, options: Record<string, unknown>) => {
        add: (overlays: unknown[]) => void;
        setFitView: () => void;
        destroy: () => void;
      };
      Marker: new (options: Record<string, unknown>) => unknown;
      Polyline: new (options: Record<string, unknown>) => unknown;
    };
    _AMapSecurityConfig?: {
      securityJsCode?: string;
    };
  }
}

const amapKey = process.env.NEXT_PUBLIC_AMAP_JS_KEY;
const amapSecurityCode = process.env.NEXT_PUBLIC_AMAP_SECURITY_CODE;

let amapLoader: Promise<typeof window.AMap | null> | null = null;

function ensureAmapLoaded() {
  if (typeof window === "undefined" || !amapKey || !amapSecurityCode) {
    return Promise.resolve(null);
  }

  if (window.AMap) {
    return Promise.resolve(window.AMap);
  }

  if (amapLoader) {
    return amapLoader;
  }

  amapLoader = new Promise((resolve, reject) => {
    window._AMapSecurityConfig = {
      securityJsCode: amapSecurityCode,
    };

    const existing = document.getElementById("weekendgo-amap-sdk");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.AMap ?? null), { once: true });
      existing.addEventListener("error", () => reject(new Error("AMap SDK load failed.")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.id = "weekendgo-amap-sdk";
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${amapKey}`;
    script.async = true;
    script.onload = () => resolve(window.AMap ?? null);
    script.onerror = () => reject(new Error("AMap SDK load failed."));
    document.head.appendChild(script);
  });

  return amapLoader;
}

function FallbackSketch({ result }: MapPreviewProps) {
  const latitudes = result.stops.map((stop) => stop.lat);
  const longitudes = result.stops.map((stop) => stop.lng);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);

  return (
    <div className="relative h-72 overflow-hidden rounded-[1.8rem] bg-[linear-gradient(180deg,#ffe6cc_0%,#fffaf4_36%,#daf0e8_100%)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.85),transparent_30%),linear-gradient(135deg,transparent_0%,rgba(24,38,62,0.06)_100%)]" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-white/60" />
      <div className="absolute inset-x-0 top-1/2 h-px bg-white/60" />

      {result.stops.map((stop, index) => {
        const left = 12 + ((stop.lng - minLng) / Math.max(maxLng - minLng, 0.001)) * 76;
        const top = 12 + ((maxLat - stop.lat) / Math.max(maxLat - minLat, 0.001)) * 70;

        return (
          <div
            key={stop.id}
            className="absolute"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[linear-gradient(135deg,#8b1e24_0%,#d96c2f_100%)] text-sm font-semibold text-white shadow-lg">
              {index + 1}
            </div>
            <div className="mt-2 w-28 -translate-x-1/2 rounded-2xl bg-white/92 px-3 py-2 text-xs font-medium text-slate-700 shadow-md backdrop-blur">
              {stop.name}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function MapPreview({ result }: MapPreviewProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [mapState, setMapState] = useState<"loading" | "live" | "fallback">(
    amapKey && amapSecurityCode ? "loading" : "fallback",
  );

  const path = useMemo(
    () => result.stops.map((stop) => [stop.lng, stop.lat]),
    [result.stops],
  );

  useEffect(() => {
    if (!mapRef.current || !amapKey || !amapSecurityCode) {
      setMapState("fallback");
      return;
    }

    let disposed = false;
    let mapInstance:
      | {
          add: (overlays: unknown[]) => void;
          setFitView: () => void;
          destroy: () => void;
        }
      | null = null;

    async function mountMap() {
      try {
        const AMap = await ensureAmapLoaded();
        if (!AMap || disposed || !mapRef.current) {
          setMapState("fallback");
          return;
        }

        const center = path[Math.floor(path.length / 2)];
        mapInstance = new AMap.Map(mapRef.current, {
          zoom: 11,
          center,
          mapStyle: "amap://styles/whitesmoke",
          viewMode: "2D",
        });

        const markers = result.stops.map(
          (stop, index) =>
            new AMap.Marker({
              position: [stop.lng, stop.lat],
              title: `${index + 1}. ${stop.name}`,
              label: {
                content: `<div style="padding:4px 8px;border-radius:999px;background:rgba(255,255,255,0.96);font-size:12px;color:#10212c;border:1px solid rgba(16,33,44,0.1);">${index + 1}</div>`,
                direction: "top",
              },
            }),
        );

        const polyline = new AMap.Polyline({
          path,
          strokeColor: "#8b1e24",
          strokeOpacity: 0.85,
          strokeWeight: 5,
          strokeStyle: "solid",
          lineJoin: "round",
          lineCap: "round",
        });

        mapInstance.add([...markers, polyline]);
        mapInstance.setFitView();
        setMapState("live");
      } catch {
        if (!disposed) {
          setMapState("fallback");
        }
      }
    }

    void mountMap();

    return () => {
      disposed = true;
      mapInstance?.destroy();
    };
  }, [path, result.stops]);

  return (
    <div className="rounded-[2.4rem] border border-white/70 bg-white/78 p-5 shadow-[0_24px_80px_rgba(64,49,34,0.12)] backdrop-blur">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">路线地图</p>
          <p className="text-sm leading-6 text-slate-600">
            {mapState === "live"
              ? "已接入高德地图，正在按站点顺序展示真实位置。"
              : "当前显示轻量草图；如果高德脚本加载失败，会自动回退到这个模式。"}
          </p>
        </div>
        <div className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
          {result.stops.length} 站
        </div>
      </div>

      {mapState === "live" || mapState === "loading" ? (
        <div className="relative overflow-hidden rounded-[1.8rem]">
          <div ref={mapRef} className="h-72 w-full bg-[#f7f7f2]" />
          {mapState === "loading" ? (
            <div className="absolute inset-0 flex items-center justify-center bg-white/65 backdrop-blur-sm">
              <div className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white">
                正在加载高德地图
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <FallbackSketch result={result} />
      )}
    </div>
  );
}
