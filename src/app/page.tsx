import { PlannerForm } from "@/components/form/planner-form";

export default function HomePage() {
  return (
    <main className="pb-14">
      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="relative overflow-hidden rounded-[3rem] border border-white/70 bg-[linear-gradient(135deg,rgba(255,248,240,0.92)_0%,rgba(255,238,221,0.9)_42%,rgba(255,255,255,0.78)_100%)] p-8 shadow-[0_30px_100px_rgba(77,58,38,0.14)] backdrop-blur">
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[rgba(217,108,47,0.14)] blur-3xl" />
          <div className="absolute bottom-0 right-10 h-28 w-28 rounded-full bg-[rgba(15,88,76,0.12)] blur-2xl" />

          <div className="relative">
            <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">
              周末去哪 · 深圳版
            </p>
            <h1 className="mt-4 max-w-4xl text-5xl font-semibold leading-[1.04] text-slate-950 md:text-6xl">
              不想继续刷攻略时，
              <br />
              给你一条今天就能出门的路线。
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-700">
              WeekendGo 不试图当全城最懂你，而是把深圳里已经筛过的地点拼成一条靠谱、顺路、看起来也舒服的一日行程。
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {[
                "不需要登录",
                "先给文字，再给路线",
                "可换一套，不把你锁死",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-[#dcb99e] bg-white/70 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-[1.8rem] bg-[#8b1e24] p-4 text-white shadow-[0_18px_50px_rgba(139,30,36,0.22)]">
                <p className="text-sm font-semibold tracking-[0.18em] text-white/[0.8]">主流程</p>
                <p className="mt-2 text-2xl font-semibold">表单 → 生成 → 结果</p>
                <p className="mt-2 text-sm leading-6 text-white/[0.82]">
                  所有关键页面都围绕手机端单手操作来排布。
                </p>
              </div>
              <div className="rounded-[1.8rem] bg-[#fff2d6] p-4 text-slate-900">
                <p className="text-sm font-semibold tracking-[0.18em] text-[#8a4b00]">策略</p>
                <p className="mt-2 text-2xl font-semibold">先规则，再 AI</p>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  没有 key 也能演示，不会直接白屏。
                </p>
              </div>
              <div className="rounded-[1.8rem] bg-[#dff4ec] p-4 text-slate-900">
                <p className="text-sm font-semibold tracking-[0.18em] text-[#0f584c]">范围</p>
                <p className="mt-2 text-2xl font-semibold">深圳先上线</p>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  其他城市保留在页面上，但不假装已经支持。
                </p>
              </div>
            </div>
          </div>
        </div>

        <aside className="overflow-hidden rounded-[3rem] bg-[linear-gradient(160deg,#0f584c_0%,#123d63_62%,#0d1723_100%)] p-8 text-white shadow-[0_34px_90px_rgba(14,24,35,0.28)]">
          <p className="text-sm font-semibold tracking-[0.24em] text-cyan-100/[0.9]">
            今天想要的感觉
          </p>
          <div className="mt-6 space-y-4">
            {[
              {
                title: "海风散步线",
                text: "适合想去海边、想拍照、也不想走得太硬的一天。",
              },
              {
                title: "咖啡慢逛线",
                text: "更少的点位，更长的停留，适合约会或一个人发呆。",
              },
              {
                title: "亲子轻松线",
                text: "把路线拉顺，减少突兀换乘和太高强度的跳点。",
              },
              {
                title: "夜晚氛围线",
                text: "把最有感觉的部分留给傍晚和晚上，不急着一早出门。",
              },
            ].map((item, index) => (
              <div
                key={item.title}
                className={`rounded-[1.8rem] border px-5 py-5 ${
                  index === 0
                    ? "border-white/10 bg-white/10"
                    : "border-white/8 bg-white/5"
                }`}
              >
                <p className="text-lg font-semibold">{item.title}</p>
                <p className="mt-2 text-sm leading-6 text-cyan-50/[0.82]">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-[2rem] border border-white/10 bg-black/12 p-5">
            <p className="text-sm font-semibold tracking-[0.2em] text-cyan-100/[0.85]">产品边界</p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-cyan-50/[0.85]">
              <li>只做一日行程，不碰机酒预订。</li>
              <li>AI 负责组合和表达，不负责发明最终地点。</li>
              <li>地图是辅助，先保证文本就能看懂。</li>
            </ul>
          </div>
        </aside>
      </section>

      <section className="mt-8">
        <PlannerForm />
      </section>
    </main>
  );
}
