"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { readHistory, readSavedIds } from "@/lib/client-storage";
import type { ItineraryResult } from "@/lib/types";

export function HistoryClient() {
  const [history, setHistory] = useState<ItineraryResult[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    setHistory(readHistory());
    setSavedIds(readSavedIds());
  }, []);

  if (history.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16">
        <div className="rounded-[2.6rem] border border-white/70 bg-white/78 p-8 text-center shadow-[0_28px_80px_rgba(64,49,34,0.14)] backdrop-blur">
          <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">最近记录</p>
          <h1 className="mt-3 text-4xl font-semibold text-slate-950">还没有生成过路线</h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            先去首页生成一条。WeekendGo 会把最近看过的路线存在当前设备里，不需要登录。
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            去生成一条
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">最近记录</p>
          <h1 className="mt-2 text-4xl font-semibold text-slate-950">这台设备上看过的路线</h1>
          <p className="mt-2 text-base leading-7 text-slate-600">
            收藏和历史都走匿名、本地优先，符合当前 MVP 的边界。
          </p>
        </div>
        <Link
          href="/"
          className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-950"
        >
          重新开始
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {history.map((item) => {
          const saved = savedIds.includes(item.id);
          return (
            <Link
              key={item.id}
              href={`/itinerary/${item.id}`}
              className="rounded-[2.2rem] border border-white/70 bg-white/78 p-5 shadow-[0_22px_70px_rgba(64,49,34,0.12)] backdrop-blur transition hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-[#fff2d6] px-3 py-1 text-xs font-semibold text-[#8a4b00]">
                  {item.vibe}
                </span>
                {saved ? (
                  <span className="rounded-full bg-[#dff4ec] px-3 py-1 text-xs font-semibold text-[#0f584c]">
                    已收藏
                  </span>
                ) : null}
              </div>
              <h2 className="mt-4 text-2xl font-semibold text-slate-950">{item.title}</h2>
              <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{item.summary}</p>
              <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-500">
                <span>{item.date}</span>
                <span>{item.budgetLabel}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
