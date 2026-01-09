"use client";

import * as React from "react";
import { motion, type Variants } from "framer-motion";

import { IntelligenceCard, type IntelligenceInsight } from "@/components/intelligence-card";
import { Button } from "@/components/ui/button";

export type InsightFeedProps = {
  insights: IntelligenceInsight[];
  userId?: string;
  backend?: string;
  onToggleFavorite?: (insight: IntelligenceInsight, next: boolean) => void | Promise<void>;
  onShare?: (insight: IntelligenceInsight) => void | Promise<void>;
  onFeedback?: (insight: IntelligenceInsight, rating: "useful" | "not_useful" | "follow") => void | Promise<void>;
  favoriteIds?: Set<string>;
  layout?: "masonry" | "list";
};

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export function InsightFeed({
  insights,
  userId,
  backend,
  onToggleFavorite,
  onShare,
  onFeedback,
  favoriteIds,
  layout = "masonry",
}: InsightFeedProps) {
  const [mounted, setMounted] = React.useState(false);
  const [favoriteSet, setFavoriteSet] = React.useState<Set<string>>(() => favoriteIds ?? new Set());
  const [selectedSet, setSelectedSet] = React.useState<Set<string>>(() => new Set());
  const [pushBusy, setPushBusy] = React.useState(false);
  const [pushError, setPushError] = React.useState<string | null>(null);
  const [pushResult, setPushResult] = React.useState<string | null>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (favoriteIds) setFavoriteSet(new Set(favoriteIds));
  }, [favoriteIds]);

  const selectable = Boolean(backend && userId);
  const selectedCount = selectedSet.size;

  const toggleSelected = React.useCallback((insightId: string, next: boolean) => {
    setSelectedSet((prev) => {
      const out = new Set(prev);
      if (next) out.add(insightId);
      else out.delete(insightId);
      return out;
    });
  }, []);

  const pushSelected = React.useCallback(async () => {
    if (!backend || !userId || selectedSet.size === 0) return;
    const ids = Array.from(selectedSet);
    setPushBusy(true);
    setPushError(null);
    setPushResult(null);
    try {
      const res = await fetch(`${backend}/dispatcher/push-selected`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ user_id: userId, insight_ids: ids }),
      });
      if (!res.ok) {
        const detail = (await res.json().catch(() => null)) as { detail?: string } | null;
        throw new Error(detail?.detail || `推送失败（HTTP ${res.status}）`);
      }
      setSelectedSet(new Set());
      setPushResult(`已推送 ${ids.length} 条`);
    } catch (e) {
      setPushError(e instanceof Error ? e.message : "推送失败");
    } finally {
      setPushBusy(false);
    }
  }, [backend, selectedSet, userId]);

  const baseItems = React.useMemo(() => insights.slice(0, 12), [insights]);

  const getTags = React.useCallback((item: IntelligenceInsight) => {
    const tags =
      Array.isArray(item.tags) && item.tags.length > 0
        ? item.tags
        : item.header.tag
            .split("/")
            .map((t) => t.trim())
            .filter(Boolean);
    return tags;
  }, []);

  const getPublishedMs = React.useCallback((item: IntelligenceInsight) => {
    const sourceMs = (item.sources ?? [])
      .map((s) => (s.published_at ? new Date(s.published_at).getTime() : Number.NaN))
      .filter((v) => Number.isFinite(v));
    if (sourceMs.length) return Math.max(...sourceMs);
    if (item.created_at) {
      const t = new Date(item.created_at).getTime();
      if (Number.isFinite(t)) return t;
    }
    return Number.NaN;
  }, []);

  const inHours = React.useCallback((ms: number, hours: number) => {
    if (!Number.isFinite(ms)) return false;
    return Date.now() - ms <= hours * 60 * 60 * 1000;
  }, []);

  const renderCard = React.useCallback(
    (item: IntelligenceInsight, className: string) => {
      const tags = getTags(item);
      const favorited = item.insight_id ? favoriteSet.has(item.insight_id) : undefined;
      const insightId = item.insight_id ?? "";
      return (
        <IntelligenceCard
          key={item.insight_id ?? item.header.title}
          insight={item}
          selfAnimate={false}
          favorited={favorited}
          tags={tags}
          reportHref={item.insight_id ? `/report-view?insight_id=${encodeURIComponent(item.insight_id)}` : "/report-view"}
          className={className}
          selectable={selectable && Boolean(item.insight_id)}
          selected={Boolean(item.insight_id) && selectedSet.has(insightId)}
          onSelectedChange={(next) => {
            if (!item.insight_id) return;
            toggleSelected(item.insight_id, next);
          }}
          onFeedback={async (rating) => {
            if (onFeedback) {
              await onFeedback(item, rating);
              return;
            }
            if (!backend || !userId || !item.insight_id) return;
            await fetch(`${backend}/feedback/${encodeURIComponent(userId)}`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ insight_id: item.insight_id, rating }),
            });
          }}
          onToggleFavorite={async (next) => {
            const insightId = item.insight_id;
            if (insightId) {
              setFavoriteSet((prev) => {
                const nextSet = new Set(prev);
                if (next) nextSet.add(insightId);
                else nextSet.delete(insightId);
                return nextSet;
              });
            }
            if (onToggleFavorite) {
              await onToggleFavorite(item, next);
              return;
            }
            if (!backend || !userId || !insightId) return;
            await fetch(`${backend}/favorites/${encodeURIComponent(userId)}/toggle`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ insight_id: insightId }),
            });
          }}
          onShare={async () => {
            if (onShare) {
              await onShare(item);
              return;
            }
            if (!item.insight_id) return;
            const shareUrl =
              typeof window !== "undefined"
                ? `${window.location.origin}/report-view?insight_id=${encodeURIComponent(item.insight_id)}`
                : null;
            if (backend && userId) {
              await fetch(`${backend}/shares/${encodeURIComponent(userId)}`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ insight_id: item.insight_id, share_url: shareUrl }),
              });
            }
            if (shareUrl && navigator.clipboard?.writeText) {
              await navigator.clipboard.writeText(shareUrl);
            }
          }}
        />
      );
    },
    [backend, favoriteSet, getTags, onFeedback, onShare, onToggleFavorite, selectable, selectedSet, toggleSelected, userId],
  );

  if (layout !== "list") {
    return (
      <div className="space-y-3">
        {selectable ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <div className="text-xs text-slate-200/80">
              已选 <span className="font-semibold text-slate-50">{selectedCount}</span> 条
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                className="h-9 rounded-xl text-xs"
                disabled={pushBusy || selectedCount === 0}
                onClick={() => void pushSelected()}
              >
                {pushBusy ? "推送中…" : "推送所选"}
              </Button>
            </div>
          </div>
        ) : null}

        {pushError ? (
          <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-[12px] text-rose-200">
            {pushError}
          </div>
        ) : null}

        {pushResult ? (
          <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-[12px] text-emerald-200">
            {pushResult}
          </div>
        ) : null}

        <motion.section
          className="columns-1 gap-4 sm:columns-2 lg:columns-3"
          variants={containerVariants}
          initial="hidden"
          animate={mounted ? "show" : "hidden"}
        >
          {baseItems.map((item) => renderCard(item, "mb-4 break-inside-avoid"))}
        </motion.section>
      </div>
    );
  }

  const today: IntelligenceInsight[] = [];
  const recent: IntelligenceInsight[] = [];
  const week: IntelligenceInsight[] = [];

  for (const item of baseItems) {
    const tags = getTags(item);
    const ms = getPublishedMs(item);
    if (tags.includes("#今日闪报") || inHours(ms, 24)) today.push(item);
    else if (tags.includes("#近期精选") || inHours(ms, 72)) recent.push(item);
    else week.push(item);
  }

  const renderGroup = (title: string, items: IntelligenceInsight[]) => {
    if (!items.length) return null;
    return (
      <div className="space-y-3">
        <div className="text-xs font-semibold tracking-wide text-slate-300/80">{title}</div>
        <motion.section
          className="space-y-4"
          variants={containerVariants}
          initial="hidden"
          animate={mounted ? "show" : "hidden"}
        >
          {items.map((item) => renderCard(item, ""))}
        </motion.section>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {selectable ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <div className="text-xs text-slate-200/80">
            已选 <span className="font-semibold text-slate-50">{selectedCount}</span> 条
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className="h-9 rounded-xl text-xs"
              disabled={pushBusy || selectedCount === 0}
              onClick={() => void pushSelected()}
            >
              {pushBusy ? "推送中…" : "推送所选"}
            </Button>
          </div>
        </div>
      ) : null}

      {pushError ? (
        <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-[12px] text-rose-200">
          {pushError}
        </div>
      ) : null}

      {pushResult ? (
        <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-[12px] text-emerald-200">
          {pushResult}
        </div>
      ) : null}

      {renderGroup("今日闪报", today)}
      {renderGroup("近期精选", recent)}
      {renderGroup("本周重要回顾", week)}
    </div>
  );
}
