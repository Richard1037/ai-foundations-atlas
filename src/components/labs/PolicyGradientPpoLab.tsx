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

interface BatchSample {
  rawGrads: number[];
  baseGrads: number[];
  rawMean: number;
  baseMean: number;
  rawStd: number;
  baseStd: number;
}

// 2-action Bernoulli policy pi(a=1) = 0.5, grad_theta log pi(a=1) = +0.5, grad_theta log pi(a=0) = -0.5
// Rewards: r(a=1) = offset + 1.0 + noise, r(a=0) = offset - 1.0 + noise
// True baseline V(s) = offset; exact gradient E[grad] = 0.5*(+1) + 0.5*(-1)? No:
// With a=1 score +0.5 and a=0 score -0.5, E[g] = 0.5*(+0.5)*(+1) + 0.5*(-0.5)*(-1) = +0.5
function sampleReinforceBatches(rewardOffset: number, seed: number): BatchSample {
  const rng = mulberry32(seed * 7919 + 13);
  const gauss = () => {
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  const rawGrads: number[] = [];
  const baseGrads: number[] = [];
  const nSamples = 60;
  for (let i = 0; i < nSamples; i++) {
    const a1 = rng() < 0.5;
    const score = a1 ? 0.5 : -0.5;
    const rew = rewardOffset + (a1 ? 1.0 : -1.0) + 0.4 * gauss();
    rawGrads.push(score * rew);
    baseGrads.push(score * (rew - rewardOffset));
  }

  const stats = (arr: number[]) => {
    const m = arr.reduce((s, x) => s + x, 0) / arr.length;
    const v = arr.reduce((s, x) => s + (x - m) * (x - m), 0) / (arr.length - 1);
    return { m, std: Math.sqrt(v) };
  };

  const rs = stats(rawGrads);
  const bs = stats(baseGrads);
  return {
    rawGrads,
    baseGrads,
    rawMean: rs.m,
    baseMean: bs.m,
    rawStd: rs.std,
    baseStd: bs.std,
  };
}

export const PolicyGradientPpoLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const ppoRef = useRef<HTMLCanvasElement>(null);
  const varRef = useRef<HTMLCanvasElement>(null);

  const [eps, setEps] = useState(0.2);
  const [advantage, setAdvantage] = useState(1.2);
  const [probeRatio, setProbeRatio] = useState(1.3);
  const [rewardOffset, setRewardOffset] = useState(10);
  const [seed, setSeed] = useState(1);

  const mc = useMemo(() => sampleReinforceBatches(rewardOffset, seed), [rewardOffset, seed]);

  const probeVals = useMemo(() => {
    const unclipped = probeRatio * advantage;
    const clippedRatio = Math.max(1 - eps, Math.min(1 + eps, probeRatio));
    const clipped = Math.min(unclipped, clippedRatio * advantage);
    const isClipped =
      (advantage > 0 && probeRatio > 1 + eps) || (advantage < 0 && probeRatio < 1 - eps);
    return { unclipped, clipped, isClipped };
  }, [probeRatio, advantage, eps]);

  const draw = useCallback(() => {
    // 1. Left Canvas: PPO Clipped Surrogate L^{CLIP}(r)
    const pCanvas = ppoRef.current;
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

        const pad = { l: 42, r: 16, t: 24, b: 30 };
        const rMin = 0.2;
        const rMax = 1.8;
        const yAbs = Math.max(1.2, Math.abs(advantage) * 1.9);
        const yMin = -yAbs;
        const yMax = yAbs;

        const toX = (r: number) => pad.l + ((r - rMin) / (rMax - rMin)) * (W - pad.l - pad.r);
        const toY = (y: number) => pad.t + (1 - (y - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);

        // Trust region band [1 - eps, 1 + eps]
        ctx.fillStyle = colors.theme === 'dark' ? 'rgba(88, 166, 255, 0.11)' : 'rgba(9, 105, 218, 0.08)';
        ctx.fillRect(toX(1 - eps), pad.t, toX(1 + eps) - toX(1 - eps), H - pad.t - pad.b);

        // Axes & zero lines
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.l, toY(0));
        ctx.lineTo(W - pad.r, toY(0));
        ctx.moveTo(toX(1.0), pad.t);
        ctx.lineTo(toX(1.0), H - pad.b);
        ctx.stroke();

        // Clip bounds dashed lines
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = colors.borderStrong;
        ctx.beginPath();
        ctx.moveTo(toX(1 - eps), pad.t);
        ctx.lineTo(toX(1 - eps), H - pad.b);
        ctx.moveTo(toX(1 + eps), pad.t);
        ctx.lineTo(toX(1 + eps), H - pad.b);
        ctx.stroke();
        ctx.restore();

        // Unclipped line r * A
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = colors.muted;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(toX(rMin), toY(rMin * advantage));
        ctx.lineTo(toX(rMax), toY(rMax * advantage));
        ctx.stroke();
        ctx.restore();

        // PPO Clipped Objective curve
        ctx.strokeStyle = colors.plot1;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const r = rMin + ((rMax - rMin) * i) / 160;
          const cr = Math.max(1 - eps, Math.min(1 + eps, r));
          const val = Math.min(r * advantage, cr * advantage);
          const px = toX(r);
          const py = toY(val);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Current probe dot
        const probeX = toX(probeRatio);
        const probeY = toY(probeVals.clipped);
        ctx.strokeStyle = probeVals.isClipped ? colors.plot2 : colors.plot3;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(probeX, toY(0));
        ctx.lineTo(probeX, probeY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = probeVals.isClipped ? colors.plot2 : colors.plot3;
        ctx.beginPath();
        ctx.arc(probeX, probeY, 5, 0, Math.PI * 2);
        ctx.fill();

        // Tick labels
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillStyle = colors.muted;
        ctx.textAlign = 'center';
        ctx.fillText((1 - eps).toFixed(2), toX(1 - eps), H - 12);
        ctx.fillText('1.00', toX(1.0), H - 12);
        ctx.fillText((1 + eps).toFixed(2), toX(1 + eps), H - 12);
        ctx.textAlign = 'right';
        ctx.fillText(`+${yAbs.toFixed(1)}`, pad.l - 6, pad.t + 6);
        ctx.fillText('0', pad.l - 6, toY(0) + 4);
        ctx.fillText(`-${yAbs.toFixed(1)}`, pad.l - 6, H - pad.b + 2);

        // Legend
        ctx.textAlign = 'left';
        ctx.font = '11px Inter, sans-serif';
        const clipLeg = tr(locale, '— Clipped L(r)', '— 裁剪目标 L(r)');
        const unclLeg = tr(locale, '-- Unclipped rA', '-- 未裁剪 rA');
        ctx.fillStyle = colors.plot1;
        ctx.fillText(clipLeg, pad.l + 4, 15);
        ctx.fillStyle = colors.muted;
        const unclX = pad.l + 4 + (locale === 'zh' ? ctx.measureText(clipLeg).width + 14 : 92);
        ctx.fillText(unclLeg, unclX, 15);
      }
    }

    // 2. Right Canvas: REINFORCE Variance With vs. Without Baseline V(s)
    const vCanvas = varRef.current;
    if (vCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = vCanvas.getBoundingClientRect();
      vCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      vCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = vCanvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;

        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 42, r: 16, t: 26, b: 32 };
        const maxAbs = Math.max(2.5, rewardOffset * 0.58 + 1.6);
        const toX = (g: number) => pad.l + ((g + maxAbs) / (2 * maxAbs)) * (W - pad.l - pad.r);

        // True gradient vertical line (E[g] = +0.5)
        const trueGrad = 0.5;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = colors.plot1;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(toX(trueGrad), pad.t);
        ctx.lineTo(toX(trueGrad), H - pad.b);
        ctx.stroke();
        ctx.restore();

        // Zero axis
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(toX(0), pad.t);
        ctx.lineTo(toX(0), H - pad.b);
        ctx.moveTo(pad.l, H - pad.b);
        ctx.lineTo(W - pad.r, H - pad.b);
        ctx.stroke();

        const rowRawY = pad.t + (H - pad.t - pad.b) * 0.3;
        const rowBaseY = pad.t + (H - pad.t - pad.b) * 0.74;

        const rngDot = mulberry32(seed * 313 + 7);
        const drawStrip = (
          vals: number[],
          yCenter: number,
          mean: number,
          std: number,
          color: string,
          label: string
        ) => {
          // Track label
          ctx.textAlign = 'left';
          ctx.font = '600 11px Inter, sans-serif';
          ctx.fillStyle = color;
          ctx.fillText(label, pad.l + 4, yCenter - 26);

          // Sample dots with slight deterministic vertical jitter
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = color;
          for (const g of vals) {
            const j = (rngDot() - 0.5) * 26;
            const px = Math.max(pad.l, Math.min(W - pad.r, toX(g)));
            ctx.beginPath();
            ctx.arc(px, yCenter + j, 2.7, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1.0;

          // Mean +- 1 SD whisker bar
          const lo = Math.max(pad.l, toX(mean - std));
          const hi = Math.min(W - pad.r, toX(mean + std));
          ctx.strokeStyle = colors.fg;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(lo, yCenter);
          ctx.lineTo(hi, yCenter);
          ctx.moveTo(lo, yCenter - 6);
          ctx.lineTo(lo, yCenter + 6);
          ctx.moveTo(hi, yCenter - 6);
          ctx.lineTo(hi, yCenter + 6);
          ctx.stroke();

          ctx.fillStyle = colors.fg;
          ctx.beginPath();
          ctx.arc(toX(mean), yCenter, 4.2, 0, Math.PI * 2);
          ctx.fill();
        };

        drawStrip(
          mc.rawGrads,
          rowRawY,
          mc.rawMean,
          mc.rawStd,
          colors.plot2,
          tr(locale, 'No baseline: g = R · grad log pi', '无基线：g = R · ∇log π')
        );
        drawStrip(
          mc.baseGrads,
          rowBaseY,
          mc.baseMean,
          mc.baseStd,
          colors.plot3,
          tr(locale, 'With V(s): g = (R - b) · grad log pi', '含 V(s) 基线：g = (R - b) · ∇log π')
        );

        // X axis labels
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillStyle = colors.muted;
        ctx.textAlign = 'center';
        ctx.fillText(`-${maxAbs.toFixed(1)}`, pad.l + 10, H - 12);
        ctx.fillText('0.0', toX(0), H - 12);
        ctx.fillText(`+${maxAbs.toFixed(1)}`, W - pad.r - 12, H - 12);

        ctx.fillStyle = colors.plot1;
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          tr(locale, 'True E[g]=+0.5', '真实 E[g]=+0.5'),
          Math.min(W - 48, Math.max(pad.l + 42, toX(trueGrad))),
          15
        );
      }
    }
  }, [colors, locale, eps, advantage, probeRatio, probeVals, rewardOffset, mc, seed]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const varReduction = mc.rawStd > 0 ? Math.pow(mc.rawStd / Math.max(1e-6, mc.baseStd), 2) : 1;

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (typeof values.eps === 'number') setEps(Math.max(0.05, Math.min(0.4, values.eps)));
    if (typeof values.advantage === 'number') setAdvantage(Math.max(-2, Math.min(2, values.advantage)));
    if (typeof values.probeRatio === 'number') setProbeRatio(Math.max(0.4, Math.min(1.6, values.probeRatio)));
    if (typeof values.rewardOffset === 'number') setRewardOffset(Math.max(0, Math.min(20, Math.round(values.rewardOffset))));
    if (typeof values.seed === 'number') setSeed(values.seed);
  }, []);

  const configSnapshot = useMemo(
    () => ({
      eps: Number(eps.toFixed(2)),
      advantage: Number(advantage.toFixed(1)),
      probeRatio: Number(probeRatio.toFixed(2)),
      rewardOffset,
      seed,
    }),
    [eps, advantage, probeRatio, rewardOffset, seed]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'l_clip', label: 'L_CLIP(r)', value: Number(probeVals.clipped.toFixed(3)) },
      { key: 'raw_std', label: tr(locale, 'Raw grad std', '无基线梯度标准差'), value: Number(mc.rawStd.toFixed(3)) },
      { key: 'base_std', label: tr(locale, 'Baseline grad std', '基线梯度标准差'), value: Number(mc.baseStd.toFixed(3)) },
      { key: 'var_ratio', label: tr(locale, 'Var reduction', '方差降幅'), value: `${varReduction.toFixed(1)}×` },
    ],
    [locale, probeVals.clipped, mc.rawStd, mc.baseStd, varReduction]
  );

  const tableRows = useMemo(() => {
    const ratios = [0.6, 0.8, 1.0, 1.2, 1.4, 1.6];
    return ratios.map((r) => {
      const cr = Math.max(1 - eps, Math.min(1 + eps, r));
      const uncl = r * advantage;
      const clip = Math.min(uncl, cr * advantage);
      return [
        r.toFixed(2),
        uncl,
        clip,
        clip !== uncl ? tr(locale, 'clipped', '已裁剪') : tr(locale, 'active', '未裁剪'),
      ];
    });
  }, [eps, advantage, locale]);

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {tr(
              locale,
              'Interactive Lab: PPO Clipped Surrogate & Baseline Variance',
              '交互实验：PPO 裁剪代理目标与基线方差'
            )}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                Left: <InlineMath tex="L^{\text{CLIP}}(r) = \min\!\bigl(r\hat{A},\,\text{clip}(r, 1-\varepsilon, 1+\varepsilon)\hat{A}\bigr)" />. Right: <InlineMath tex="60" /> Monte-Carlo REINFORCE draws with reward shift <InlineMath tex="R_0" />.
              </>,
              <>
                左图：<InlineMath tex="L^{\text{CLIP}}(r) = \min\!\bigl(r\hat{A},\,\text{clip}(r, 1-\varepsilon, 1+\varepsilon)\hat{A}\bigr)" />；右图：奖励偏移为 <InlineMath tex="R_0" /> 时的 <InlineMath tex="60" /> 次蒙特卡洛 REINFORCE 采样。
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {tr(locale, 'Resample', '重新采样')}
          </button>
          <button
            type="button"
            onClick={() => {
              setEps(0.2);
              setAdvantage(1.2);
              setProbeRatio(1.3);
              setRewardOffset(10);
              setSeed(1);
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title={tr(locale, 'Reset lab', '重置实验')}
            aria-label={tr(locale, 'Reset lab', '重置实验')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Clip radius', '裁剪半径')} (<InlineMath tex="\varepsilon" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{eps.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.05"
            max="0.40"
            step="0.05"
            value={eps}
            onChange={(e) => setEps(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Advantage', '优势值')} (<InlineMath tex="\hat{A}" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">
              {advantage >= 0 ? `+${advantage.toFixed(1)}` : advantage.toFixed(1)}
            </span>
          </div>
          <input
            type="range"
            min="-2.0"
            max="2.0"
            step="0.2"
            value={advantage}
            onChange={(e) => setAdvantage(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Probe ratio', '探测比率')} (<InlineMath tex="r_t" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{probeRatio.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.40"
            max="1.60"
            step="0.05"
            value={probeRatio}
            onChange={(e) => setProbeRatio(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Reward offset', '奖励偏移')} (<InlineMath tex="R_0" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{rewardOffset}</span>
          </div>
          <input
            type="range"
            min="0"
            max="20"
            step="1"
            value={rewardOffset}
            onChange={(e) => setRewardOffset(parseInt(e.target.value, 10))}
            className="w-full"
          />
        </label>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'PPO Clipped Surrogate', 'PPO 裁剪代理目标')}
            </span>
            <span className="text-[var(--muted)]">
              <InlineMath tex={`r \\in [${(1 - eps).toFixed(2)},\\, ${(1 + eps).toFixed(2)}]`} />
            </span>
          </div>
          <canvas
            ref={ppoRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'REINFORCE Gradient Spread', 'REINFORCE 梯度离散度')}
            </span>
            <span className="text-[var(--muted)]">
              {tr(locale, 'Mean', '均值')} <InlineMath tex="\pm 1\sigma" /> (<InlineMath tex="N = 60" />)
            </span>
          </div>
          <canvas
            ref={varRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-[var(--muted)]">
          <span>
            <InlineMath tex="L^{\text{CLIP}}" />:{' '}
            <strong className="text-[var(--plot-1)]">{probeVals.clipped.toFixed(3)}</strong>
          </span>
          <span>
            {tr(locale, 'Raw', '无基线')} <InlineMath tex="\sigma_g" />:{' '}
            <strong className="text-[var(--plot-2)]">{mc.rawStd.toFixed(2)}</strong>
          </span>
          <span>
            {tr(locale, 'Baseline', '基线')} <InlineMath tex="\sigma_g" />:{' '}
            <strong className="text-[var(--plot-3)]">{mc.baseStd.toFixed(2)}</strong>
          </span>
          <span>
            {tr(locale, 'Var ratio:', '方差比：')}{' '}
            <strong className="text-[var(--fg)]">{varReduction.toFixed(1)}×</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)] font-medium">
            {probeVals.isClipped
              ? tr(
                  locale,
                  <>
                    Clipped at <InlineMath tex="r_t" />: gradient is zero
                  </>,
                  <>
                    在 <InlineMath tex="r_t" /> 处触发裁剪：梯度为零
                  </>
                )
              : Math.abs(advantage) < 1e-6
                ? tr(
                    locale,
                    <>
                      <InlineMath tex="\hat{A} = 0" />: neutral action
                    </>,
                    <>
                      <InlineMath tex="\hat{A} = 0" />：中性动作
                    </>
                  )
                : tr(
                    locale,
                    'Inside trust region: active policy update',
                    '位于置信域内：策略正常更新'
                  )}
          </span>
          <ProvenanceNote kind="computed" note={tr(locale, `Seed ${seed}`, `种子 ${seed}`)} />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-4-2"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        seed={seed}
        onSeedChange={setSeed}
        tableCaption={tr(
          locale,
          `PPO clipped surrogate values (eps=${eps.toFixed(2)}, A=${advantage.toFixed(1)}, seed=${seed})`,
          `PPO 裁剪代理目标数值（eps=${eps.toFixed(2)}，A=${advantage.toFixed(1)}，种子=${seed}）`
        )}
        tableColumns={tr(
          locale,
          ['Ratio r', 'Unclipped rA', 'Clipped L(r)', 'Status'],
          ['比率 r', '未裁剪 rA', '裁剪后 L(r)', '状态']
        )}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
