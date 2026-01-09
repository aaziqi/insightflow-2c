"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const artUrl =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuD01wsnm2v_LULt5U9WK_3zI08Os2HpN4W9k3zqIHETiH7mkR4JDfBArY7G9zfHugg7enO686QxECshLwejfhYPz0AAikb_OL1IDNeQG-AY-XVGbREIqskgb-Fy78H5QOJjUvd6OWyoVF07v9DkJaTZ5ac0dWSPVJbgTrXvqIFLg0Yxo84edjOkhXfpHn0ICWd7rgHkOrD4apZCTdLgFK14gyzlScRwnWlO8u4YhUmLEfBfT064JWVVNgP_faTYkqDbHrEJwPMcIOU";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [visible, setVisible] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const showTestAccounts = process.env.NODE_ENV === "development";
  const testAccounts = React.useMemo(
    () => [
      { label: "测试账号 1", email: "test1@insightflow.local", password: "Test@123456" },
      { label: "测试账号 2", email: "test2@insightflow.local", password: "Test@123456" },
      { label: "测试账号 3", email: "test3@insightflow.local", password: "Test@123456" },
    ],
    [],
  );

  const handleLogin = React.useCallback(
    async (override?: { email: string; password: string }) => {
      setError(null);
      setLoading(true);
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: (override?.email ?? email).trim(),
            password: override?.password ?? password,
          }),
        });
        const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
        if (!res.ok || !data?.ok) {
          setError(data?.message ?? "登录失败");
          return;
        }
        router.push("/dashboard");
        router.refresh();
      } catch {
        setError("网络错误，请重试");
      } finally {
        setLoading(false);
      }
    },
    [email, password, router],
  );

  return (
    <div className="font-display text-white antialiased h-screen overflow-hidden flex selection:bg-primary/30 selection:text-primary-foreground">
      <div className="flex w-full h-full">
        <div className="hidden lg:flex flex-1 relative flex-col justify-between p-16 overflow-hidden bg-[#0a0f16]">
          <div className="absolute inset-0 w-full h-full pointer-events-none">
            <div className="absolute inset-0 bg-gradient-to-b from-[#101722]/80 via-transparent to-[#101722] z-10" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#101722]/90 to-transparent z-10" />
            <div
              className="w-full h-full bg-cover bg-center opacity-60 mix-blend-screen scale-105"
              style={{ backgroundImage: `url('${artUrl}')` }}
            />
          </div>
          <div className="relative z-20 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-[0_18px_45px_rgba(19,91,236,0.18)]">
              <span className="material-symbols-outlined text-white text-[24px]">ssid_chart</span>
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">InsightFlow</span>
          </div>
          <div className="relative z-20 max-w-xl space-y-6">
            <h1 className="text-5xl font-bold leading-[1.1] tracking-tight text-white drop-shadow-sm">
              Navigate markets with <span className="text-primary">precision</span>.
            </h1>
            <p className="text-lg text-slate-400 font-medium leading-relaxed max-w-md">
              Advanced analytics, real-time terminals, and predictive insights for the next generation of investors.
            </p>
            <div className="flex items-center gap-6 pt-4 text-slate-500">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]">security</span>
                <span className="text-xs font-semibold uppercase tracking-wider">Enterprise Security</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]">bolt</span>
                <span className="text-xs font-semibold uppercase tracking-wider">Real-time Data</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 relative flex items-center justify-center p-4 sm:p-8">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] pointer-events-none translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none -translate-x-1/4 translate-y-1/4" />

          <div className="w-full max-w-[480px] glass-card rounded-2xl p-8 md:p-12 relative z-10 flex flex-col">
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-white tracking-tight mb-2">Welcome back</h2>
              <p className="text-slate-400">Enter your credentials to access the terminal</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <button className="relative group flex items-center justify-center h-11 px-4 gap-2 rounded-lg bg-[#1e2530] border border-white/5 hover:bg-[#252d3a] hover:border-white/10 transition-all duration-300 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M23.766 12.2764C23.766 11.4607 23.6999 10.6406 23.5588 9.83807H12.24V14.4591H18.7217C18.4528 15.9494 17.5885 17.2678 16.323 18.1056V21.1039H20.19C22.4608 19.0139 23.7662 15.9274 23.766 12.2764Z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12.24 24.0008C15.4765 24.0008 18.2059 22.9382 20.19 21.1039L16.323 18.1055C15.2517 18.8375 13.8627 19.252 12.2445 19.252C9.11388 19.252 6.45946 17.1399 5.50705 14.3003H1.5166V17.3912C3.55371 21.4434 7.7029 24.0008 12.24 24.0008Z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.50253 14.3003C5.00236 12.8099 5.00236 11.1961 5.50253 9.70575V6.61481H1.5166C-0.18551 10.0056 -0.18551 14.0004 1.5166 17.3912L5.50253 14.3003Z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12.24 4.74966C13.9509 4.7232 15.6044 5.36697 16.8434 6.54867L20.2695 3.12262C18.1001 1.0855 15.2208 -0.034466 12.24 0.000808666C7.7029 0.000808666 3.55371 2.55822 1.5166 6.61481L5.50253 9.70575C6.45064 6.86173 9.10947 4.74966 12.24 4.74966Z"
                    fill="#EA4335"
                  />
                </svg>
                <span className="text-sm font-medium text-slate-200">Google</span>
              </button>
              <button className="relative group flex items-center justify-center h-11 px-4 gap-2 rounded-lg bg-[#1e2530] border border-white/5 hover:bg-[#252d3a] hover:border-white/10 transition-all duration-300 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                <svg className="w-5 h-5 fill-white" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.05-.015-2.055-3.33.72-4.035-1.605-4.035-1.605-.54-1.38-1.335-1.755-1.335-1.755-1.087-.75.075-.735.075-.735 1.2.09 1.83 1.245 1.83 1.245 1.065 1.83 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.545 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.285 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span className="text-sm font-medium text-slate-200">GitHub</span>
              </button>
            </div>

            <div className="relative flex py-2 items-center mb-8">
              <div className="flex-grow border-t border-white/10" />
              <span className="flex-shrink-0 mx-4 text-xs font-semibold text-slate-500 uppercase tracking-widest">
                Or continue with
              </span>
              <div className="flex-grow border-t border-white/10" />
            </div>

            <form
              className="space-y-6"
              onSubmit={async (e) => {
                e.preventDefault();
                await handleLogin();
              }}
            >
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 ml-1" htmlFor="email">
                  Email address
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none z-10">
                    <span className="material-symbols-outlined text-slate-500 group-focus-within:text-primary transition-colors duration-300 text-[20px]">
                      mail
                    </span>
                  </div>
                  <div className="gradient-border-input rounded-lg overflow-hidden relative">
                    <input
                      id="email"
                      autoComplete="off"
                      className="block w-full h-11 pl-11 pr-4 bg-transparent border-none text-white text-sm placeholder:text-slate-600 focus:ring-0 focus:outline-none relative z-10"
                      placeholder="name@company.com"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-sm font-medium text-slate-300" htmlFor="password">
                    Password
                  </label>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none z-10">
                    <span className="material-symbols-outlined text-slate-500 group-focus-within:text-primary transition-colors duration-300 text-[20px]">
                      lock
                    </span>
                  </div>
                  <div className="gradient-border-input rounded-lg overflow-hidden relative">
                    <input
                      id="password"
                      className="block w-full h-11 pl-11 pr-11 bg-transparent border-none text-white text-sm placeholder:text-slate-600 focus:ring-0 focus:outline-none relative z-10"
                      placeholder="••••••••"
                      type={visible ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <button
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center z-20 text-slate-500 hover:text-white transition-colors cursor-pointer"
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-label="切换密码显示"
                  >
                    <span className="material-symbols-outlined text-[20px]">visibility_off</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    className="w-4 h-4 rounded border-white/20 bg-white/5 text-primary focus:ring-primary/50 focus:ring-offset-0 transition-colors"
                    type="checkbox"
                  />
                  <span className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">Remember me</span>
                </label>
                <a className="text-sm font-medium text-primary hover:text-blue-400 hover:underline transition-all" href="#">
                  Forgot password?
                </a>
              </div>

              {error ? (
                <div className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  {error}
                </div>
              ) : null}

              <button
                className="w-full h-12 bg-primary text-white font-semibold rounded-lg shadow-[0_0_20px_rgba(19,91,236,0.15)] hover:shadow-[0_0_25px_rgba(19,91,236,0.35)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2 group border border-transparent hover:border-white/20"
                type="submit"
                disabled={loading}
              >
                <span>{loading ? "Logging in..." : "Log in to Terminal"}</span>
                <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </button>
            </form>

            {showTestAccounts ? (
              <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs font-semibold text-slate-200">测试账号（开发环境）</div>
                <div className="mt-3 grid grid-cols-1 gap-2">
                  {testAccounts.map((a) => (
                    <button
                      key={a.email}
                      type="button"
                      className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/10"
                      onClick={async () => {
                        setEmail(a.email);
                        setPassword(a.password);
                        await handleLogin({ email: a.email, password: a.password });
                      }}
                      disabled={loading}
                    >
                      <span className="font-medium">{a.label}</span>
                      <span className="text-xs text-slate-400">{a.email}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="mt-8 text-center text-sm text-slate-500">
              Don&apos;t have an account?{" "}
              <Link href="/register" prefetch={false} className="text-white font-medium hover:text-primary transition-colors">
                Create account
              </Link>
            </p>
          </div>

          <div className="absolute bottom-6 text-xs text-slate-600 lg:hidden">© 2024 InsightFlow Inc.</div>
        </div>
      </div>
    </div>
  );
}
