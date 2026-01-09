import { Clock, ExternalLink } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export type IntelSource = {
  title: string;
  url: string;
  publisher?: string | null;
  publishedAt?: string | null;
};

export type IntelCardData = {
  id: string;
  title: string;
  summary: string;
  tags: string[];
  score: number;
  timeLabel: string;
  sourceLabel: string;
  sources?: IntelSource[];
};

export function IntelCard({ data, className }: { data: IntelCardData; className?: string }) {
  const scoreColor =
    data.score >= 85 ? "text-emerald-300" : data.score >= 70 ? "text-cyan-300" : "text-amber-300";

  const primarySource = data.sources?.[0];

  return (
    <article className={cn("glow-card p-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold leading-6 tracking-tight text-foreground">
          {data.title}
        </h3>
        <Badge
          variant="secondary"
          className={cn(
            "shrink-0 bg-muted px-2.5 py-1 text-xs font-semibold tabular-nums",
            scoreColor,
          )}
        >
          {data.score}%
        </Badge>
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {data.tags.slice(0, 4).map((tag) => (
          <Badge
            key={tag}
            variant="outline"
            className="bg-background/30 px-2 py-1 text-[11px] font-medium text-muted-foreground"
          >
            {tag}
          </Badge>
        ))}
      </div>

      <p className="mt-3 text-sm leading-6 text-muted-foreground">{data.summary}</p>

      <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5" />
          {data.timeLabel}
        </span>
        {primarySource ? (
          <a
            className="inline-flex items-center gap-1.5 hover:text-foreground"
            href={primarySource.url}
            target="_blank"
            rel="noreferrer"
            title={primarySource.title}
          >
            <ExternalLink className="size-3.5" />
            {primarySource.publisher ?? data.sourceLabel}
          </a>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <ExternalLink className="size-3.5" />
            {data.sourceLabel}
          </span>
        )}
      </div>
    </article>
  );
}

