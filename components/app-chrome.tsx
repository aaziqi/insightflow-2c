"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Cog, FileText, LogIn, Newspaper, Radar, Sparkles, Target, UserPlus } from "lucide-react";

import { SiteHeader } from "@/components/site-header";
import { cn } from "@/lib/utils";

const navGroups = [
  {
    label: "Main",
    items: [
      { href: "/dashboard", label: "情报流", icon: Newspaper },
      { href: "/radar", label: "行业雷达", icon: Radar },
      { href: "/intel-entry", label: "Intel-Entry", icon: Target },
      { href: "/report-view", label: "研报", icon: FileText },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/settings", label: "设置", icon: Cog },
      { href: "/login", label: "登录", icon: LogIn },
      { href: "/register", label: "注册", icon: UserPlus },
    ],
  },
] as const;

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFullScreen =
    pathname === "/welcome" ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname.startsWith("/welcome/") ||
    pathname.startsWith("/login/") ||
    pathname.startsWith("/register/");

  if (isFullScreen) return <div className="min-h-screen w-full">{children}</div>;

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <aside className="hidden h-screen w-[240px] shrink-0 overflow-hidden border-r border-white/10 bg-slate-950/40 backdrop-blur-xl lg:flex lg:flex-col">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-400/80 via-violet-400/70 to-emerald-400/70 text-slate-950">
            <Sparkles className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-tight text-slate-50">InsightFlow</div>
            <div className="truncate text-[10px] font-medium uppercase tracking-wider text-slate-400/80">
              Terminal v2.5
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {navGroups.map((g) => (
            <div key={g.label} className="space-y-2">
              <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400/70">{g.label}</div>
              <div className="space-y-1">
                {g.items.map((it) => {
                  const Icon = it.icon;
                  const active = pathname === it.href;
                  return (
                    <Link
                      key={it.href}
                      href={it.href}
                      prefetch={false}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "border-cyan-300/20 bg-white/6 text-slate-50"
                          : "border-transparent text-slate-300 hover:bg-white/5 hover:text-slate-50",
                      )}
                    >
                      <Icon className="size-4" />
                      <span className="truncate">{it.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-2xl bg-white/10 text-slate-200">
                <BarChart3 className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-50">分析师工作台</div>
                <div className="truncate text-xs text-slate-300/70">系统在线 · Live</div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <SiteHeader />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
