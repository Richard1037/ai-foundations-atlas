import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';
import { computeGaussianRocPr, normalPdf } from '../../lib/labMath';
import {
  LabWorkflowPanel,
  ProvenanceNote,
  type LabExperimentPreset,
} from './LabWorkflow';

const COST_PRESETS: Array<{ label: string; fpCost: number; fnCost: number }> = [
  { label: '1:1', fpCost: 1, fnCost: 1 },
  { label: '1:10', fpCost: 1, fnCost: 10 },
  { label: '1:50', fpCost: 1, fnCost: 50 },
];

export const EvaluationRigorLab: React.FC = () => {
  const { locale } = useLocale();
  const isZh = locale === 'zh';
  const t = useCallback(<T,>(en: T, zh: T): T => (isZh ? zh : en), [isZh]);
  const colors = useThemeColors();
  const distRef = useRef<HTMLCanvasElement>(null);
  const rocRef = useRef<HTMLCanvasElement>(null);
  const prRef = useRef<HTMLCanvasElement>(null);

  const [threshold, setThreshold] = useState(1.2);
  const [negRatio, setNegRatio] = useState(20); // 1 : negRatio
  const [dPrime, setDPrime] = useState(1.6);
  const [costIdx, setCostIdx] = useState(1); // default 1:10

  const { fpCost, fnCost } = COST_PRESETS[costIdx];

  const metrics = useMemo(
    () => computeGaussianRocPr(dPrime, negRatio, threshold, fpCost, fnCost),
    [dPrime, negRatio, threshold, fpCost, fnCost]
  );

  const presets: LabExperimentPreset[] = useMemo(
    () => [
      {
        label: isZh ? "平衡 1:1（d'=1.6，τ=1.2）" : "Balanced 1:1 (d'=1.6, τ=1.2)",
        kind: 'controlled',
        values: { threshold: 1.2, negRatio: 1, dPrime: 1.6, costIdx: 1 },
      },
      {
        label: isZh ? '偏斜 1:20（FP:FN = 1:50）' : 'Skew 1:20 (FP:FN = 1:50)',
        kind: 'equal-budget',
        values: { threshold: 1.2, negRatio: 20, dPrime: 1.6, costIdx: 2 },
      },
      {
        label: isZh ? '偏斜 1:20（FP:FN = 1:1）' : 'Skew 1:20 (FP:FN = 1:1)',
        kind: 'counterexample',
        values: { threshold: 1.2, negRatio: 20, dPrime: 1.6, costIdx: 0 },
      },
    ],
    [isZh]
  );

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (typeof values.threshold === 'number') setThreshold(values.threshold);
    if (typeof values.negRatio === 'number') setNegRatio(Math.max(1, Math.min(20, Math.round(values.negRatio))));
    if (typeof values.dPrime === 'number') setDPrime(values.dPrime);
    if (typeof values.costIdx === 'number' && values.costIdx >= 0 && values.costIdx < COST_PRESETS.length) {
      setCostIdx(Math.round(values.costIdx));
    }
  }, []);

  const configSnapshot = useMemo(
    () => ({
      threshold: Number(threshold.toFixed(2)),
      negRatio,
      dPrime: Number(dPrime.toFixed(1)),
      costRatio: COST_PRESETS[costIdx].label,
    }),
    [threshold, negRatio, dPrime, costIdx]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'roc_auc', label: 'ROC-AUC', value: Number(metrics.rocAuc.toFixed(4)) },
      { key: 'pr_auc', label: 'PR-AUC', value: Number(metrics.prAuc.toFixed(4)) },
      { key: 'precision', label: isZh ? '精确率' : 'Precision', value: `${(metrics.precision * 100).toFixed(1)}%` },
      { key: 'recall', label: isZh ? '召回率' : 'Recall', value: `${(metrics.recall * 100).toFixed(1)}%` },
      {
        key: 'expected_cost',
        label: isZh ? '单样本期望代价' : 'Expected cost/sample',
        value: Number(metrics.expectedCost.toFixed(4)),
      },
    ],
    [isZh, metrics]
  );

  const tableRows = useMemo(() => {
    return [-1.0, -0.2, 0.6, 1.2, 1.8, 2.4, 3.0].map((tau) => {
      const m = computeGaussianRocPr(dPrime, negRatio, tau, fpCost, fnCost);
      return [
        tau.toFixed(1),
        `${(m.tpr * 100).toFixed(1)}%`,
        `${(m.fpr * 100).toFixed(1)}%`,
        `${(m.precision * 100).toFixed(1)}%`,
        m.f1,
        m.expectedCost,
      ];
    });
  }, [dPrime, negRatio, fpCost, fnCost]);

  const draw = useCallback(() => {
    // 1. Score Distributions
    const dc = distRef.current;
    if (dc) {
      const dpr = window.devicePixelRatio || 1;
      const rect = dc.getBoundingClientRect();
      dc.width = Math.max(1, Math.floor(rect.width * dpr));
      dc.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = dc.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 16, r: 16, t: 22, b: 26 };
        const xMin = -3.2;
        const xMax = 5.4;
        const toX = (x: number) => pad.l + ((x - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);
        const toY = (d: number) => H - pad.b - (d / 0.44) * (H - pad.t - pad.b);

        ctx.strokeStyle = colors.plot2;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const x = xMin + ((xMax - xMin) * i) / 140;
          const px = toX(x);
          const py = toY(normalPdf(x, 0, 1));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.strokeStyle = colors.plot3;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const x = xMin + ((xMax - xMin) * i) / 140;
          const px = toX(x);
          const py = toY(normalPdf(x, dPrime, 1));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        const tx = toX(threshold);
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(tx, pad.t);
        ctx.lineTo(tx, H - pad.b);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '12px JetBrains Mono, monospace';
        ctx.fillStyle = colors.accent;
        ctx.fillText(`τ=${threshold.toFixed(1)}`, Math.min(W - 58, Math.max(8, tx + 5)), pad.t + 12);
        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = colors.plot2;
        ctx.fillText(isZh ? '— 负类（密度）' : '— Negative (density)', 14, 15);
        ctx.fillStyle = colors.plot3;
        ctx.fillText(isZh ? '— 正类（密度）' : '— Positive (density)', isZh ? 124 : 152, 15);
      }
    }

    const drawCurve = (
      canvas: HTMLCanvasElement | null,
      pts: Array<{ x: number; y: number }>,
      cur: { x: number; y: number },
      color: string,
      title: string,
      xLabel: string,
      auc: number,
      baseline: 'diag' | number,
      baselineLabel?: string
    ) => {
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

      const pad = { l: 34, r: 12, t: 22, b: 26 };
      const px = (x: number) => pad.l + x * (W - pad.l - pad.r);
      const py = (y: number) => pad.t + (1 - y) * (H - pad.t - pad.b);

      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad.l, pad.t, W - pad.l - pad.r, H - pad.t - pad.b);

      // Baseline
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = colors.muted;
      ctx.beginPath();
      if (baseline === 'diag') {
        ctx.moveTo(px(0), py(0));
        ctx.lineTo(px(1), py(1));
      } else {
        ctx.moveTo(px(0), py(baseline));
        ctx.lineTo(px(1), py(baseline));
      }
      ctx.stroke();
      ctx.restore();

      if (baselineLabel && typeof baseline === 'number') {
        ctx.font = '12px JetBrains Mono, monospace';
        ctx.fillStyle = colors.muted;
        const labelY = baseline > 0.2 ? py(baseline) + 14 : py(baseline) - 6;
        ctx.fillText(baselineLabel, W - 102, Math.max(pad.t + 12, Math.min(H - pad.b - 4, labelY)));
      }

      // Curve
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      pts.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(px(pt.x), py(pt.y));
        else ctx.lineTo(px(pt.x), py(pt.y));
      });
      ctx.stroke();

      // Current operating point
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(px(cur.x), py(cur.y), 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '12px Inter, sans-serif';
      ctx.fillStyle = colors.fg;
      ctx.fillText(title, pad.l, 15);
      ctx.font = '12px JetBrains Mono, monospace';
      ctx.fillStyle = color;
      ctx.fillText(`AUC ${auc.toFixed(2)}`, W - 78, 15);
      ctx.font = '12px Inter, sans-serif';
      ctx.fillStyle = colors.muted;
      ctx.fillText(xLabel, pad.l + (W - pad.l - pad.r) / 2 - 18, H - 7);
    };

    drawCurve(
      rocRef.current,
      metrics.rocPts.map((p) => ({ x: p.fpr, y: p.tpr })),
      { x: metrics.fpr, y: metrics.tpr },
      colors.plot1,
      isZh ? 'ROC（排序能力）' : 'ROC (ranking)',
      'FPR →',
      metrics.rocAuc,
      'diag'
    );

    drawCurve(
      prRef.current,
      metrics.prPts.map((p) => ({ x: p.r, y: p.p })),
      { x: metrics.recall, y: metrics.precision },
      colors.plot2,
      isZh ? 'PR（先验敏感）' : 'PR (prevalence-aware)',
      isZh ? '召回率 →' : 'Recall →',
      metrics.prAuc,
      metrics.prevalence,
      `π = ${metrics.prevalence.toFixed(3)}`
    );
  }, [colors, isZh, metrics, threshold, dPrime]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {t(
              'Interactive Lab: Ranking Separation, Prevalence & Decision Cost',
              '交互实验：排序分离度、类别先验与决策代价'
            )}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed">
            {isZh ? (
              <>
                得分模型：<InlineMath tex="S_- \sim \mathcal{N}(0, 1),\; S_+ \sim \mathcal{N}(d', 1)" />。ROC-AUC 衡量排序分离度（<InlineMath tex="\Pr(S_+ > S_-)" />）；精确率与期望代价随正类先验 <InlineMath tex="\pi" /> 变化。
              </>
            ) : (
              <>
                Score model: <InlineMath tex="S_- \sim \mathcal{N}(0, 1),\; S_+ \sim \mathcal{N}(d', 1)" />. ROC-AUC measures ranking separation (<InlineMath tex="\Pr(S_+ > S_-)" />); Precision and expected cost shift with prevalence <InlineMath tex="\pi" />.
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[13px] shrink-0">
          <span className="text-[var(--muted)] mr-1">{t('FP:FN cost', 'FP:FN 代价')}</span>
          {COST_PRESETS.map((preset, idx) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setCostIdx(idx)}
              className={`ui-transition px-2.5 py-1 rounded-md border text-[13px] font-mono tabular-nums cursor-pointer whitespace-nowrap ${
                costIdx === idx
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)] font-medium'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {t('Decision threshold', '决策阈值')} (<InlineMath tex="\tau" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{threshold.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="-1.5"
            max="3.8"
            step="0.1"
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {t('Imbalance', '类别不平衡')} (<InlineMath tex="N_+ : N_-" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">
              1 : {negRatio} (π = {(metrics.prevalence * 100).toFixed(1)}%)
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="20"
            step="1"
            value={negRatio}
            onChange={(e) => setNegRatio(parseInt(e.target.value, 10))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {t('Separability', '可分性')} (<InlineMath tex="d'" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{dPrime.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="0.6"
            max="3.0"
            step="0.1"
            value={dPrime}
            onChange={(e) => setDPrime(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <canvas ref={distRef} className="w-full h-40 rounded-lg border border-[var(--border)] block" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <canvas ref={rocRef} className="w-full h-52 rounded-lg border border-[var(--border)] block" />
          <canvas ref={prRef} className="w-full h-52 rounded-lg border border-[var(--border)] block" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[13px] font-mono tabular-nums">
          <div className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]">
            <div className="text-[var(--muted)]">{t('TP (Hit)', 'TP（命中）')}</div>
            <div className="text-[15px] font-semibold text-[var(--plot-3)]">{metrics.tp}</div>
          </div>
          <div className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]">
            <div className="text-[var(--muted)]">{t('FP (False alarm)', 'FP（误报）')}</div>
            <div className="text-[15px] font-semibold text-[var(--plot-2)]">{metrics.fp}</div>
          </div>
          <div className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]">
            <div className="text-[var(--muted)]">{t('FN (Miss)', 'FN（漏报）')}</div>
            <div className="text-[15px] font-semibold text-[var(--plot-4)]">{metrics.fn}</div>
          </div>
          <div className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]">
            <div className="text-[var(--muted)]">{t('TN (Correct neg)', 'TN（正确拒绝）')}</div>
            <div className="text-[15px] font-semibold text-[var(--fg)]">{metrics.tn}</div>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px] font-mono tabular-nums text-[var(--muted)]">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            {t('Precision:', '精确率：')} <strong className="text-[var(--fg)]">{(metrics.precision * 100).toFixed(1)}%</strong>
          </span>
          <span>
            {t('Recall:', '召回率：')} <strong className="text-[var(--fg)]">{(metrics.recall * 100).toFixed(1)}%</strong>
          </span>
          <span>
            <InlineMath tex="F_1" />:{' '}
            <strong className="text-[var(--fg)]">{metrics.f1.toFixed(3)}</strong>
          </span>
          <span>
            FPR: <strong className="text-[var(--fg)]">{(metrics.fpr * 100).toFixed(1)}%</strong>
          </span>
          <span>
            {t('Random PR baseline π:', '随机 PR 基线 π：')}{' '}
            <strong className="text-[var(--fg)]">{metrics.prevalence.toFixed(3)}</strong>
          </span>
          <span>
            {t('Expected cost/sample:', '单样本期望代价：')}{' '}
            <strong className="text-[var(--fg)]">{metrics.expectedCost.toFixed(3)}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-sans">
          <span className="text-[var(--muted)] font-medium">
            {negRatio >= 10 && metrics.rocAuc - metrics.prAuc > 0.35
              ? t(
                  'Low prevalence: ranking stays strong while Precision drops',
                  '低正类先验：排序能力依然良好，但精确率显著下降'
                )
              : t(
                  'Compare prevalence-invariant ROC with cost-aware operating point',
                  '对比先验不变的 ROC 与考虑代价的工作点'
                )}
          </span>
          <ProvenanceNote kind="parametric" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-1-4"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        presets={presets}
        currentMetrics={currentMetrics}
        tableCaption={
          isZh
            ? `阈值工作点扫描（d'=${dPrime.toFixed(1)}，ratio=1:${negRatio}，cost=${COST_PRESETS[costIdx].label}）`
            : `Threshold operating-point sweep (d'=${dPrime.toFixed(1)}, ratio=1:${negRatio}, cost=${COST_PRESETS[costIdx].label})`
        }
        tableColumns={
          isZh
            ? ['tau', 'TPR', 'FPR', '精确率', 'F1', '期望代价']
            : ['tau', 'TPR', 'FPR', 'Precision', 'F1', 'Expected cost']
        }
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
