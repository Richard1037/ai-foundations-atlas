import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';
import { runNumpyMlpStepDemo } from '../../lib/stage0Math';
import {
  LabWorkflowPanel,
  ProvenanceNote,
  type LabExperimentPreset,
} from './LabWorkflow';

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

const SEEDS = [7, 42, 19] as const;

const LOOP_PHASES = [
  {
    id: 'forward',
    num: '1',
    label: 'forward',
    labelZh: '前向传播',
    hint: ['Use the current weights to predict every example in the batch.', '用当前权重算出这一批样本的预测。'],
  },
  {
    id: 'loss',
    num: '2',
    label: 'loss',
    labelZh: '计算损失',
    hint: ['Compare predictions with the labels and average the penalty.', '把预测和标签对照，算出平均损失。'],
  },
  {
    id: 'zero_grad',
    num: '3',
    label: 'clear gradients',
    labelZh: '梯度清零',
    hint: ['Start with a clean slate unless the next step is meant to combine batches.', '除非要合并几批结果，否则先把上一轮留下的梯度清掉。'],
  },
  {
    id: 'backward',
    num: '4',
    label: 'backward',
    labelZh: '反向传播',
    hint: ['Trace each contribution to the loss back to the weights.', '从损失往回找，看每个权重对它的影响。'],
  },
  {
    id: 'step',
    num: '5',
    label: 'step',
    labelZh: '参数更新',
    hint: ['Adjust the weights once using the gradients you just collected.', '用刚才得到的梯度调整一次权重。'],
  },
] as const;

export const Stage0NumpyTorchLab: React.FC = () => {
  const { locale } = useLocale();
  const isZh = locale === 'zh';
  const t = useCallback(<T,>(en: T, zh: T): T => (isZh ? zh : en), [isZh]);
  const colors = useThemeColors();
  const boundaryRef = useRef<HTMLCanvasElement>(null);
  const curveRef = useRef<HTMLCanvasElement>(null);

  const [seed, setSeed] = useState<number>(7);
  const [activation, setActivation] = useState<'tanh' | 'sigmoid'>('tanh');
  const [lr, setLr] = useState<number>(0.3);
  const [batchSize, setBatchSize] = useState<number>(16);
  const [activeSteps, setActiveSteps] = useState<number>(80);
  const [selectedPhase, setSelectedPhase] = useState<number>(0);

  const demo = useMemo(
    () => runNumpyMlpStepDemo(seed, lr, activeSteps, batchSize, activation),
    [seed, lr, activeSteps, batchSize, activation]
  );

  const fullDemo = useMemo(
    () => runNumpyMlpStepDemo(seed, lr, 80, batchSize, activation),
    [seed, lr, batchSize, activation]
  );

  const latestSnap = demo.snapshots[demo.snapshots.length - 1];

  const drawBoundary = useCallback(() => {
    const canvas = boundaryRef.current;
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
    const xMin = -2.2;
    const xMax = 2.2;
    const yMin = -2.2;
    const yMax = 2.2;
    const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const toY = (y: number) => ((yMax - y) / (yMax - yMin)) * H;

    const bgRgb = parseColor(colors.bg);
    const c1 = parseColor(colors.plot1);
    const c0 = parseColor(colors.plot2);
    const grid = 44;
    const cw = W / grid;
    const ch = H / grid;

    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const x1 = xMin + ((gx + 0.5) / grid) * (xMax - xMin);
        const x2 = yMax - ((gy + 0.5) / grid) * (yMax - yMin);
        const p = demo.predict(x1, x2);
        const target = p >= 0.5 ? c1 : c0;
        const alpha = Math.abs(p - 0.5) * 0.54 + 0.05;
        const r = Math.round(bgRgb[0] * (1 - alpha) + target[0] * alpha);
        const g = Math.round(bgRgb[1] * (1 - alpha) + target[1] * alpha);
        const b = Math.round(bgRgb[2] * (1 - alpha) + target[2] * alpha);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(gx * cw, gy * ch, cw + 0.8, ch + 0.8);
      }
    }

    for (const s of demo.trainSamples) {
      ctx.beginPath();
      ctx.arc(toX(s.x1), toY(s.x2), 3.6, 0, Math.PI * 2);
      ctx.fillStyle = s.label === 1 ? colors.plot1 : colors.plot2;
      ctx.fill();
      ctx.strokeStyle = colors.bg;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (const s of demo.valSamples) {
      ctx.beginPath();
      ctx.arc(toX(s.x1), toY(s.x2), 4.4, 0, Math.PI * 2);
      ctx.fillStyle = colors.bg;
      ctx.fill();
      ctx.strokeStyle = s.label === 1 ? colors.plot1 : colors.plot2;
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }

    if (latestSnap) {
      const fx = latestSnap.forwardSample;
      ctx.strokeStyle = colors.plot4;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(toX(fx.x1), toY(fx.x2), 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    const legendText = isZh
      ? `MLP 2→8→1 (${activation}) · 第 ${activeSteps} 步`
      : `MLP 2→8→1 (${activation}) · step ${activeSteps}`;
    ctx.font = '11px Inter, sans-serif';
    const legendW = Math.max(198, ctx.measureText(legendText).width + 16);
    ctx.fillStyle = colors.bg;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(8, 8, legendW, 22);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, legendW, 22);
    ctx.fillStyle = colors.fg;
    ctx.fillText(legendText, 15, 23);
  }, [activation, activeSteps, colors, demo, isZh, latestSnap]);

  const drawCurve = useCallback(() => {
    const canvas = curveRef.current;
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

    ctx.strokeStyle = colors.borderStrong;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + ph);
    ctx.lineTo(padL + pw, padT + ph);
    ctx.stroke();

    const maxLoss = Math.max(0.8, ...fullDemo.lossHistory, ...fullDemo.valLossHistory);
    const tx = (i: number) => padL + (i / Math.max(1, fullDemo.lossHistory.length - 1)) * pw;
    const ty = (v: number) => padT + ph - (Math.min(maxLoss, v) / maxLoss) * ph;

    // Faded full trajectory preview
    ctx.strokeStyle = colors.borderStrong;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    fullDemo.lossHistory.forEach((v, i) => {
      if (i === 0) ctx.moveTo(tx(i), ty(v));
      else ctx.lineTo(tx(i), ty(v));
    });
    ctx.stroke();

    // Active train loss
    ctx.strokeStyle = colors.plot1;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    demo.lossHistory.forEach((v, i) => {
      if (i === 0) ctx.moveTo(tx(i), ty(v));
      else ctx.lineTo(tx(i), ty(v));
    });
    ctx.stroke();

    // Active val loss
    ctx.strokeStyle = colors.plot2;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    demo.valLossHistory.forEach((v, i) => {
      if (i === 0) ctx.moveTo(tx(i), ty(v));
      else ctx.lineTo(tx(i), ty(v));
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Active step marker
    const curIdx = Math.max(0, activeSteps - 1);
    ctx.strokeStyle = colors.plot4;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tx(curIdx), padT);
    ctx.lineTo(tx(curIdx), padT + ph);
    ctx.stroke();

    ctx.fillStyle = colors.fg;
    ctx.font = '11.5px Inter, sans-serif';
    ctx.fillText(
      isZh ? '80 步小批量训练的 BCE 损失轨迹' : 'BCE loss trajectory across 80 mini-batch steps',
      padL,
      16
    );
    ctx.fillStyle = colors.muted;
    ctx.font = '10.5px JetBrains Mono, monospace';
    ctx.fillText(maxLoss.toFixed(2), 6, padT + 8);
    ctx.fillText('0.00', 10, padT + ph + 3);
    ctx.fillText(
      isZh ? `第 ${activeSteps} / 80 步` : `Step ${activeSteps} / 80`,
      padL + pw / 2 - 34,
      H - 10
    );

    ctx.fillStyle = colors.plot1;
    ctx.fillText(isZh ? '─ 训练' : '─ Train', padL + pw - 68, padT + 14);
    ctx.fillStyle = colors.plot2;
    ctx.fillText(isZh ? '-- 验证' : '-- Val', padL + pw - 68, padT + 29);
  }, [activeSteps, colors, demo.lossHistory, demo.valLossHistory, fullDemo.lossHistory, fullDemo.valLossHistory, isZh]);

  useEffect(() => {
    drawBoundary();
    drawCurve();
    window.addEventListener('resize', drawBoundary);
    window.addEventListener('resize', drawCurve);
    return () => {
      window.removeEventListener('resize', drawBoundary);
      window.removeEventListener('resize', drawCurve);
    };
  }, [drawBoundary, drawCurve]);

  const segBtn = (active: boolean) =>
    `ui-transition px-2.5 py-1.5 text-[13px] font-medium cursor-pointer border-0 ${
      active
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'bg-transparent text-[var(--muted)] hover:text-[var(--fg)]'
    }`;

  const presets: LabExperimentPreset[] = useMemo(
    () => [
      {
        label: isZh ? 'sigmoid 对比 tanh（相同 B、η）' : 'Sigmoid vs. tanh (same B, η)',
        kind: 'controlled',
        values: { seed: 7, activation: 'sigmoid', lr: 0.3, batchSize: 16, activeSteps: 80 },
      },
      {
        label: isZh ? '小批量 B=8（80 步）' : 'Small batch B=8 (80 steps)',
        kind: 'equal-budget',
        values: { seed: 7, activation: 'tanh', lr: 0.3, batchSize: 8, activeSteps: 80 },
      },
      {
        label: isZh ? '极小学习率 η=0.05（欠训练）' : 'Tiny LR η=0.05 (under-trained)',
        kind: 'counterexample',
        values: { seed: 7, activation: 'tanh', lr: 0.05, batchSize: 16, activeSteps: 80 },
      },
    ],
    [isZh]
  );

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (typeof values.seed === 'number') setSeed(values.seed);
    if (values.activation === 'tanh' || values.activation === 'sigmoid') setActivation(values.activation);
    if (typeof values.lr === 'number') setLr(values.lr);
    if (typeof values.batchSize === 'number') setBatchSize(values.batchSize);
    if (typeof values.activeSteps === 'number') setActiveSteps(values.activeSteps);
  }, []);

  const configSnapshot = useMemo(
    () => ({ seed, activation, lr, batchSize, activeSteps }),
    [seed, activation, lr, batchSize, activeSteps]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'final_loss', label: isZh ? '最终 BCE' : 'Final BCE', value: Number(demo.finalLoss.toFixed(4)) },
      { key: 'train_acc', label: isZh ? '训练准确率' : 'Train acc', value: `${(demo.trainAcc * 100).toFixed(1)}%` },
      { key: 'val_acc', label: isZh ? '验证准确率' : 'Val acc', value: `${(demo.valAcc * 100).toFixed(1)}%` },
      {
        key: 'grad_norm',
        label: '||gW1||',
        value: Number((latestSnap?.gradNormW1 ?? 0).toFixed(4)),
      },
    ],
    [demo.finalLoss, demo.trainAcc, demo.valAcc, isZh, latestSnap]
  );

  const tableData = useMemo(() => {
    const n = demo.snapshots.length;
    const idxs = Array.from(
      new Set(Array.from({ length: Math.min(8, n) }, (_, k) => Math.round((k * (n - 1)) / Math.max(1, Math.min(8, n) - 1))))
    );
    return {
      caption: isZh
        ? `小批量 MLP 训练检查点（${activation}，B=${batchSize}，seed=${seed}）`
        : `Mini-batch MLP training checkpoints (${activation}, B=${batchSize}, seed=${seed})`,
      columns: isZh
        ? ['步数', '训练 BCE', '验证 BCE', '||gW1||', '最大参数变化']
        : ['Step', 'Train BCE', 'Val BCE', '||gW1||', 'Max param delta'],
      rows: idxs.map((i) => {
        const snap = demo.snapshots[i];
        return [
          i + 1,
          demo.lossHistory[i] ?? snap?.loss ?? 0,
          demo.valLossHistory[i] ?? 0,
          snap?.gradNormW1 ?? 0,
          snap?.maxDeltaParam ?? 0,
        ];
      }),
    };
  }, [activation, batchSize, demo.lossHistory, demo.snapshots, demo.valLossHistory, isZh, seed]);

  const phaseValue = (id: string) => {
    if (!latestSnap) return '0.00';
    switch (id) {
      case 'forward':
        return `p=${latestSnap.forwardSample.prob.toFixed(2)}`;
      case 'loss':
        return `L=${latestSnap.loss.toFixed(3)}`;
      case 'zero_grad':
        return 'g=0';
      case 'backward':
        return `‖gW1‖=${latestSnap.gradNormW1.toFixed(2)}`;
      default:
        return `Δ=${latestSnap.maxDeltaParam.toFixed(3)}`;
    }
  };

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] space-y-1">
        <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
          {t(
            'Interactive Lab: Vectorized 2-Layer MLP & 5-Step Training Loop',
            '交互实验：向量化两层 MLP 与五步训练循环'
          )}
        </h3>
        <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed">
          {isZh ? (
            <>
              使用 <InlineMath tex="\hat{z} = W_2\,\phi(W_1 x + b_1) + b_2" /> 与精确小批量{' '}
              <InlineMath tex="\text{BCEWithLogits}" /> 更新拟合非线性传感器同心环。
            </>
          ) : (
            <>
              Non-linear sensor rings fit with <InlineMath tex="\hat{z} = W_2\,\phi(W_1 x + b_1) + b_2" /> using exact
              mini-batch <InlineMath tex="\text{BCEWithLogits}" /> updates.
            </>
          )}
        </p>
      </div>

      <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
          role="group"
          aria-label={t('Hidden activation', '隐藏层激活函数')}
        >
          <button type="button" onClick={() => setActivation('tanh')} className={segBtn(activation === 'tanh')}>
            tanh
          </button>
          <button type="button" onClick={() => setActivation('sigmoid')} className={segBtn(activation === 'sigmoid')}>
            sigmoid
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[13px]">
          <div
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
            role="group"
            aria-label={t('Batch size', '批量大小')}
          >
            {[8, 16, 32].map((bs) => (
              <button key={bs} type="button" onClick={() => setBatchSize(bs)} className={segBtn(batchSize === bs)}>
                B={bs}
              </button>
            ))}
          </div>

          <div
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
            role="group"
            aria-label={t('Fixed seed', '固定随机种子')}
          >
            {SEEDS.map((s) => (
              <button key={s} type="button" onClick={() => setSeed(s)} className={segBtn(seed === s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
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
            max="0.60"
            step="0.05"
            value={lr}
            onChange={(e) => setLr(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">{t('Training step', '训练步数')}</span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{activeSteps} / 80</span>
          </div>
          <input
            type="range"
            min="1"
            max="80"
            step="1"
            value={activeSteps}
            onChange={(e) => setActiveSteps(parseInt(e.target.value, 10))}
            className="w-full"
          />
        </label>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <canvas ref={boundaryRef} className="w-full h-64 rounded-lg border border-[var(--border)] block" />
        <canvas ref={curveRef} className="w-full h-64 rounded-lg border border-[var(--border)] block" />
      </div>

      {/* Interactive 5-step PyTorch loop trace strip */}
      <div className="px-4 sm:px-5 pb-4 space-y-2">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {LOOP_PHASES.map((phase, idx) => (
            <button
              key={phase.id}
              type="button"
              onClick={() => setSelectedPhase(idx)}
              className={`ui-transition text-left px-3 py-2 rounded-lg border cursor-pointer ${
                selectedPhase === idx
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--fg)]'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              <div className="text-[13px] font-medium">
                {phase.num}. {isZh ? phase.labelZh : phase.label}
              </div>
              <div className="text-[13px] font-mono tabular-nums text-[var(--fg)] mt-0.5">
                {phaseValue(phase.id)}
              </div>
            </button>
          ))}
        </div>
        <div className="p-3 text-sm text-[var(--muted)]" aria-live="polite">
          {LOOP_PHASES[selectedPhase].hint[isZh ? 1 : 0]}
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[var(--muted)]">
          <span>
            {t('Loss:', '损失：')} <strong className="text-[var(--fg)]">{demo.initialLoss.toFixed(3)} → {demo.finalLoss.toFixed(3)}</strong>
          </span>
          <span>
            {t('Train acc:', '训练准确率：')} <strong className="text-[var(--plot-3)]">{(demo.trainAcc * 100).toFixed(1)}%</strong>
          </span>
          <span>
            {t('Val acc:', '验证准确率：')} <strong className="text-[var(--fg)]">{(demo.valAcc * 100).toFixed(1)}%</strong>
          </span>
        </div>
        <ProvenanceNote kind="computed" note={isZh ? `固定种子 ${seed}` : `Fixed seed ${seed}`} />
      </div>

      <LabWorkflowPanel
        labId="lab-0-3"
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
