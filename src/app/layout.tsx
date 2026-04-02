import type { Metadata } from "next";
import Link from "next/link";

import "@/app/globals.css";

export const metadata: Metadata = {
  title: "WeekendGo | 周末去哪",
  description: "面向深圳的周末一日行程生成器。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-[var(--bg-shell)] text-slate-950">
        <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(255,232,211,0.95),transparent_28%),radial-gradient(circle_at_85%_12%,rgba(201,244,230,0.88),transparent_22%),radial-gradient(circle_at_50%_100%,rgba(247,211,222,0.52),transparent_28%),linear-gradient(180deg,#f7f1e6_0%,#fbf8f2_42%,#eff7f4_100%)]" />
        <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-64 bg-[linear-gradient(90deg,rgba(157,31,35,0.08),transparent_28%,rgba(15,88,76,0.06)_72%,transparent)]" />
        <div className="mx-auto max-w-7xl px-6 py-5">
          <header className="sticky top-4 z-30 mb-6 rounded-[2rem] border border-white/70 bg-white/72 px-5 py-4 shadow-[0_18px_60px_rgba(65,48,30,0.12)] backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href="/" className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-[1.2rem] bg-[linear-gradient(135deg,#8b1e24_0%,#d96c2f_100%)] text-sm font-semibold text-white shadow-[0_10px_30px_rgba(139,30,36,0.28)]">
                  去哪
                </span>
                <span>
                  <span className="block text-lg font-semibold text-slate-950">WeekendGo 周末去哪</span>
                  <span className="block text-xs tracking-[0.18em] text-slate-500">
                    深圳一日出行生成器
                  </span>
                </span>
              </Link>

              <nav className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
                <Link
                  href="/history"
                  className="rounded-full px-4 py-2 transition hover:bg-slate-950 hover:text-white"
                >
                  最近记录
                </Link>
                <Link
                  href="/about"
                  className="rounded-full px-4 py-2 transition hover:bg-slate-950 hover:text-white"
                >
                  关于产品
                </Link>
                <Link
                  href="/"
                  className="rounded-full bg-[linear-gradient(135deg,#0f584c_0%,#143e68_100%)] px-4 py-2 text-white transition hover:opacity-95"
                >
                  重新生成
                </Link>
              </nav>
            </div>
          </header>

          {children}
        </div>
      </body>
    </html>
  );
}
