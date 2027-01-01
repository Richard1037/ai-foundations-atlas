import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, StepForward } from 'lucide-react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';
import {
  computeGdTrajectories,
  GD_VIEWPORT,
  type GdPoint,
} from '../../lib/labMath';
import {
  LabWorkflowPanel,
  ProvenanceNote,
  type LabExperimentPreset,
} from './LabWorkflow';

const DEFAULT_START: GdPoint = { x: 2.0, y: 1.0 };
const DEFAULT_KAPPA = 25;
const DEFAULT_LR = 0.06;
const DEFAULT_BETA = 0.65;
const DEFAULT_STEP = 40;
const MAX_STEPS = 50;

function formatLoss(loss: number, overflowed: boolean, isZh = false): string {
  if (overflowed || !Number.isFinite(loss)) return isZh ? '> 1e12 (溢出)' : '> 1e12 (overflow)';
  if (loss >= 100) return loss.toExponential(2);
  return loss.toFixed(6);
}

export const GradientDescentLab: React.FC = () => {
  const { locale } = useLocale();
  const isZh = locale === 'zh';
  const t = useCallback(<T,>(en: T, zh: T): T => (isZh ? zh : en), [isZh]);
  const colors = useThemeColors();
  const contourRef = useRef<HTMLCanvasElement>(null);
  const lossRef = useRef<HTMLCanvasElement>(null);

  const [lr, setLr] = useState(DEFAULT_LR);
  const [beta, setBeta] = useState(DEFAULT_BETA);
  const [kappa, setKappa] = useState(DEFAULT_KAPPA);
  const [start, setStart] = useState<GdPoint>(DEFAULT_START);
  const [step, setStep] = useState(DEFAULT_STEP);
  const [playing, setPlaying] = useState(false);

  const result = useMemo(
    () => computeGdTrajectories(start, kappa, lr, beta, MAX_STEPS),
    [start, kappa, lr, beta]
  );
  const {
    gd,
    mom,
    gdRegime,
    gdLossUnclamped,
    momLossUnclamped,
    anyDisplayClipped,
    gdOverflowed,
    momOverflowed,
  } = result;

  const clampedStep = Math.min(step, MAX_STEPS);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= MAX_STEPS) {
          setPlaying(false);
          return MAX_STEPS;
        }
        return s + 1;
      });
    }, 90);
    return () => window.clearInterval(id);
  }, [playing]);

  const draw = useCallback(() => {
    // 1. Contour Canvas (strictly viewport-clipped without corrupting numerical math)
    const canvas = contourRef.current;
    if (canvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;

        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const { xMin, xMax, yMin, yMax } = GD_VIEWPORT;
        const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
        const toY = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.clip();

        // Elliptical contour levels
        const levels = [0.25, 0.8, 1.8, 3.4, 5.8, 9.0, 14.0, 22.0, 34.0];
        ctx.lineWidth = 1;
        for (const c of levels) {
          const rx = Math.sqrt(2 * c);
          const ry = Math.sqrt((2 * c) / kappa);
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

        // Crosshair axes
        ctx.strokeStyle = colors.border;
        ctx.beginPath();
        ctx.moveTo(0, toY(0));
        ctx.lineTo(W, toY(0));
        ctx.moveTo(toX(0), 0);
        ctx.lineTo(toX(0), H);
        ctx.stroke();

        // Optimum marker
        ctx.fillStyle = colors.plot3;
        ctx.beginPath();
        ctx.arc(toX(0), toY(0), 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '12px JetBrains Mono, monospace';
        ctx.fillText('w*', toX(0) + 7, toY(0) - 6);

        const drawPath = (pts: GdPoint[], color: string) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i <= clampedStep; i++) {
            // Clamp canvas projection only to a generous offscreen margin so GPU paths stay well-behaved
            const safeX = Math.max(-1e4, Math.min(1e4, pts[i].x));
            const safeY = Math.max(-1e4, Math.min(1e4, pts[i].y));
            const px = toX(safeX);
            const py = toY(safeY);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();

          const cur = pts[clampedStep];
          if (cur.x >= xMin && cur.x <= xMax && cur.y >= yMin && cur.y <= yMax) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(toX(cur.x), toY(cur.y), 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        };

        drawPath(gd, colors.plot2);
        drawPath(mom, colors.plot1);

        // Start point
        ctx.fillStyle = colors.fg;
        ctx.beginPath();
        ctx.arc(toX(start.x), toY(start.y), 4.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Legend
        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = colors.plot2;
        ctx.fillText(isZh ? '— 基础 GD' : '— Vanilla GD', 10, 18);
        ctx.fillStyle = colors.plot1;
        ctx.fillText(isZh ? '— 动量法' : '— Momentum', isZh ? 96 : 104, 18);
      }
    }

    // 2. Loss Curve Canvas (log10 scale using true unclamped losses)
    const lCanvas = lossRef.current;
    if (lCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = lCanvas.getBoundingClientRect();
      lCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      lCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = lCanvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;

        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 42, r: 14, t: 20, b: 28 };
        const minLog = -6;
        const maxLog = gdRegime === 'diverging' ? 6 : 2;
        const ticks = gdRegime === 'diverging' ? [-6, -3, 0, 3, 6] : [-6, -4, -2, 0, 2];
        const supMap: Record<number, string> = {
          [-6]: '⁻⁶',
          [-4]: '⁻⁴',
          [-3]: '⁻³',
          [-2]: '⁻²',
          0: '⁰',
          2: '²',
          3: '³',
          6: '⁶',
        };
        const toX = (i: number) => pad.l + (i / MAX_STEPS) * (W - pad.l - pad.r);
        const toY = (l: number) => {
          const safeLoss = Number.isFinite(l) ? Math.max(1e-7, l) : Math.pow(10, maxLog);
          const val = Math.max(minLog, Math.min(maxLog, Math.log10(safeLoss)));
          return pad.t + (1 - (val - minLog) / (maxLog - minLog)) * (H - pad.t - pad.b);
        };

        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '12px JetBrains Mono, monospace';
        for (const tick of ticks) {
          const py = pad.t + (1 - (tick - minLog) / (maxLog - minLog)) * (H - pad.t - pad.b);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(W - pad.r, py);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.fillText(`10${supMap[tick]}`, 8, py + 4);
        }

        const plot = (losses: number[], color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i <= clampedStep; i++) {
            const px = toX(i);
            const py = toY(losses[i]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        };

        plot(gdLossUnclamped, colors.plot2);
        plot(momLossUnclamped, colors.plot1);

        ctx.fillStyle = colors.muted;
        ctx.font = '12px Inter, sans-serif';
        ctx.fillText(
          isZh ? `步数 (0 → ${MAX_STEPS})` : `Step (0 → ${MAX_STEPS})`,
          pad.l + (W - pad.l - pad.r) / 2 - 38,
          H - 7
        );
      }
    }
  }, [colors, gd, mom, gdLossUnclamped, momLossUnclamped, gdRegime, isZh, kappa, clampedStep, start]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    const x = GD_VIEWPORT.xMin + rx * (GD_VIEWPORT.xMax - GD_VIEWPORT.xMin);
    const y = GD_VIEWPORT.yMax - ry * (GD_VIEWPORT.yMax - GD_VIEWPORT.yMin);
    setStart({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
    setPlaying(false);
    setStep(MAX_STEPS);
  };

  const curGdLoss = gdLossUnclamped[clampedStep];
  const curMomLoss = momLossUnclamped[clampedStep];
  const maxEigen = Math.max(1, kappa);
  const criticalLr = 2 / maxEigen;

  const isDefaultPreset =
    Math.abs(lr - DEFAULT_LR) < 1e-9 &&
    kappa === DEFAULT_KAPPA &&
    Math.abs(beta - DEFAULT_BETA) < 1e-9 &&
    Math.abs(start.x - DEFAULT_START.x) < 1e-9 &&
    Math.abs(start.y - DEFAULT_START.y) < 1e-9;
  const isCriticalPreset = gdRegime === 'critical-oscillation';
  const isDivergePreset = Math.abs(lr - 0.085) < 1e-9 && kappa === 25;

  const presets: LabExperimentPreset[] = useMemo(
    () => [
      {
        label: isZh ? '零动量（β=0，η=0.06）' : 'Zero momentum (β=0, η=0.06)',
        kind: 'controlled',
        values: { lr: 0.06, beta: 0, kappa: 25, startX: 2.0, startY: 1.0, step: 40 },
      },
      {
        label: isZh ? '临界边界（η=2/κ）' : 'Critical boundary (η=2/κ)',
        kind: 'equal-budget',
        values: { lr: criticalLr, beta: 0.65, kappa, startX: start.x, startY: start.y, step: 40 },
      },
      {
        label: isZh ? '发散（η=0.085，κ=25）' : 'Diverging (η=0.085, κ=25)',
        kind: 'counterexample',
        values: { lr: 0.085, beta: 0.65, kappa: 25, startX: 2.0, startY: 1.0, step: 40 },
      },
    ],
    [criticalLr, isZh, kappa, start.x, start.y]
  );

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    setPlaying(false);
    if (typeof values.lr === 'number') setLr(values.lr);
    if (typeof values.beta === 'number') setBeta(values.beta);
    if (typeof values.kappa === 'number') setKappa(values.kappa);
    if (typeof values.startX === 'number' || typeof values.startY === 'number') {
      setStart((prev) => ({
        x: typeof values.startX === 'number' ? values.startX : prev.x,
        y: typeof values.startY === 'number' ? values.startY : prev.y,
      }));
    }
    if (typeof values.step === 'number') setStep(Math.min(MAX_STEPS, Math.max(0, Math.round(values.step))));
  }, []);

  const configSnapshot = useMemo(
    () => ({
      lr: Number(lr.toFixed(4)),
      beta: Number(beta.toFixed(2)),
      kappa,
      startX: Number(start.x.toFixed(2)),
      startY: Number(start.y.toFixed(2)),
      step: clampedStep,
    }),
    [lr, beta, kappa, start.x, start.y, clampedStep]
  );

  const regimeLabel = isZh
    ? gdRegime === 'diverging'
      ? '发散'
      : gdRegime === 'critical-oscillation'
        ? '临界振荡'
        : '收敛'
    : gdRegime;

  const currentMetrics = useMemo(
    () => [
      { key: 'gd_loss', label: isZh ? 'GD 损失' : 'GD loss', value: formatLoss(curGdLoss, gdOverflowed, isZh) },
      { key: 'mom_loss', label: isZh ? '动量损失' : 'Momentum loss', value: formatLoss(curMomLoss, momOverflowed, isZh) },
      { key: 'regime', label: isZh ? 'GD 状态' : 'GD regime', value: regimeLabel },
      { key: 'crit_lr', label: '2/κ', value: Number(criticalLr.toFixed(4)) },
    ],
    [curGdLoss, curMomLoss, gdOverflowed, momOverflowed, isZh, regimeLabel, criticalLr]
  );

  const tableRows = useMemo(() => {
    const sampleSteps = [0, 5, 10, 15, 20, 25, 30, 35, 40, 50].filter((s) => s <= MAX_STEPS);
    return sampleSteps.map((s) => [
      s,
      gd[s]?.x ?? 0,
      gd[s]?.y ?? 0,
      formatLoss(gdLossUnclamped[s], !Number.isFinite(gdLossUnclamped[s]), isZh),
      formatLoss(momLossUnclamped[s], !Number.isFinite(momLossUnclamped[s]), isZh),
    ]);
  }, [gd, gdLossUnclamped, isZh, momLossUnclamped]);

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {t(
              'Interactive Lab: Anisotropic Contours & Momentum',
              '交互实验：各向异性等高线与动量法'
            )}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {isZh ? (
              <>
                目标函数 <InlineMath tex="f(x, y) = \tfrac{1}{2}(x^2 + \kappa y^2)" />（<InlineMath tex="H = \operatorname{diag}(1, \kappa) \succ 0" />）。默认起点为 <InlineMath tex="(2.0, 1.0)" />，与代码实验 1.1 一致。点击图像可移动起点 <InlineMath tex="(x_0, y_0)" />。
              </>
            ) : (
              <>
                Objective <InlineMath tex="f(x, y) = \tfrac{1}{2}(x^2 + \kappa y^2)" /> (<InlineMath tex="H = \operatorname{diag}(1, \kappa) \succ 0" />). Start defaults to <InlineMath tex="(2.0, 1.0)" /> matching Code Lab 1.1. Click the plot to move <InlineMath tex="(x_0, y_0)" />.
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (clampedStep >= MAX_STEPS) setStep(0);
              setPlaying((p) => !p);
            }}
            className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? t('Pause', '暂停') : t('Animate', '动画演示')}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep((s) => (s >= MAX_STEPS ? 1 : s + 1));
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title={t('Step forward', '单步前进')}
            aria-label={t('Step forward', '单步前进')}
          >
            <StepForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setLr(DEFAULT_LR);
              setBeta(DEFAULT_BETA);
              setKappa(DEFAULT_KAPPA);
              setStart(DEFAULT_START);
              setStep(DEFAULT_STEP);
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title={t('Reset lab', '重置实验')}
            aria-label={t('Reset lab', '重置实验')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Presets bar */}
      <div className="px-4 sm:px-5 py-2.5 border-b border-[var(--border)] bg-[var(--bg)]/40 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[var(--muted)] mr-1">{t('Presets:', '预设：')}</span>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setKappa(DEFAULT_KAPPA);
              setLr(DEFAULT_LR);
              setBeta(DEFAULT_BETA);
              setStart(DEFAULT_START);
              setStep(DEFAULT_STEP);
            }}
            className={`ui-transition px-2.5 py-1 rounded-md border text-[13px] cursor-pointer whitespace-nowrap ${
              isDefaultPreset
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)] font-medium'
                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            {t('Default (0.060)', '默认 (0.060)')}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setLr(criticalLr);
            }}
            className={`ui-transition px-2.5 py-1 rounded-md border text-[13px] cursor-pointer whitespace-nowrap ${
              isCriticalPreset
                ? 'border-[var(--plot-4)] bg-[var(--plot-4)]/15 text-[var(--fg)] font-medium'
                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            {t('Critical (2/κ)', '临界 (2/κ)')}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              if (0.085 * Math.max(1, kappa) <= 2) {
                setKappa(DEFAULT_KAPPA);
              }
              setLr(0.085);
            }}
            className={`ui-transition px-2.5 py-1 rounded-md border text-[13px] cursor-pointer whitespace-nowrap ${
              isDivergePreset
                ? 'border-[var(--plot-2)] bg-[var(--plot-2)]/15 text-[var(--fg)] font-medium'
                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            {t('Diverge (0.085)', '发散 (0.085)')}
          </button>
        </div>
        <span className="font-mono tabular-nums text-[var(--muted)]">
          2/κ = {criticalLr.toFixed(4)}
        </span>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {t('Learning rate', '学习率')} (<InlineMath tex="\eta" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{lr.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min="0.01"
            max="0.11"
            step="0.005"
            value={Math.min(0.11, Math.max(0.01, lr))}
            onChange={(e) => {
              setLr(parseFloat(e.target.value));
              setPlaying(false);
            }}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {t('Momentum', '动量系数')} (<InlineMath tex="\beta" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{beta.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0"
            max="0.95"
            step="0.05"
            value={beta}
            onChange={(e) => {
              setBeta(parseFloat(e.target.value));
              setPlaying(false);
            }}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {t('Condition number', '条件数')} (<InlineMath tex="\kappa" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{kappa}</span>
          </div>
          <input
            type="range"
            min="1"
            max="40"
            step="1"
            value={kappa}
            onChange={(e) => {
              setKappa(parseInt(e.target.value, 10));
              setPlaying(false);
            }}
            className="w-full"
          />
        </label>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">{t('Loss Surface Slice', '损失曲面切片')}</span>
            <span className="text-[var(--muted)]">
              {t('Start', '起点')} <span className="font-mono tabular-nums">({start.x.toFixed(2)}, {start.y.toFixed(2)})</span>
            </span>
          </div>
          <canvas
            ref={contourRef}
            onClick={handleCanvasClick}
            className="w-full h-56 rounded-lg border border-[var(--border)] block cursor-crosshair"
          />
        </div>
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {t('Unclamped Convergence', '未截断收敛曲线')} (<InlineMath tex="\log_{10} f" />)
            </span>
            <span className="text-[var(--muted)]">
              {isZh ? (
                <>
                  <InlineMath tex="f(x_t, y_t)" /> 随 <InlineMath tex="t" /> 变化
                </>
              ) : (
                <>
                  <InlineMath tex="f(x_t, y_t)" /> over <InlineMath tex="t" />
                </>
              )}
            </span>
          </div>
          <canvas
            ref={lossRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      {anyDisplayClipped && (
        <div className="px-4 sm:px-5 py-2 border-t border-[var(--plot-2)]/30 bg-[var(--plot-2)]/10 text-[13px] text-[var(--fg)] font-mono tabular-nums">
          {isZh
            ? `显示已裁剪至视口范围 ([-3.2, 3.2] × [-1.6, 1.6])；真实 GD 损失 = ${formatLoss(curGdLoss, gdOverflowed, true)}`
            : `Display clipped to viewport bounds ([-3.2, 3.2] x [-1.6, 1.6]); true GD loss = ${formatLoss(curGdLoss, gdOverflowed, false)}`}
        </div>
      )}

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-[var(--muted)]">
          <span>
            {t('Step:', '步数：')} <strong className="text-[var(--fg)]">{clampedStep}</strong>
          </span>
          <span>
            {t('GD loss:', 'GD 损失：')}{' '}
            <strong className="text-[var(--plot-2)]">{formatLoss(curGdLoss, gdOverflowed, isZh)}</strong>
          </span>
          <span>
            {t('Mom loss:', '动量损失：')}{' '}
            <strong className="text-[var(--plot-1)]">{formatLoss(curMomLoss, momOverflowed, isZh)}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)] font-medium">
            {gdRegime === 'diverging' ? (
              isZh ? (
                <>
                  发散：<InlineMath tex="\eta > 2/\kappa" />（几何级数增长）
                </>
              ) : (
                <>
                  Diverging: <InlineMath tex="\eta > 2/\kappa" /> (geometric growth)
                </>
              )
            ) : gdRegime === 'critical-oscillation' ? (
              isZh ? (
                <>
                  临界振荡：<InlineMath tex="\eta = 2/\kappa" />（沿 <InlineMath tex="y" /> 方向等幅振荡）
                </>
              ) : (
                <>
                  Critical oscillation: <InlineMath tex="\eta = 2/\kappa" /> (constant amplitude along <InlineMath tex="y" />)
                </>
              )
            ) : kappa === 1 ? (
              isZh ? (
                <>
                  各向同性碗面：GD 沿直线走向 <InlineMath tex="w^*" />
                </>
              ) : (
                <>
                  Isotropic bowl: GD moves straight to <InlineMath tex="w^*" />
                </>
              )
            ) : curMomLoss < curGdLoss ? (
              t('Momentum converges faster along the shallow axis', '动量法在平缓轴方向收敛更快')
            ) : isZh ? (
              <>
                尝试降低 <InlineMath tex="\beta" /> 或 <InlineMath tex="\eta" /> 以抑制过冲
              </>
            ) : (
              <>
                Try lowering <InlineMath tex="\beta" /> or <InlineMath tex="\eta" /> to damp overshoot
              </>
            )}
          </span>
          <ProvenanceNote kind="computed" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-1-1"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        presets={presets}
        currentMetrics={currentMetrics}
        tableCaption={
          isZh
            ? `未截断 GD 与重球动量法轨迹（kappa=${kappa}，lr=${lr.toFixed(4)}，beta=${beta.toFixed(2)}）`
            : `Unclamped GD vs. Heavy Ball trajectory (kappa=${kappa}, lr=${lr.toFixed(4)}, beta=${beta.toFixed(2)})`
        }
        tableColumns={isZh ? ['步数', 'GD x', 'GD y', 'GD 损失', '动量损失'] : ['Step', 'GD x', 'GD y', 'GD loss', 'Mom loss']}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
