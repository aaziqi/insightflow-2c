import { Filter, Sparkles } from "lucide-react";
import { redirect } from "next/navigation";

import { InsightFeed } from "@/components/insight-feed";
import { DashboardRefresh } from "@/components/dashboard-refresh";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

type BackendStructuredInsight = {
  insight_id?: string;
  created_at?: string | null;
  header: { title: string; score: number; tag: string; reason?: string | null };
  tags?: string[];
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

type BackendUserConfig = {
  user_id: string;
  industry_tags?: string[];
  keywords?: string[];
  channels: { email: boolean; dashboard: boolean };
  schedule: { timezone: string; daily_time: string };
  rules: {
    high_match_threshold: number;
    major_movement_min_severity: number;
    require_major_movement: boolean;
    enable_high_match_trigger: boolean;
    enable_major_movement_trigger: boolean;
  };
};

type BackendPushRecord = {
  record_id: string;
  created_at: string;
  status: "scheduled" | "sent" | "skipped" | "failed";
  decision: { should_push: boolean; reasons: string[] };
};

type BackendNewsItem = {
  title: string;
  url: string;
  publisher?: string | null;
  published_date?: string | null;
  published_at?: string | null;
  summary?: string | null;
};

function formatRelativeTime(input: string) {
  const t = new Date(input).getTime();
  if (Number.isNaN(t)) return input;
  const diff = Date.now() - t;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  return `${days} 天前`;
}

function withinHours(input: string, hours: number) {
  const t = new Date(input).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() - t <= hours * 60 * 60 * 1000;
}

async function safeFetchJson<T>(url: string) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function safePostJson<T>(url: string, body: unknown) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function parseKeywords(input: string) {
  const raw = String(input || "").trim();
  if (!raw) return [] as string[];
  const parts = raw
    .split(/[,，\n]/g)
    .flatMap((p) => p.trim().split(/\s+/g))
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(parts));
}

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

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/welcome");

  const backend =
    process.env.NEXT_PUBLIC_INSIGHTFLOW_BACKEND_URL ??
    process.env.INSIGHTFLOW_BACKEND_URL ??
    "http://127.0.0.1:8000";
  const userId = process.env.INSIGHTFLOW_BACKEND_USER_ID ?? user.id;

  const activeTrackRaw = searchParams?.track;
  const activeTrack = (Array.isArray(activeTrackRaw) ? activeTrackRaw[0] : activeTrackRaw)?.trim() || "";
  const qRaw = searchParams?.q;
  const q = (Array.isArray(qRaw) ? qRaw[0] : qRaw)?.trim() || "";
  const daysRaw = searchParams?.days;
  const searchDays = Math.max(1, Number(Array.isArray(daysRaw) ? daysRaw[0] : daysRaw) || 7);
  const viewRaw = searchParams?.view;
  const view = (Array.isArray(viewRaw) ? viewRaw[0] : viewRaw)?.trim() || "";
  const searchMode = view === "search" && (!!q || !!activeTrack);
  const keywords = parseKeywords(q);
  const queryTags = Array.from(new Set([activeTrack, ...keywords].filter(Boolean)));

  const [insights, users, records, favoriteIdsRaw, searchedNews] = await Promise.all([
    safeFetchJson<BackendStructuredInsight[]>(`${backend}/insights/${encodeURIComponent(userId)}`).then((v) => v ?? []),
    safeFetchJson<BackendUserConfig[]>(`${backend}/users`).then((v) => v ?? []),
    safeFetchJson<BackendPushRecord[]>(`${backend}/push-records/${encodeURIComponent(userId)}`).then((v) => v ?? []),
    safeFetchJson<string[]>(`${backend}/favorites/${encodeURIComponent(userId)}`).then((v) => v ?? []),
    searchMode
      ? safePostJson<BackendNewsItem[]>(`${backend}/news/search`, {
          query: q || null,
          industry_tags: activeTrack ? [activeTrack] : null,
          keywords,
          days: searchDays,
          limit: 5,
        }).then((v) => v ?? [])
      : Promise.resolve([] as BackendNewsItem[]),
  ]);

  const config = users.find((u) => u.user_id === userId);
  const configuredTracks = (config?.industry_tags ?? []).map((t) => String(t || "").trim()).filter(Boolean);

  const last48h = records.filter((r) => withinHours(r.created_at, 48));
  const pushedCount = last48h.filter((r) => r.status === "sent").length;
  const publishedMs = (it: BackendStructuredInsight) => {
    const sourceMs = (it.sources ?? [])
      .map((s) => (s.published_at ? new Date(s.published_at).getTime() : Number.NaN))
      .filter((v) => Number.isFinite(v));
    if (sourceMs.length) return Math.max(...sourceMs);
    if (it.created_at) {
      const t = new Date(it.created_at).getTime();
      if (Number.isFinite(t)) return t;
    }
    return Number.NaN;
  };
  const sortedInsights = [...insights].sort((a, b) => {
    const aTime = publishedMs(a);
    const bTime = publishedMs(b);
    const aValid = Number.isFinite(aTime);
    const bValid = Number.isFinite(bTime);
    if (aValid && bValid) return bTime - aTime;
    if (aValid) return -1;
    if (bValid) return 1;
    return (b.header.score ?? 0) - (a.header.score ?? 0);
  });
  const visibleInsights = activeTrack
    ? (() => {
        const filtered = sortedInsights.filter((it) => {
        const tags = Array.isArray(it.tags) ? it.tags : [];
        if (tags.includes(activeTrack)) return true;
        return it.header.tag.includes(activeTrack);
        });
        return filtered.length ? filtered : sortedInsights;
      })()
    : sortedInsights;

  const pushSuccessRatio = last48h.length ? Math.round((pushedCount / last48h.length) * 100) : 0;
  const heatmapSectors = [
    { label: "GenAI", v: 92 },
    { label: "Robotics", v: 81 },
    { label: "SaaS", v: 66 },
    { label: "Fintech", v: 54 },
    { label: "Climate", v: 49 },
    { label: "BioTech", v: 72 },
    { label: "Semis", v: 58 },
    { label: "Defense", v: 44 },
    { label: "Web3", v: 31 },
    { label: "Space", v: 62 },
    { label: "Energy", v: 57 },
    { label: "MedTech", v: 46 },
    { label: "XR", v: 35 },
    { label: "EdTech", v: 28 },
    { label: "Logistics", v: 41 },
  ] as const;

  const sparklinePoints = [18, 22, 16, 28, 24, 31, 38, 34, 41, 47, 52, 58];
  const sparklineMax = Math.max(...sparklinePoints, 1);
  const sparklineMin = Math.min(...sparklinePoints, 0);
  const sparklinePath = sparklinePoints
    .map((v, i) => {
      const x = (i / (sparklinePoints.length - 1)) * 100;
      const y = 50 - ((v - sparklineMin) / Math.max(sparklineMax - sparklineMin, 1)) * 48;
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  const sparklineArea = `${sparklinePath} L100,50 L0,50 Z`;
  const gaugeRadius = 18;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeDash = (pushSuccessRatio / 100) * gaugeCirc;

  const topInsight = sortedInsights[0];
  const baselineScore = Math.max(0, Math.min(100, topInsight?.header.score ?? 84));
  const seed = (() => {
    let s = 2166136261;
    for (const ch of userId) s = (s ^ ch.charCodeAt(0)) * 16777619;
    return s >>> 0;
  })();
  const dimScores = (() => {
    let s = seed;
    const next = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const clamp = (v: number) => Math.max(0, Math.min(100, v));
    const dims = [
      { label: "相关性", weight: 0.28, jitter: 18 },
      { label: "影响力", weight: 0.22, jitter: 22 },
      { label: "确定性", weight: 0.17, jitter: 16 },
      { label: "稀缺性", weight: 0.12, jitter: 20 },
      { label: "时效性", weight: 0.12, jitter: 18 },
      { label: "信源质量", weight: 0.09, jitter: 14 },
    ] as const;
    return dims.map((d, idx) => {
      const noise = (next() - 0.5) * d.jitter;
      const bias = idx === 2 ? 6 : idx === 5 ? 4 : 0;
      const score = clamp(Math.round(baselineScore + noise + bias));
      const contribution = score * d.weight;
      return { ...d, score, contribution };
    });
  })();
  const scorecardTotal = Math.round(dimScores.reduce((acc, r) => acc + r.contribution, 0));

  const relatedInsights = searchMode
    ? (() => {
        const keyLower = keywords.map((k) => k.toLowerCase());
        const match = (it: BackendStructuredInsight) => {
          const tags = Array.isArray(it.tags) ? it.tags : [];
          for (const t of queryTags) if (tags.includes(t) || it.header.tag.includes(t)) return true;
          const hay = `${it.header.title}\n${it.summary}`.toLowerCase();
          for (const k of keyLower) if (k && hay.includes(k)) return true;
          return false;
        };
        const filtered = sortedInsights.filter(match);
        return (filtered.length ? filtered : sortedInsights).slice(0, 5);
      })()
    : [];

  const searchPublishers = searchMode
    ? (() => {
        const counts = new Map<string, number>();
        for (const it of searchedNews) {
          const p = String(it.publisher || "").trim() || "未知来源";
          counts.set(p, (counts.get(p) ?? 0) + 1);
        }
        return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
      })()
    : [];

  const scoredNews = searchMode
    ? (() => {
        const clamp = (v: number) => Math.max(0, Math.min(100, v));
        const uniq = (items: string[]) => Array.from(new Set(items.filter(Boolean)));
        const parseMs = (input?: string | null) => {
          const raw = String(input || "").trim();
          if (!raw) return Number.NaN;
          const ms = new Date(raw).getTime();
          return Number.isFinite(ms) ? ms : Number.NaN;
        };
        const countHits = (terms: string[], haystack: string) => {
          let c = 0;
          for (const t of terms) if (t && haystack.includes(t)) c += 1;
          return c;
        };
        const pickTerms = (terms: string[], haystack: string, limit: number) => {
          const out: string[] = [];
          for (const t of terms) {
            if (!t) continue;
            if (!haystack.includes(t)) continue;
            out.push(t);
            if (out.length >= limit) break;
          }
          return out;
        };
        const extractTickers = (text: string) => {
          const out: string[] = [];
          const push = (m: string) => {
            const s = String(m || "").trim();
            if (!s) return;
            out.push(s);
          };
          for (const m of text.matchAll(/\b(?:NASDAQ|NYSE)\s*:\s*([A-Z]{1,5})\b/g)) push(String(m[1] || ""));
          for (const m of text.matchAll(/\$([A-Z]{1,5})\b/g)) push(String(m[1] || ""));
          for (const m of text.matchAll(/\b(\d{6})\.(SH|SZ)\b/gi)) push(`${m[1]}.${String(m[2] || "").toUpperCase()}`);
          for (const m of text.matchAll(/\b(6|0|3)\d{5}\b/g)) push(String(m[0] || ""));
          for (const m of text.matchAll(/\b(\d{5})\.HK\b/gi)) push(`${m[1]}.HK`);
          return uniq(out).slice(0, 6);
        };
        const hasMagnitude = (text: string) =>
          /(\d+(\.\d+)?%|\$\s?\d+(\.\d+)?|\bUSD\b|\bCNY\b|\bHKD\b|\bRMB\b|\d+(\.\d+)?(亿|万|万亿|百万|千万|十亿|百亿))/i.test(
            text,
          );

        const investTerms = [
          "股票",
          "股价",
          "市值",
          "估值",
          "PE",
          "P/E",
          "PB",
          "EPS",
          "财报",
          "季报",
          "年报",
          "业绩",
          "营收",
          "净利润",
          "毛利率",
          "指引",
          "预期",
          "机构",
          "券商",
          "研报",
          "目标价",
          "评级",
          "增持",
          "减持",
          "回购",
          "分红",
          "IPO",
          "上市",
          "二级市场",
          "A股",
          "港股",
          "美股",
          "ETF",
          "基金",
          "指数",
          "期权",
          "期货",
          "债券",
          "利率",
          "收益率",
          "美联储",
          "加息",
          "降息",
          "通胀",
          "CPI",
          "PPI",
          "汇率",
          "美元",
          "黄金",
          "原油",
        ] as const;

        const catalystTerms = [
          "财报",
          "业绩",
          "业绩预告",
          "预增",
          "预减",
          "并购",
          "收购",
          "重组",
          "回购",
          "分红",
          "定增",
          "增发",
          "再融资",
          "IPO",
          "上市",
          "解禁",
          "监管",
          "处罚",
          "罚款",
          "诉讼",
          "仲裁",
          "中标",
          "订单",
          "签约",
          "合作",
          "新品",
          "发布",
          "量产",
          "涨价",
          "降价",
          "停产",
          "复产",
          "停工",
          "复工",
        ] as const;

        const positiveTerms = [
          "利好",
          "上调",
          "增持",
          "买入",
          "超预期",
          "强劲",
          "增长",
          "创新高",
          "改善",
          "突破",
          "提振",
          "复苏",
          "上行",
          "领涨",
        ] as const;

        const negativeTerms = [
          "利空",
          "下调",
          "减持",
          "卖出",
          "低于预期",
          "不及预期",
          "下滑",
          "亏损",
          "暴跌",
          "风险",
          "预警",
          "处罚",
          "罚款",
          "诉讼",
          "违约",
          "停产",
          "裁员",
        ] as const;

        const highQualityPublishers = [
          "bloomberg",
          "reuters",
          "wsj",
          "financial times",
          "the economist",
          "华尔街见闻",
          "财联社",
          "证券时报",
          "上海证券报",
          "中国证券报",
          "第一财经",
          "界面",
        ] as const;
        const now = Date.now();
        const loweredKeywords = keywords.map((k) => k.toLowerCase()).filter(Boolean);
        return searchedNews.map((it) => {
          const title = String(it.title || "");
          const summary = String(it.summary || "");
          const pub = String(it.publisher || "").trim();
          const fullText = `${title}\n${summary}`.trim();
          const titleLower = title.toLowerCase();
          const fullLower = fullText.toLowerCase();

          const matched = loweredKeywords.filter((k) => (k ? titleLower.includes(k) || fullLower.includes(k) : false));
          const tickers = extractTickers(fullText);

          const investHits = countHits([...investTerms] as unknown as string[], fullLower);
          const catalystHits = countHits([...catalystTerms] as unknown as string[], fullLower);
          const posHits = countHits([...positiveTerms] as unknown as string[], fullLower);
          const negHits = countHits([...negativeTerms] as unknown as string[], fullLower);

          const catalystTags = pickTerms([...catalystTerms] as unknown as string[], fullLower, 4);
          const investTags = pickTerms([...investTerms] as unknown as string[], fullLower, 4);

          const publishedMs = parseMs(it.published_at) || parseMs(it.published_date);
          const ageHours = Number.isFinite(publishedMs) ? Math.max(0, (now - publishedMs) / 36e5) : Number.POSITIVE_INFINITY;
          const timeliness = clamp(
            ageHours <= 24 ? 15 : ageHours <= 72 ? 11 : ageHours <= 168 ? 7 : Number.isFinite(ageHours) ? 3 : 2,
          );

          const sourceQuality = clamp(
            highQualityPublishers.some((p) => pub.toLowerCase().includes(p)) ? 10 : pub ? 6 : 3,
          );

          const keywordBonus = clamp(Math.min(18, matched.length * 6 + (activeTrack ? (fullText.includes(activeTrack) ? 6 : 0) : 0)));
          const tickerBonus = clamp(Math.min(12, tickers.length * 6));
          const investRelevance = clamp(Math.min(45, 24 + investHits * 3 + keywordBonus + tickerBonus));

          const catalystScore = clamp(Math.min(25, catalystHits * 6 + (hasMagnitude(fullText) ? 6 : 0)));
          const completeness = clamp(summary.trim() ? 5 : 1);

          const investScore = clamp(Math.round(investRelevance + catalystScore + timeliness + sourceQuality + completeness));

          const sentiment =
            posHits - negHits >= 2 ? "偏多" : posHits - negHits <= -2 ? "偏空" : posHits || negHits ? "中性" : "未知";

          return {
            ...it,
            invest_score: investScore,
            invest_relevance: Math.round(investRelevance),
            catalyst_score: Math.round(catalystScore),
            timeliness_score: Math.round(timeliness),
            source_score: Math.round(sourceQuality),
            completeness_score: Math.round(completeness),
            sentiment,
            tickers,
            matched_keywords: matched.slice(0, 6),
            invest_tags: uniq([...investTags, ...queryTags]).slice(0, 8),
            catalyst_tags: catalystTags.slice(0, 6),
          };
        });
      })()
    : [];

  const searchScoreSummary = searchMode
    ? (() => {
        const scores = scoredNews.map((n) => n.invest_score).filter((v) => Number.isFinite(v));
        const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
        const max = scores.length ? Math.max(...scores) : 0;
        const min = scores.length ? Math.min(...scores) : 0;
        return { avg, max, min };
      })()
    : { avg: 0, max: 0, min: 0 };

  const searchAgg = searchMode
    ? (() => {
        const tickers = new Map<string, number>();
        const catalysts = new Map<string, number>();
        const sentiment = new Map<string, number>();
        for (const n of scoredNews) {
          for (const t of n.tickers) tickers.set(t, (tickers.get(t) ?? 0) + 1);
          for (const c of n.catalyst_tags) catalysts.set(c, (catalysts.get(c) ?? 0) + 1);
          sentiment.set(n.sentiment, (sentiment.get(n.sentiment) ?? 0) + 1);
        }
        const topTickers = [...tickers.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
        const topCatalysts = [...catalysts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
        return { topTickers, topCatalysts, sentiment };
      })()
    : { topTickers: [] as Array<[string, number]>, topCatalysts: [] as Array<[string, number]>, sentiment: new Map<string, number>() };

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="grid grid-cols-12 gap-6">
        <section className="col-span-12 xl:col-span-8">
          <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-300/70">
                <Sparkles className="size-4 text-[#135bec]" />
                AI 情报流 · 实时筛选与融合
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-50">Today&apos;s Core Intelligence</h1>
              <div className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs text-slate-200/80">
                <span className="font-semibold text-slate-50">{searchMode ? searchedNews.length : visibleInsights.length}</span>
                <span>{searchMode ? "Logs" : "New"}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                className="rounded-md border-white/10 bg-white/5 px-3 text-xs text-slate-200 hover:bg-white/8"
                asChild
              >
                <a href={activeTrack ? "/dashboard" : "#filters"}>
                  <Filter className="size-4" />
                  {activeTrack ? `Track: ${activeTrack}` : "Track: All"}
                </a>
              </Button>
              <Button variant="outline" className="rounded-md border-white/10 bg-white/5 px-3 text-xs text-slate-200 hover:bg-white/8">
                Sort: Relevance
              </Button>
            </div>
          </div>

          <div className="mt-4">
            <DashboardRefresh
              backend={backend}
              userId={userId}
              variant="home"
              showStatusPanel
              tracks={configuredTracks}
              activeTrack={activeTrack}
            />
          </div>

          <div className="mt-4">
            {searchMode ? (
              <div className="space-y-6">
                <div className="glow-card p-5">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-sm font-semibold tracking-tight text-slate-50">搜索结果（5 条日志）</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className="rounded-full border-[#135bec]/30 bg-[#135bec]/10 px-2 py-1 text-[11px] font-semibold text-[#cfe0ff]"
                        >
                          投资分 {searchScoreSummary.avg}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="rounded-full border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-200/80"
                        >
                          区间 {searchScoreSummary.min}-{searchScoreSummary.max}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="rounded-full border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-200/80"
                        >
                          近 {searchDays} 天
                        </Badge>
                      </div>
                    </div>
                    <div className="text-xs text-slate-300/70">
                      {queryTags.length ? `关键词：${queryTags.slice(0, 10).map(normalizeHashtag).join(" ")}` : "—"}
                    </div>
                    {searchAgg.topTickers.length || searchAgg.topCatalysts.length ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {searchAgg.topTickers.slice(0, 6).map(([t]) => (
                          <Badge
                            key={t}
                            variant="outline"
                            className="rounded-full border-emerald-400/25 bg-emerald-400/10 px-2 py-1 text-[11px] font-semibold text-emerald-200"
                          >
                            {t}
                          </Badge>
                        ))}
                        {searchAgg.topCatalysts.slice(0, 6).map(([c]) => (
                          <Badge
                            key={c}
                            variant="outline"
                            className="rounded-full border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[11px] font-semibold text-amber-100"
                          >
                            {c}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 space-y-3">
                    {scoredNews.slice(0, 5).map((it) => {
                      const pub = String(it.publisher || "").trim();
                      const date = formatMaybeDate(it.published_at ?? it.published_date);
                      return (
                        <a
                          key={it.url}
                          href={it.url}
                          target="_blank"
                          rel="noreferrer"
                          className="group block rounded-2xl border border-white/10 bg-white/5 p-4 transition-colors hover:bg-white/8"
                        >
                          <div className="text-sm font-semibold leading-6 text-slate-50">{it.title}</div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Badge
                              variant="outline"
                              className="rounded-full border-[#135bec]/35 bg-[#135bec]/10 px-2 py-1 text-[11px] font-bold tabular-nums text-[#cfe0ff]"
                            >
                              Invest {it.invest_score}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={[
                                "rounded-full px-2 py-1 text-[11px] font-semibold",
                                it.sentiment === "偏多"
                                  ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
                                  : it.sentiment === "偏空"
                                    ? "border-rose-400/25 bg-rose-400/10 text-rose-200"
                                    : it.sentiment === "中性"
                                      ? "border-white/10 bg-white/5 text-slate-200/80"
                                      : "border-white/10 bg-white/5 text-slate-300/70",
                              ].join(" ")}
                            >
                              {it.sentiment}
                            </Badge>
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
                            {it.tickers.slice(0, 4).map((t) => (
                              <Badge
                                key={`${it.url}-${t}`}
                                variant="outline"
                                className="rounded-full border-emerald-400/25 bg-emerald-400/10 px-2 py-1 text-[11px] font-semibold text-emerald-200"
                              >
                                {t}
                              </Badge>
                            ))}
                            {queryTags.slice(0, 4).map((t) => (
                              <Badge
                                key={`${it.url}-${t}`}
                                variant="outline"
                                className={["rounded-full px-2 py-1 text-[11px] font-medium", tagTone(t)].join(" ")}
                                title={normalizeHashtag(t)}
                              >
                                {normalizeHashtag(t)}
                              </Badge>
                            ))}
                            {it.matched_keywords.length ? (
                              <Badge
                                variant="outline"
                                className="rounded-full border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-slate-200/80"
                              >
                                关键词命中：{it.matched_keywords.slice(0, 3).join(" / ")}
                              </Badge>
                            ) : null}
                            {it.catalyst_tags.length ? (
                              <Badge
                                variant="outline"
                                className="rounded-full border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[11px] font-medium text-amber-100"
                              >
                                催化：{it.catalyst_tags.slice(0, 2).join(" / ")}
                              </Badge>
                            ) : null}
                          </div>
                          {it.summary ? (
                            <div className="mt-2 line-clamp-3 text-[12px] leading-5 text-slate-300/80">{it.summary}</div>
                          ) : null}
                        </a>
                      );
                    })}
                    {scoredNews.length === 0 ? (
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300/70">
                        暂无匹配资讯
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="glow-card p-5">
                  <div className="text-sm font-semibold tracking-tight text-slate-50">相关情报（最多 5 条）</div>
                  <div className="mt-4">
                    <InsightFeed
                      insights={relatedInsights}
                      favoriteIds={new Set(favoriteIdsRaw)}
                      backend={backend}
                      userId={userId}
                      layout="list"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div id="filters" className="flex flex-wrap gap-2">
                  <a
                    href="/dashboard"
                    className={[
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      activeTrack ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/8" : "border-[#135bec]/40 bg-[#135bec]/15 text-[#cfe0ff]",
                    ].join(" ")}
                  >
                    All
                  </a>
                  {configuredTracks.map((t) => (
                    <a
                      key={t}
                      href={`/dashboard?track=${encodeURIComponent(t)}`}
                      className={[
                        "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                        activeTrack === t
                          ? "border-[#135bec]/40 bg-[#135bec]/15 text-[#cfe0ff]"
                          : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/8",
                      ].join(" ")}
                    >
                      {t}
                    </a>
                  ))}
                </div>
                <InsightFeed
                  insights={visibleInsights}
                  favoriteIds={new Set(favoriteIdsRaw)}
                  backend={backend}
                  userId={userId}
                  layout="list"
                />
              </div>
            )}
          </div>
        </section>

        <aside className="col-span-12 space-y-4 xl:col-span-4">
          {searchMode ? (
            <>
              <div className="glow-card p-5">
                <div className="text-sm font-semibold tracking-tight text-slate-50">投资概览</div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="text-[11px] font-semibold text-slate-300/70">投资分</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums text-slate-50">{searchScoreSummary.avg}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="text-[11px] font-semibold text-slate-300/70">偏多</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums text-slate-50">{searchAgg.sentiment.get("偏多") ?? 0}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="text-[11px] font-semibold text-slate-300/70">偏空</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums text-slate-50">{searchAgg.sentiment.get("偏空") ?? 0}</div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge
                    variant="outline"
                    className="rounded-full border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-200/80"
                  >
                    近 {searchDays} 天
                  </Badge>
                  <Badge
                    variant="outline"
                    className="rounded-full border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-200/80"
                  >
                    关键词 {queryTags.length}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="rounded-full border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-200/80"
                  >
                    区间 {searchScoreSummary.min}-{searchScoreSummary.max}
                  </Badge>
                </div>
                {searchAgg.topTickers.length ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {searchAgg.topTickers.slice(0, 8).map(([t]) => (
                      <Badge
                        key={t}
                        variant="outline"
                        className="rounded-full border-emerald-400/25 bg-emerald-400/10 px-2 py-1 text-[11px] font-semibold text-emerald-200"
                      >
                        {t}
                      </Badge>
                    ))}
                  </div>
                ) : null}
                {searchAgg.topCatalysts.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {searchAgg.topCatalysts.slice(0, 8).map(([c]) => (
                      <Badge
                        key={c}
                        variant="outline"
                        className="rounded-full border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[11px] font-semibold text-amber-100"
                      >
                        {c}
                      </Badge>
                    ))}
                  </div>
                ) : null}
                {queryTags.length ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {queryTags.slice(0, 10).map((t) => (
                      <Badge
                        key={t}
                        variant="outline"
                        className={["rounded-full px-2 py-1 text-[11px] font-medium", tagTone(t)].join(" ")}
                        title={normalizeHashtag(t)}
                      >
                        {normalizeHashtag(t)}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="glow-card p-5">
                <div className="text-sm font-semibold tracking-tight text-slate-50">来源分布（Top 5）</div>
                <div className="mt-4 space-y-2">
                  {searchPublishers.map(([name, count]) => (
                    <div key={name} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                      <div className="min-w-0 truncate text-xs font-semibold text-slate-50">{name}</div>
                      <div className="shrink-0 text-xs font-mono font-semibold tabular-nums text-slate-300/80">{count}</div>
                    </div>
                  ))}
                  {searchPublishers.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-xs text-slate-300/70">暂无数据</div>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}

          {!searchMode ? (
            <>
          <div className="glow-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold tracking-tight text-slate-50">Push Dispatcher</div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-300">
                System Online
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="text-[11px] font-semibold text-slate-300/70">48H Records</div>
                <div className="mt-1 text-xl font-semibold tabular-nums text-slate-50">{last48h.length}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="text-[11px] font-semibold text-slate-300/70">Sent</div>
                <div className="mt-1 text-xl font-semibold tabular-nums text-slate-50">{pushedCount}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="text-[11px] font-semibold text-slate-300/70">Skipped</div>
                <div className="mt-1 text-xl font-semibold tabular-nums text-slate-50">
                  {last48h.filter((r) => r.status === "skipped").length}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-50">Push Strategy</div>
                <div className="text-xs text-slate-300/70">Success ratio (48H)</div>
              </div>

              <div className="relative grid place-items-center">
                <svg width="52" height="52" viewBox="0 0 52 52">
                  <circle cx="26" cy="26" r={gaugeRadius} stroke="rgba(255,255,255,0.10)" strokeWidth="6" fill="none" />
                  <circle
                    cx="26"
                    cy="26"
                    r={gaugeRadius}
                    stroke="#135bec"
                    strokeWidth="6"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={`${gaugeDash} ${gaugeCirc - gaugeDash}`}
                    transform="rotate(-90 26 26)"
                  />
                </svg>
                <div className="absolute text-xs font-bold tabular-nums text-slate-50">{pushSuccessRatio}%</div>
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
              <div className="bg-white/5 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-300/70">
                Latest Decisions
              </div>
              <div className="divide-y divide-white/10">
                {last48h.slice(0, 5).map((r) => (
                  <div key={r.record_id} className="px-3 py-2 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-300/70">{formatRelativeTime(r.created_at)}</span>
                      <span className="font-medium text-slate-50">{r.status}</span>
                    </div>
                    <div className="mt-1 line-clamp-1 text-slate-300/70">
                      {r.decision.reasons?.slice(0, 2).join(" / ") || "-"}
                    </div>
                  </div>
                ))}
                {last48h.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-slate-300/70">暂无记录</div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="glow-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold tracking-tight text-slate-50">Sector Heatmap</div>
                <div className="mt-1 text-xs text-slate-300/70">24H momentum (simulated)</div>
              </div>
              <div className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-200/80">
                Live
              </div>
            </div>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {heatmapSectors.map((s) => {
                const alpha = Math.max(0.08, Math.min(0.55, s.v / 160));
                return (
                  <div
                    key={s.label}
                    className="rounded-lg border border-white/10 p-2"
                    style={{ backgroundColor: `rgba(19, 91, 236, ${alpha})` }}
                  >
                    <div className="text-[10px] font-semibold text-slate-50">{s.label}</div>
                    <div className="mt-1 text-[10px] font-mono text-slate-200/80">{s.v}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glow-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold tracking-tight text-slate-50">Capital Inflow</div>
                <div className="mt-1 text-xs text-slate-300/70">7D trend (simulated)</div>
              </div>
              <div className="text-[11px] font-semibold text-emerald-300">+18%</div>
            </div>

            <div className="mt-4 h-28 rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="h-full w-full">
                <svg className="h-full w-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 50">
                  <defs>
                    <linearGradient id="if_spark_grad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#135bec" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#135bec" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={sparklineArea} fill="url(#if_spark_grad)" />
                  <path
                    d={sparklinePath}
                    fill="none"
                    stroke="#135bec"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </div>
            </div>
          </div>

          <div className="glow-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold tracking-tight text-slate-50">多维评分表</div>
                <div className="mt-1 text-xs text-slate-300/70">
                  {topInsight ? `样本：${topInsight.header.title}` : "样本：暂无情报数据"}
                </div>
              </div>
              <div className="rounded-full border border-[#135bec]/30 bg-[#135bec]/10 px-3 py-1 text-[11px] font-bold tabular-nums text-[#86a9ff]">
                Total {scorecardTotal}
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
              <table className="w-full border-separate border-spacing-0">
                <thead>
                  <tr className="bg-white/5">
                    <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-300/70">
                      Factor
                    </th>
                    <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-300/70">
                      Score
                    </th>
                    <th className="px-3 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-300/70">
                      Weight
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {dimScores.map((r) => (
                    <tr key={r.label} className="bg-white/0">
                      <td className="px-3 py-2 text-xs font-semibold text-slate-50">{r.label}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-3">
                          <span className="w-10 shrink-0 text-right text-xs font-mono font-semibold tabular-nums text-slate-50">
                            {r.score}
                          </span>
                          <div className="h-2 flex-1 rounded-full bg-white/10">
                            <div
                              className="h-2 rounded-full bg-gradient-to-r from-[#135bec]/80 via-violet-400/45 to-emerald-400/45"
                              style={{ width: `${r.score}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-mono tabular-nums text-slate-300/70">
                        {Math.round(r.weight * 100)}%
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-white/5">
                    <td className="px-3 py-2 text-xs font-semibold text-slate-50">基准分</td>
                    <td className="px-3 py-2 text-xs font-mono font-semibold tabular-nums text-slate-50">{baselineScore}</td>
                    <td className="px-3 py-2 text-right text-xs font-mono tabular-nums text-slate-300/70">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="glow-card p-5">
            <div className="text-sm font-semibold tracking-tight text-slate-50">User Profile</div>
            <div className="mt-3 space-y-2 text-xs text-slate-300/70">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span>User ID</span>
                <span className="font-mono text-slate-50">{userId}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span>Schedule</span>
                <span className="font-semibold text-slate-50">
                  {config ? `${config.schedule.timezone} ${config.schedule.daily_time}` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span>High Match</span>
                <span className="font-semibold text-slate-50">
                  {config ? config.rules.high_match_threshold.toFixed(2) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span>Major Only</span>
                <span className="font-semibold text-slate-50">
                  {config ? (config.rules.require_major_movement ? "Yes" : "No") : "—"}
                </span>
              </div>
            </div>
          </div>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
