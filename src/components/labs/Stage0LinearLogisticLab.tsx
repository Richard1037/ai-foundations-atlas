import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';
import {
  fitLogistic,
  fitOls,
  generateLinearLogisticDataset,
} from '../../lib/stage0Math';
import {
  LabWorkflowPanel,
  ProvenanceNote,
  type LabExperimentPreset,
} from './LabWorkflow';

type LabMode = 'linear' | 'logistic';

function parseColor(raw: string): [number, number, number] {
  const c = raw.trim();
  if (c.startsWith('#')) {
    const h = c.slice(1);
    const full =
      h.length === 3
        ? h
            .split('')
            .map((ch) => ch + ch)
            .join('')
        : h;
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const match = c.match(/\d+/g);
  if (match && match.length >= 3) {
    return [Number(match[0]), Number(match[1]), Number(match[2])];
  }
  return [99, 179, 255];
}

function sigmoidScalar(logit: number): number {
  if (logit >= 0) {
    const z = Math.exp(-logit);
    return 1 / (1 + z);
  }
  const z = Math.exp(logit);
  return z / (1 + z);
}

const SEEDS = [42, 7, 19] as const;

export const Stage0LinearLogisticLab: React.FC = () => {
  const { locale } = useLocale();
  const isZh = locale === 'zh';
  const t = useCallback(<T,>(en: T, zh: T): T => (isZh ? zh : en), [isZh]);
  const colors = useThemeColors();
  const fieldRef = useRef<HTMLCanvasElement>(null);
  const diagRef = useRef<HTMLCanvasElement>(null);

  const [mode, setMode] = useState<LabMode>('linear');
  const [seed, setSeed] = useState<number>(42);
  const [noise, setNoise] = useState<number>(0.35);
  const [lr, setLr] = useState<number>(0.3);
  const [gdSteps, setGdSteps] = useState<number>(120);

  const dataset = useMemo(
    () => generateLinearLogisticDataset(seed, 120, noise),
    [seed, noise]
  );

  const ols = useMemo(() => {
    const trX = dataset.train.map((s) => [s.x1, s.x2]);
    const trY = dataset.train.map((s) => s.y);
    const vaX = dataset.val.map((s) => [s.x1, s.x2]);
    const vaY = dataset.val.map((s) => s.y);
    return fitOls(trX, trY, vaX, vaY);
  }, [dataset]);

  const logistic = useMemo(() => {
    const trX = dataset.train.map((s) => [s.x1, s.x2]);
    const trZ = dataset.train.map((s) => s.z);
    const vaX = dataset.val.map((s) => [s.x1, s.x2]);
    const vaZ = dataset.val.map((s) => s.z);
    return fitLogistic(trX, trZ, lr, gdSteps, vaX, vaZ);
  }, [dataset, lr, gdSteps]);

  const drawField = useCallback(() => {
    const canvas = fieldRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = rect.width;
    const H = rect.height;
    const xMin = -2.4;
    const xMax = 2.4;
    const yMin = -2.4;
    const yMax = 2.4;
    const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const toY = (y: number) => ((yMax - y) / (yMax - yMin)) * H;

    const bgRgb = parseColor(colors.bg);
    const cPos = parseColor(colors.plot1);
    const cNeg = parseColor(colors.plot2);

    const grid = 48;
    const cw = W / grid;
    const ch = H / grid;
    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const x1 = xMin + ((gx + 0.5) / grid) * (xMax - xMin);
        const x2 = yMax - ((gy + 0.5) / grid) * (yMax - yMin);
        let alpha: number;
        let target: [number, number, number];
        if (mode === 'linear') {
          const yHat = ols.w[0] * x1 + ols.w[1] * x2 + ols.b;
          const norm = Math.max(-1, Math.min(1, yHat / 3.4));
          target = norm >= 0 ? cPos : cNeg;
          alpha = Math.abs(norm) * 0.34;
        } else {
          const logit = logistic.w[0] * x1 + logistic.w[1] * x2 + logistic.b;
          const p = sigmoidScalar(logit);
          target = p >= 0.5 ? cPos : cNeg;
          alpha = Math.abs(p - 0.5) * 0.52 + 0.04;
        }
        const r = Math.round(bgRgb[0] * (1 - alpha) + target[0] * alpha);
        const g = Math.round(bgRgb[1] * (1 - alpha) + target[1] * alpha);
        const b = Math.round(bgRgb[2] * (1 - alpha) + target[2] * alpha);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(gx * cw, gy * ch, cw + 0.8, ch + 0.8);
      }
    }

    // Subtle axes
    ctx.strokeStyle = colors.borderStrong;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toX(xMin), toY(0));
    ctx.lineTo(toX(xMax), toY(0));
    ctx.moveTo(toX(0), toY(yMin));
    ctx.lineTo(toX(0), toY(yMax));
    ctx.stroke();

    // Level-0 decision / contour line
    const w0 = mode === 'linear' ? ols.w[0] : logistic.w[0];
    const w1 = mode === 'linear' ? ols.w[1] : logistic.w[1];
    const b0 = mode === 'linear' ? ols.b : logistic.b;
    if (Math.abs(w1) > 1e-4) {
      ctx.strokeStyle = colors.fg;
      ctx.lineWidth = 2;
      ctx.setLineDash(mode === 'linear' ? [5, 4] : []);
      ctx.beginPath();
      ctx.moveTo(toX(xMin), toY(-(w0 * xMin + b0) / w1));
      ctx.lineTo(toX(xMax), toY(-(w0 * xMax + b0) / w1));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Samples: filled for train, hollow ring for validation
    const drawSamples = (rows: typeof dataset.train, isVal: boolean) => {
      for (const s of rows) {
        const px = toX(s.x1);
        const py = toY(s.x2);
        const col =
          mode === 'linear'
            ? s.y >= 0
              ? colors.plot1
              : colors.plot2
            : s.z === 1
              ? colors.plot1
              : colors.plot2;
        ctx.beginPath();
        ctx.arc(px, py, isVal ? 4.4 : 3.6, 0, Math.PI * 2);
        if (isVal) {
          ctx.fillStyle = colors.bg;
          ctx.fill();
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = colors.bg;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    };
    drawSamples(dataset.train, false);
    drawSamples(dataset.val, true);

    // Compact legend
    const legendText = isZh ? '● 训练集 (70%)   ○ 验证集 (30%)' : '● Train (70%)   ○ Val (30%)';
    ctx.font = '11px Inter, sans-serif';
    const legendW = Math.max(178, ctx.measureText(legendText).width + 18);
    ctx.fillStyle = colors.bg;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(8, 8, legendW, 22);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, legendW, 22);
    ctx.fillStyle = colors.fg;
    ctx.fillText(legendText, 16, 23);

    // Axis captions
    ctx.fillStyle = colors.muted;
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText('x1 →', W - 38, toY(0) - 6);
    ctx.fillText('x2', toX(0) + 6, 16);
  }, [colors, dataset, isZh, logistic, mode, ols]);

  const drawDiagnostic = useCallback(() => {
    const canvas = diagRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = rect.width;
    const H = rect.height;
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);

    const padL = 42;
    const padR = 16;
    const padT = 26;
    const padB = 34;
    const pw = Math.max(10, W - padL - padR);
    const ph = Math.max(10, H - padT - padB);

    // Frame
    ctx.strokeStyle = colors.borderStrong;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + ph);
    ctx.lineTo(padL + pw, padT + ph);
    ctx.stroke();

    if (mode === 'linear') {
      const yMin = -4.2;
      const yMax = 4.2;
      const tx = (v: number) => padL + ((v - yMin) / (yMax - yMin)) * pw;
      const ty = (v: number) => padT + ((yMax - v) / (yMax - yMin)) * ph;

      // Perfect prediction diagonal
      ctx.strokeStyle = colors.muted;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(tx(yMin), ty(yMin));
      ctx.lineTo(tx(yMax), ty(yMax));
      ctx.stroke();
      ctx.setLineDash([]);

      // Validation points + vertical residual ticks
      for (const s of dataset.val) {
        const yHat = ols.w[0] * s.x1 + ols.w[1] * s.x2 + ols.b;
        const px = tx(yHat);
        const pyObs = ty(s.y);
        const pyPred = ty(yHat);
        ctx.strokeStyle = colors.plot4;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, pyPred);
        ctx.lineTo(px, pyObs);
        ctx.stroke();

        ctx.fillStyle = colors.plot1;
        ctx.beginPath();
        ctx.arc(px, pyObs, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = colors.fg;
      ctx.font = '11.5px Inter, sans-serif';
      ctx.fillText(
        isZh ? '验证集残差：观测值 y 与预测值 ŷ' : 'Validation residuals: observed y vs. ŷ',
        padL,
        16
      );
      ctx.fillStyle = colors.muted;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(isZh ? '预测值 ŷ' : 'Predicted ŷ', padL + pw / 2 - 36, H - 10);
      ctx.fillText('y', 16, padT + 10);
    } else {
      const trHist = logistic.lossHistory;
      const vaHist = logistic.valLossHistory;
      const maxLoss = Math.max(0.75, ...trHist, ...vaHist);
      const tx = (idx: number) =>
        padL + (trHist.length <= 1 ? 0 : (idx / (trHist.length - 1)) * pw);
      const ty = (val: number) => padT + ph - (Math.min(maxLoss, val) / maxLoss) * ph;

      const drawCurve = (vals: number[], stroke: string, dashed = false) => {
        if (vals.length === 0) return;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.setLineDash(dashed ? [4, 3] : []);
        ctx.beginPath();
        vals.forEach((v, i) => {
          const x = tx(i);
          const y = ty(v);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      };

      drawCurve(trHist, colors.plot1, false);
      drawCurve(vaHist, colors.plot2, true);

      ctx.fillStyle = colors.fg;
      ctx.font = '11.5px Inter, sans-serif';
      ctx.fillText(
        isZh ? '交叉熵 (−log p_true) 随梯度下降步数变化' : 'Cross-entropy (−log p_true) vs. GD step',
        padL,
        16
      );
      ctx.fillStyle = colors.muted;
      ctx.font = '10.5px JetBrains Mono, monospace';
      ctx.fillText(maxLoss.toFixed(2), 6, padT + 8);
      ctx.fillText('0.00', 10, padT + ph + 3);
      ctx.fillText(
        isZh ? `第 1 → ${trHist.length} 步` : `Step 1 → ${trHist.length}`,
        padL + pw / 2 - 38,
        H - 10
      );

      // Legend inside plot
      ctx.fillStyle = colors.plot1;
      ctx.fillText(isZh ? '─ 训练 BCE' : '─ Train BCE', padL + pw - 92, padT + 14);
      ctx.fillStyle = colors.plot2;
      ctx.fillText(isZh ? '-- 验证 BCE' : '-- Val BCE', padL + pw - 92, padT + 29);
    }
  }, [colors, dataset.val, isZh, logistic, mode, ols]);

  useEffect(() => {
    drawField();
    drawDiagnostic();
    window.addEventListener('resize', drawField);
    window.addEventListener('resize', drawDiagnostic);
    return () => {
      window.removeEventListener('resize', drawField);
      window.removeEventListener('resize', drawDiagnostic);
    };
  }, [drawField, drawDiagnostic]);

  const segBtn = (active: boolean) =>
    `ui-transition px-3 py-1.5 text-[13px] font-medium cursor-pointer border-0 ${
      active
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'bg-transparent text-[var(--muted)] hover:text-[var(--fg)]'
    }`;

  const presets: LabExperimentPreset[] = useMemo(
    () => [
      {
        label: isZh ? '高噪声（σ=0.80，逻辑回归）' : 'High noise (σ=0.80, logistic)',
        kind: 'controlled',
        values: { mode: 'logistic', seed: 42, noise: 0.8, lr: 0.3, gdSteps: 120 },
      },
      {
        label: isZh ? '较小学习率（η=0.10，120 步）' : 'Gentle LR (η=0.10, 120 steps)',
        kind: 'equal-budget',
        values: { mode: 'logistic', seed: 42, noise: 0.35, lr: 0.1, gdSteps: 120 },
      },
      {
        label: isZh ? '高噪声下的线性 OLS' : 'Linear OLS under high noise',
        kind: 'counterexample',
        values: { mode: 'linear', seed: 42, noise: 0.85, lr: 0.3, gdSteps: 120 },
      },
    ],
    [isZh]
  );

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (values.mode === 'linear' || values.mode === 'logistic') setMode(values.mode);
    if (typeof values.seed === 'number') setSeed(values.seed);
    if (typeof values.noise === 'number') setNoise(values.noise);
    if (typeof values.lr === 'number') setLr(values.lr);
    if (typeof values.gdSteps === 'number') setGdSteps(values.gdSteps);
  }, []);

  const configSnapshot = useMemo(
    () => ({ mode, seed, noise, lr, gdSteps }),
    [mode, seed, noise, lr, gdSteps]
  );

  const currentMetrics = useMemo(() => {
    if (mode === 'linear') {
      const wNorm = Math.hypot(ols.w[0], ols.w[1]);
      return [
        { key: 'train_mse', label: isZh ? '训练 MSE' : 'Train MSE', value: Number(ols.trainMse.toFixed(4)) },
        { key: 'val_mse', label: isZh ? '验证 MSE' : 'Val MSE', value: Number(ols.valMse.toFixed(4)) },
        { key: 'w_norm', label: '||w||2', value: Number(wNorm.toFixed(4)) },
      ];
    }
    const wNorm = Math.hypot(logistic.w[0], logistic.w[1]);
    return [
      { key: 'train_bce', label: isZh ? '训练 BCE' : 'Train BCE', value: Number(logistic.trainLoss.toFixed(4)) },
      { key: 'val_bce', label: isZh ? '验证 BCE' : 'Val BCE', value: Number(logistic.valLoss.toFixed(4)) },
      { key: 'val_acc', label: isZh ? '验证准确率' : 'Val acc', value: `${(logistic.valAcc * 100).toFixed(1)}%` },
      { key: 'w_norm', label: '||w||2', value: Number(wNorm.toFixed(4)) },
    ];
  }, [isZh, logistic, mode, ols]);

  const tableData = useMemo(() => {
    const cleanResidual = (v: number): number | string => (Math.abs(v) < 1e-12 ? '0.0000' : v);
    if (mode === 'linear') {
      return {
        caption: isZh
          ? `前 8 个验证集残差检查（seed ${seed}，OLS 正规方程）`
          : `First 8 validation residual checks (seed ${seed}, OLS normal equation)`,
        columns: isZh ? ['序号', 'x1', 'x2', 'y_obs', 'y_hat', '残差'] : ['Idx', 'x1', 'x2', 'y_obs', 'y_hat', 'Residual'],
        rows: dataset.val.slice(0, 8).map((s, idx) => {
          const yHat = ols.w[0] * s.x1 + ols.w[1] * s.x2 + ols.b;
          return [idx + 1, s.x1, s.x2, s.y, yHat, cleanResidual(s.y - yHat)];
        }),
      };
    }
    const n = logistic.lossHistory.length;
    const idxs = Array.from(
      new Set(Array.from({ length: Math.min(8, n) }, (_, k) => Math.round((k * (n - 1)) / Math.max(1, Math.min(8, n) - 1))))
    );
    return {
      caption: isZh
        ? `逻辑回归 BCE 训练曲线检查点（seed ${seed}，eta=${lr.toFixed(2)}）`
        : `Logistic BCE training curve checkpoints (seed ${seed}, eta=${lr.toFixed(2)})`,
      columns: isZh ? ['步数', '训练 BCE', '验证 BCE', '验证 − 训练'] : ['Step', 'Train BCE', 'Val BCE', 'Val - Train'],
      rows: idxs.map((i) => {
        const tr = logistic.lossHistory[i] ?? 0;
        const va = logistic.valLossHistory[i] ?? 0;
        return [i + 1, tr, va, cleanResidual(va - tr)];
      }),
    };
  }, [dataset.val, isZh, logistic, lr, mode, ols, seed]);

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] space-y-1">
        <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
          {t(
            'Interactive Lab: Unified Sensor Dataset, OLS & Logistic Regression',
            '交互实验：统一传感器数据集、OLS 与逻辑回归'
          )}
        </h3>
        <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed">
          {mode === 'linear' ? (
            isZh ? (
              <>
                精确正规方程：<InlineMath tex="\min_{w,b}\tfrac{1}{N}\sum (w^\top x_i + b - y_i)^2" />{' '}
                （高斯 MLE）
              </>
            ) : (
              <>
                Exact normal equation: <InlineMath tex="\min_{w,b}\tfrac{1}{N}\sum (w^\top x_i + b - y_i)^2" />{' '}
                (Gaussian MLE)
              </>
            )
          ) : isZh ? (
            <>
              全批量梯度下降：<InlineMath tex="\min_{w,b}\tfrac{1}{N}\sum -\log p_{\text{true}}" />{' '}
              （伯努利 MLE）
            </>
          ) : (
            <>
              Full-batch gradient descent: <InlineMath tex="\min_{w,b}\tfrac{1}{N}\sum -\log p_{\text{true}}" />{' '}
              (Bernoulli MLE)
            </>
          )}
        </p>
      </div>

      <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
          role="group"
          aria-label={t('Model objective', '模型目标')}
        >
          <button type="button" onClick={() => setMode('linear')} className={segBtn(mode === 'linear')}>
            {t('Linear (MSE)', '线性回归 (MSE)')}
          </button>
          <button type="button" onClick={() => setMode('logistic')} className={segBtn(mode === 'logistic')}>
            {t('Logistic (BCE)', '逻辑回归 (BCE)')}
          </button>
        </div>

        <div className="flex items-center gap-2 text-[13px]">
          <span className="text-[var(--muted)]">{t('Seed', '随机种子')}</span>
          <div
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
            role="group"
            aria-label={t('Fixed dataset seed', '固定数据集随机种子')}
          >
            {SEEDS.map((s) => (
              <button key={s} type="button" onClick={() => setSeed(s)} className={segBtn(seed === s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {t('Label noise', '标签噪声')} (<InlineMath tex="\sigma" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{noise.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.10"
            max="0.90"
            step="0.05"
            value={noise}
            onChange={(e) => setNoise(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        {mode === 'logistic' && (
          <>
            <label className="space-y-1.5 block">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">
                  {t('Learning rate', '学习率')} (<InlineMath tex="\eta" />)
                </span>
                <span className="font-mono tabular-nums text-[var(--fg)]">{lr.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.80"
                step="0.05"
                value={lr}
                onChange={(e) => setLr(parseFloat(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="space-y-1.5 block">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">{t('GD steps', 'GD 步数')}</span>
                <span className="font-mono tabular-nums text-[var(--fg)]">{gdSteps}</span>
              </div>
              <input
                type="range"
                min="5"
                max="250"
                step="5"
                value={gdSteps}
                onChange={(e) => setGdSteps(parseInt(e.target.value, 10))}
                className="w-full"
              />
            </label>
          </>
        )}
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <canvas ref={fieldRef} className="w-full h-64 rounded-lg border border-[var(--border)] block" />
        <canvas ref={diagRef} className="w-full h-64 rounded-lg border border-[var(--border)] block" />
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        {mode === 'linear' ? (
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[var(--muted)]">
            <span>
              w = <strong className="text-[var(--fg)]">({ols.w[0].toFixed(2)}, {ols.w[1].toFixed(2)})</strong>
            </span>
            <span>
              b = <strong className="text-[var(--fg)]">{ols.b.toFixed(2)}</strong>
            </span>
            <span>
              {t('Train MSE:', '训练 MSE：')} <strong className="text-[var(--plot-3)]">{ols.trainMse.toFixed(4)}</strong>
            </span>
            <span>
              {t('Val MSE:', '验证 MSE：')} <strong className="text-[var(--fg)]">{ols.valMse.toFixed(4)}</strong>
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[var(--muted)]">
            <span>
              w = <strong className="text-[var(--fg)]">({logistic.w[0].toFixed(2)}, {logistic.w[1].toFixed(2)})</strong>
            </span>
            <span>
              {t('Train BCE:', '训练 BCE：')} <strong className="text-[var(--plot-1)]">{logistic.trainLoss.toFixed(4)}</strong>
            </span>
            <span>
              {t('Val BCE:', '验证 BCE：')} <strong className="text-[var(--plot-2)]">{logistic.valLoss.toFixed(4)}</strong>
            </span>
            <span>
              {t('Val acc:', '验证准确率：')} <strong className="text-[var(--plot-3)]">{(logistic.valAcc * 100).toFixed(1)}%</strong>
            </span>
          </div>
        )}
        <ProvenanceNote
          kind="computed"
          note={isZh ? `固定种子 ${seed} · 70/30 划分` : `Fixed seed ${seed} · 70/30 split`}
        />
      </div>

      <LabWorkflowPanel
        labId="lab-0-1"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        presets={presets}
        currentMetrics={currentMetrics}
        seed={seed}
        onSeedChange={setSeed}
        tableCaption={tableData.caption}
        tableColumns={tableData.columns}
        tableRows={tableData.rows}
        hideProvenance
      />
    </section>
  );
};
