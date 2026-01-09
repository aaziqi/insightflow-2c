"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Loader2, RefreshCw, Search, Wand2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type DashboardRefreshProps = {
  backend: string;
  userId: string;
  showStatusPanel?: boolean;
  tracks?: string[];
  activeTrack?: string;
  variant?: "compact" | "home";
};

type AgentStatusPayload = {
  user_id?: string;
  done?: boolean;
  updated_at?: string;
  messages?: string[];
};

type NewsItem = {
  title: string;
  url: string;
  publisher?: string | null;
  published_date?: string | null;
  published_at?: string | null;
  summary?: string | null;
};

const REQUEST_TIMEOUT_MS = 45000;

function normalizeHashtag(tag: string) {
  const trimmed = String(tag || "").trim();
  if (!trimmed) return "";
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}

function tagTone(tag: string) {
  if (tag.includes("风险") || tag.includes("预警")) return "border-rose-400/25 bg-rose-400/10 text-rose-200";
  if (tag.includes("融资")) return "border-cyan-400/25 bg-cyan-400/10 text-cyan-200";
  if (tag.includes("政策")) return "border-violet-400/25 bg-violet-400/10 text-violet-200";
  const palette = [
    "border-blue-400/25 bg-blue-400/10 text-blue-100",
    "border-teal-400/25 bg-teal-400/10 text-teal-100",
    "border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-100",
    "border-amber-400/25 bg-amber-400/10 text-amber-100",
    "border-sky-400/25 bg-sky-400/10 text-sky-100",
    "border-lime-400/25 bg-lime-400/10 text-lime-100",
  ] as const;
  let h = 2166136261;
  for (let i = 0; i < tag.length; i += 1) h = (h ^ tag.charCodeAt(i)) * 16777619;
  return palette[Math.abs(h) % palette.length] ?? "border-white/10 bg-white/5 text-slate-200";
}

function formatMaybeDate(input?: string | null) {
  if (!input) return "";
  const t = new Date(input).getTime();
  if (Number.isNaN(t)) return String(input);
  const d = new Date(t);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function DashboardRefresh({
  backend,
  userId,
  showStatusPanel = false,
  tracks,
  activeTrack,
  variant = "compact",
}: DashboardRefreshProps) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [lastResult, setLastResult] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<AgentStatusPayload | null>(null);
  const [activeLine, setActiveLine] = React.useState("");
  const [typedLine, setTypedLine] = React.useState("");
  const [refreshWhenDone, setRefreshWhenDone] = React.useState(false);
  const sawProgressSinceTriggerRef = React.useRef(false);
  const triggerStartedAtRef = React.useRef<number | null>(null);
  const triggerBaselineRef = React.useRef<{ updatedAt: string; messagesLen: number } | null>(null);
  const refreshQueuedRef = React.useRef(false);
  const refreshTimerRef = React.useRef<number | null>(null);
  const messages = React.useMemo(() => status?.messages ?? [], [status?.messages]);
  const lastMessage = React.useMemo(() => messages[messages.length - 1] ?? "", [messages]);
  const running = status?.done === false;
  const pollingFast = busy || running || refreshWhenDone;
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchText, setSearchText] = React.useState("");
  const [searchDays, setSearchDays] = React.useState(7);
  const [searchBusy, setSearchBusy] = React.useState(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);
  const [searchResults, setSearchResults] = React.useState<NewsItem[]>([]);
  const [searchedOnce, setSearchedOnce] = React.useState(false);
  const seededFromUrlRef = React.useRef(false);
  const autoRunFromUrlRef = React.useRef(false);

  const requestRefresh = React.useCallback(
    (delayMs?: number) => {
      if (refreshQueuedRef.current) return;
      refreshQueuedRef.current = true;
      const run = () => {
        refreshQueuedRef.current = false;
        React.startTransition(() => router.refresh());
      };
      const delay = Number(delayMs ?? 0);
      if (delay <= 0) {
        run();
        return;
      }
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = window.setTimeout(run, delay);
    },
    [router],
  );

  React.useEffect(() => {
    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  const pickLastByPrefix = React.useCallback(
    (prefix: string) => {
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        const m = messages[i] ?? "";
        if (m.startsWith(prefix)) return m;
      }
      return "";
    },
    [messages],
  );

  const scanningLine = pickLastByPrefix("[Scanning...]");
  const filteringLine = pickLastByPrefix("[Filtering...]");
  const synthesizingLine = pickLastByPrefix("[Synthesizing...]");
  const activeTrackClean = String(activeTrack || "").trim();
  const trackLabel = React.useMemo(() => {
    if (activeTrackClean) return `Track: ${activeTrackClean}`;
    const items = (tracks ?? []).map((t) => String(t || "").trim()).filter(Boolean);
    if (items.length === 0) return "";
    return `Tracks: ${items.slice(0, 4).join(" / ")}${items.length > 4 ? " / …" : ""}`;
  }, [tracks, activeTrackClean]);

  const activeStage = React.useMemo(() => {
    const head = lastMessage;
    if (head.startsWith("[Synthesizing...]")) return "synthesizing";
    if (head.startsWith("[Filtering...]")) return "filtering";
    if (head.startsWith("[Scanning...]")) return "scanning";
    if (pollingFast) return "scanning";
    return "idle";
  }, [lastMessage, pollingFast]);

  const parseKeywords = React.useCallback((input: string) => {
    const raw = String(input || "").trim();
    if (!raw) return [] as string[];
    const parts = raw
      .split(/[,，\n]/g)
      .flatMap((p) => p.trim().split(/\s+/g))
      .map((s) => s.trim())
      .filter(Boolean);
    return Array.from(new Set(parts));
  }, []);

  const effectiveSearchOpen = variant === "home" ? true : searchOpen;
  const keywordTags = React.useMemo(() => parseKeywords(searchText), [parseKeywords, searchText]);
  const queryTags = React.useMemo(() => {
    const out: string[] = [];
    if (activeTrackClean) out.push(activeTrackClean);
    for (const k of keywordTags) out.push(k);
    return Array.from(new Set(out));
  }, [activeTrackClean, keywordTags]);

  const triggerRealtimeScan = React.useCallback(
    async (payload: Record<string, unknown> | null) => {
      setBusy(true);
      setError(null);
      setLastResult(null);
      sawProgressSinceTriggerRef.current = false;
      try {
        triggerBaselineRef.current = {
          updatedAt: String(status?.updated_at ?? ""),
          messagesLen: Array.isArray(status?.messages) ? status.messages.length : 0,
        };
        const ac = new AbortController();
        const t = window.setTimeout(() => ac.abort(), REQUEST_TIMEOUT_MS);
        const res = await fetch(`${backend}/scan/realtime/${encodeURIComponent(userId)}`, {
          method: "POST",
          headers: payload ? { "content-type": "application/json" } : undefined,
          body: payload ? JSON.stringify(payload) : undefined,
          signal: ac.signal,
        }).finally(() => window.clearTimeout(t));
        if (!res.ok) throw new Error(await res.text());
        const data = (await res.json().catch(() => null)) as { status?: string } | null;
        setLastResult(data?.status ? `实时扫描：${data.status}` : "实时扫描：已触发");
        triggerStartedAtRef.current = Date.now();
        setRefreshWhenDone(true);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") setError("请求超时：后端响应过慢或不可达。");
        else setError(e instanceof Error ? e.message : "扫描失败");
        setRefreshWhenDone(false);
        sawProgressSinceTriggerRef.current = false;
        triggerStartedAtRef.current = null;
        triggerBaselineRef.current = null;
      } finally {
        setBusy(false);
      }
    },
    [backend, status?.messages, status?.updated_at, userId],
  );

  const runNewsSearch = React.useCallback(async () => {
    const q = String(searchText || "").trim();
    if (!q && !activeTrackClean) {
      setSearchError("请输入关键词，或在赛道页直接使用赛道搜索。");
      setSearchedOnce(true);
      setSearchResults([]);
      return;
    }
    setSearchBusy(true);
    setSearchError(null);
    setSearchedOnce(true);
    try {
      const payload = {
        query: q || null,
        industry_tags: activeTrackClean ? [activeTrackClean] : null,
        keywords: parseKeywords(q),
        days: Number(searchDays || 7),
        limit: 20,
      };
      const ac = new AbortController();
      const t = window.setTimeout(() => ac.abort(), REQUEST_TIMEOUT_MS);
      const res = await fetch(`${backend}/news/search`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: ac.signal,
      }).finally(() => window.clearTimeout(t));
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json().catch(() => null)) as NewsItem[] | null;
      setSearchResults(Array.isArray(data) ? data : []);
      if (variant === "home") {
        const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
        if (activeTrackClean) params.set("track", activeTrackClean);
        const nextQ = q.trim();
        if (nextQ) params.set("q", nextQ);
        else params.delete("q");
        params.set("days", String(Number(searchDays || 7)));
        params.set("view", "search");
        const query = params.toString();
        router.replace(query ? `/dashboard?${query}` : "/dashboard");
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") setSearchError("请求超时：后端响应过慢或不可达。");
      else setSearchError(e instanceof Error ? e.message : "搜索失败");
      setSearchResults([]);
    } finally {
      setSearchBusy(false);
    }
  }, [activeTrackClean, backend, parseKeywords, router, searchDays, searchText, variant]);

  React.useEffect(() => {
    if (variant !== "home") return;
    if (seededFromUrlRef.current) return;
    seededFromUrlRef.current = true;
    const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
    const q = String(params.get("q") ?? "").trim();
    if (q) setSearchText(q);
    const daysRaw = String(params.get("days") ?? "").trim();
    const days = Number(daysRaw);
    if (Number.isFinite(days) && days > 0) setSearchDays(days);
    autoRunFromUrlRef.current = String(params.get("view") ?? "") === "search";
  }, [variant]);

  React.useEffect(() => {
    if (variant !== "home") return;
    if (!autoRunFromUrlRef.current) return;
    if (searchedOnce) return;
    const q = String(searchText || "").trim();
    if (!q && !activeTrackClean) return;
    autoRunFromUrlRef.current = false;
    void runNewsSearch();
  }, [activeTrackClean, runNewsSearch, searchedOnce, searchText, variant]);

  React.useEffect(() => {
    if (variant !== "home") return;
    if (!activeTrackClean) return;
    if (searchedOnce) return;
    void runNewsSearch();
  }, [activeTrackClean, runNewsSearch, searchedOnce, variant]);

  React.useEffect(() => {
    let inflight = false;
    let alive = true;
    async function pull() {
      if (inflight) return;
      inflight = true;
      try {
        const res = await fetch(`${backend}/agent-status/${encodeURIComponent(userId)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as AgentStatusPayload;
        if (refreshWhenDone) {
          const baseline = triggerBaselineRef.current;
          const updatedAt = String(data?.updated_at ?? "");
          const messagesLen = Array.isArray(data?.messages) ? data.messages.length : 0;
          if (data?.done === false) sawProgressSinceTriggerRef.current = true;
          if (baseline && (updatedAt && updatedAt !== baseline.updatedAt)) sawProgressSinceTriggerRef.current = true;
          if (baseline && messagesLen > baseline.messagesLen) sawProgressSinceTriggerRef.current = true;
        }
        if (alive) setStatus(data);
        if (
          refreshWhenDone &&
          data?.done === true &&
          !sawProgressSinceTriggerRef.current &&
          triggerStartedAtRef.current &&
          Date.now() - triggerStartedAtRef.current > 15000
        ) {
          triggerStartedAtRef.current = null;
          triggerBaselineRef.current = null;
          setRefreshWhenDone(false);
          sawProgressSinceTriggerRef.current = false;
          setError("实时扫描未看到进度：后端没有开始执行或不可达。");
        }
      } catch {
        return;
      } finally {
        inflight = false;
      }
    }

    void pull();
    const interval = window.setInterval(pull, pollingFast ? 650 : 2500);
    return () => {
      alive = false;
      window.clearInterval(interval);
    };
  }, [backend, userId, pollingFast, refreshWhenDone]);

  React.useEffect(() => {
    const last = status?.messages?.[status.messages.length - 1] ?? "";
    const next = last || (pollingFast ? "Agent: 正在连接后端执行器…" : "");
    if (next !== activeLine) {
      setActiveLine(next);
      setTypedLine("");
    }
  }, [status, pollingFast, activeLine]);

  React.useEffect(() => {
    if (!refreshWhenDone) return;
    if (status?.done !== true) return;
    setRefreshWhenDone(false);
    if (!sawProgressSinceTriggerRef.current) return;
    sawProgressSinceTriggerRef.current = false;
    triggerStartedAtRef.current = null;
    triggerBaselineRef.current = null;
    requestRefresh();
  }, [refreshWhenDone, status?.done, requestRefresh]);

  React.useEffect(() => {
    if (!activeLine) return;
    let t: number | undefined;
    let i = 0;
    const step = () => {
      i += 1;
      setTypedLine(activeLine.slice(0, i));
      if (i < activeLine.length) {
        t = window.setTimeout(step, 14);
      }
    };
    step();
    return () => {
      if (t) window.clearTimeout(t);
    };
  }, [activeLine]);

  if (variant === "home") {
    return (
      <div className="space-y-4">
        <div className="glow-card p-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="text-sm font-semibold tracking-tight text-slate-50">资讯搜索</div>
                <div className="text-xs text-slate-300/70">
                  {activeTrackClean ? `当前赛道：${activeTrackClean}` : "输入关键词搜索全网资讯"}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  className="rounded-xl bg-background/40 text-xs"
                  disabled={busy}
                  onClick={async () => {
                    const payload = activeTrackClean ? { industry_tags: [activeTrackClean], persist: false } : null;
                    await triggerRealtimeScan(payload);
                  }}
                >
                  <Wand2 className="size-4" />
                  <span>实时扫描</span>
                </Button>
                <Button variant="outline" className="rounded-xl bg-background/40 text-xs" onClick={() => requestRefresh()}>
                  <RefreshCw className="size-4" />
                  <span>刷新</span>
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex-1">
                <Input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="输入关键词（空格/逗号分隔），回车搜索"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void runNewsSearch();
                  }}
                  className="h-10 bg-background/50 text-sm"
                />
              </div>
              <select
                value={String(searchDays)}
                onChange={(e) => setSearchDays(Number(e.target.value))}
                className="h-10 rounded-md border border-border bg-background/50 px-2 text-xs text-foreground"
              >
                <option value="1">近 1 天</option>
                <option value="3">近 3 天</option>
                <option value="7">近 7 天</option>
                <option value="14">近 14 天</option>
              </select>
              <Button
                variant="secondary"
                className="h-10 rounded-xl text-xs"
                disabled={searchBusy || (!String(searchText || "").trim() && !activeTrackClean)}
                onClick={() => void runNewsSearch()}
              >
                {searchBusy ? "搜索中…" : "搜索"}
              </Button>
              <Button
                variant="outline"
                className="h-10 rounded-xl bg-background/40 text-xs"
                disabled={busy || searchBusy || (!activeTrackClean && keywordTags.length === 0)}
                onClick={async () => {
                  const payload =
                    keywordTags.length || activeTrackClean
                      ? { industry_tags: activeTrackClean ? [activeTrackClean] : undefined, keywords: keywordTags, persist: false }
                      : null;
                  await triggerRealtimeScan(payload as Record<string, unknown> | null);
                }}
              >
                生成情报
              </Button>
            </div>

            {queryTags.length ? (
              <div className="flex flex-wrap gap-2">
                {queryTags.slice(0, 10).map((t) => (
                  <Badge
                    key={t}
                    variant="outline"
                    className={cn("rounded-full px-2 py-1 text-[11px] font-medium", tagTone(t))}
                  >
                    {normalizeHashtag(t)}
                  </Badge>
                ))}
              </div>
            ) : null}

            {searchError ? (
              <div className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-[11px] text-rose-200">
                {searchError}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {searchResults.slice(0, 5).map((it) => {
                const pub = String(it.publisher || "").trim();
                const date = formatMaybeDate(it.published_at ?? it.published_date);
                return (
                  <a
                    key={it.url}
                    href={it.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group rounded-2xl border border-white/10 bg-white/5 p-4 transition-colors hover:bg-white/8"
                  >
                    <div className="text-sm font-semibold leading-6 text-slate-50">{it.title}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {pub ? (
                        <Badge
                          variant="outline"
                          className="rounded-full border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-slate-200"
                        >
                          {pub}
                        </Badge>
                      ) : null}
                      {date ? (
                        <Badge
                          variant="outline"
                          className="rounded-full border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-slate-300/80"
                        >
                          {date}
                        </Badge>
                      ) : null}
                      {queryTags.slice(0, 4).map((t) => (
                        <Badge
                          key={`${it.url}-${t}`}
                          variant="outline"
                          className={cn("rounded-full px-2 py-1 text-[11px] font-medium", tagTone(t))}
                        >
                          {normalizeHashtag(t)}
                        </Badge>
                      ))}
                    </div>
                    {it.summary ? (
                      <div className="mt-2 line-clamp-3 text-[12px] leading-5 text-slate-300/80">{it.summary}</div>
                    ) : null}
                  </a>
                );
              })}

              {searchedOnce && !searchBusy && searchResults.length === 0 && !searchError ? (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300/70">
                  暂无匹配资讯
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {showStatusPanel ? (
          <div className="glow-card p-5">
            <div className="text-sm font-semibold tracking-tight text-slate-50">扫描进度</div>
            <div className="mt-3 space-y-2 text-[11px] font-mono text-muted-foreground">
              <div className="break-words text-foreground/90">{typedLine || lastMessage || "Agent: 等待触发…"}</div>
              <div className="space-y-1.5">
                {[
                  { key: "scanning", label: "[Scanning...]", line: scanningLine },
                  { key: "filtering", label: "[Filtering...]", line: filteringLine },
                  { key: "synthesizing", label: "[Synthesizing...]", line: synthesizingLine },
                ].map((row) => {
                  const active = activeStage === row.key;
                  return (
                    <div key={row.key} className="flex items-start gap-2">
                      <span
                        className={[
                          "mt-1.5 size-1.5 rounded-full",
                          active ? "bg-emerald-400" : row.line ? "bg-white/30" : "bg-white/10",
                        ].join(" ")}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-semibold text-foreground/70">{row.label}</div>
                        <div className="whitespace-normal break-words">{row.line || "—"}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-end gap-1 sm:w-auto">
      <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
        <Button
          variant="secondary"
          className="relative overflow-hidden rounded-xl text-xs"
          disabled={busy}
          onClick={async () => {
            const payload = activeTrackClean ? { industry_tags: [activeTrackClean], persist: false } : null;
            await triggerRealtimeScan(payload);
          }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {busy ? (
              <motion.span
                key="busy"
                className="inline-flex items-center gap-2"
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: 0.18 }}
              >
                <Loader2 className="size-4 animate-spin" />
                <span className="hidden sm:inline">扫描中…</span>
                <span className="sm:hidden">扫描…</span>
              </motion.span>
            ) : (
              <motion.span
                key="idle"
                className="inline-flex items-center gap-2"
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: 0.18 }}
              >
                <Wand2 className="size-4" />
                <span className="hidden sm:inline">触发全网实时扫描</span>
                <span className="sm:hidden">实时扫描</span>
              </motion.span>
            )}
          </AnimatePresence>
          {busy ? (
            <motion.span
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              style={{
                background:
                  "radial-gradient(600px 200px at 20% 10%, rgba(56,189,248,0.18), transparent 55%), radial-gradient(450px 220px at 80% 15%, rgba(168,85,247,0.14), transparent 60%)",
              }}
            />
          ) : null}
        </Button>

        <Button
          variant="outline"
          className="rounded-xl bg-background/40 text-xs"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            setLastResult(null);
            try {
              const ac = new AbortController();
              const t = window.setTimeout(() => ac.abort(), 15000);
              const res = await fetch(`${backend}/dispatcher/run-once/${encodeURIComponent(userId)}`, {
                method: "POST",
                signal: ac.signal,
              }).finally(() => window.clearTimeout(t));
              if (!res.ok) throw new Error(await res.text());
              const data = (await res.json().catch(() => null)) as { status?: string } | null;
              setLastResult(data?.status ? `推送：${data.status}` : "推送：已触发");
              requestRefresh(60);
            } catch (e) {
              if (e instanceof DOMException && e.name === "AbortError") setError("请求超时：后端响应过慢或不可达。");
              else setError(e instanceof Error ? e.message : "推送失败");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Bell className="size-4" />
          <span className="hidden sm:inline">触发推送</span>
          <span className="sm:hidden">推送</span>
        </Button>

        <Button
          variant="outline"
          className="rounded-xl bg-background/40 text-xs"
          onClick={() => requestRefresh()}
        >
          <RefreshCw className="size-4" />
          <span className="hidden sm:inline">刷新</span>
          <span className="sm:hidden">刷新</span>
        </Button>

        <Button
          variant="outline"
          className="rounded-xl bg-background/40 text-xs"
          onClick={() => setSearchOpen((v) => !v)}
        >
          <Search className="size-4" />
          <span className="hidden sm:inline">搜索资讯</span>
          <span className="sm:hidden">搜索</span>
        </Button>
      </div>

      <AnimatePresence>
        {effectiveSearchOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-[560px] rounded-2xl border border-border bg-background/40 px-3 py-3 text-[11px]"
          >
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <Input
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="输入关键词（空格/逗号分隔），回车搜索"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void runNewsSearch();
                    }}
                    className="h-9 bg-background/50 text-sm"
                  />
                </div>
                <select
                  value={String(searchDays)}
                  onChange={(e) => setSearchDays(Number(e.target.value))}
                  className="h-9 rounded-md border border-border bg-background/50 px-2 text-xs text-foreground"
                >
                  <option value="1">近 1 天</option>
                  <option value="3">近 3 天</option>
                  <option value="7">近 7 天</option>
                  <option value="14">近 14 天</option>
                </select>
                <Button
                  variant="secondary"
                  className="rounded-xl text-xs"
                  disabled={searchBusy || (!String(searchText || "").trim() && !activeTrackClean)}
                  onClick={() => void runNewsSearch()}
                >
                  {searchBusy ? "搜索中…" : "搜索"}
                </Button>
                <Button
                  variant="outline"
                  className="rounded-xl bg-background/40 text-xs"
                  disabled={busy || searchBusy || (!activeTrackClean && keywordTags.length === 0)}
                  onClick={async () => {
                    const payload =
                      keywordTags.length || activeTrackClean
                        ? { industry_tags: activeTrackClean ? [activeTrackClean] : undefined, keywords: keywordTags, persist: false }
                        : null;
                    await triggerRealtimeScan(payload as Record<string, unknown> | null);
                  }}
                >
                  生成情报
                </Button>
              </div>

              {searchError ? (
                <div className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-[11px] text-rose-200">
                  {searchError}
                </div>
              ) : null}

              <div className="space-y-2">
                {searchResults.slice(0, 5).map((it) => (
                  <a
                    key={it.url}
                    href={it.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl border border-white/10 bg-white/5 px-3 py-2 hover:bg-white/8"
                  >
                    <div className="line-clamp-2 text-xs font-semibold text-slate-50">{it.title}</div>
                    <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-[10px] text-slate-300/70">
                      {it.publisher ? <span className="truncate">{it.publisher}</span> : null}
                      {it.published_date ? <span className="truncate">{it.published_date}</span> : null}
                    </div>
                    {it.summary ? <div className="mt-1 line-clamp-2 text-[11px] text-slate-300/80">{it.summary}</div> : null}
                  </a>
                ))}
                {searchedOnce && !searchBusy && searchResults.length === 0 && !searchError ? (
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-slate-300/70">
                    暂无匹配资讯
                  </div>
                ) : null}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {error ? (
          <motion.div
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ duration: 0.18 }}
            className="max-w-[320px] truncate rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-1 text-[11px] text-rose-200"
          >
            {error}
          </motion.div>
        ) : lastResult ? (
          <motion.div
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ duration: 0.18 }}
            className="max-w-[320px] truncate rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] text-emerald-200"
          >
            {lastResult}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {typedLine && !showStatusPanel ? (
          <motion.div
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-full rounded-xl border border-border bg-background/40 px-3 py-2 text-[11px] text-muted-foreground"
          >
            <div className="break-words font-mono text-foreground/90">{typedLine}</div>
            {trackLabel ? <div className="mt-1 truncate font-mono opacity-70">{trackLabel}</div> : null}
            {status?.messages && status.messages.length > 1 ? (
              <div className="mt-1 space-y-0.5 font-mono">
                {status.messages.slice(-3, -1).map((m, idx) => (
                  <div key={`${idx}-${m}`} className="truncate opacity-70">
                    {m}
                  </div>
                ))}
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showStatusPanel ? (
          <motion.div
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-full min-w-0 overflow-hidden break-words rounded-2xl border border-border bg-background/40 px-3 py-3 text-[11px]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 break-words font-mono text-foreground/90">
                {typedLine || lastMessage || "Agent: 等待触发…"}
              </div>
              <div className="shrink-0 text-[10px] font-medium text-muted-foreground">
                {status?.done && !running ? "Done" : running ? "Running" : ""}
              </div>
            </div>
            {trackLabel ? <div className="mt-1 truncate font-mono text-muted-foreground">{trackLabel}</div> : null}

            <div className="mt-2 space-y-1.5 font-mono">
              {[
                { key: "scanning", label: "[Scanning...]", line: scanningLine },
                { key: "filtering", label: "[Filtering...]", line: filteringLine },
                { key: "synthesizing", label: "[Synthesizing...]", line: synthesizingLine },
              ].map((row) => {
                const active = activeStage === row.key;
                return (
                  <div key={row.key} className="flex items-start gap-2">
                    <span
                      className={[
                        "mt-1.5 size-1.5 rounded-full",
                        active ? "bg-emerald-400" : row.line ? "bg-white/30" : "bg-white/10",
                      ].join(" ")}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-semibold text-foreground/70">{row.label}</div>
                      <div className="whitespace-normal break-words text-muted-foreground">{row.line || "—"}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
