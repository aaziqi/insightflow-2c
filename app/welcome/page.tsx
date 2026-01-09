import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export default async function WelcomePage() {
  const user = await getCurrentUser();
  return (
    <div className="font-display bg-background text-white overflow-x-hidden antialiased selection:bg-primary/30 selection:text-primary-foreground">
      <div className="relative min-h-screen w-full flex flex-col">
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-[#020617] via-[#0b1021] to-[#020617]" />
          <div className="absolute inset-0 bg-grid-pattern opacity-40" />
          <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] mix-blend-screen animate-pulse" />
          <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-[#3b82f6]/10 rounded-full blur-[120px] mix-blend-screen" />
        </div>

        <header className="relative z-50 w-full px-6 py-4 md:px-12 flex items-center justify-between border-b border-white/5 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="size-8 text-primary flex items-center justify-center bg-white/5 rounded-lg border border-white/10 shadow-inner">
              <span
                className="material-symbols-outlined block text-[22px] leading-none"
                style={{ fontVariationSettings: '"FILL" 0, "wght" 500, "GRAD" 0, "opsz" 24' }}
              >
                grid_view
              </span>
            </div>
            <h2 className="text-white text-lg font-bold tracking-tight">InsightFlow</h2>
          </div>
          <div className="flex items-center gap-4">
            <button className="hidden md:flex text-gray-400 hover:text-white transition-colors text-sm font-medium">关于我们</button>
            <button className="hidden md:flex text-gray-400 hover:text-white transition-colors text-sm font-medium">产品功能</button>
            <div className="h-4 w-px bg-white/10 hidden md:block" />
            {user ? (
              <Link
                href="/dashboard"
                prefetch={false}
                className="btn-glow-border flex items-center justify-center rounded-lg h-9 px-4 text-white text-sm font-semibold"
              >
                <span>进入系统</span>
              </Link>
            ) : (
              <Link
                href="/login"
                prefetch={false}
                className="btn-glow-border flex items-center justify-center rounded-lg h-9 px-4 text-white text-sm font-semibold"
              >
                <span>登录</span>
              </Link>
            )}
          </div>
        </header>

        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-12 md:py-20">
          <div className="relative w-[300px] h-[300px] md:w-[400px] md:h-[400px] flex items-center justify-center mb-12 animate-float">
            <div className="core-container flex items-center justify-center">
              <div className="orbit-ring ring-1" />
              <div className="orbit-ring ring-2" />
              <div className="orbit-ring ring-3" />
              <div className="core-center animate-pulse" />
              <div className="absolute top-10 left-10 w-2 h-2 bg-blue-400 rounded-full animate-ping opacity-50" />
              <div className="absolute bottom-20 right-10 w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse opacity-60" />
            </div>
            <div className="absolute inset-0 bg-primary/20 blur-[80px] rounded-full -z-10" />
          </div>

          <div className="flex flex-col items-center text-center max-w-4xl mx-auto space-y-8">
            <h1 className="opacity-0 animate-fade-in-up text-4xl md:text-6xl lg:text-7xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-white via-white to-white/60 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
              洞察先机，决策未来
            </h1>
            <h2 className="opacity-0 animate-fade-in-up-delay text-base md:text-xl font-normal text-gray-400 tracking-wide max-w-2xl leading-relaxed">
              InsightFlow：基于 AI Agent 的专业创投情报工作站
              <br className="hidden md:block" />
              <span className="text-sm text-gray-500 mt-2 block">深度数据挖掘 · 实时舆情监控 · 智能决策辅助</span>
            </h2>

            <div className="pt-8 opacity-0 animate-fade-in-up" style={{ animationDelay: "0.6s", animationFillMode: "forwards" }}>
              {user ? (
                <Link
                  href="/dashboard"
                  prefetch={false}
                  className="group relative flex items-center justify-center h-14 px-8 md:px-12 rounded-full bg-primary overflow-hidden transition-transform active:scale-95 shadow-[0_0_20px_rgba(19,91,236,0.4)] hover:shadow-[0_0_40px_rgba(19,91,236,0.6)] border border-white/10"
                >
                  <span className="btn-shimmer-effect" />
                  <div className="relative flex items-center gap-2 z-10">
                    <span className="text-white text-lg font-bold tracking-wide">进入工作台</span>
                    <span className="material-symbols-outlined text-white group-hover:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  </div>
                </Link>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <Link
                    href="/register"
                    prefetch={false}
                    className="group relative flex items-center justify-center h-14 px-8 md:px-12 rounded-full bg-primary overflow-hidden transition-transform active:scale-95 shadow-[0_0_20px_rgba(19,91,236,0.4)] hover:shadow-[0_0_40px_rgba(19,91,236,0.6)] border border-white/10"
                  >
                    <span className="btn-shimmer-effect" />
                    <div className="relative flex items-center gap-2 z-10">
                      <span className="text-white text-lg font-bold tracking-wide">立即开启</span>
                      <span className="material-symbols-outlined text-white group-hover:translate-x-1 transition-transform">
                        arrow_forward
                      </span>
                    </div>
                  </Link>
                  <Link href="/login" prefetch={false} className="text-sm text-gray-300 hover:text-white transition-colors">
                    已有账号？直接登录
                  </Link>
                </div>
              )}
              <p className="mt-4 text-xs text-gray-500">14天免费试用 · 无需绑定信用卡</p>
            </div>
          </div>
        </main>

        <footer className="relative z-10 w-full py-6 border-t border-white/5 bg-[#020617]/50 backdrop-blur-sm">
          <div className="max-w-[960px] mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-gray-500 text-sm">© 2024 InsightFlow. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <a className="text-gray-500 hover:text-primary transition-colors text-sm" href="#">
                隐私政策
              </a>
              <a className="text-gray-500 hover:text-primary transition-colors text-sm" href="#">
                服务条款
              </a>
              <a className="text-gray-500 hover:text-primary transition-colors text-sm" href="#">
                联系支持
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
