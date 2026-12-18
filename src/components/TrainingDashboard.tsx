import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Maximize2, Minimize2, Pause, Play, RefreshCw } from "lucide-react";
import { useTranslations, type Lang } from "@/i18n/ui";

const API_URL = "https://marvideo.fr/lyseai-api/status.json";
const SAMPLE_URL = "https://marvideo.fr/lyseai-api/sample.txt";

interface TrainingStatus {
  timestamp: number;
  type: string;
  epoch: string;
  completion: string;
  loss: number;
  tps: string;
  eta: string;
}

export default function TrainingDashboard({ lang }: { lang: Lang }) {
  const t = useTranslations(lang);
  const containerRef = useRef<HTMLDivElement>(null);
  const [history, setHistory] = useState<TrainingStatus[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [sample, setSample] = useState<string>("—");
  const [busy, setBusy] = useState(false);
  const [interval, setRefreshInterval] = useState(30);
  const [paused, setPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      const response = await fetch(API_URL, { mode: "cors" });
      const data = response.ok ? await response.json() : null;
      if (!Array.isArray(data) || data.length === 0) throw new Error(`Training API: ${response.status}`);
      setHistory(data);
      setState("ready");
    } catch (error) {
      console.error("Training API unavailable:", error);
      setState((current) => (current === "ready" ? "ready" : "error"));
    } finally {
      setBusy(false);
    }
  }, []);

  // The sample is independent of the training data: it must not touch `state` or `busy`,
  // otherwise the chart can be marked "ready" before status.json has arrived.
  const refreshSample = useCallback(async () => {
    try {
      const response = await fetch(SAMPLE_URL, { mode: "cors" });
      if (response.ok) setSample(await response.text());
    } catch (error) {
      console.error("Sample API unavailable:", error);
    }
  }, []);

  useEffect(() => {
    void refresh();
    void refreshSample();
  }, [refresh, refreshSample]);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => !document.hidden && void refresh(), interval * 1000);
    return () => clearInterval(timer);
  }, [interval, paused, refresh]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    const action = document.fullscreenElement
      ? document.exitFullscreen()
      : containerRef.current?.requestFullscreen();
    action?.catch((error) => console.error("Fullscreen unavailable:", error));
  };

  const latest = history.at(-1);
  const done = latest?.completion.trim().startsWith("100") ?? false;
  const known = (value?: string) => (value && value !== "N/A" ? value : undefined);
  const lastSpeed = known(history.findLast((entry) => known(entry.tps))?.tps);
  const localize = (value?: string) =>
    value?.replace(/\d{1,3}(,\d{3})+/g, (n) => Number(n.replaceAll(",", "")).toLocaleString(lang));
  const date = latest
    ? new Date(latest.timestamp * 1000).toLocaleString(lang, { dateStyle: "long", timeStyle: "short" })
    : "—";

  const iconButton =
    "btn btn-secondary size-11 p-0! aria-pressed:bg-surface-strong";

  return (
    <div ref={containerRef} className={isFullscreen ? "h-screen overflow-y-auto bg-page p-5 md:p-10" : ""}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[15px] text-ink-mute">{t("comp_training.telemetry")}</p>
          <p className="text-lg font-medium">{date}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={interval}
            onChange={(event) => setRefreshInterval(Number(event.target.value))}
            aria-label={t("comp_training.interval")}
            className="field"
          >
            <option value={15}>15 s</option>
            <option value={30}>30 s</option>
            <option value={60}>1 min</option>
          </select>
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? t("comp_training.resume") : t("comp_training.pause")}
            title={paused ? t("comp_training.resume") : t("comp_training.pause")}
            className={iconButton}
          >
            {paused ? <Play size={18} strokeWidth={1.5} /> : <Pause size={18} strokeWidth={1.5} />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={t("comp_training.fullscreen")}
            title={t("comp_training.fullscreen")}
            className={iconButton}
          >
            {isFullscreen ? <Minimize2 size={18} strokeWidth={1.5} /> : <Maximize2 size={18} strokeWidth={1.5} />}
          </button>
          <button type="button" onClick={() => void refresh()} disabled={busy} className="btn btn-primary">
            <RefreshCw size={16} strokeWidth={1.75} className={busy ? "animate-spin" : ""} />
            {t("comp_training.refresh")}
          </button>
        </div>
      </div>

      <dl className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
        <Metric
          label={t("comp_training.loss")}
          value={latest ? <Rolling value={Number(latest.loss)} lang={lang} /> : "—"}
          sub={latest ? `${t("comp_training.lossSub")}${lang === "fr" ? "\u00a0:" : ":"} ${latest.type}` : " "}
        />
        <Metric
          label={t("comp_training.progression")}
          value={done ? t("comp_training.done") : (localize(latest?.completion.match(/\(([^)]+)\)/)?.[1] ?? latest?.completion) ?? "—")}
          sub={latest ? `${t("comp_training.epoch")} ${latest.epoch}` : " "}
        />
        <Metric label={t("comp_training.speed")} value={localize(lastSpeed) ?? "—"} sub={t("comp_training.speedSub")} />
        <Metric
          label={t("comp_training.estimation")}
          value={done ? t("comp_training.done") : (known(latest?.eta) ?? "—")}
          sub={t("comp_training.estimationSub")}
        />
      </dl>

      <dl className="grid border-y border-line">
        <Metric
          label={t("comp_training.sample")}
          value={`La ville de paris est ${sample}`}
          sub={""}
        />
      </dl>

      <div className="mt-10 min-h-100">
        {state === "ready" ? (
          <LossChart history={history} lang={lang} />
        ) : (
          <div className="flex min-h-100 flex-col items-center justify-center gap-3 rounded-3xl bg-surface px-6 text-center" role="status">
            <span className={`spark size-6! ${state === "loading" ? "spark-live" : "text-ink-mute"}`} aria-hidden="true" />
            <p className="font-medium">{state === "loading" ? t("comp_training.stats.loading") : t("comp_training.stats.error")}</p>
            {state === "error" && <p className="max-w-sm text-ink-soft">{t("comp_training.stats.errorSub")}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: React.ReactNode; sub: string }) {
  return (
    <div className="border-line py-5 pr-4 not-first:border-l not-first:pl-5 max-lg:nth-3:border-l-0 max-lg:nth-3:pl-0 max-lg:nth-[n+3]:border-t lg:not-first:pl-8">
      <dt className="text-[15px] text-ink-mute">{label}</dt>
      <dd>
        <span className="mt-2 block text-[1.75rem] leading-tight font-medium tracking-tight tabular-nums">{value}</span>
        <span className="mt-1 block text-sm text-ink-mute">{sub}</span>
      </dd>
    </div>
  );
}

function Rolling({ value, lang }: { value: number; lang: Lang }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value * 1.6);

  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(value);
    const begin = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const k = Math.min(1, Math.max(0, (now - begin) / 900));
      setShown(start + (value - start) * (1 - (1 - k) ** 4));
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{shown.toLocaleString(lang, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</>;
}

const H = 360;
const PAD = { top: 12, right: 12, bottom: 32, left: 44 };

function LossChart({ history, lang }: { history: TrainingStatus[]; lang: Lang }) {
  const t = useTranslations(lang);
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  const empty = history.length === 0;

  // Re-run when the chart box appears: it is not rendered while `history` is empty.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    if (boxRef.current) observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, [empty]);

  const { losses, smooth, ticks, low, high } = useMemo(() => {
    const losses = history.map((entry) => Number(entry.loss) || 0);
    let mean = losses[0];
    const smooth = losses.map((loss) => (mean = mean * 0.94 + loss * 0.06));
    const min = Math.min(...losses);
    const max = Math.max(...losses);
    const step = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5].find((s) => (max - min) / s <= 5) ?? 10;
    const low = Math.floor(min / step) * step;
    const high = Math.max(Math.ceil(max / step) * step, low + step);
    const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step);
    return { losses, smooth, ticks, low, high };
  }, [history]);

  if (empty) {
    return <p className="text-sm text-ink-mute">{t("comp_training.stats.errorSub")}</p>;
  }

  const last = losses.length - 1;
  const x = (i: number) => PAD.left + (last ? i / last : 0) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - low) / (high - low)) * (H - PAD.top - PAD.bottom);
  const line = (values: number[]) => values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const number = (v: number | undefined, digits = 3) =>
    Number.isFinite(v)
      ? (v as number).toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits })
      : "—";
  const time = (i: number) => {
    const ts = history[i]?.timestamp;
    if (!Number.isFinite(ts)) return "—";
    return new Date(ts * 1000).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  };

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left;
    const ratio = (event.clientX - left - PAD.left) / (width - PAD.left - PAD.right);
    setHover(Math.min(last, Math.max(0, Math.round(ratio * last))));
  };

  const sample = Array.from({ length: Math.min(12, losses.length) }, (_, i, all = Math.min(12, losses.length)) =>
    all === 1 ? 0 : Math.round((i / (all - 1)) * last),
  );
  const minimum = Math.min(...losses);

  return (
    <figure>
      <figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 className="t-heading">{t("comp_training.stats.title")}</h2>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
          <li className="flex items-center gap-2">
            <span className="h-0.5 w-4 rounded-full bg-accent" aria-hidden="true" />
            {t("comp_training.stats.smooth")}
          </li>
          <li className="flex items-center gap-2">
            <span className="h-0.5 w-4 rounded-full bg-ink-mute opacity-50" aria-hidden="true" />
            {losses.length} {t("comp_training.stats.allPoints")}
          </li>
        </ul>
      </figcaption>

      <div ref={boxRef} className="relative" style={{ height: H }}>
        {width > 0 && (
          <svg
            width={width}
            height={H}
            role="img"
            aria-label={t("comp_training.stats.chartLabel", { start: number(losses[0]), end: number(losses[last]) })}
            className="block touch-pan-y"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
                <text x={PAD.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-ink-mute text-xs tabular-nums">
                  {number(tick, 1)}
                </text>
              </g>
            ))}
            <text x={PAD.left} y={H - 8} className="fill-ink-mute text-xs tabular-nums">{time(0)}</text>
            <text x={width - PAD.right} y={H - 8} textAnchor="end" className="fill-ink-mute text-xs tabular-nums">{time(last)}</text>

            <path d={line(losses)} fill="none" stroke="var(--ink-mute)" strokeWidth={1} opacity={0.38} className="chart-raw" />
            <path d={line(smooth)} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="chart-line" />

            {hover === null ? (
              <circle cx={x(last)} cy={y(smooth[last])} r={5} fill="var(--accent)" stroke="var(--page)" strokeWidth={2} className="chart-raw" />
            ) : (
              <>
                <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--line-strong)" />
                <circle cx={x(hover)} cy={y(losses[hover])} r={4} fill="var(--ink-mute)" stroke="var(--page)" strokeWidth={2} />
                <circle cx={x(hover)} cy={y(smooth[hover])} r={5} fill="var(--accent)" stroke="var(--page)" strokeWidth={2} />
              </>
            )}
          </svg>
        )}
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-3 rounded-xl border border-line bg-page px-3.5 py-2.5 text-sm whitespace-nowrap shadow-(--shadow-float)"
            style={x(hover) > width / 2 ? { right: width - x(hover) + 14 } : { left: x(hover) + 14 }}
          >
            <p className="text-ink-mute tabular-nums">{time(hover)}</p>
            <p className="mt-1 tabular-nums"><strong className="font-medium">{number(losses[hover])}</strong> <span className="text-ink-mute">{t("comp_training.loss")}</span></p>
            <p className="tabular-nums"><strong className="font-medium">{number(smooth[hover])}</strong> <span className="text-ink-mute">{t("comp_training.stats.smooth")}</span></p>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-8 gap-y-3 text-[15px]">
        <p className="flex flex-wrap gap-x-6 gap-y-1 text-ink-mute tabular-nums">
          <span>{t("comp_training.stats.start")} <span className="text-ink">{number(losses[0])}</span></span>
          <span>{t("comp_training.stats.min")} <span className="text-ink">{number(minimum)}</span></span>
          <span>{t("comp_training.stats.actual")} <span className="text-ink">{number(losses[last])}</span></span>
        </p>
        <details className="max-sm:w-full">
          <summary className="w-fit text-ink-soft transition-colors hover:text-ink sm:ml-auto">{t("comp_training.stats.table")}</summary>
          <table className="mt-3 w-full text-left tabular-nums sm:w-96">
            <thead className="text-sm text-ink-mute">
              <tr className="border-b border-line">
                <th className="py-2 font-normal">{t("comp_training.stats.reading")}</th>
                <th className="py-2 font-normal">{t("comp_training.epoch")}</th>
                <th className="py-2 text-right font-normal">{t("comp_training.loss")}</th>
                <th className="py-2 text-right font-normal">{t("comp_training.stats.smooth")}</th>
              </tr>
            </thead>
            <tbody>
              {sample.map((i) => (
                <tr key={i} className="border-b border-line">
                  <td className="py-2">{i + 1}</td>
                  <td className="py-2">{history[i].epoch}</td>
                  <td className="py-2 text-right">{number(losses[i])}</td>
                  <td className="py-2 text-right">{number(smooth[i])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>

      <style>{`
        .chart-line { stroke-dasharray: 1; animation: chart-draw 1800ms var(--ease) both; }
        .chart-raw { animation: chart-fade 900ms var(--ease) 500ms both; }
        @keyframes chart-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        @keyframes chart-fade { from { opacity: 0; } }
      `}</style>
    </figure>
  );
}
