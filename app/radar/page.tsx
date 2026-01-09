import { Radar, Sparkles } from "lucide-react";

const nodes = [
  {
    key: "embodied",
    label: "具身智能",
    tone: "from-purple-600 to-red-500",
    ring: "shadow-[0_0_30px_rgba(220,38,38,0.35)]",
    pos: "top-[25%] right-[25%]",
    badge: "HOT",
    desc: "专利与运动控制信号强，头部厂商加速入局。",
    stats: [
      { k: "New Insights", v: "12" },
      { k: "Funding (24h)", v: "+24%" },
    ],
  },
  {
    key: "saas",
    label: "出海 SaaS",
    tone: "from-[#135bec] to-emerald-500",
    ring: "shadow-[0_0_20px_rgba(16,185,129,0.25)]",
    pos: "bottom-[30%] left-[28%]",
    badge: undefined,
    desc: "估值回归理性，关注高留存与现金流。",
    stats: [
      { k: "New Insights", v: "7" },
      { k: "Deals (24h)", v: "3" },
    ],
  },
  {
    key: "lae",
    label: "低空经济",
    tone: "from-indigo-500 to-purple-500",
    ring: "shadow-[0_0_25px_rgba(99,102,241,0.25)]",
    pos: "top-[35%] left-[20%]",
    badge: undefined,
    desc: "政策+供应链共振，关注电机/传感器/飞控。",
    stats: [
      { k: "Policy", v: "High" },
      { k: "Supply Chain", v: "Rising" },
    ],
  },
  {
    key: "synbio",
    label: "合成生物",
    tone: "from-teal-600 to-cyan-500",
    ring: "shadow-[0_0_15px_rgba(20,184,166,0.25)]",
    pos: "bottom-[20%] right-[30%]",
    badge: undefined,
    desc: "研发密集，优先看工艺与规模化路径。",
    stats: [
      { k: "Papers", v: "+9" },
      { k: "Trials", v: "2" },
    ],
  },
] as const;

export default function RadarPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300/70">
            <Sparkles className="size-4 text-cyan-200" />
            Real-time market sentiment & deal flow tracking
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">Global Venture Radar</h1>
          <p className="mt-1 text-sm text-slate-300/70">用可视化雷达定位 24H 热点赛道与信号密度。</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5">
          <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-300">Live Feed</span>
        </div>
      </div>

      <section className="glow-card overflow-hidden p-0">
        <div className="relative h-[560px] w-full overflow-hidden">
          <div className="radar-grid absolute inset-0 opacity-90" />

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative size-[640px] rounded-full border border-white/10">
              <div className="absolute inset-[18%] rounded-full border border-white/10" />
              <div className="absolute inset-[36%] rounded-full border border-white/10" />
              <div className="absolute inset-[54%] rounded-full border border-white/10" />
              <div className="absolute inset-0 opacity-25">
                <div className="absolute left-0 top-1/2 h-px w-full bg-white/20" />
                <div className="absolute left-1/2 top-0 h-full w-px bg-white/20" />
              </div>
            </div>
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative z-20 grid place-items-center">
              <div className="radar-pulse size-4 rounded-full bg-blue-500" />
              <div className="absolute size-28 rounded-full bg-blue-500/10 blur-2xl" />
              <div className="absolute -bottom-9 text-[10px] font-mono uppercase tracking-widest text-blue-300/80">
                AI Core
              </div>
            </div>
          </div>

          {nodes.map((n, idx) => (
            <div
              key={n.key}
              className={[
                "group absolute z-30 cursor-pointer transition-opacity duration-200",
                n.pos,
                idx % 3 === 0 ? "nebula-1" : idx % 3 === 1 ? "nebula-2" : "nebula-3",
              ].join(" ")}
            >
              <div
                className={[
                  "relative grid place-items-center rounded-full border border-white/10 bg-gradient-to-br text-white shadow-xl backdrop-blur-sm",
                  n.tone,
                  n.ring,
                  idx === 0 ? "size-28" : idx === 1 ? "size-20" : idx === 2 ? "size-24" : "size-16",
                  "transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110",
                ].join(" ")}
              >
                <div className="px-2 text-center text-[10px] font-bold leading-tight">{n.label}</div>
              </div>

              <div className="pointer-events-none absolute left-full top-0 z-50 ml-4 w-56 -translate-x-2 rounded-2xl border border-white/10 bg-slate-950/75 p-3 opacity-0 shadow-2xl backdrop-blur transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-50">{n.label}</div>
                  {n.badge ? (
                    <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                      {n.badge}
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 text-[11px] leading-4 text-slate-200/70">{n.desc}</div>
                <div className="mt-2 space-y-1 border-t border-white/10 pt-2">
                  {n.stats.map((s) => (
                    <div key={s.k} className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">{s.k}</span>
                      <span className="font-mono font-semibold text-slate-100">{s.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}

          <div className="absolute bottom-4 left-1/2 z-40 -translate-x-1/2">
            <div className="inline-flex h-10 items-center gap-1 rounded-full border border-white/10 bg-slate-950/70 p-1 backdrop-blur">
              {["24H", "7D", "30D"].map((k) => (
                <button
                  key={k}
                  className={[
                    "h-8 rounded-full px-4 text-xs font-semibold transition-colors",
                    k === "24H" ? "bg-white/10 text-slate-50" : "text-slate-300/70 hover:bg-white/5 hover:text-slate-50",
                  ].join(" ")}
                  type="button"
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="absolute right-4 top-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-200/80 backdrop-blur">
              <Radar className="size-4 text-blue-300" />
              Hover 节点查看信号摘要
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
