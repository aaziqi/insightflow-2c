"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, MessageSquareText, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ChatTurn = { role: "assistant" | "user"; title: string; content: string };
type InfoBar = { url: string; title: string; summary?: string; why?: string };

const seedTurns: ChatTurn[] = [
  {
    role: "assistant" as const,
    title: "定义你的关注范围",
    content: "你更偏向创业项目研究，还是投资机会扫描？可以先选一个方向，我们再逐步细化。",
  },
  {
    role: "user" as const,
    title: "偏投资机会扫描",
    content: "我需要每天看到值得进一步尽调的方向与公司线索。",
  },
  {
    role: "assistant" as const,
    title: "好的，继续补充约束",
    content:
      "你关注的行业 / 主题有哪些？（例如：AI 应用、SaaS、半导体材料、跨境电商、医疗器械…）",
  },
];

const defaultTrackTags = [
  "Generative AI",
  "Web3",
  "Embodied AI",
  "Quantum Computing",
  "Commercial Space",
  "Low-Altitude Economy",
  "Synthetic Biology",
  "Green Energy",
] as const;

type BackendUserConfig = {
  user_id: string;
  email_to?: string | null;
  industry_tags?: string[];
  keywords?: string[];
  channels?: { email: boolean; dashboard: boolean };
  schedule?: { timezone: string; daily_time: string };
  rules?: {
    high_match_threshold: number;
    major_movement_min_severity: number;
    require_major_movement: boolean;
    enable_high_match_trigger: boolean;
    enable_major_movement_trigger: boolean;
  };
};

function normalizeStrings(input: unknown) {
  if (!Array.isArray(input)) return [];
  return input.map((v) => String(v || "").trim()).filter(Boolean);
}

function normalizeUserConfig(raw: BackendUserConfig, userId: string): BackendUserConfig {
  const kws = normalizeStrings(raw.keywords);
  return {
    user_id: userId,
    email_to: raw.email_to ?? null,
    industry_tags: normalizeStrings(raw.industry_tags),
    keywords: kws.length ? kws : ["投融资", "融资", "并购"],
    channels: raw.channels ?? { email: false, dashboard: true },
    schedule: raw.schedule ?? { timezone: "Asia/Shanghai", daily_time: "08:00" },
    rules: raw.rules ?? {
      high_match_threshold: 0.85,
      major_movement_min_severity: 3,
      require_major_movement: false,
      enable_high_match_trigger: true,
      enable_major_movement_trigger: true,
    },
  };
}

export default function IntelEntryPage() {
  const router = useRouter();
  const backend = process.env.NEXT_PUBLIC_INSIGHTFLOW_BACKEND_URL ?? "http://127.0.0.1:8000";
  const [userId, setUserId] = React.useState<string>("");
  const [turns, setTurns] = React.useState<ChatTurn[]>(seedTurns);
  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [infoBars, setInfoBars] = React.useState<InfoBar[]>([]);
  const [infoStatus, setInfoStatus] = React.useState<string | null>(null);
  const [config, setConfig] = React.useState<BackendUserConfig | null>(null);
  const [trackSet, setTrackSet] = React.useState<Set<string>>(() => new Set());
  const [customTrack, setCustomTrack] = React.useState("");
  const [configBusy, setConfigBusy] = React.useState(false);
  const [configHint, setConfigHint] = React.useState<string | null>(null);
  const [configError, setConfigError] = React.useState<string | null>(null);
  const lastSavedTracksRef = React.useRef<string>("");
  const lastSavedKeywordsRef = React.useRef<string>("");
  const mountedRef = React.useRef(true);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    mountedRef.current = true;
    let alive = true;
    async function pull() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) {
          if (alive) router.replace("/welcome");
          return;
        }
        const data = (await res.json().catch(() => null)) as
          | { ok?: boolean; user?: { id?: string } | null }
          | null;
        const id = data?.user?.id;
        if (!alive) return;
        setUserId(typeof id === "string" ? id : "");
        if (!id) router.replace("/welcome");
      } catch {
        if (alive) router.replace("/welcome");
      }
    }
    void pull();
    return () => {
      alive = false;
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, [router]);

  React.useEffect(() => {
    if (!userId) return;
    const ac = new AbortController();
    let alive = true;
    async function pullConfig() {
      setConfigError(null);
      setConfigHint(null);
      try {
        const res = await fetch(`${backend}/users`, { cache: "no-store", signal: ac.signal });
        const data = (await res.json().catch(() => null)) as unknown;
        const list = Array.isArray(data) ? data : [];
        const found = list.find((it) => it && typeof it === "object" && (it as BackendUserConfig).user_id === userId) as
          | BackendUserConfig
          | undefined;

        if (found) {
          const normalized = normalizeUserConfig(found, userId);
          const nextTracks = [...new Set(normalized.industry_tags ?? [])].sort().join("\n");
          lastSavedTracksRef.current = nextTracks;
          lastSavedKeywordsRef.current = normalizeStrings(normalized.keywords).sort().join("\n");
          if (!alive) return;
          setConfig(normalized);
          setTrackSet(new Set(normalized.industry_tags ?? []));
          return;
        }

        const init = normalizeUserConfig({ user_id: userId, industry_tags: [] }, userId);
        const put = await fetch(`${backend}/users/${encodeURIComponent(userId)}/config`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(init),
          signal: ac.signal,
        });
        if (!put.ok) throw new Error(await put.text().catch(() => "config_create_failed"));
        const saved = (await put.json().catch(() => null)) as BackendUserConfig | null;
        if (!saved) throw new Error("config_create_failed");
        const normalized = normalizeUserConfig(saved, userId);
        const nextTracks = [...new Set(normalized.industry_tags ?? [])].sort().join("\n");
        lastSavedTracksRef.current = nextTracks;
        lastSavedKeywordsRef.current = normalizeStrings(normalized.keywords).sort().join("\n");
        if (!alive) return;
        setConfig(normalized);
        setTrackSet(new Set(normalized.industry_tags ?? []));
      } catch (e) {
        if (!alive || ac.signal.aborted) return;
        setConfigError(e instanceof Error ? e.message : "配置加载失败");
      }
    }
    void pullConfig();
    return () => {
      alive = false;
      ac.abort();
    };
  }, [backend, userId]);

  const selectedTracks = React.useMemo(() => Array.from(trackSet).sort(), [trackSet]);

  React.useEffect(() => {
    if (!userId) return;
    if (!config) return;
    const keyTracks = selectedTracks.join("\n");
    if (keyTracks === lastSavedTracksRef.current) return;
    const t = window.setTimeout(async () => {
      setConfigBusy(true);
      setConfigHint(null);
      setConfigError(null);
      const existingKeywords = normalizeStrings(config.keywords);
      const baseKeywords = existingKeywords.length ? existingKeywords : ["投融资", "融资", "并购"];
      const mergedKeywords = Array.from(
        new Set([
          ...baseKeywords,
          ...selectedTracks,
        ]),
      );
      const nextCfg: BackendUserConfig = {
        user_id: userId,
        email_to: config.email_to ?? null,
        industry_tags: selectedTracks,
        keywords: mergedKeywords,
        channels: config.channels,
        schedule: config.schedule,
        rules: config.rules,
      };
      try {
        const res = await fetch(`${backend}/users/${encodeURIComponent(userId)}/config`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(nextCfg),
        });
        if (!res.ok) throw new Error(await res.text().catch(() => "config_save_failed"));
        const saved = (await res.json().catch(() => null)) as BackendUserConfig | null;
        if (saved) {
          const normalized = normalizeUserConfig(saved, userId);
          setConfig(normalized);
          lastSavedTracksRef.current = [...new Set(normalized.industry_tags ?? [])].sort().join("\n");
          lastSavedKeywordsRef.current = normalizeStrings(normalized.keywords).sort().join("\n");
        } else {
          lastSavedTracksRef.current = keyTracks;
          lastSavedKeywordsRef.current = mergedKeywords.sort().join("\n");
        }
        setConfigHint("已保存");
      } catch (e) {
        setConfigError(e instanceof Error ? e.message : "保存失败");
      } finally {
        setConfigBusy(false);
      }
    }, 450);
    return () => {
      window.clearTimeout(t);
    };
  }, [backend, userId, config, selectedTracks]);

  function applyAssistantDelta(delta: string) {
    if (!delta) return;
    setTurns((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if (last.role !== "assistant") return prev;
      const next = prev.slice();
      next[next.length - 1] = { ...last, content: (last.content || "") + delta };
      return next;
    });
  }

  function parseAndApplySseFrame(frame: string) {
    const lines = frame.split("\n");
    let event = "message";
    const dataLines: string[] = [];
    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (line.startsWith("event:")) {
        event = line.slice("event:".length).trim() || "message";
        continue;
      }
      if (line.startsWith("data:")) {
        dataLines.push(line.slice("data:".length).trimStart());
        continue;
      }
    }
    const dataText = dataLines.join("\n").trim();
    let payload: unknown = dataText;
    if (dataText) {
      try {
        payload = JSON.parse(dataText);
      } catch {
        payload = dataText;
      }
    }

    if (event === "delta") {
      if (payload && typeof payload === "object" && "text" in payload) {
        const text = (payload as { text?: unknown }).text;
        if (typeof text === "string") applyAssistantDelta(text);
      }
      return;
    }
    if (event === "info_bars") {
      if (payload && typeof payload === "object" && "items" in payload) {
        const items = (payload as { items?: unknown }).items;
        if (Array.isArray(items)) {
          setInfoBars(
            items
              .map((it) => {
                if (!it || typeof it !== "object") return null;
                const row = it as Record<string, unknown>;
                const url = typeof row.url === "string" ? row.url : "";
                const title = typeof row.title === "string" ? row.title : "";
                const summary = typeof row.summary === "string" ? row.summary : undefined;
                const why = typeof row.why === "string" ? row.why : undefined;
                if (!url || !title) return null;
                return { url, title, summary, why } satisfies InfoBar;
              })
              .filter(Boolean) as InfoBar[],
          );
        }
      }
      setInfoStatus(null);
      return;
    }
    if (event === "status") {
      if (payload && typeof payload === "object" && "message" in payload) {
        const msg = (payload as { message?: unknown }).message;
        if (typeof msg === "string") setInfoStatus(msg);
      }
      return;
    }
    if (event === "error") {
      if (payload && typeof payload === "object" && "message" in payload) {
        const msg = (payload as { message?: unknown }).message;
        if (typeof msg === "string" && msg.trim()) {
          throw new Error(msg);
        }
      }
      throw new Error("对话服务暂时不可用，请稍后重试。");
    }
  }

  async function sendMessage(text: string) {
    const content = text.trim();
    if (!content || sending || !userId) return;

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    if (mountedRef.current) {
      setError(null);
      setInfoStatus(null);
      setSending(true);
    }

    const userTurn: ChatTurn = { role: "user", title: "我", content };
    const baseTurns = turns;
    if (mountedRef.current) {
      setTurns([...baseTurns, userTurn, { role: "assistant", title: "分析师", content: "" }]);
      setDraft("");
    }

    try {
      const messages = [...baseTurns, userTurn].map((t) => ({
        role: t.role,
        content: t.content,
      }));

      const res = await fetch(`${backend}/intel-entry/chat/stream`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ user_id: userId, messages }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        let detail = "chat_failed";
        try {
          const raw = (await res.json()) as { detail?: unknown };
          if (typeof raw?.detail === "string") detail = raw.detail;
        } catch {}
        throw new Error(detail);
      }
      if (!res.body) throw new Error("stream_unavailable");

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buf = "";
      try {
        while (true) {
          if (ctrl.signal.aborted) break;
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          while (true) {
            const idx = buf.indexOf("\n\n");
            if (idx < 0) break;
            const frame = buf.slice(0, idx).trim();
            buf = buf.slice(idx + 2);
            if (!frame) continue;
            parseAndApplySseFrame(frame);
          }
        }
      } finally {
        try {
          await reader.cancel();
        } catch {}
      }
    } catch (e) {
      if (!mountedRef.current || ctrl.signal.aborted) return;
      setError(e instanceof Error ? e.message : "对话服务暂时不可用，请稍后重试。");
      setTurns((prev) => {
        if (prev.length === 0) return prev;
        const last = prev[prev.length - 1];
        if (last.role !== "assistant") return prev;
        const next = prev.slice();
        next[next.length - 1] = { ...last, content: last.content || "对话服务暂时不可用，请稍后重试。" };
        return next;
      });
    } finally {
      if (!mountedRef.current || ctrl.signal.aborted) return;
      setInfoStatus(null);
      setSending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="glow-card p-5">
        <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <MessageSquareText className="size-4 text-cyan-300" />
          引导式需求画像（对话）
        </div>
          <span className="rounded-full border border-border bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
            Live · 豆包对话
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {turns.map((t, idx) => (
            <div
              key={idx}
              className={
                t.role === "assistant"
                  ? "rounded-2xl border border-border bg-background/30 p-4"
                  : "ml-auto rounded-2xl border border-border bg-muted p-4"
              }
            >
              <div className="text-xs font-semibold text-foreground/90">{t.title}</div>
              <div className="mt-1 text-sm leading-6 text-muted-foreground">{t.content}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void sendMessage(draft);
              }
            }}
            placeholder="输入你的关注方向…"
            className="h-11 rounded-2xl bg-background/40 text-sm placeholder:text-muted-foreground/70"
          />
          <Button
            variant="secondary"
            disabled={sending || !draft.trim() || !userId}
            onClick={() => void sendMessage(draft)}
            className="h-11 rounded-2xl px-4 text-sm"
          >
            {sending ? "发送中…" : "发送"}
          </Button>
        </div>

        {error ? (
          <div className="mt-3 rounded-2xl border border-border bg-background/30 px-4 py-3 text-sm text-amber-200">
            {error}
          </div>
        ) : null}
      </section>

      <aside className="space-y-4">
        <div className="glow-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold tracking-tight">赛道选择</div>
            <div className="shrink-0 text-[11px] font-medium text-muted-foreground">
              {configBusy ? "保存中…" : configHint ?? ""}
            </div>
          </div>
          {configError ? (
            <div className="mt-3 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
              {configError}
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            {defaultTrackTags.map((t) => {
              const on = trackSet.has(t);
              return (
                <button
                  key={t}
                  type="button"
                  className={[
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    on ? "border-[#135bec]/40 bg-[#135bec]/15 text-[#cfe0ff]" : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/8",
                  ].join(" ")}
                  onClick={() => {
                    setTrackSet((prev) => {
                      const next = new Set(prev);
                      if (next.has(t)) next.delete(t);
                      else next.add(t);
                      return next;
                    });
                  }}
                >
                  {t}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Input
              value={customTrack}
              onChange={(e) => setCustomTrack(e.target.value)}
              placeholder="添加自定义赛道…"
              className="h-10 rounded-2xl bg-background/40 text-sm"
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                const v = customTrack.trim();
                if (!v) return;
                setTrackSet((prev) => new Set(prev).add(v));
                setCustomTrack("");
              }}
            />
            <Button
              variant="secondary"
              className="h-10 rounded-2xl px-4 text-sm"
              disabled={!customTrack.trim()}
              onClick={() => {
                const v = customTrack.trim();
                if (!v) return;
                setTrackSet((prev) => new Set(prev).add(v));
                setCustomTrack("");
              }}
            >
              添加
            </Button>
          </div>

          <div className="mt-3 text-xs text-muted-foreground">
            已选：{selectedTracks.length ? selectedTracks.slice(0, 4).join(" / ") : "—"}
            {selectedTracks.length > 4 ? " / …" : ""}
          </div>
        </div>

        <div className="glow-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold tracking-tight">相关信息条</div>
            {infoStatus ? (
              <span className="rounded-full border border-border bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
                {infoStatus}
              </span>
            ) : null}
          </div>
          {infoBars.length ? (
            <div className="mt-3 space-y-2">
              {infoBars.map((it) => (
                <a
                  key={it.url}
                  href={it.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-2xl border border-border bg-background/30 px-4 py-3 text-left transition-colors hover:bg-muted"
                >
                  <div className="text-sm font-medium text-foreground/90">{it.title}</div>
                  {it.summary ? <div className="mt-1 text-sm text-muted-foreground">{it.summary}</div> : null}
                  {it.why ? <div className="mt-2 text-xs text-muted-foreground/80">相关性：{it.why}</div> : null}
                </a>
              ))}
            </div>
          ) : (
            <div className="mt-3 text-sm text-muted-foreground">输入一个关注方向后，这里会展示检索摘要。</div>
          )}
        </div>

        <div className="glow-card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <Sparkles className="size-4 text-violet-300" />
            推荐问题
          </div>
          <div className="mt-3 space-y-2">
            {[
              "我关注 AI 应用，偏 B2B，预算周期 6–12 个月",
              "我想要出海 SaaS 的融资与并购动态",
              "我只想看 A 轮及以后、现金流健康的公司",
              "对硬科技更敏感：半导体、材料、先进制造",
            ].map((q) => (
              <button
                key={q}
                onClick={() => void sendMessage(q)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-background/30 px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:bg-muted"
              >
                <span className="line-clamp-2">{q}</span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" />
              </button>
            ))}
          </div>
        </div>

        <div className="glow-card p-5">
          <div className="text-sm font-semibold tracking-tight">输出示例</div>
          <div className="mt-2 space-y-2 text-sm text-muted-foreground">
            <div className="flex items-center justify-between rounded-xl bg-background/30 px-3 py-2">
              <span>画像标签</span>
              <span className="font-medium text-foreground/90">AI 应用 / ToB</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-background/30 px-3 py-2">
              <span>地域</span>
              <span className="font-medium text-foreground/90">中国 + 东南亚</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-background/30 px-3 py-2">
              <span>阶段</span>
              <span className="font-medium text-foreground/90">A–C</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

