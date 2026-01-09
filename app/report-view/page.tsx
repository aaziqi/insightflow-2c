"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, FileText, Sparkles } from "lucide-react";

import { DashboardRefresh } from "@/components/dashboard-refresh";
import { Button } from "@/components/ui/button";

type BackendStructuredInsight = {
  insight_id?: string;
  header: { title: string; score: number; tag: string; reason?: string | null };
  summary: string;
  sections: Array<{
    type: "chart" | "table";
    label: string;
    data?: number[] | null;
    columns?: string[] | null;
    rows?: string[][] | null;
  }>;
  action_call: string;
  push_notification: string;
  sources?: Array<{ title: string; url: string; publisher?: string | null; published_at?: string | null }>;
};

function stripLeadingLabel(text: string) {
  return text
    .replace(/^\s*(核心洞察|建议|重大异动|要点|结论|摘要|提示)\s*[：:]\s*/u, "")
    .trim();
}

function normalizeForDedupe(text: string) {
  return text
    .replace(/\s+/g, " ")
    .replace(/[，。！？、；]/g, " ")
    .replace(/[：:]/g, ":")
    .trim()
    .toLowerCase();
}

function extractKeywords(input: string, maxCount: number) {
  const stop = new Set([
    "核心",
    "洞察",
    "建议",
    "重大",
    "异动",
    "行业",
    "报告",
    "系统",
    "数据",
    "模拟",
    "暂无",
    "来源",
    "相关",
    "可能",
    "以及",
    "一个",
    "我们",
    "进行",
    "需要",
    "应该",
    "将会",
    "本次",
    "当前",
    "影响",
    "趋势",
    "项目",
    "today",
    "this",
    "that",
    "with",
    "from",
    "into",
    "your",
    "have",
    "will",
    "over",
    "past",
    "last",
    "hours",
    "report",
    "insight",
    "data",
  ]);

  const counts = new Map<string, number>();
  const text = input.replace(/\s+/g, " ").trim();

  const cjk = text.match(/[\u4e00-\u9fff]{2,}/g) ?? [];
  const latin = text.match(/[A-Za-z0-9][A-Za-z0-9\-\+]{2,}/g) ?? [];

  for (const raw of [...cjk, ...latin]) {
    const token = raw.trim();
    if (!token) continue;
    if (stop.has(token.toLowerCase())) continue;
    if (/^\d+$/.test(token)) continue;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, maxCount)
    .map(([k]) => k);
}

function MiniBarChart({ label, points }: { label: string; points: number[] }) {
  const max = Math.max(...points, 1);
  const data = points.slice(-4).map((v, idx) => ({
    label: `T-${points.slice(-4).length - idx}`,
    value: Math.round((v / max) * 100),
  }));

  return (
    <div className="glow-card p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <Sparkles className="size-4 text-emerald-300" />
          {label}
        </div>
        <span className="text-[11px] font-medium text-muted-foreground">趋势（模拟）</span>
      </div>

      <div className="mt-4 space-y-3">
        {data.map((d) => (
          <div key={d.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{d.label}</span>
              <span className="tabular-nums">{d.value}</span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-cyan-400/70 via-violet-400/55 to-emerald-400/55"
                style={{ width: `${d.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function useTypewriter(text: string, enabled: boolean) {
  const [out, setOut] = React.useState("");

  React.useEffect(() => {
    if (!enabled) {
      setOut(text);
      return;
    }
    setOut("");
    let i = 0;
    let t: number | undefined;
    const step = () => {
      i += 1;
      setOut(text.slice(0, i));
      if (i < text.length) {
        t = window.setTimeout(step, 14);
      }
    };
    step();
    return () => {
      if (t) window.clearTimeout(t);
    };
  }, [text, enabled]);

  return out;
}

function TextCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-background/30 p-4">
      <div className="text-xs font-semibold text-foreground/90">{title}</div>
      <div className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{children}</div>
    </div>
  );
}

function ReportViewInner({ backend, userId }: { backend: string; userId: string }) {
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("insight_id") ?? undefined;

  const [insights, setInsights] = React.useState<BackendStructuredInsight[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!userId) return;

    const ac = new AbortController();
    async function pull() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${backend}/insights/${encodeURIComponent(userId)}`, {
          cache: "no-store",
          signal: ac.signal,
        });
        if (!res.ok) {
          const message = await res.text().catch(() => "");
          setInsights([]);
          setError(`加载失败（${res.status}）${message ? `：${message.slice(0, 80)}` : ""}`);
          return;
        }
        const data = ((await res.json()) as BackendStructuredInsight[]) ?? [];
        setInsights(data);
      } catch {
        if (ac.signal.aborted) return;
        setInsights([]);
        setError("后端未就绪，无法加载报告数据。");
      } finally {
        if (ac.signal.aborted) return;
        setLoading(false);
      }
    }
    void pull();
    return () => {
      ac.abort();
    };
  }, [backend, userId]);

  const insight = selectedId
    ? insights.find((i) => i.insight_id === selectedId) ?? insights[0]
    : insights[0];

  const summaryText = stripLeadingLabel(insight?.summary ?? "");
  const actionText = stripLeadingLabel(insight?.action_call ?? "");
  const pushText = stripLeadingLabel(insight?.push_notification ?? "");

  const streamedSummary = useTypewriter(summaryText, true);

  const keywords = React.useMemo(() => {
    if (!insight) return [];
    const bag = [
      insight.header.title,
      insight.header.tag,
      insight.header.reason ?? "",
      insight.summary,
      insight.action_call,
      insight.push_notification,
      insight.sections.map((s) => s.label).join(" "),
      (insight.sources ?? []).map((s) => `${s.publisher ?? ""} ${s.title}`).join(" "),
    ].join(" ");
    return extractKeywords(bag, 10);
  }, [insight]);

  const highlights = React.useMemo(() => {
    if (!insight) return [];
    const blocks = [
      { key: "summary", title: "核心洞察（流式展示）", text: summaryText, view: streamedSummary },
      { key: "action", title: "建议", text: actionText, view: actionText },
      { key: "push", title: "闪报", text: pushText, view: pushText },
    ];
    const seen = new Set<string>();
    return blocks.filter((b) => {
      const k = normalizeForDedupe(b.text);
      if (!k) return false;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [insight, summaryText, actionText, pushText, streamedSummary]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="glow-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <FileText className="size-4" />
              结构化情报简报（JSON）
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {insight?.header.title ?? "暂无报告"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {insight ? `情报价值分 ${insight.header.score} · ${insight.header.tag}` : "请先生成一次后端数据"}
            </p>
            {keywords.length ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {keywords.slice(0, 8).map((k) => (
                  <span
                    key={k}
                    className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-200/90"
                  >
                    {k}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          <Button variant="secondary" className="rounded-xl text-xs">
            <Download className="size-4" />
            导出
          </Button>
        </div>

        {loading ? (
          <div className="mt-5 rounded-2xl border border-border bg-background/30 p-4 text-sm text-muted-foreground">
            正在加载报告…
          </div>
        ) : null}

        {error ? (
          <div className="mt-5 rounded-2xl border border-border bg-background/30 p-4 text-sm text-amber-200">
            {error}
          </div>
        ) : null}

        {insight ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {highlights.map((h) => (
              <TextCard key={h.key} title={h.title}>
                {h.view}
              </TextCard>
            ))}
          </div>
        ) : null}

        {insight ? (
          <article className="mt-6 space-y-6">
            {insight.sections.map((s) => (
              <section key={`${s.type}:${s.label}`} className="space-y-3">
                <h2 className="text-base font-semibold tracking-tight text-foreground">{s.label}</h2>
                {s.type === "table" ? (
                  <div className="overflow-hidden rounded-2xl border border-border">
                    <table className="w-full border-separate border-spacing-0">
                      <thead>
                        <tr className="bg-background/40">
                          {(s.columns ?? []).map((c) => (
                            <th key={c} className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(s.rows ?? []).map((row, idx) => (
                          <tr key={idx} className="border-t border-border/60 bg-background/20">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="px-3 py-2 text-xs text-muted-foreground">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm leading-7 text-muted-foreground">
                    本区块用于呈现趋势图数据（界面端可替换为真实图表组件）。
                  </p>
                )}
              </section>
            ))}
          </article>
        ) : null}
      </section>

      <aside className="space-y-4">
        <div className="glow-card overflow-hidden p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm font-semibold tracking-tight">AI Agent 运行状态</div>
            {userId ? <DashboardRefresh backend={backend} userId={userId} showStatusPanel /> : null}
          </div>
        </div>

        {insight?.sections.find((s) => s.type === "chart" && s.data && s.data.length) ? (
          <MiniBarChart
            label={insight.sections.find((s) => s.type === "chart")?.label ?? "行业趋势图"}
            points={insight.sections.find((s) => s.type === "chart")?.data ?? [10, 20, 30, 25]}
          />
        ) : (
          <MiniBarChart label="行业趋势图" points={[10, 20, 30, 25]} />
        )}

        <div className="glow-card p-4">
          <div className="text-sm font-semibold tracking-tight">AI 自动溯源</div>
          <div className="mt-3 space-y-2 text-sm text-muted-foreground">
            {(insight?.sources ?? []).slice(0, 6).map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-xl border border-border bg-background/30 px-3 py-2 hover:bg-muted"
              >
                <div className="text-xs font-semibold text-foreground/90">{s.publisher ?? "来源"}</div>
                <div className="mt-1 text-xs leading-5 text-muted-foreground">{s.title}</div>
              </a>
            ))}
            {(insight?.sources ?? []).length === 0 ? (
              <div className="rounded-xl border border-border bg-background/30 px-3 py-3 text-xs text-muted-foreground">
                暂无溯源链接
              </div>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function ReportViewPage() {
  const router = useRouter();
  const backend = process.env.NEXT_PUBLIC_INSIGHTFLOW_BACKEND_URL ?? "http://127.0.0.1:8000";
  const [userId, setUserId] = React.useState<string>("");

  React.useEffect(() => {
    const ac = new AbortController();
    async function pull() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store", signal: ac.signal });
        const data = (await res.json().catch(() => null)) as
          | { ok?: boolean; user?: { id?: string } | null }
          | null;
        const id = data?.user?.id;
        if (ac.signal.aborted) return;
        setUserId(typeof id === "string" ? id : "");
        if (!id) router.replace("/welcome");
      } catch {
        if (!ac.signal.aborted) router.replace("/welcome");
      }
    }
    void pull();
    return () => {
      ac.abort();
    };
  }, [router]);

  return (
    <React.Suspense
      fallback={
        <div className="glow-card p-6">
          <div className="text-sm text-muted-foreground">正在准备报告视图…</div>
        </div>
      }
    >
      <ReportViewInner backend={backend} userId={userId} />
    </React.Suspense>
  );
}
