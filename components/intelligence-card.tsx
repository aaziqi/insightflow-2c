"use client";

import * as React from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { Bookmark, Link2, Share2 } from "lucide-react";
import ReactMarkdown from "react-markdown";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type IntelligenceSource = {
  title: string;
  url: string;
  publisher?: string | null;
  published_at?: string | null;
};

export type IntelligenceInsight = {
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
  sources?: IntelligenceSource[];
};

export type IntelligenceCardProps = {
  insight: IntelligenceInsight;
  selfAnimate?: boolean;
  favorited?: boolean;
  tags?: string[];
  reportHref?: string;
  onViewReport?: () => void;
  onToggleFavorite?: (next: boolean) => void | Promise<void>;
  onShare?: () => void | Promise<void>;
  onFeedback?: (rating: "useful" | "not_useful" | "follow") => void | Promise<void>;
  selectable?: boolean;
  selected?: boolean;
  onSelectedChange?: (next: boolean) => void;
  className?: string;
};

function scoreTone(score: number) {
  if (score >= 90) return { ring: "stroke-emerald-300", text: "text-emerald-200" };
  if (score >= 80) return { ring: "stroke-cyan-300", text: "text-cyan-200" };
  if (score >= 70) return { ring: "stroke-amber-300", text: "text-amber-200" };
  return { ring: "stroke-rose-300", text: "text-rose-200" };
}

function tagTone(tag: string) {
  if (tag.includes("利好")) return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
  if (tag.includes("预警") || tag.includes("风险"))
    return "border-rose-400/25 bg-rose-400/10 text-rose-200";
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

function normalizeHashtag(tag: string) {
  const trimmed = tag.trim();
  if (!trimmed) return trimmed;
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}

function isJustNow(createdAt?: string | null) {
  if (!createdAt) return false;
  const t = new Date(createdAt).getTime();
  if (Number.isNaN(t)) return false;
  const diff = Date.now() - t;
  return diff >= 0 && diff <= 60_000;
}

function ScoreRing({ score }: { score: number }) {
  const id = React.useId();
  const normalized = Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 0;
  const r = 16;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - normalized / 100);
  const tone = scoreTone(normalized);

  return (
    <div className="relative grid size-10 place-items-center">
      <svg width="40" height="40" viewBox="0 0 40 40" className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(56,189,248,0.95)" />
            <stop offset="50%" stopColor="rgba(168,85,247,0.85)" />
            <stop offset="100%" stopColor="rgba(34,197,94,0.85)" />
          </linearGradient>
        </defs>
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="transparent"
          stroke="rgba(255,255,255,0.10)"
          strokeWidth="3.5"
        />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="transparent"
          stroke={`url(#${id})`}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className={cn("transition-[stroke-dashoffset] duration-700", tone.ring)}
        />
      </svg>
      <div className={cn("absolute text-[11px] font-semibold tabular-nums", tone.text)}>
        {Math.round(normalized)}
      </div>
    </div>
  );
}

export function IntelligenceCard({
  insight,
  selfAnimate = true,
  favorited: favoritedProp,
  tags,
  reportHref = "/report-view",
  onViewReport,
  onToggleFavorite,
  onShare,
  onFeedback,
  selectable = false,
  selected = false,
  onSelectedChange,
  className,
}: IntelligenceCardProps) {
  const [mounted, setMounted] = React.useState(false);
  const [favoritedState, setFavoritedState] = React.useState(false);
  const [feedback, setFeedback] = React.useState<"useful" | "not_useful" | "follow" | null>(null);
  const favorited = typeof favoritedProp === "boolean" ? favoritedProp : favoritedState;
  const sources = insight.sources ?? [];
  const scoreReason = (insight.header.reason ?? "").trim();
  const primaryReasonLabel =
    scoreReason || (insight.header.tag.includes("重大") ? "检测到重大融资/异动信号" : "");
  const tagItems = (tags && tags.length > 0 ? tags : [insight.header.tag]).filter(Boolean);
  const justNow = mounted && isJustNow(insight.created_at);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const variants: Variants = {
    hidden: { opacity: 0, y: 14, scale: 0.985 },
    show: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
    },
  };

  return (
    <motion.article
      className={cn(
        "group relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/35 p-4 backdrop-blur-xl",
        className,
      )}
      variants={variants}
      initial={selfAnimate ? "hidden" : undefined}
      animate={selfAnimate ? "show" : undefined}
      whileHover={{ scale: 1.02, y: -2 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
    >
      <div className="pointer-events-none absolute -inset-10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100">
        <div className="absolute inset-0 bg-[radial-gradient(1200px_600px_at_20%_10%,rgba(56,189,248,0.22),transparent_55%),radial-gradient(900px_700px_at_80%_15%,rgba(168,85,247,0.18),transparent_60%),radial-gradient(900px_700px_at_50%_110%,rgba(34,197,94,0.14),transparent_60%)]" />
      </div>

      <div className="relative z-10">
        <header className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <h3 className="font-serif text-sm font-semibold leading-6 tracking-tight text-slate-50">
              {insight.header.title}
            </h3>
            <div className="flex flex-wrap gap-2">
              {justNow ? (
                <Badge
                  variant="outline"
                  className="rounded-full border-emerald-400/25 bg-emerald-400/10 px-2 py-1 text-[11px] font-medium text-emerald-200"
                >
                  Just Now
                </Badge>
              ) : null}
              {tagItems.slice(0, 6).map((t) => (
                <Badge
                  key={t}
                  variant="outline"
                  className={cn("rounded-full px-2 py-1 text-[11px] font-medium", tagTone(t))}
                  title={normalizeHashtag(t)}
                >
                  {normalizeHashtag(t)}
                </Badge>
              ))}
              {primaryReasonLabel ? (
                <Badge
                  variant="outline"
                  className="rounded-full border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[11px] font-medium text-amber-100"
                >
                  入选理由：{primaryReasonLabel}
                </Badge>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-start gap-2">
            {selectable ? (
              <label className="mt-0.5 inline-flex size-10 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-200 hover:bg-white/8">
                <input
                  type="checkbox"
                  className="size-4 accent-cyan-400"
                  checked={selected}
                  onChange={(e) => onSelectedChange?.(e.target.checked)}
                />
              </label>
            ) : null}
            <div className="group/score relative shrink-0">
              <ScoreRing score={insight.header.score} />
              {scoreReason ? (
                <div className="pointer-events-none absolute right-0 top-full z-20 mt-2 w-64 translate-y-1 rounded-2xl border border-white/10 bg-slate-950/90 px-3 py-2 text-xs text-slate-200/80 opacity-0 shadow-2xl backdrop-blur transition-all duration-200 group-hover/score:translate-y-0 group-hover/score:opacity-100">
                  {scoreReason}
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <div className="mt-3 space-y-2">
          <div className="line-clamp-3 text-sm leading-6 text-slate-200/80">
            <ReactMarkdown
              components={{
                p: ({ children }) => <span>{children}</span>,
                strong: ({ children }) => <strong className="font-semibold text-slate-50">{children}</strong>,
                em: ({ children }) => <em className="italic text-slate-100/90">{children}</em>,
                code: ({ children }) => (
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[12px] text-slate-100">
                    {children}
                  </code>
                ),
                a: ({ children, href }) => (
                  <a
                    className="text-cyan-200 underline underline-offset-4 hover:text-cyan-100"
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {children}
                  </a>
                ),
              }}
            >
              {insight.summary}
            </ReactMarkdown>
          </div>
        </div>

        <footer className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className="h-9 rounded-xl bg-white/10 text-xs text-slate-100 hover:bg-white/15"
              asChild={!onViewReport}
              onClick={onViewReport}
            >
              {onViewReport ? (
                <span>查看完整研报</span>
              ) : (
                <Link href={reportHref} prefetch={false}>
                  查看完整研报
                </Link>
              )}
            </Button>
            {sources[0] ? (
              <Button
                variant="outline"
                className="h-9 rounded-xl border-white/15 bg-transparent text-xs text-cyan-100 hover:bg-cyan-500/10 hover:text-cyan-50"
                asChild
              >
                <a href={sources[0].url} target="_blank" rel="noreferrer">
                  访问原文
                </a>
              </Button>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                className={cn(
                  "h-9 rounded-xl px-2 text-xs text-slate-200/80 hover:bg-white/10 hover:text-slate-50",
                  feedback === "useful" ? "bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/15 hover:text-emerald-100" : "",
                )}
                onClick={() => {
                  setFeedback("useful");
                  onFeedback?.("useful");
                }}
              >
                有用
              </Button>
              <Button
                variant="ghost"
                className={cn(
                  "h-9 rounded-xl px-2 text-xs text-slate-200/80 hover:bg-white/10 hover:text-slate-50",
                  feedback === "not_useful" ? "bg-rose-500/10 text-rose-200 hover:bg-rose-500/15 hover:text-rose-100" : "",
                )}
                onClick={() => {
                  setFeedback("not_useful");
                  onFeedback?.("not_useful");
                }}
              >
                无用
              </Button>
              <Button
                variant="ghost"
                className={cn(
                  "h-9 rounded-xl px-2 text-xs text-slate-200/80 hover:bg-white/10 hover:text-slate-50",
                  feedback === "follow" ? "bg-amber-500/10 text-amber-200 hover:bg-amber-500/15 hover:text-amber-100" : "",
                )}
                onClick={() => {
                  setFeedback("follow");
                  onFeedback?.("follow");
                }}
              >
                跟进
              </Button>
            </div>
            <div className="group/source relative">
              <Button
                variant="ghost"
                size="icon-sm"
                className="rounded-xl text-slate-200/80 hover:bg-white/10 hover:text-slate-50"
              >
                <Link2 className="size-4" />
              </Button>
              <div className="pointer-events-none absolute right-0 top-full z-20 mt-2 w-72 translate-y-1 rounded-2xl border border-white/10 bg-slate-950/90 p-3 opacity-0 shadow-2xl backdrop-blur transition-all duration-200 group-hover/source:pointer-events-auto group-hover/source:translate-y-0 group-hover/source:opacity-100">
                <div className="text-xs font-semibold text-slate-100">信源溯源</div>
                <div className="mt-2 space-y-2">
                  {sources.slice(0, 4).map((s) => (
                    <a
                      key={s.url}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200/80 hover:bg-white/10 hover:text-slate-50"
                      title={s.title}
                    >
                      <div className="font-medium">{s.publisher ?? "来源"}</div>
                      <div className="mt-1 line-clamp-2">{s.title}</div>
                    </a>
                  ))}
                  {sources.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200/70">
                      暂无溯源链接
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon-sm"
              className={cn(
                "rounded-xl text-slate-200/80 hover:bg-white/10 hover:text-slate-50",
                favorited ? "text-amber-200" : "",
              )}
              onClick={() => {
                const next = !favorited;
                setFavoritedState(next);
                onToggleFavorite?.(next);
              }}
              aria-label="一键收藏"
            >
              <Bookmark className="size-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-xl text-slate-200/80 hover:bg-white/10 hover:text-slate-50"
              onClick={() => onShare?.()}
              aria-label="分享"
            >
              <Share2 className="size-4" />
            </Button>
          </div>
        </footer>
      </div>
    </motion.article>
  );
}

