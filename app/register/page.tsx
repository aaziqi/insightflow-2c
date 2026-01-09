"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [code, setCode] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [terms, setTerms] = React.useState(false);
  const [visible, setVisible] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [hint, setHint] = React.useState<string | null>(null);

  return (
    <div className="min-h-screen text-white overflow-x-hidden selection:bg-primary/30 selection:text-primary-foreground">
      <div className="flex min-h-screen w-full">
        <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 overflow-hidden">
          <div className="absolute inset-0 z-0">
            <Image
              alt="Abstract blue and purple digital data flow visualization"
              className="object-cover opacity-60 mix-blend-overlay"
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDW7M66e4rhE0dSiSrE8_pS2N4kksbN_G7N-d7N4dlZtpLavQ9vmIiIBb_ZqBjIdHNeKsIhbfxahmxvxVsBd-tqc8SmvY2os1CGFk5sW0i8W-o1vtdcYiwVuQKu9_wIwMd2iG9IvObY3yo6-1OSbxWJo1MH5E1Z21qa_arNagUfyqaelxH7YIJYqzOn8_n4LI1bHJEYuTFIEupu6NTwqmaASiKCZD5KydcLM--YHv4ERmLWZMiGCBvowxJjJ5Os8GVWV_lrGEE1cJM"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0b0e14]/80 via-[#0b0e14]/40 to-[#0b0e14]" />
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[100px] animate-pulse" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-8">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-xl">insights</span>
              </div>
              <span className="text-xl font-bold tracking-tight">InsightFlow</span>
            </div>
          </div>

          <div className="relative z-10 max-w-lg">
            <h1 className="text-5xl font-bold leading-tight tracking-tight mb-6">Unlock Market Intelligence.</h1>
            <p className="text-gray-400 text-lg leading-relaxed">
              Join thousands of financial analysts and investors using InsightFlow to visualize trends, track assets, and make
              data-driven decisions in real-time.
            </p>
            <div className="flex gap-4 mt-8">
              <div className="flex -space-x-3">
                <Image
                  alt="User avatar"
                  className="w-10 h-10 rounded-full border-2 border-[#0b0e14]"
                  height={40}
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCN3s6AdDHg8x2syB971kYGiLvvlnMhZsjLD_gKSeWNbT37gjcaW6pHpXD-lajVEtGZMXKHEPZ3JddvGqZ0Lj7oWoguf3TBHI03DuDcnrZU5rJs5h6G7GIDYlU67JGTsHDpEINyE3vpv5tuTC47dDIByAquAS2s1sT18EHO2sQAndQYN-IbCaV4xgIQ08SbJGUhEQanIvHjtSrkyQfUuZDN25I5A0_up8o8bjSXDBGFEBLhpn8pjafI13ZyM2NSTF2B9ebYBDnJBh4"
                  width={40}
                />
                <Image
                  alt="User avatar"
                  className="w-10 h-10 rounded-full border-2 border-[#0b0e14]"
                  height={40}
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCcZEQsgNwsK0InrBCqKm5xcVJQZCRmqUMQhNB4eIIDMKJNPOa5wv2BFxfnlOOzuSdCr0vlMYr56ZulYR2GV_l0ELErB-ZhIurZnS2rk4qd8spL-Wlnv2Tz9OkghkEAHHjSqb4dMMAA7mgNDhSPdz2ooZkz9iD1rTsQpull5pOjped77I20sG5pEvNOIUv45B02R9mLmDhCpetDt3dc5c60pNVKkzDHaaT1hTAw_VVyE1ZdF6K6O3IBKFwOxitz4XYDwPU4oSeuTGY"
                  width={40}
                />
                <Image
                  alt="User avatar"
                  className="w-10 h-10 rounded-full border-2 border-[#0b0e14]"
                  height={40}
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDIuEnpK3lcHWQ1oBO35eFMwPPGo7cQF3hmg4aRrEPngoKvWz7asQUE-XJy4pc859qPv4Hiqu9iNlv4dj-n2xFX8-mmt2jeq-ARO07B9-uMn7mGFMPnKVNiSk1BcCFg9wRXjYba3t_vlq8MTbdQ88exgfgYfQsLPFyWieIz7blbmDuGV2zLV3UYMqPXJluJ_mQUY193wmcTHu9QnRawpbrf3qD9Zhh9JT7hYbnnFHYB4klO1g1xzd6wh0eV2mCaeV_SHSIrE71Vkr0"
                  width={40}
                />
                <div className="w-10 h-10 rounded-full border-2 border-[#0b0e14] bg-gray-800 flex items-center justify-center text-xs font-bold text-white">
                  +2k
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <span className="text-sm font-semibold text-white">Trusted by professionals</span>
                <div className="flex text-yellow-500 text-xs">
                  <span className="material-symbols-outlined text-[16px] fill">star</span>
                  <span className="material-symbols-outlined text-[16px] fill">star</span>
                  <span className="material-symbols-outlined text-[16px] fill">star</span>
                  <span className="material-symbols-outlined text-[16px] fill">star</span>
                  <span className="material-symbols-outlined text-[16px] fill">star</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-4 sm:p-8 relative">
          <div className="absolute inset-0 lg:hidden z-0">
            <Image
              alt="Dark mobile background gradient"
              className="object-cover opacity-20"
              fill
              sizes="100vw"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBzFG89PzYlqMjOCR_ENVxf7bSZqRWovhgAME07v3aD46gAmaH3WrjNh45SW0xKMODndozZwh5Vd88BR-mNKxO7mkRx6CRUfUHYwEv2BP6CQwUjeA9_g0q5JmcJJ_d9qqDNFDU8V_blJK36zDL-oCD7jR_3TWjyDMGQY_A8MQaJ3YPJCu1CfKfgtjub8EaN7oX95MUbb6y_A317i5UTlxJLugR0kXJFVzax8hj8_LQ6wA5GJtm5FoLiaXmGvEUCNAcbZnZhDgRYGZk"
            />
          </div>

          <div className="w-full max-w-[480px] glass-panel rounded-2xl p-6 sm:p-8 relative z-10 animate-fade-in-up">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Create your account</h2>
              <p className="text-gray-400 text-sm">Start your 30-day free trial. No credit card required.</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <button className="flex items-center justify-center gap-2 h-11 rounded-lg bg-[#282e39] hover:bg-[#323946] border border-white/5 transition-all duration-200 group">
                <svg className="w-5 h-5 text-white group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                <span className="text-sm font-medium">Google</span>
              </button>
              <button className="flex items-center justify-center gap-2 h-11 rounded-lg bg-[#282e39] hover:bg-[#323946] border border-white/5 transition-all duration-200 group">
                <svg className="w-5 h-5 text-white group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24">
                  <path
                    clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.17 6.839 9.49.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.604-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.597 1.028 2.688 0 3.848-2.339 4.687-4.566 4.935.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12c0-5.523-4.477-10-10-10z"
                    fillRule="evenodd"
                  />
                </svg>
                <span className="text-sm font-medium">Github</span>
              </button>
            </div>

            <div className="relative flex items-center gap-3 py-4 mb-4">
              <div className="h-px bg-gray-800 flex-1" />
              <span className="text-gray-500 text-xs uppercase font-medium">Or register with email</span>
              <div className="h-px bg-gray-800 flex-1" />
            </div>

            <form
              className="flex flex-col gap-5"
              onSubmit={async (e) => {
                e.preventDefault();
                setError(null);
                setHint(null);
                if (!terms) {
                  setError("请先同意服务条款与隐私政策");
                  return;
                }
                if (!email.trim()) {
                  setError("请输入邮箱");
                  return;
                }
                if (!password || password.length < 8) {
                  setError("密码至少 8 位");
                  return;
                }
                if (password !== confirm) {
                  setError("两次输入的密码不一致");
                  return;
                }

                setLoading(true);
                try {
                  const res = await fetch("/api/auth/register", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({
                      name: username,
                      email,
                      phone: phone.trim() ? phone : undefined,
                      code: code.trim() ? code : undefined,
                      password,
                    }),
                  });
                  const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
                  if (!res.ok || !data?.ok) {
                    setError(data?.message ?? "注册失败");
                    return;
                  }
                  router.push("/dashboard");
                  router.refresh();
                } catch {
                  setError("网络错误，请重试");
                } finally {
                  setLoading(false);
                }
              }}
            >
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider ml-1">Username</label>
                <div className="input-gradient-wrapper p-[1px] rounded-lg">
                  <div className="relative bg-[#111318] rounded-[calc(0.5rem-1px)]">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                      <span className="material-symbols-outlined text-[20px]">person</span>
                    </span>
                    <input
                      className="w-full h-11 pl-10 pr-4 bg-transparent border-none text-white placeholder-gray-600 focus:ring-0 text-sm rounded-lg"
                      placeholder="John Doe"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider ml-1">Work Email</label>
                <div className="input-gradient-wrapper p-[1px] rounded-lg">
                  <div className="relative bg-[#111318] rounded-[calc(0.5rem-1px)]">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                      <span className="material-symbols-outlined text-[20px]">mail</span>
                    </span>
                    <input
                      className="w-full h-11 pl-10 pr-4 bg-transparent border-none text-white placeholder-gray-600 focus:ring-0 text-sm rounded-lg"
                      placeholder="name@company.com"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider ml-1">Phone</label>
                <div className="input-gradient-wrapper p-[1px] rounded-lg">
                  <div className="relative bg-[#111318] rounded-[calc(0.5rem-1px)]">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                      <span className="material-symbols-outlined text-[20px]">call</span>
                    </span>
                    <input
                      className="w-full h-11 pl-10 pr-4 bg-transparent border-none text-white placeholder-gray-600 focus:ring-0 text-sm rounded-lg"
                      placeholder="13800000000"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider ml-1">Verification Code</label>
                <div className="flex gap-3">
                  <div className="input-gradient-wrapper p-[1px] rounded-lg flex-1">
                    <div className="relative bg-[#111318] rounded-[calc(0.5rem-1px)]">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                        <span className="material-symbols-outlined text-[20px]">shield_lock</span>
                      </span>
                      <input
                        className="w-full h-11 pl-10 pr-4 bg-transparent border-none text-white placeholder-gray-600 focus:ring-0 text-sm rounded-lg tracking-widest"
                        placeholder="123456"
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                      />
                    </div>
                  </div>
                  <button
                    className="px-4 h-auto rounded-lg bg-[#282e39] border border-gray-700 hover:border-primary/50 hover:bg-[#323946] hover:shadow-[0_0_10px_rgba(19,91,236,0.2)] text-primary text-sm font-semibold whitespace-nowrap transition-all duration-300"
                    type="button"
                    disabled={sending}
                    onClick={async () => {
                      setError(null);
                      setHint(null);
                      if (!phone.trim()) {
                        setError("请先输入手机号");
                        return;
                      }
                      setSending(true);
                      try {
                        const res = await fetch("/api/auth/sms/request", {
                          method: "POST",
                          headers: { "content-type": "application/json" },
                          body: JSON.stringify({ phone }),
                        });
                        const data = (await res.json().catch(() => null)) as
                          | { ok?: boolean; message?: string; code?: string; expiresInSec?: number }
                          | null;
                        if (!res.ok || !data?.ok) {
                          setError(data?.message ?? "发送失败");
                          return;
                        }
                        if (data?.code) {
                          setHint(`验证码（仅开发环境展示）：${data.code}`);
                        } else {
                          setHint("验证码已发送");
                        }
                      } catch {
                        setError("网络错误，请重试");
                      } finally {
                        setSending(false);
                      }
                    }}
                  >
                    {sending ? "Sending..." : "Send Code"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider ml-1">Password</label>
                  <div className="input-gradient-wrapper p-[1px] rounded-lg">
                    <div className="relative bg-[#111318] rounded-[calc(0.5rem-1px)]">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                        <span className="material-symbols-outlined text-[20px]">lock</span>
                      </span>
                      <input
                        className="w-full h-11 pl-10 pr-10 bg-transparent border-none text-white placeholder-gray-600 focus:ring-0 text-sm rounded-lg"
                        placeholder="••••••••"
                        type={visible ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors cursor-pointer"
                        type="button"
                        onClick={() => setVisible((v) => !v)}
                        aria-label="切换密码显示"
                      >
                        <span className="material-symbols-outlined text-[18px]">visibility</span>
                      </button>
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider ml-1">Confirm</label>
                  <div className="input-gradient-wrapper p-[1px] rounded-lg">
                    <div className="relative bg-[#111318] rounded-[calc(0.5rem-1px)]">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                        <span className="material-symbols-outlined text-[20px]">lock_reset</span>
                      </span>
                      <input
                        className="w-full h-11 pl-10 pr-4 bg-transparent border-none text-white placeholder-gray-600 focus:ring-0 text-sm rounded-lg"
                        placeholder="••••••••"
                        type="password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 mt-2">
                <div className="flex items-center h-5">
                  <input
                    className="w-4 h-4 border border-gray-600 rounded bg-[#1c1f27] focus:ring-primary focus:ring-offset-0 text-primary cursor-pointer"
                    id="terms"
                    type="checkbox"
                    checked={terms}
                    onChange={(e) => setTerms(e.target.checked)}
                  />
                </div>
                <label className="text-sm text-gray-400 leading-tight select-none" htmlFor="terms">
                  I agree to the{" "}
                  <a className="text-primary hover:text-blue-400 hover:underline" href="#">
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a className="text-primary hover:text-blue-400 hover:underline" href="#">
                    Privacy Policy
                  </a>
                </label>
              </div>

              {error ? (
                <div className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  {error}
                </div>
              ) : null}
              {hint ? <div className="text-sm text-blue-200/90">{hint}</div> : null}

              <button
                className="mt-4 w-full h-12 rounded-lg bg-gradient-to-r from-primary to-blue-600 text-white font-bold text-base shadow-[0_0_20px_rgba(19,91,236,0.3)] hover:shadow-[0_0_30px_rgba(19,91,236,0.5)] hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 flex items-center justify-center gap-2 group"
                type="submit"
                disabled={loading}
              >
                <span>{loading ? "Creating..." : "Create Account"}</span>
                <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-sm text-gray-400">
                Already have an account?{" "}
                <Link href="/login" prefetch={false} className="text-white font-medium hover:text-primary transition-colors ml-1">
                  Sign in
                </Link>
              </p>
            </div>
          </div>

          <div className="lg:hidden absolute -bottom-10 -right-10 w-48 h-48 bg-purple-500/20 rounded-full blur-[60px]" />
          <div className="lg:hidden absolute -top-10 -left-10 w-48 h-48 bg-blue-500/20 rounded-full blur-[60px]" />
        </div>
      </div>
    </div>
  );
}
