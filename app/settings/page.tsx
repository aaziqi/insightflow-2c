"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, SlidersHorizontal, Sparkles } from "lucide-react";

const defaultTags = [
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

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function rulesFromSliders(noise: number, sensitivity: number) {
  const major = clamp(Math.round(1 + (noise / 100) * 4), 1, 5);
  const requireMajor = noise >= 70;
  const highMatchThreshold = clamp(0.95 - (sensitivity / 100) * 0.3, 0.65, 0.95);
  return { major, requireMajor, highMatchThreshold };
}

function slidersFromRules(rules: BackendUserConfig["rules"] | undefined) {
  const major = clamp(Number(rules?.major_movement_min_severity ?? 3), 1, 5);
  const threshold = clamp(Number(rules?.high_match_threshold ?? 0.85), 0.65, 0.95);
  const noise = clamp(((major - 1) / 4) * 100, 0, 100);
  const sensitivity = clamp(((0.95 - threshold) / 0.3) * 100, 0, 100);
  return { noise: Math.round(noise), sensitivity: Math.round(sensitivity) };
}

export default function SettingsPage() {
  const router = useRouter();
  const backend = process.env.NEXT_PUBLIC_INSIGHTFLOW_BACKEND_URL ?? "http://127.0.0.1:8000";
  const [userId, setUserId] = React.useState<string>("");
  const [config, setConfig] = React.useState<BackendUserConfig | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());
  const [noise, setNoise] = React.useState(60);
  const [sensitivity, setSensitivity] = React.useState(72);
  const [emailTo, setEmailTo] = React.useState("");
  const [emailEnabled, setEmailEnabled] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [hint, setHint] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const lastSavedKeyRef = React.useRef<string>("");

  React.useEffect(() => {
    let alive = true;
    async function pullMe() {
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
    void pullMe();
    return () => {
      alive = false;
    };
  }, [router]);

  React.useEffect(() => {
    if (!userId) return;
    const ac = new AbortController();
    let alive = true;
    async function pullConfig() {
      setError(null);
      setHint(null);
      try {
        const res = await fetch(`${backend}/users`, { cache: "no-store", signal: ac.signal });
        const data = (await res.json().catch(() => null)) as unknown;
        const list = Array.isArray(data) ? data : [];
        const found = list.find((it) => it && typeof it === "object" && (it as BackendUserConfig).user_id === userId) as
          | BackendUserConfig
          | undefined;

        if (found) {
          const normalized = normalizeUserConfig(found, userId);
          const { noise: n, sensitivity: s } = slidersFromRules(normalized.rules);
          const key = `${[...(normalized.industry_tags ?? [])].sort().join("|")}#${n}#${s}#${normalized.email_to ?? ""}#${Boolean(
            normalized.channels?.email,
          )}`;
          lastSavedKeyRef.current = key;
          if (!alive) return;
          setConfig(normalized);
          setSelected(new Set(normalized.industry_tags ?? []));
          setNoise(n);
          setSensitivity(s);
          setEmailTo(String(normalized.email_to ?? ""));
          setEmailEnabled(Boolean(normalized.channels?.email));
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
        const { noise: n, sensitivity: s } = slidersFromRules(normalized.rules);
        const key = `${[...(normalized.industry_tags ?? [])].sort().join("|")}#${n}#${s}#${normalized.email_to ?? ""}#${Boolean(
          normalized.channels?.email,
        )}`;
        lastSavedKeyRef.current = key;
        if (!alive) return;
        setConfig(normalized);
        setSelected(new Set(normalized.industry_tags ?? []));
        setNoise(n);
        setSensitivity(s);
        setEmailTo(String(normalized.email_to ?? ""));
        setEmailEnabled(Boolean(normalized.channels?.email));
      } catch (e) {
        if (!alive || ac.signal.aborted) return;
        setError(e instanceof Error ? e.message : "配置加载失败");
      }
    }
    void pullConfig();
    return () => {
      alive = false;
      ac.abort();
    };
  }, [backend, userId]);

  const selectedTracks = React.useMemo(() => Array.from(selected).sort(), [selected]);

  React.useEffect(() => {
    if (!userId || !config) return;
    const key = `${selectedTracks.join("|")}#${noise}#${sensitivity}#${emailTo}#${emailEnabled}`;
    if (key === lastSavedKeyRef.current) return;
    const t = window.setTimeout(async () => {
      setSaving(true);
      setHint(null);
      setError(null);
      const existingKeywords = normalizeStrings(config.keywords);
      const baseKeywords = existingKeywords.length ? existingKeywords : ["投融资", "融资", "并购"];
      const mergedKeywords = Array.from(new Set([...baseKeywords, ...selectedTracks]));
      const mapped = rulesFromSliders(noise, sensitivity);
      const nextCfg: BackendUserConfig = {
        user_id: userId,
        email_to: emailTo.trim() ? emailTo.trim() : null,
        industry_tags: selectedTracks,
        keywords: mergedKeywords,
        channels: { ...(config.channels ?? { email: false, dashboard: true }), email: emailEnabled },
        schedule: config.schedule,
        rules: {
          high_match_threshold: mapped.highMatchThreshold,
          major_movement_min_severity: mapped.major,
          require_major_movement: mapped.requireMajor,
          enable_high_match_trigger: config.rules?.enable_high_match_trigger ?? true,
          enable_major_movement_trigger: config.rules?.enable_major_movement_trigger ?? true,
        },
      };
      try {
        const res = await fetch(`${backend}/users/${encodeURIComponent(userId)}/config`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(nextCfg),
        });
        if (!res.ok) throw new Error(await res.text().catch(() => "config_save_failed"));
        const saved = (await res.json().catch(() => null)) as BackendUserConfig | null;
        const normalized = saved ? normalizeUserConfig(saved, userId) : nextCfg;
        lastSavedKeyRef.current = key;
        setConfig(normalized);
        setHint("已保存");
      } catch (e) {
        setError(e instanceof Error ? e.message : "保存失败");
      } finally {
        setSaving(false);
      }
    }, 450);
    return () => {
      window.clearTimeout(t);
    };
  }, [backend, userId, config, selectedTracks, noise, sensitivity, emailTo, emailEnabled]);

  return (
    <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
      <section className="glow-card overflow-hidden p-0">
        <div className="relative p-6 sm:p-8">
          <div className="absolute inset-0 -z-10">
            <div className="absolute left-[15%] top-[10%] size-96 rounded-full bg-blue-500/5 blur-3xl" />
            <div className="absolute bottom-[20%] right-[8%] size-72 rounded-full bg-teal-400/5 blur-3xl" />
          </div>

          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300/70">
                <Sparkles className="size-4 text-blue-300" />
                AI Intelligence Engine Setup
              </div>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">情报引擎配置</h1>
              <p className="mt-1 text-sm text-slate-300/70">
                选择赛道锚点并定义过滤深度，让系统把“信号”推到前面。
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200/80">
              <SlidersHorizontal className="size-4 text-cyan-200" />
              {saving ? "保存中…" : hint ? hint : "Live Config"}
            </div>
          </div>
          {error ? (
            <div className="mt-4 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          ) : null}

          <div className="mt-7 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="grid size-8 place-items-center rounded-full border border-blue-400/25 bg-blue-400/10 font-mono text-xs font-bold text-blue-200">
                  01
                </div>
                <div className="text-base font-semibold tracking-tight text-slate-50">Track Anchoring</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/4 p-5">
                <div className="text-sm text-slate-300/70">
                  选择主赛道标签。系统会根据你后续输入的方向与热度自动调整优先级。
                </div>
                <div className="mt-4 rounded-2xl border border-dashed border-white/10 bg-black/20 p-4">
                  <div className="flex flex-wrap justify-center gap-3 py-6">
                    {defaultTags.map((t, idx) => {
                      const on = selected.has(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          className={[
                            "tag-cloud-item rounded-full border px-4 py-2 text-sm shadow-lg transition-all duration-300",
                            on
                              ? "border-blue-400/50 bg-blue-500 text-white shadow-blue-500/15"
                              : "border-white/10 bg-slate-900/40 text-slate-300 hover:border-blue-400/30 hover:bg-blue-500 hover:text-white",
                          ].join(" ")}
                          style={{ animationDelay: `${(idx % 6) * 0.6}s` }}
                          onClick={() => {
                            setSelected((prev) => {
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
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="grid size-8 place-items-center rounded-full border border-blue-400/25 bg-blue-400/10 font-mono text-xs font-bold text-blue-200">
                  02
                </div>
                <div className="text-base font-semibold tracking-tight text-slate-50">Depth Definition</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/4 p-5">
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-slate-50">Noise Threshold</div>
                      <div className="rounded-full border border-teal-400/15 bg-teal-400/8 px-2 py-0.5 text-[10px] font-mono font-semibold text-teal-200">
                        {noise}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={noise}
                      onChange={(e) => setNoise(Number(e.target.value))}
                      className="h-2 w-full accent-cyan-300"
                    />
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400/70">
                      <span>Everything</span>
                      <span>Signal Only</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-slate-50">Alert Sensitivity</div>
                      <div className="rounded-full border border-violet-400/15 bg-violet-400/8 px-2 py-0.5 text-[10px] font-mono font-semibold text-violet-200">
                        {sensitivity}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={sensitivity}
                      onChange={(e) => setSensitivity(Number(e.target.value))}
                      className="h-2 w-full accent-violet-300"
                    />
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400/70">
                      <span>Conservative</span>
                      <span>Aggressive</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/30 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-300/70">Preview</div>
                  <div className="mt-2 text-sm text-slate-200/80">
                    已选赛道：{selectedTracks.slice(0, 4).join(" / ")}
                    {selected.size > 4 ? " / …" : ""}
                  </div>
                  <div className="mt-2 text-xs text-slate-300/70">
                    系统将优先推送高相关+高影响事件，并对低质量杂讯进行过滤。
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <aside className="space-y-4">
        <div className="glow-card p-5">
          <div className="text-sm font-semibold tracking-tight text-slate-50">邮件推送</div>
          <div className="mt-2 text-sm text-slate-300/70">用于接收本次搜索/扫描的高价值结果摘要与链接。</div>
          <div className="mt-4 space-y-3">
            <label className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200/80">
              <span>启用邮件推送</span>
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={(e) => setEmailEnabled(e.target.checked)}
                className="size-4 accent-cyan-300"
              />
            </label>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300/70">收件邮箱</div>
              <input
                type="email"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="name@example.com"
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-400/60"
              />
            </div>
          </div>
        </div>

        <div className="glow-card p-5">
          <div className="text-sm font-semibold tracking-tight text-slate-50">下一步：生成你的追踪规则</div>
          <div className="mt-2 text-sm text-slate-300/70">
            在 Intel-Entry 输入更具体的投资偏好，让系统把检索与评分结果映射到你的规则集。
          </div>
          <a
            href="/intel-entry"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-50 transition-colors hover:bg-white/8"
          >
            进入 Intel-Entry
            <ChevronRight className="size-4" />
          </a>
        </div>

        <div className="glow-card p-5">
          <div className="text-sm font-semibold tracking-tight text-slate-50">运行状态联动</div>
          <div className="mt-3 space-y-2 text-sm text-slate-300/70">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              [Scanning…] 正在扫描 241 个信源…
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              [Filtering…] 已过滤 18 条无关杂讯…
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              [Synthesizing…] 正在生成投资报告…
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
