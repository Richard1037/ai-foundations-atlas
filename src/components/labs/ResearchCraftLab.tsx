import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function tCrit95(df: number): number {
  // Exact two-sided alpha=0.05 Student-t critical values for small df
  const table: Record<number, number> = {
    2: 4.303,
    3: 3.182,
    4: 2.776,
    5: 2.571,
    6: 2.447,
    7: 2.365,
    8: 2.306,
    9: 2.262,
    10: 2.228,
    11: 2.201,
    12: 2.179,
    13: 2.16,
    14: 2.145,
    15: 2.131,
    16: 2.12,
    17: 2.11,
    18: 2.101,
    19: 2.093,
  };
  return table[df] ?? 1.96;
}

function makeNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

interface DrawResult {
  diffs: number[];
  mean: number;
  se: number;
  ciLow: number;
  ciHigh: number;
  bestSeed: number;
  significant: boolean;
  chosenCandidate: number;
}

function runSingleExperiment(
  delta: number,
  sigma: number,
  nSeeds: number,
  cherryPick: boolean,
  kCandidates: number,
  seed: number
): DrawResult {
  const rng = mulberry32(seed * 9973 + 41);
  const k = cherryPick ? Math.max(2, kCandidates) : 1;

  let bestDiffs: number[] = [];
  let bestMean = -Infinity;
  let chosen = 0;

  for (let c = 0; c < k; c++) {
    const arr = Array.from({ length: nSeeds }, () => delta + sigma * makeNormal(rng));
    const m = arr.reduce((s, x) => s + x, 0) / nSeeds;
    if (c === 0 || m > bestMean) {
      bestMean = m;
      bestDiffs = arr;
      chosen = c + 1;
    }
  }

  const variance =
    bestDiffs.reduce((s, x) => s + (x - bestMean) * (x - bestMean), 0) / Math.max(1, nSeeds - 1);
  const se = Math.sqrt(variance / nSeeds);
  const t = tCrit95(nSeeds - 1);
  const ciLow = bestMean - t * se;
  const ciHigh = bestMean + t * se;

  return {
    diffs: bestDiffs,
    mean: bestMean,
    se,
    ciLow,
    ciHigh,
    bestSeed: Math.max(...bestDiffs),
    significant: ciLow > 0 || ciHigh < 0,
    chosenCandidate: chosen,
  };
}

function estimateNullFpRate(nSeeds: number, cherryPick: boolean, kCandidates: number): number {
  const rng = mulberry32(202501);
  const trials = 400;
  const k = cherryPick ? Math.max(2, kCandidates) : 1;
  const tc = tCrit95(nSeeds - 1);
  let fp = 0;

  for (let t = 0; t < trials; t++) {
    let bestArr: number[] = [];
    let bestMean = -Infinity;
    for (let c = 0; c < k; c++) {
      const arr = Array.from({ length: nSeeds }, () => makeNormal(rng));
      const m = arr.reduce((s, x) => s + x, 0) / nSeeds;
      if (c === 0 || m > bestMean) {
        bestMean = m;
        bestArr = arr;
      }
    }
    const v =
      bestArr.reduce((s, x) => s + (x - bestMean) * (x - bestMean), 0) / Math.max(1, nSeeds - 1);
    const se = Math.sqrt(Math.max(1e-12, v) / nSeeds);
    if (bestMean - tc * se > 0) fp++;
  }
  return fp / trials;
}

function approxPower(delta: number, sigma: number, nSeeds: number): number {
  if (Math.abs(delta) < 1e-6) return 0.05;
  const rng = mulberry32(1337 + nSeeds * 17);
  const trials = 260;
  const tc = tCrit95(nSeeds - 1);
  let hits = 0;
  for (let t = 0; t < trials; t++) {
    const arr = Array.from({ length: nSeeds }, () => delta + sigma * makeNormal(rng));
    const m = arr.reduce((s, x) => s + x, 0) / nSeeds;
    const v = arr.reduce((s, x) => s + (x - m) * (x - m), 0) / Math.max(1, nSeeds - 1);
    const se = Math.sqrt(Math.max(1e-12, v) / nSeeds);
    if (Math.abs(m) > tc * se) hits++;
  }
  return hits / trials;
}

export const ResearchCraftLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const dotsRef = useRef<HTMLCanvasElement>(null);
  const powerRef = useRef<HTMLCanvasElement>(null);

  const [delta, setDelta] = useState(0.4);
  const [sigma, setSigma] = useState(1.0);
  const [nSeeds, setNSeeds] = useState(5);
  const [cherryPick, setCherryPick] = useState(false);
  const [drawSeed, setDrawSeed] = useState(1);
  const kCandidates = 5;

  const drawData = useMemo(
    () => runSingleExperiment(delta, sigma, nSeeds, cherryPick, kCandidates, drawSeed),
    [delta, sigma, nSeeds, cherryPick, drawSeed]
  );

  const nullFpHonest = useMemo(() => estimateNullFpRate(nSeeds, false, 1), [nSeeds]);
  const nullFpPicked = useMemo(
    () => estimateNullFpRate(nSeeds, true, kCandidates),
    [nSeeds]
  );

  const powerCurve = useMemo(() => {
    const ns = [3, 4, 5, 6, 8, 10, 12, 16, 20];
    return ns.map((n) => ({ n, power: approxPower(delta, sigma, n) }));
  }, [delta, sigma]);

  const draw = useCallback(() => {
    // 1. Left Canvas: Paired seed differences + Mean ± 95% CI
    const dCanvas = dotsRef.current;
    if (dCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = dCanvas.getBoundingClientRect();
      dCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      dCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = dCanvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 26, r: 22, t: 28, b: 36 };
        const span = Math.max(
          2.2,
          Math.abs(delta) + sigma * 2.8,
          Math.abs(drawData.ciHigh) + 0.6,
          Math.abs(drawData.ciLow) + 0.6,
          ...drawData.diffs.map((x) => Math.abs(x) + 0.4)
        );
        const xMin = -span;
        const xMax = span;
        const toX = (v: number) => pad.l + ((v - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);

        // Zero effect line
        ctx.strokeStyle = colors.borderStrong;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(toX(0), pad.t);
        ctx.lineTo(toX(0), H - pad.b);
        ctx.stroke();

        // True delta dashed line
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = colors.plot3;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(toX(delta), pad.t);
        ctx.lineTo(toX(delta), H - pad.b);
        ctx.stroke();
        ctx.restore();

        const dotY = pad.t + (H - pad.t - pad.b) * 0.36;
        const barY = pad.t + (H - pad.t - pad.b) * 0.72;

        // Seed dots
        drawData.diffs.forEach((d, idx) => {
          const isBest = d === drawData.bestSeed;
          const jitter = ((idx % 3) - 1) * 9;
          ctx.fillStyle = isBest ? colors.plot2 : colors.plot1;
          ctx.beginPath();
          ctx.arc(toX(d), dotY + jitter, isBest ? 5.2 : 4.2, 0, Math.PI * 2);
          ctx.fill();
        });

        // Labels for dots row
        ctx.font = '11px Inter, sans-serif';
        ctx.fillStyle = colors.muted;
        ctx.textAlign = 'left';
        ctx.fillText(
          cherryPick
            ? tr(
                locale,
                `Paired seeds (winner #${drawData.chosenCandidate} of ${kCandidates})`,
                `配对种子（第 #${drawData.chosenCandidate}/${kCandidates} 组最优）`
              )
            : tr(
                locale,
                'Paired seed differences (cand - base)',
                '配对种子差值（候选 - 基线）'
              ),
          pad.l,
          dotY - 22
        );

        // 95% CI Error bar
        const ciColor = drawData.significant ? colors.plot3 : colors.plot4;
        ctx.strokeStyle = ciColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(toX(drawData.ciLow), barY);
        ctx.lineTo(toX(drawData.ciHigh), barY);
        ctx.moveTo(toX(drawData.ciLow), barY - 8);
        ctx.lineTo(toX(drawData.ciLow), barY + 8);
        ctx.moveTo(toX(drawData.ciHigh), barY - 8);
        ctx.lineTo(toX(drawData.ciHigh), barY + 8);
        ctx.stroke();

        ctx.fillStyle = ciColor;
        ctx.beginPath();
        ctx.arc(toX(drawData.mean), barY, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = colors.fg;
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(tr(locale, 'Mean ± 95% CI', '均值 ± 95% CI'), pad.l, barY - 16);

        // Top annotations
        ctx.font = '10.5px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = colors.muted;
        ctx.fillText('0', toX(0), H - 18);
        ctx.fillStyle = colors.plot3;
        ctx.fillText(
          tr(locale, `true Δ=${delta.toFixed(1)}`, `真实 Δ=${delta.toFixed(1)}`),
          Math.min(W - 44, Math.max(pad.l + 44, toX(delta))),
          16
        );
        ctx.fillStyle = colors.plot2;
        ctx.textAlign = 'right';
        ctx.fillText(
          tr(
            locale,
            `best=${drawData.bestSeed >= 0 ? '+' : ''}${drawData.bestSeed.toFixed(2)}`,
            `最优=${drawData.bestSeed >= 0 ? '+' : ''}${drawData.bestSeed.toFixed(2)}`
          ),
          W - pad.r,
          H - 18
        );
      }
    }

    // 2. Right Canvas: Statistical Power Curve vs. n_seeds
    const pCanvas = powerRef.current;
    if (pCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = pCanvas.getBoundingClientRect();
      pCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      pCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = pCanvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 42, r: 16, t: 24, b: 32 };
        const toX = (n: number) => pad.l + ((n - 3) / 17) * (W - pad.l - pad.r);
        const toY = (p: number) => pad.t + (1 - p) * (H - pad.t - pad.b);

        // Grid + 80% target line
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '10px JetBrains Mono, monospace';
        for (const yt of [0, 0.25, 0.5, 0.75, 1.0]) {
          const py = toY(yt);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(W - pad.r, py);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.textAlign = 'right';
          ctx.fillText(`${Math.round(yt * 100)}%`, pad.l - 6, py + 3);
        }

        // 80% conventional power line
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = colors.plot3;
        ctx.beginPath();
        ctx.moveTo(pad.l, toY(0.8));
        ctx.lineTo(W - pad.r, toY(0.8));
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = colors.plot3;
        ctx.textAlign = 'left';
        ctx.font = '10px Inter, sans-serif';
        ctx.fillText(tr(locale, '80% target power', '80% 目标检验效能'), pad.l + 6, toY(0.8) - 5);

        // Power curve
        ctx.strokeStyle = colors.plot1;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        powerCurve.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(toX(pt.n), toY(pt.power));
          else ctx.lineTo(toX(pt.n), toY(pt.power));
        });
        ctx.stroke();

        // Current n marker
        const curPow = approxPower(delta, sigma, nSeeds);
        ctx.fillStyle = colors.accent;
        ctx.beginPath();
        ctx.arc(toX(nSeeds), toY(curPow), 5, 0, Math.PI * 2);
        ctx.fill();

        // Null FP annotation bar
        const activeFp = cherryPick ? nullFpPicked : nullFpHonest;
        ctx.fillStyle = cherryPick ? colors.plot2 : colors.muted;
        ctx.font = '600 10.5px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
          tr(
            locale,
            `Null FP: ${(activeFp * 100).toFixed(1)}%`,
            `零假设假阳性：${(activeFp * 100).toFixed(1)}%`
          ),
          W - pad.r - 2,
          15
        );

        // X ticks
        ctx.fillStyle = colors.muted;
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        for (const nt of [3, 5, 8, 12, 16, 20]) {
          ctx.fillText(String(nt), toX(nt), H - 14);
        }
        ctx.font = '10.5px Inter, sans-serif';
        ctx.fillText(
          tr(locale, 'Number of independent seeds (n)', '独立随机种子数量 (n)'),
          pad.l + (W - pad.l - pad.r) / 2,
          H - 3
        );
      }
    }
  }, [colors, locale, delta, sigma, nSeeds, cherryPick, drawData, powerCurve, nullFpHonest, nullFpPicked]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const activeFp = cherryPick ? nullFpPicked : nullFpHonest;

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (typeof values.delta === 'number') setDelta(Math.max(0, Math.min(2, values.delta)));
    if (typeof values.sigma === 'number') setSigma(Math.max(0.2, Math.min(2.5, values.sigma)));
    if (typeof values.nSeeds === 'number') setNSeeds(Math.max(3, Math.min(20, Math.round(values.nSeeds))));
    if (typeof values.cherryPick === 'boolean') setCherryPick(values.cherryPick);
    if (typeof values.seed === 'number') setDrawSeed(values.seed);
  }, []);

  const configSnapshot = useMemo(
    () => ({
      delta: Number(delta.toFixed(1)),
      sigma: Number(sigma.toFixed(1)),
      nSeeds,
      cherryPick,
      seed: drawSeed,
    }),
    [delta, sigma, nSeeds, cherryPick, drawSeed]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'mean', label: tr(locale, 'Sample mean', '样本均值'), value: Number(drawData.mean.toFixed(3)) },
      { key: 'ci_low', label: tr(locale, '95% CI low', '95% CI 下界'), value: Number(drawData.ciLow.toFixed(3)) },
      { key: 'ci_high', label: tr(locale, '95% CI high', '95% CI 上界'), value: Number(drawData.ciHigh.toFixed(3)) },
      { key: 'null_fp', label: tr(locale, 'Null FP rate', '零假设假阳性率'), value: `${(activeFp * 100).toFixed(1)}%` },
    ],
    [locale, drawData.mean, drawData.ciLow, drawData.ciHigh, activeFp]
  );

  const tableRows = useMemo(
    () =>
      powerCurve.map((pt) => [
        pt.n,
        `${(pt.power * 100).toFixed(1)}%`,
        `${(estimateNullFpRate(pt.n, false, 1) * 100).toFixed(1)}%`,
        `${(estimateNullFpRate(pt.n, true, kCandidates) * 100).toFixed(1)}%`,
      ]),
    [powerCurve, kCandidates]
  );

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {tr(
              locale,
              'Interactive Lab: Multi-Seed Ablations & Statistical Power',
              '交互实验：多种子消融与统计检验效能'
            )}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                Paired draws <InlineMath tex="d_i \sim \mathcal{N}(\Delta, \sigma^2)" /> across <InlineMath tex="n" /> seeds. Toggle cherry-picking (best-of-<InlineMath tex="5" />) to watch the null false-positive rate surge.
              </>,
              <>
                在 <InlineMath tex="n" /> 个种子上进行配对采样 <InlineMath tex="d_i \sim \mathcal{N}(\Delta, \sigma^2)" />。开启“挑选最优”（<InlineMath tex="5" /> 选 1）即可观察零假设假阳性率如何飙升。
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setCherryPick((c) => !c)}
            className={`ui-transition px-2.5 py-1.5 rounded-md text-[13px] font-medium cursor-pointer border ${
              cherryPick
                ? 'bg-[var(--plot-2)] text-white border-[var(--plot-2)]'
                : 'bg-[var(--bg)] text-[var(--fg)] border-[var(--border)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            {cherryPick
              ? tr(
                  locale,
                  `Cherry-pick: ON (best of ${kCandidates})`,
                  `挑选最优：开（${kCandidates} 选 1）`
                )
              : tr(locale, 'Cherry-pick: OFF', '挑选最优：关')}
          </button>
          <button
            type="button"
            onClick={() => setDrawSeed((s) => s + 1)}
            className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {tr(locale, 'New Draw', '重新采样')}
          </button>
          <button
            type="button"
            onClick={() => {
              setDelta(0.4);
              setSigma(1.0);
              setNSeeds(5);
              setCherryPick(false);
              setDrawSeed(1);
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title={tr(locale, 'Reset lab', '重置实验')}
            aria-label={tr(locale, 'Reset lab', '重置实验')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'True effect', '真实效应')} (<InlineMath tex="\Delta" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">+{delta.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="0"
            max="2.0"
            step="0.1"
            value={delta}
            onChange={(e) => setDelta(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Seed noise', '种子噪声')} (<InlineMath tex="\sigma" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{sigma.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="0.2"
            max="2.5"
            step="0.1"
            value={sigma}
            onChange={(e) => setSigma(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Seeds', '种子数')} (<InlineMath tex="n" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{nSeeds}</span>
          </div>
          <input
            type="range"
            min="3"
            max="20"
            step="1"
            value={nSeeds}
            onChange={(e) => setNSeeds(parseInt(e.target.value, 10))}
            className="w-full"
          />
        </label>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'Paired Seed Dots & 95% CI', '配对种子散点与 95% CI')}
            </span>
            <span className="text-[var(--muted)]">
              {tr(locale, 'Red dot = single best seed', '红点 = 单个最优种子')}
            </span>
          </div>
          <canvas
            ref={dotsRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'Detection Power vs. Seeds', '检验效能与种子数')}
            </span>
            <span className="text-[var(--muted)]">
              <InlineMath tex={`\\text{SNR} = \\Delta/\\sigma = ${(delta / sigma).toFixed(2)}`} />
            </span>
          </div>
          <canvas
            ref={powerRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[var(--muted)]">
          <span>
            {tr(locale, 'Mean:', '均值：')} <strong className="text-[var(--fg)]">{drawData.mean >= 0 ? `+${drawData.mean.toFixed(2)}` : drawData.mean.toFixed(2)}</strong>
          </span>
          <span>
            95% CI: <strong className="text-[var(--fg)]">[{drawData.ciLow.toFixed(2)}, {drawData.ciHigh.toFixed(2)}]</strong>
          </span>
          <span>
            {tr(locale, 'Null FP', '零假设假阳性')} (<InlineMath tex="\Delta = 0" />){tr(locale, ':', '：')}{' '}
            <strong className={cherryPick ? 'text-[var(--plot-2)]' : 'text-[var(--plot-3)]'}>
              {(activeFp * 100).toFixed(1)}%
            </strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)] font-medium">
            {cherryPick
              ? tr(locale, 'Selection bias inflates apparent gains', '选择偏差会虚增表面收益')
              : drawData.significant
                ? tr(locale, '95% CI excludes 0 (statistically distinct)', '95% CI 不包含 0（统计显著）')
                : tr(locale, '95% CI spans 0 (indistinguishable from noise)', '95% CI 跨越 0（难以与噪声区分）')}
          </span>
          <ProvenanceNote kind="computed" note={tr(locale, `Seed ${drawSeed}`, `种子 ${drawSeed}`)} />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-4-4"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        seed={drawSeed}
        onSeedChange={setDrawSeed}
        tableCaption={tr(
          locale,
          `Detection power & null FP rate vs. seed count (Delta=${delta.toFixed(1)}, sigma=${sigma.toFixed(1)})`,
          `检测效能与零假设假阳性率随种子数变化（Delta=${delta.toFixed(1)}，sigma=${sigma.toFixed(1)}）`
        )}
        tableColumns={tr(
          locale,
          ['Seeds (n)', 'Power (SNR)', 'Honest null FP', `Best-of-${kCandidates} null FP`],
          ['种子数 (n)', '效能 (SNR)', '诚实零假设假阳性', `${kCandidates} 选 1 零假设假阳性`]
        )}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
