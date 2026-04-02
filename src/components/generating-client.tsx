"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { GenerateResponse, GenerationInput } from "@/lib/types";

interface GeneratingClientProps {
  payload: string | null;
}

const steps = [
  "先检查城市、日期和筛选条件",
  "从深圳精选地点库里给每个点打分",
  "把预算、节奏和转场顺序拼成一条路线",
  "整理成手机上更容易扫读的结果页",
];

export function GeneratingClient({ payload }: GeneratingClientProps) {
  const router = useRouter();
  const [status, setStatus] = useState("正在整理你的周末要求...");
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof payload !== "string") {
      setError("缺少生成参数，请返回上一页重新选择。");
      return;
    }

    const safePayload = payload;
    let active = true;
    const controller = new AbortController();

    async function run() {
      try {
        const request = JSON.parse(decodeURIComponent(safePayload)) as GenerationInput;

        for (const step of steps) {
          if (!active) {
            return;
          }

          setStatus(step);
          await new Promise((resolve) => setTimeout(resolve, 320));
        }

        const response = await fetch("/api/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        });

        const data = (await response.json()) as GenerateResponse;
        if (!response.ok || !data.ok || !data.result) {
          throw new Error(data.error ?? "这次没能成功生成路线。");
        }

        router.replace(`/itinerary/${data.result.id}`);
      } catch (cause) {
        if (!active) {
          return;
        }
        setError(cause instanceof Error ? cause.message : "生成过程中出现了异常。");
      }
    }

    void run();

    return () => {
      active = false;
      controller.abort();
    };
  }, [payload, router]);

  return (
    <div className="mx-auto flex min-h-[72vh] max-w-4xl flex-col justify-center px-6 py-12">
      <div className="overflow-hidden rounded-[2.8rem] border border-white/70 bg-white/78 p-8 shadow-[0_30px_90px_rgba(64,49,34,0.14)] backdrop-blur">
        <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">正在生成</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight text-slate-950">
          不是在堆地点，
          <br />
          是在给你拼一条真的走得通的一日路线。
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
          WeekendGo 会先用深圳已筛过的地点库做筛选，再把预算、时间和转场逻辑整理成更适合手机阅读的结果页。
        </p>

        <div className="mt-8 rounded-[2rem] bg-[linear-gradient(155deg,#18263e_0%,#0f584c_52%,#123d63_100%)] p-5 text-white">
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-[#ffd79c]" />
          </div>
          <p className="mt-4 text-lg font-semibold">{error ? "已中断" : status}</p>
          <div className="mt-4 grid gap-3">
            {steps.map((step, index) => (
              <div
                key={step}
                className="rounded-[1.4rem] border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-white/[0.86]"
              >
                <span className="mr-2 text-white/60">0{index + 1}</span>
                {step}
              </div>
            ))}
          </div>
        </div>

        {error ? (
          <div className="mt-6 rounded-[1.4rem] border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:text-slate-950"
          >
            返回筛选页
          </Link>
          <Link
            href="/history"
            className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            看最近生成
          </Link>
        </div>
      </div>
    </div>
  );
}
