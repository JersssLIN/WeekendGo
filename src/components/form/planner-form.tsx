"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";

import {
  budgetMeta,
  cityLabels,
  peopleMeta,
  preferenceMeta,
  timeWindowMeta,
  transportMeta,
  upcomingCityMessage,
} from "@/lib/constants";
import type {
  BudgetLevel,
  GenerationInput,
  PeopleOption,
  PreferenceTag,
  TimeWindowOption,
  TransportOption,
} from "@/lib/types";

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

const presets: Array<{ label: string; detail: string; update: Partial<GenerationInput> }> = [
  {
    label: "海边约会",
    detail: "傍晚海风、吃点好的、适合两个人慢慢走。",
    update: {
      budget: "balanced",
      people: "pair",
      preferences: ["waterfront", "food", "photo"],
      transport: "metro",
      timeWindow: "classic",
    },
  },
  {
    label: "咖啡慢逛",
    detail: "少一点打卡，多一点停留，适合一个人或熟人局。",
    update: {
      budget: "light",
      people: "solo",
      preferences: ["coffee", "art", "walkable"],
      transport: "metro",
      timeWindow: "slow",
    },
  },
  {
    label: "亲子轻松",
    detail: "路线尽量平缓，不把全家人折腾得太碎。",
    update: {
      budget: "balanced",
      people: "family",
      preferences: ["family-friendly", "waterfront", "greenery"],
      transport: "mixed",
      timeWindow: "early",
    },
  },
];

export function PlannerForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [form, setForm] = useState<GenerationInput>({
    city: "shenzhen",
    date: getToday(),
    budget: "balanced",
    people: "pair",
    preferences: ["waterfront", "food"],
    transport: "metro",
    timeWindow: "classic",
    variant: 0,
  });

  function togglePreference(tag: PreferenceTag) {
    setForm((current) => {
      const next = current.preferences.includes(tag)
        ? current.preferences.filter((item) => item !== tag)
        : [...current.preferences, tag].slice(-4);

      return {
        ...current,
        preferences: next,
      };
    });
  }

  function updateField<K extends keyof GenerationInput>(key: K, value: GenerationInput[K]) {
    setForm((current) => ({
      ...current,
      [key]: value,
      variant: 0,
    }));
  }

  function applyPreset(update: Partial<GenerationInput>) {
    setForm((current) => ({
      ...current,
      ...update,
      city: "shenzhen",
      date: current.date || getToday(),
      variant: 0,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.city !== "shenzhen") {
      setError("当前只支持深圳，其他城市还没正式开放。");
      return;
    }

    if (!form.date) {
      setError("先选一个日期。");
      return;
    }

    setError("");
    const payload = encodeURIComponent(JSON.stringify(form));
    startTransition(() => {
      router.push(`/generating?payload=${payload}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-[2.6rem] border border-white/70 bg-white/72 p-6 shadow-[0_24px_80px_rgba(64,49,34,0.12)] backdrop-blur">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">出发城市</p>
              <h2 className="mt-2 text-3xl font-semibold text-slate-950">
                先老老实实支持一个城市
              </h2>
            </div>
            <div className="rounded-full bg-[#0f584c] px-4 py-2 text-xs font-semibold text-white">
              深圳已开放
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(["shenzhen", "guangzhou", "shanghai", "beijing"] as const).map((city) => {
              const active = form.city === city;
              const enabled = city === "shenzhen";

              return (
                <button
                  key={city}
                  type="button"
                  disabled={!enabled}
                  onClick={() => enabled && updateField("city", city)}
                  className={`rounded-[1.8rem] border px-4 py-4 text-left transition ${
                    active
                      ? "border-[#8b1e24] bg-[linear-gradient(135deg,#8b1e24_0%,#d96c2f_100%)] text-white shadow-[0_18px_40px_rgba(139,30,36,0.24)]"
                      : enabled
                        ? "border-[#ead9c6] bg-[#fffaf4] text-slate-900 hover:border-[#8b1e24]"
                        : "border-slate-200 bg-slate-100 text-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-semibold">{cityLabels[city]}</span>
                    {!enabled ? (
                      <span className="rounded-full bg-white/80 px-2 py-1 text-[10px] font-semibold tracking-[0.12em] text-slate-500">
                        即将上线
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm opacity-85">
                    {enabled ? "当前完整可用" : "只展示路线图，不可生成"}
                  </p>
                </button>
              );
            })}
          </div>

          <p className="mt-4 text-sm leading-6 text-slate-600">{upcomingCityMessage}</p>
        </section>

        <section className="rounded-[2.6rem] bg-[linear-gradient(155deg,#8b1e24_0%,#c7502d_48%,#18263e_100%)] p-6 text-white shadow-[0_30px_90px_rgba(83,41,28,0.24)]">
          <p className="text-sm font-semibold tracking-[0.22em] text-white/[0.78]">快捷预设</p>
          <h2 className="mt-2 text-3xl font-semibold">先挑个气质，再细调</h2>
          <div className="mt-5 space-y-3">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.update)}
                className="w-full rounded-[1.8rem] border border-white/10 bg-white/[0.08] px-4 py-4 text-left transition hover:bg-white/[0.14]"
              >
                <span className="block text-lg font-semibold">{preset.label}</span>
                <span className="mt-2 block text-sm leading-6 text-white/[0.82]">
                  {preset.detail}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <section className="rounded-[2.6rem] border border-white/70 bg-white/72 p-6 shadow-[0_24px_80px_rgba(64,49,34,0.12)] backdrop-blur">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold tracking-[0.22em] text-[#0f584c]">基础条件</p>
              <h3 className="mt-2 text-3xl font-semibold text-slate-950">先把约束讲清楚</h3>
            </div>
            <input
              type="date"
              value={form.date}
              onChange={(event) => updateField("date", event.target.value)}
              className="rounded-full border border-[#d5c6b7] bg-[#fffaf4] px-4 py-2 text-sm text-slate-900 outline-none ring-0"
            />
          </div>

          <div className="space-y-6">
            <div>
              <p className="mb-3 text-sm font-semibold text-slate-700">预算</p>
              <div className="grid gap-3 md:grid-cols-3">
                {(Object.entries(budgetMeta) as [BudgetLevel, (typeof budgetMeta)[BudgetLevel]][]).map(
                  ([key, meta]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => updateField("budget", key)}
                      className={`rounded-[1.6rem] border px-4 py-4 text-left transition ${
                        form.budget === key
                          ? "border-[#0f584c] bg-[#dff4ec]"
                          : "border-[#ead9c6] bg-[#fffaf4] hover:border-[#0f584c]"
                      }`}
                    >
                      <span className="block text-base font-semibold text-slate-950">
                        {meta.label}
                      </span>
                      <span className="mt-1 block text-sm leading-6 text-slate-600">
                        {meta.hint}
                      </span>
                    </button>
                  ),
                )}
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold text-slate-700">同行人数</p>
              <div className="grid gap-3 md:grid-cols-2">
                {(Object.entries(peopleMeta) as [PeopleOption, (typeof peopleMeta)[PeopleOption]][]).map(
                  ([key, meta]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => updateField("people", key)}
                      className={`rounded-[1.6rem] border px-4 py-4 text-left transition ${
                        form.people === key
                          ? "border-slate-950 bg-slate-950 text-white"
                          : "border-[#ead9c6] bg-[#fffaf4] text-slate-900 hover:border-slate-400"
                      }`}
                    >
                      <span className="block text-base font-semibold">{meta.label}</span>
                      <span className="mt-1 block text-sm leading-6 opacity-82">{meta.hint}</span>
                    </button>
                  ),
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[2.6rem] border border-white/70 bg-white/72 p-6 shadow-[0_24px_80px_rgba(64,49,34,0.12)] backdrop-blur">
          <div className="mb-5">
            <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">路线风格</p>
            <h3 className="mt-2 text-3xl font-semibold text-slate-950">把这一天调出味道</h3>
          </div>

          <div>
            <p className="mb-3 text-sm font-semibold text-slate-700">偏好标签，最多选四个</p>
            <div className="flex flex-wrap gap-3">
              {(Object.entries(preferenceMeta) as [PreferenceTag, (typeof preferenceMeta)[PreferenceTag]][]).map(
                ([tag, meta]) => {
                  const active = form.preferences.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => togglePreference(tag)}
                      className={`rounded-[1.4rem] border px-4 py-3 text-left transition ${
                        active
                          ? "border-[#8b1e24] bg-[#8b1e24] text-white"
                          : "border-[#ead9c6] bg-[#fffaf4] hover:border-[#8b1e24]"
                      }`}
                    >
                      <span className="block text-sm font-semibold">{meta.label}</span>
                      <span className="block text-xs leading-5 opacity-82">{meta.hint}</span>
                    </button>
                  );
                },
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div>
              <p className="mb-3 text-sm font-semibold text-slate-700">出行方式</p>
              <div className="space-y-3">
                {(Object.entries(transportMeta) as [
                  TransportOption,
                  (typeof transportMeta)[TransportOption],
                ][]).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => updateField("transport", key)}
                    className={`w-full rounded-[1.4rem] border px-4 py-3 text-left transition ${
                      form.transport === key
                        ? "border-[#0f584c] bg-[#dff4ec]"
                        : "border-[#ead9c6] bg-[#fffaf4] hover:border-[#0f584c]"
                    }`}
                  >
                    <span className="block text-sm font-semibold text-slate-950">{meta.label}</span>
                    <span className="block text-xs leading-5 text-slate-600">{meta.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold text-slate-700">时间节奏</p>
              <div className="space-y-3">
                {(Object.entries(timeWindowMeta) as [
                  TimeWindowOption,
                  (typeof timeWindowMeta)[TimeWindowOption],
                ][]).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => updateField("timeWindow", key)}
                    className={`w-full rounded-[1.4rem] border px-4 py-3 text-left transition ${
                      form.timeWindow === key
                        ? "border-[#0f584c] bg-[#dff4ec]"
                        : "border-[#ead9c6] bg-[#fffaf4] hover:border-[#0f584c]"
                    }`}
                  >
                    <span className="block text-sm font-semibold text-slate-950">{meta.label}</span>
                    <span className="block text-xs leading-5 text-slate-600">{meta.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="overflow-hidden rounded-[2.8rem] border border-[#18263e] bg-[linear-gradient(135deg,#18263e_0%,#0f584c_45%,#d96c2f_100%)] p-6 text-white shadow-[0_36px_90px_rgba(24,38,62,0.28)]">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-[0.22em] text-white/[0.78]">生成承诺</p>
            <h3 className="mt-2 text-3xl font-semibold">
              不追求“最懂你”，先给你一条今天就能走的方案。
            </h3>
            <p className="mt-3 text-sm leading-7 text-white/[0.84]">
              结果优先来自已验证的深圳地点库，再结合预算、人数、时间和路线顺序做组合。就算暂时没有 AI 或地图 key，也能正常跑通主流程。
            </p>
          </div>

          <div className="min-w-[18rem] max-w-sm">
            {error ? (
              <p className="mb-3 rounded-[1.2rem] border border-white/20 bg-white/10 px-4 py-3 text-sm text-amber-100">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              className="w-full rounded-full bg-white px-6 py-4 text-base font-semibold text-slate-950 transition hover:bg-[#fff3df]"
            >
              生成我的周末路线
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
