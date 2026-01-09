"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { cn } from "@/lib/utils";

export function SiteHeader() {
  const router = useRouter();
  const [user, setUser] = React.useState<{ email: string; name?: string | null } | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let alive = true;
    const pull = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as {
          user?: { email: string; name?: string | null } | null;
        } | null;
        if (!alive) return;
        setUser(data?.user ?? null);
      } catch {
        if (!alive) return;
      } finally {
        if (alive) setLoading(false);
      }
    };

    void pull();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <header className="glass-header sticky top-0 z-30 border-b border-white/10">
      <div className="flex h-16 items-center gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            <span className="text-xs font-semibold text-slate-200/90">Focus: Generative AI</span>
            <button
              type="button"
              className="grid size-5 place-items-center rounded-full text-slate-400 transition-colors hover:bg-white/10 hover:text-slate-200"
              aria-label="清除焦点"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <div className="hidden h-5 w-px bg-white/10 sm:block" />
          <div className="hidden items-center gap-2 text-xs text-slate-300/70 sm:flex">
            <span>Last updated:</span>
            <span className="font-semibold text-slate-100">Live</span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="group relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 transition-colors group-focus-within:text-cyan-200">
              <Search className="size-4" />
            </div>
            <input
              className={cn(
                "h-10 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-400/70",
                "outline-none ring-0 transition-colors focus:border-cyan-300/40 focus:bg-white/8",
              )}
              placeholder="Search tickers, companies, or reports..."
              type="text"
            />
          </div>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-full w-full rounded-full bg-emerald-500" />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-300">System Online</span>
          </div>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          {loading ? null : user ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
                <span className="text-xs font-semibold text-slate-100">{user.name ?? user.email}</span>
              </div>
              <button
                type="button"
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
                  router.push("/welcome");
                  router.refresh();
                }}
              >
                退出
              </button>
            </>
          ) : (
            <Link href="/login" prefetch={false} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10">
              登录
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
