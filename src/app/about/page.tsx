export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <section className="rounded-[2.8rem] border border-white/70 bg-white/78 p-8 shadow-[0_30px_90px_rgba(64,49,34,0.14)] backdrop-blur">
        <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">
          关于 WeekendGo
        </p>
        <h1 className="mt-3 text-4xl font-semibold text-slate-950">
          与其假装什么都懂，不如先给你一条能出门的路线
        </h1>
        <div className="mt-6 space-y-4 text-base leading-8 text-slate-600">
          <p>
            这个 MVP 围绕深圳精选地点库、确定性的路线拼装、本地历史和安全兜底来实现。主流程不要求登录，就算暂时没有地图或 AI，也不会让结果页失效。
          </p>
          <p>
            当前代码里已经预留了 Supabase、高德和 Gemini 的接入位置，但没有写入任何真实密钥。你提供 key 之后，可以在现有结构上继续接，不需要推翻重做。
          </p>
        </div>
      </section>
    </main>
  );
}
