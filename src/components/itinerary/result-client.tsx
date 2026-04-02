"use client";

import { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { categoryLabels, preferenceMeta, sourceLabels } from "@/lib/constants";
import { readSavedIds, storeHistory, toggleSavedId } from "@/lib/client-storage";
import type { GenerationInput, ItineraryResult } from "@/lib/types";
import { MapPreview } from "@/components/itinerary/map-preview";

interface ResultClientProps {
  result: ItineraryResult;
  request: GenerationInput;
}

export function ResultClient({ result, request }: ResultClientProps) {
  const router = useRouter();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [posterMode, setPosterMode] = useState(false);

  useEffect(() => {
    storeHistory(result);
    setSavedIds(readSavedIds());
  }, [result]);

  const saved = savedIds.includes(result.id);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleSave() {
    setSavedIds(toggleSavedId(result.id));
  }

  function handleAnother() {
    const payload = encodeURIComponent(
      JSON.stringify({
        ...request,
        variant: (request.variant ?? 0) + 1,
      }),
    );

    startTransition(() => {
      router.push(`/generating?payload=${payload}`);
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-[2.8rem] border border-white/70 bg-white/78 p-6 shadow-[0_30px_90px_rgba(64,49,34,0.14)] backdrop-blur">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#dff4ec] px-3 py-1 text-xs font-semibold text-[#0f584c]">
                    {sourceLabels[result.source]}
                  </span>
                  <span className="rounded-full bg-[#fff2d6] px-3 py-1 text-xs font-semibold text-[#8a4b00]">
                    {result.vibe}
                  </span>
                </div>
                <h1 className="mt-4 text-4xl font-semibold leading-tight text-slate-950">
                  {result.title}
                </h1>
                <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
                  {result.summary}
                </p>
              </div>

              <div className="rounded-[2rem] bg-[linear-gradient(150deg,#18263e_0%,#0f584c_100%)] p-5 text-white shadow-[0_24px_70px_rgba(24,38,62,0.24)]">
                <p className="text-xs font-semibold tracking-[0.2em] text-white/[0.72]">预算参考</p>
                <p className="mt-2 text-2xl font-semibold">{result.budgetLabel}</p>
                <p className="mt-2 max-w-xs text-sm leading-6 text-white/[0.78]">
                  {result.transportSummary}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleSave}
                className={`rounded-full px-5 py-3 text-sm font-semibold transition ${
                  saved
                    ? "bg-slate-950 text-white"
                    : "border border-slate-300 bg-white text-slate-800 hover:border-slate-950"
                }`}
              >
                {saved ? "已收藏" : "收藏路线"}
              </button>
              <button
                type="button"
                onClick={copyLink}
                className="rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-950"
              >
                {copied ? "链接已复制" : "复制链接"}
              </button>
              <button
                type="button"
                onClick={handleAnother}
                className="rounded-full bg-[linear-gradient(135deg,#8b1e24_0%,#d96c2f_100%)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95"
              >
                换一套方案
              </button>
              <button
                type="button"
                onClick={() => setPosterMode((current) => !current)}
                className="rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-950"
              >
                {posterMode ? "收起海报" : "海报模式"}
              </button>
            </div>
          </section>

          <section className="rounded-[2.8rem] border border-white/70 bg-white/78 p-6 shadow-[0_30px_90px_rgba(64,49,34,0.12)] backdrop-blur">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">时间轴</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-950">
                  先把顺序看明白，再决定要不要改
                </h2>
              </div>
              <Link
                href="/history"
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-950"
              >
                看最近记录
              </Link>
            </div>

            <div className="space-y-4">
              {result.stops.map((stop, index) => (
                <div key={stop.id}>
                  <div className="grid gap-4 rounded-[1.8rem] border border-[#ead9c6] bg-[#fffaf4] p-4 md:grid-cols-[0.2fr_0.8fr]">
                    <div className="rounded-[1.4rem] bg-[linear-gradient(180deg,#fff2d6_0%,#ffe7ba_100%)] p-3 text-center text-[#8a4b00]">
                      <p className="text-xs font-semibold tracking-[0.18em]">第 {index + 1} 站</p>
                      <p className="mt-2 text-lg font-semibold">{stop.startTime}</p>
                      <p className="text-xs text-[#8a4b00]/80">{stop.endTime}</p>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-xl font-semibold text-slate-950">{stop.name}</h3>
                          <p className="mt-1 text-sm text-slate-500">
                            {stop.district} · {categoryLabels[stop.category] ?? stop.category}
                          </p>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                          约 ¥{stop.estimatedCost}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{stop.address}</p>
                      <p className="mt-3 text-sm leading-7 text-slate-700">{stop.reason}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {stop.tags.map((tag) => (
                          <span
                            key={tag}
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${preferenceMeta[tag].accent}`}
                          >
                            {preferenceMeta[tag].label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {index < result.legs.length ? (
                    <div className="mx-4 my-3 rounded-[1.3rem] border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
                      {result.legs[index].note}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <MapPreview result={result} />

          <section className="rounded-[2.4rem] border border-white/70 bg-white/78 p-5 shadow-[0_24px_80px_rgba(64,49,34,0.12)] backdrop-blur">
            <p className="text-sm font-semibold tracking-[0.22em] text-[#0f584c]">路线说明</p>
            <p className="mt-3 text-base leading-7 text-slate-700">{result.routeStrategy}</p>
            <div className="mt-4 space-y-3">
              {result.notes.map((note) => (
                <div
                  key={note}
                  className="rounded-[1.3rem] border border-[#ead9c6] bg-[#fffaf4] px-4 py-3 text-sm leading-6 text-slate-600"
                >
                  {note}
                </div>
              ))}
            </div>
          </section>

          {posterMode ? (
            <section className="rounded-[2.4rem] bg-[linear-gradient(155deg,#8b1e24_0%,#c7502d_40%,#18263e_100%)] p-6 text-white shadow-[0_28px_80px_rgba(45,28,34,0.28)]">
              <p className="text-sm font-semibold tracking-[0.22em] text-white/[0.78]">海报模式</p>
              <h2 className="mt-3 text-3xl font-semibold">{result.title}</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-white/[0.88]">{result.summary}</p>
              <div className="mt-6 grid gap-3">
                {result.stops.map((stop, index) => (
                  <div
                    key={stop.id}
                    className="rounded-[1.3rem] border border-white/10 bg-white/[0.08] px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold">
                        {index + 1}. {stop.name}
                      </span>
                      <span className="text-xs tracking-[0.18em] text-white/[0.72]">
                        {stop.startTime}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-white/[0.8]">{stop.address}</p>
                  </div>
                ))}
              </div>
              <p className="mt-6 text-xs tracking-[0.2em] text-white/[0.72]">WeekendGo 海报预览</p>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
