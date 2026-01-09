"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Mail, RefreshCw, Sparkles, Wand2 } from "lucide-react";

import { InsightFeed } from "@/components/insight-feed";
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

type DailyDigestSendResponse = { record_id: string; count: number };

export default function DailyDigestPage() {
  const router = useRouter();
  const backend = process.env.NEXT_PUBLIC_INSIGHTFLOW_BACKEND_URL ?? "http://127.0.0.1:8000";
  const [userId, setUserId] = React.useState<string>("");

  const [items, setItems] = React.useState<BackendStructuredInsight[]>([]);
  const [favoriteIds, setFavoriteIds] = React.useState<Set<string>>(new Set());
  const [busy, setBusy] = React.useState(false);
  const [lastSent, setLastSent] = React.useState<DailyDigestSendResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);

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

  const refresh = React.useCallback(async () => {
    if (!userId) return;
    setError(null);
    const [itemsRes, favRes] = await Promise.all([
      fetch(`${backend}/daily-digest/${encodeURIComponent(userId)}`, { cache: "no-store" }),
      fetch(`${backend}/favorites/${encodeURIComponent(userId)}`, { cache: "no-store" }),
    ]);
    const nextItems = (itemsRes.ok ? ((await itemsRes.json()) as BackendStructuredInsight[]) : []) ?? [];
    const favRaw = (favRes.ok ? ((await favRes.json()) as string[]) : []) ?? [];
    setItems(nextItems);
    setFavoriteIds(new Set(favRaw));
  }, [backend, userId]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-4" />
            Quality Filter · Daily Digest
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">晚报队列</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            分数落在 80–89 的情报会进入队列，晚报邮件按分数聚合输出。
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="rounded-xl bg-background/40 text-xs"
            onClick={() => void refresh()}
            disabled={!userId}
          >
            <RefreshCw className="size-4" />
            刷新
          </Button>

          <Button
            variant="secondary"
            className="rounded-xl text-xs"
            disabled={busy || !userId}
            onClick={async () => {
              setBusy(true);
              setError(null);
              setLastSent(null);
              try {
                const res = await fetch(`${backend}/dispatcher/run-once/${encodeURIComponent(userId)}`, {
                  method: "POST",
                });
                if (!res.ok) throw new Error(await res.text());
                await refresh();
              } catch (e) {
                setError(e instanceof Error ? e.message : "采集失败");
              } finally {
                setBusy(false);
              }
            }}
          >
            <Wand2 className="size-4" />
            采集一次
          </Button>

          <Button
            className="rounded-xl text-xs"
            disabled={busy || items.length === 0 || !userId}
            onClick={async () => {
              setBusy(true);
              setError(null);
              setLastSent(null);
              try {
                const res = await fetch(`${backend}/daily-digest/${encodeURIComponent(userId)}/send`, {
                  method: "POST",
                });
                if (!res.ok) throw new Error(await res.text());
                const data = (await res.json()) as DailyDigestSendResponse;
                setLastSent(data);
                await refresh();
              } catch (e) {
                setError(e instanceof Error ? e.message : "发送失败");
              } finally {
                setBusy(false);
              }
            }}
          >
            <Mail className="size-4" />
            生成聚合邮件
          </Button>
        </div>
      </div>

      <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="glow-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold tracking-tight">队列概览</div>
            <div className="text-xs text-muted-foreground">当前 {items.length} 条</div>
          </div>

          {error ? (
            <div className="mt-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          ) : null}

          {lastSent ? (
            <div className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-200">
              已生成聚合邮件：{lastSent.count} 条 · outbox/{lastSent.record_id}.html
            </div>
          ) : null}

          {items.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-border bg-background/30 px-3 py-6 text-center text-xs text-muted-foreground">
              队列为空。点击“采集一次”生成一条 mid-tier 情报进入晚报队列。
            </div>
          ) : (
            <div className="mt-5">
              <InsightFeed
                insights={items}
                backend={backend}
                userId={userId}
                favoriteIds={favoriteIds}
              />
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="glow-card p-5">
            <div className="text-sm font-semibold tracking-tight">说明</div>
            <div className="mt-3 space-y-2 text-sm text-muted-foreground">
              <div className="rounded-xl border border-border bg-background/30 px-3 py-2">
                Mid-tier：score 80–89 → 进入队列
              </div>
              <div className="rounded-xl border border-border bg-background/30 px-3 py-2">
                Flash：score ≥ 90 或 tag 含“重大” → 走闪报
              </div>
              <div className="rounded-xl border border-border bg-background/30 px-3 py-2">
                聚合邮件会写入后端 data/outbox
              </div>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
