import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, StepForward } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

interface Point {
  x: number;
  y: number;
}

const TOTAL_STEPS = 120;
const KAPPA = 20.0;
const START: Point = { x: 2.6, y: 1.35 };
const BETA1 = 0.9;
const BETA2 = 0.99;
const EPS = 1e-8;

function getLr(t: number, lrMax: number, warmupSteps: number): number {
  const lrMin = lrMax * 0.05;
  if (warmupSteps > 0 && t < warmupSteps) {
    return lrMax * ((t + 1) / warmupSteps);
  }
  const decayDenom = Math.max(1, TOTAL_STEPS - warmupSteps);
  const progress = Math.min(1, Math.max(0, (t - warmupSteps) / decayDenom));
  return lrMin + 0.5 * (lrMax - lrMin) * (1 + Math.cos(Math.PI * progress));
}

function norm(p: Point): number {
  return Math.sqrt(p.x * p.x + p.y * p.y);
}

function simulateOptimizers(lrMax: number, warmupSteps: number, wd: number) {
  const sgd: Point[] = [{ ...START }];
  const adamL2: Point[] = [{ ...START }];
  const adamW: Point[] = [{ ...START }];
  const lrs: number[] = [];

  let pS = { ...START };
  let vS = { x: 0, y: 0 };

  let pL = { ...START };
  let mL = { x: 0, y: 0 };
  let vL = { x: 0, y: 0 };

  let pW = { ...START };
  let mW = { x: 0, y: 0 };
  let vW = { x: 0, y: 0 };

  for (let t = 0; t < TOTAL_STEPS; t++) {
    const lr = getLr(t, lrMax, warmupSteps);
    lrs.push(lr);
    const step1 = t + 1;

    // 1. SGD + Momentum + Weight Decay (scaled gently for stability in valley)
    const gSx = pS.x + wd * pS.x;
    const gSy = KAPPA * pS.y + wd * pS.y;
    const sgdLr = lr * 0.5;
    vS = { x: 0.75 * vS.x + gSx, y: 0.75 * vS.y + gSy };
    pS = {
      x: Math.max(-5, Math.min(5, pS.x - sgdLr * vS.x)),
      y: Math.max(-5, Math.min(5, pS.y - sgdLr * vS.y)),
    };
    sgd.push(pS);

    // 2. Coupled Adam + L2 penalty inside gradient
    const gLx = pL.x + wd * pL.x;
    const gLy = KAPPA * pL.y + wd * pL.y;
    mL = {
      x: BETA1 * mL.x + (1 - BETA1) * gLx,
      y: BETA1 * mL.y + (1 - BETA1) * gLy,
    };
    vL = {
      x: BETA2 * vL.x + (1 - BETA2) * gLx * gLx,
      y: BETA2 * vL.y + (1 - BETA2) * gLy * gLy,
    };
    const mLxHat = mL.x / (1 - Math.pow(BETA1, step1));
    const mLyHat = mL.y / (1 - Math.pow(BETA1, step1));
    const vLxHat = vL.x / (1 - Math.pow(BETA2, step1));
    const vLyHat = vL.y / (1 - Math.pow(BETA2, step1));
    pL = {
      x: pL.x - (lr * mLxHat) / (Math.sqrt(vLxHat) + EPS),
      y: pL.y - (lr * mLyHat) / (Math.sqrt(vLyHat) + EPS),
    };
    adamL2.push(pL);

    // 3. Decoupled AdamW
    const gWx = pW.x;
    const gWy = KAPPA * pW.y;
    mW = {
      x: BETA1 * mW.x + (1 - BETA1) * gWx,
      y: BETA1 * mW.y + (1 - BETA1) * gWy,
    };
    vW = {
      x: BETA2 * vW.x + (1 - BETA2) * gWx * gWx,
      y: BETA2 * vW.y + (1 - BETA2) * gWy * gWy,
    };
    const mWxHat = mW.x / (1 - Math.pow(BETA1, step1));
    const mWyHat = mW.y / (1 - Math.pow(BETA1, step1));
    const vWxHat = vW.x / (1 - Math.pow(BETA2, step1));
    const vWyHat = vW.y / (1 - Math.pow(BETA2, step1));
    const decay = 1 - lr * wd;
    pW = {
      x: pW.x * decay - (lr * mWxHat) / (Math.sqrt(vWxHat) + EPS),
      y: pW.y * decay - (lr * mWyHat) / (Math.sqrt(vWyHat) + EPS),
    };
    adamW.push(pW);
  }

  return { sgd, adamL2, adamW, lrs };
}

export const OptimizationDynamicsLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const valleyRef = useRef<HTMLCanvasElement>(null);
  const normRef = useRef<HTMLCanvasElement>(null);
  const lrRef = useRef<HTMLCanvasElement>(null);

  const [lrMax, setLrMax] = useState(0.08);
  const [warmup, setWarmup] = useState(18);
  const [wd, setWd] = useState(0.6);
  const [step, setStep] = useState(TOTAL_STEPS);
  const [playing, setPlaying] = useState(false);

  const { sgd, adamL2, adamW, lrs } = useMemo(
    () => simulateOptimizers(lrMax, warmup, wd),
    [lrMax, warmup, wd]
  );
  const curStep = Math.min(step, TOTAL_STEPS);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= TOTAL_STEPS) {
          setPlaying(false);
          return TOTAL_STEPS;
        }
        return s + 1;
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [playing]);

  const draw = useCallback(() => {
    // 1. Anisotropic valley contour plot
    const vCanvas = valleyRef.current;
    if (vCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = vCanvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        vCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
        vCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
        const ctx = vCanvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const W = rect.width;
          const H = rect.height;
          ctx.fillStyle = colors.bg;
          ctx.fillRect(0, 0, W, H);

          const xMin = -3.1, xMax = 3.1;
          const yMin = -1.7, yMax = 1.7;
          const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
          const toY = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

          // Contours
          const levels = [0.2, 0.8, 2.0, 4.2, 8.0, 14.0, 24.0];
          ctx.lineWidth = 1;
          for (const c of levels) {
            const rx = Math.sqrt(2 * c);
            const ry = Math.sqrt((2 * c) / KAPPA);
            ctx.strokeStyle = colors.borderStrong;
            ctx.beginPath();
            ctx.ellipse(
              toX(0),
              toY(0),
              (rx / (xMax - xMin)) * W,
              (ry / (yMax - yMin)) * H,
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          }

          // Axes
          ctx.strokeStyle = colors.border;
          ctx.beginPath();
          ctx.moveTo(0, toY(0));
          ctx.lineTo(W, toY(0));
          ctx.moveTo(toX(0), 0);
          ctx.lineTo(toX(0), H);
          ctx.stroke();

          // Optimum
          ctx.fillStyle = colors.plot3;
          ctx.beginPath();
          ctx.arc(toX(0), toY(0), 4, 0, Math.PI * 2);
          ctx.fill();

          const drawPath = (pts: Point[], color: string, dash: number[] = []) => {
            ctx.save();
            ctx.setLineDash(dash);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            for (let i = 0; i <= curStep; i++) {
              const px = toX(pts[i].x);
              const py = toY(pts[i].y);
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(toX(pts[curStep].x), toY(pts[curStep].y), 4, 0, Math.PI * 2);
            ctx.fill();
          };

          drawPath(sgd, colors.plot4, [4, 3]);
          drawPath(adamL2, colors.plot2);
          drawPath(adamW, colors.plot1);

          // Start dot
          ctx.fillStyle = colors.fg;
          ctx.beginPath();
          ctx.arc(toX(START.x), toY(START.y), 3.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '11px Inter, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillStyle = colors.plot4;
          ctx.fillText('--- SGD+M', 10, 17);
          ctx.fillStyle = colors.plot2;
          ctx.fillText('— Adam+L2', 78, 17);
          ctx.fillStyle = colors.plot1;
          ctx.fillText('— AdamW', 156, 17);
        }
      }
    }

    // 2. Weight norm decay curve
    const nCanvas = normRef.current;
    if (nCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = nCanvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        nCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
        nCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
        const ctx = nCanvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const W = rect.width;
          const H = rect.height;
          ctx.fillStyle = colors.bg;
          ctx.fillRect(0, 0, W, H);

          const pad = { l: 40, r: 14, t: 22, b: 26 };
          const maxNorm = 3.2;
          const toX = (i: number) => pad.l + (i / TOTAL_STEPS) * (W - pad.l - pad.r);
          const toY = (v: number) =>
            pad.t + (1 - Math.min(maxNorm, Math.max(0, v)) / maxNorm) * (H - pad.t - pad.b);

          ctx.strokeStyle = colors.border;
          ctx.lineWidth = 1;
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.textAlign = 'right';
          for (const tk of [0, 1, 2, 3]) {
            const py = toY(tk);
            ctx.beginPath();
            ctx.moveTo(pad.l, py);
            ctx.lineTo(W - pad.r, py);
            ctx.stroke();
            ctx.fillStyle = colors.muted;
            ctx.fillText(`${tk.toFixed(0)}`, pad.l - 6, py + 4);
          }

          const plotNorm = (pts: Point[], color: string, dash: number[] = []) => {
            ctx.save();
            ctx.setLineDash(dash);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            for (let i = 0; i <= curStep; i++) {
              const px = toX(i);
              const py = toY(norm(pts[i]));
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
            ctx.restore();
          };

          plotNorm(sgd, colors.plot4, [4, 3]);
          plotNorm(adamL2, colors.plot2);
          plotNorm(adamW, colors.plot1);

          // Pure shrinkage reference (1 - lr*wd)^t
          ctx.save();
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = colors.plot3;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          let ref = norm(START);
          for (let i = 0; i <= curStep; i++) {
            const px = toX(i);
            const py = toY(ref);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
            if (i < lrs.length) ref *= Math.max(0, 1 - lrs[i] * wd);
          }
          ctx.stroke();
          ctx.restore();

          ctx.textAlign = 'left';
          ctx.font = '11px Inter, sans-serif';
          ctx.fillStyle = colors.plot3;
          ctx.fillText(tr(locale, '··· pure decay', '··· 纯衰减'), pad.l + 4, 14);
          ctx.textAlign = 'center';
          ctx.fillStyle = colors.muted;
          ctx.fillText(
            tr(locale, `Step (0 → ${TOTAL_STEPS})`, `步数 (0 → ${TOTAL_STEPS})`),
            pad.l + (W - pad.l - pad.r) / 2,
            H - 7
          );
        }
      }
    }

    // 3. Warmup + Cosine LR schedule
    const lCanvas = lrRef.current;
    if (lCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = lCanvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        lCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
        lCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
        const ctx = lCanvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const W = rect.width;
          const H = rect.height;
          ctx.fillStyle = colors.bg;
          ctx.fillRect(0, 0, W, H);

          const pad = { l: 48, r: 16, t: 18, b: 24 };
          const yMax = Math.max(0.01, lrMax * 1.15);
          const toX = (i: number) => pad.l + (i / (TOTAL_STEPS - 1)) * (W - pad.l - pad.r);
          const toY = (v: number) => pad.t + (1 - v / yMax) * (H - pad.t - pad.b);

          // Warmup shaded zone
          if (warmup > 0) {
            const wx = toX(Math.min(TOTAL_STEPS - 1, warmup));
            ctx.fillStyle =
              colors.theme === 'dark' ? 'rgba(227, 179, 65, 0.12)' : 'rgba(227, 179, 65, 0.18)';
            ctx.fillRect(pad.l, pad.t, wx - pad.l, H - pad.t - pad.b);
            ctx.font = '11px Inter, sans-serif';
            ctx.fillStyle = colors.plot4;
            ctx.textAlign = 'left';
            ctx.fillText(tr(locale, 'Warmup', '预热'), pad.l + 4, pad.t + 12);
          }

          // Grid lines
          ctx.strokeStyle = colors.border;
          ctx.lineWidth = 1;
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.textAlign = 'right';
          for (const f of [0, 0.5, 1.0]) {
            const val = lrMax * f;
            const py = toY(val);
            ctx.beginPath();
            ctx.moveTo(pad.l, py);
            ctx.lineTo(W - pad.r, py);
            ctx.stroke();
            ctx.fillStyle = colors.muted;
            ctx.fillText(val.toFixed(3), pad.l - 6, py + 4);
          }

          // Full schedule curve
          ctx.strokeStyle = colors.plot1;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i < lrs.length; i++) {
            const px = toX(i);
            const py = toY(lrs[i]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Playhead
          const phIdx = Math.min(TOTAL_STEPS - 1, curStep);
          const phX = toX(phIdx);
          ctx.strokeStyle = colors.accent;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(phX, pad.t);
          ctx.lineTo(phX, H - pad.b);
          ctx.stroke();
          ctx.fillStyle = colors.accent;
          ctx.beginPath();
          ctx.arc(phX, toY(lrs[phIdx]), 3.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.textAlign = 'center';
          ctx.font = '11px Inter, sans-serif';
          ctx.fillStyle = colors.muted;
          ctx.fillText(
            tr(
              locale,
              'Warmup + Cosine LR Schedule across training steps',
              '训练步数上的预热 + 余弦学习率调度'
            ),
            pad.l + (W - pad.l - pad.r) / 2,
            H - 6
          );
        }
      }
    }
  }, [adamL2, adamW, colors, curStep, locale, lrMax, lrs, sgd, warmup, wd]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const nSgd = norm(sgd[curStep]);
  const nL2 = norm(adamL2[curStep]);
  const nW = norm(adamW[curStep]);
  const curLr = lrs[Math.min(TOTAL_STEPS - 1, curStep)];

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    setPlaying(false);
    if (typeof values.lrMax === 'number') setLrMax(Math.max(0.02, Math.min(0.16, values.lrMax)));
    if (typeof values.warmup === 'number') setWarmup(Math.max(0, Math.min(40, Math.round(values.warmup))));
    if (typeof values.wd === 'number') setWd(Math.max(0, Math.min(1.5, values.wd)));
    if (typeof values.step === 'number') setStep(Math.max(0, Math.min(TOTAL_STEPS, Math.round(values.step))));
  }, []);

  const configSnapshot = useMemo(
    () => ({
      lrMax: Number(lrMax.toFixed(3)),
      warmup,
      wd: Number(wd.toFixed(2)),
      step: curStep,
    }),
    [lrMax, warmup, wd, curStep]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'sgd_norm', label: 'SGD+M ||w||2', value: Number(nSgd.toFixed(3)) },
      { key: 'adam_l2_norm', label: 'Adam+L2 ||w||2', value: Number(nL2.toFixed(3)) },
      { key: 'adamw_norm', label: 'AdamW ||w||2', value: Number(nW.toFixed(3)) },
      { key: 'lr_t', label: tr(locale, 'LR at step t', '第 t 步学习率'), value: Number(curLr.toFixed(4)) },
    ],
    [locale, nSgd, nL2, nW, curLr]
  );

  const tableRows = useMemo(
    () =>
      [0, 15, 30, 45, 60, 75, 90, 105, 120].map((idx) => [
        idx,
        lrs[Math.min(TOTAL_STEPS - 1, idx)],
        norm(sgd[idx]),
        norm(adamL2[idx]),
        norm(adamW[idx]),
      ]),
    [adamL2, adamW, lrs, sgd]
  );

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {tr(
              locale,
              <>
                Interactive Lab: AdamW vs. Coupled <InlineMath tex="L_2" /> &amp; LR Schedules
              </>,
              <>
                交互实验：AdamW 对比耦合 <InlineMath tex="L_2" /> 与学习率调度
              </>
            )}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                Valley <InlineMath tex="f(w_1, w_2) = \tfrac{1}{2}(w_1^2 + 20 w_2^2)" /> comparing SGD+Momentum, Adam (coupled <InlineMath tex="L_2" />), and AdamW (decoupled).
              </>,
              <>
                在山谷函数 <InlineMath tex="f(w_1, w_2) = \tfrac{1}{2}(w_1^2 + 20 w_2^2)" /> 上对比 SGD+动量、Adam（耦合 <InlineMath tex="L_2" />）与 AdamW（解耦）。
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (curStep >= TOTAL_STEPS) setStep(0);
              setPlaying((p) => !p);
            }}
            className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? tr(locale, 'Pause', '暂停') : tr(locale, 'Animate', '动画')}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep((s) => (s >= TOTAL_STEPS ? 1 : s + 1));
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title={tr(locale, 'Step forward', '前进一步')}
            aria-label={tr(locale, 'Step forward', '前进一步')}
          >
            <StepForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setLrMax(0.08);
              setWarmup(18);
              setWd(0.6);
              setStep(TOTAL_STEPS);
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
              {tr(locale, 'Peak LR', '峰值学习率')} (<InlineMath tex="\eta_{\max}" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{lrMax.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min="0.02"
            max="0.16"
            step="0.005"
            value={lrMax}
            onChange={(e) => {
              setLrMax(parseFloat(e.target.value));
              setPlaying(false);
            }}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Warmup', '预热')} (<InlineMath tex="T_{\text{warm}}" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">
              {tr(locale, `${warmup} steps`, `${warmup} 步`)}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="40"
            step="2"
            value={warmup}
            onChange={(e) => {
              setWarmup(parseInt(e.target.value, 10));
              setPlaying(false);
            }}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Weight decay', '权重衰减')} (<InlineMath tex="\lambda" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{wd.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1.5"
            step="0.05"
            value={wd}
            onChange={(e) => {
              setWd(parseFloat(e.target.value));
              setPlaying(false);
            }}
            className="w-full"
          />
        </label>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
              <span className="font-medium text-[var(--fg)]">
                {tr(locale, 'Anisotropic Valley Trajectory', '各向异性山谷轨迹')}
              </span>
              <span className="text-[var(--muted)]">
                <InlineMath tex="(w_1, w_2) \to w^*" />
              </span>
            </div>
            <canvas
              ref={valleyRef}
              className="w-full h-52 rounded-lg border border-[var(--border)] block"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
              <span className="font-medium text-[var(--fg)]">
                {tr(locale, 'Weight Norm', '权重范数')} (<InlineMath tex="\|w_t\|_2" />)
              </span>
              <span className="text-[var(--muted)]">
                {tr(locale, 'vs.', '对比')} <InlineMath tex="\prod(1-\eta_t \lambda)" />
              </span>
            </div>
            <canvas
              ref={normRef}
              className="w-full h-52 rounded-lg border border-[var(--border)] block"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'Learning Rate Schedule', '学习率调度')} (<InlineMath tex="\eta_t" />)
            </span>
            <span className="text-[var(--muted)]">
              <InlineMath tex="\eta_{\min} = 0.05\,\eta_{\max}" />
            </span>
          </div>
          <canvas
            ref={lrRef}
            className="w-full h-32 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono tabular-nums text-[var(--muted)]">
          <span>
            t=<strong className="text-[var(--fg)]">{curStep}</strong>
          </span>
          <span>
            <InlineMath tex="\eta_t" />=<strong className="text-[var(--fg)]">{curLr.toFixed(4)}</strong>
          </span>
          <span>
            SGD <InlineMath tex="\|w\|_2" />=<strong className="text-[var(--plot-4)]">{nSgd.toFixed(3)}</strong>
          </span>
          <span>
            Adam+<InlineMath tex="L_2" />=<strong className="text-[var(--plot-2)]">{nL2.toFixed(3)}</strong>
          </span>
          <span>
            AdamW=<strong className="text-[var(--plot-1)]">{nW.toFixed(3)}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)] font-medium">
            {wd === 0
              ? tr(
                  locale,
                  'At zero weight decay, Adam and AdamW coincide exactly.',
                  '权重衰减为 0 时，Adam 与 AdamW 完全重合。'
                )
              : tr(
                  locale,
                  'AdamW shrinks weights uniformly across steep and flat axes.',
                  'AdamW 在陡峭轴与平坦轴上均匀收缩权重。'
                )}
          </span>
          <ProvenanceNote kind="computed" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-2-3"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        tableCaption={tr(
          locale,
          `Weight norm trajectory checkpoints (lrMax=${lrMax.toFixed(3)}, warmup=${warmup}, wd=${wd.toFixed(2)})`,
          `权重范数轨迹检查点（lrMax=${lrMax.toFixed(3)}，预热=${warmup}，wd=${wd.toFixed(2)}）`
        )}
        tableColumns={tr(
          locale,
          ['Step', 'LR(t)', 'SGD+M ||w||', 'Adam+L2 ||w||', 'AdamW ||w||'],
          ['步数', 'LR(t)', 'SGD+M ||w||', 'Adam+L2 ||w||', 'AdamW ||w||']
        )}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
