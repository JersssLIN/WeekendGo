import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <div className="rounded-[2.6rem] border border-white/70 bg-white/78 p-8 text-center shadow-[0_30px_90px_rgba(64,49,34,0.14)] backdrop-blur">
        <p className="text-sm font-semibold tracking-[0.22em] text-[#8b1e24]">
          页面不存在
        </p>
        <h1 className="mt-3 text-4xl font-semibold text-slate-950">
          这条路线没法被还原出来
        </h1>
        <p className="mt-3 text-base text-slate-600">
          可能是链接被改坏了，或者当前版本已经无法识别这个行程 id。
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          返回首页
        </Link>
      </div>
    </main>
  );
}
