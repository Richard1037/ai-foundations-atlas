import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
        label: 'Balanced 1:1 (d\'=1.6, τ=1.2)',
        kind: 'controlled',
        values: { threshold: 1.2, negRatio: 1, dPrime: 1.6, costIdx: 1 },
      },
      {
        label: 'Skew 1:20 (FP:FN = 1:50)',
        kind: 'equal-budget',
        values: { threshold: 1.2, negRatio: 20, dPrime: 1.6, costIdx: 2 },
      },
      {
        label: 'Skew 1:20 (FP:FN = 1:1)',
        kind: 'counterexample',
        values: { threshold: 1.2, negRatio: 20, dPrime: 1.6, costIdx: 0 },
      },
    ],
    []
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
      { key: 'precision', label: 'Precision', value: `${(metrics.precision * 100).toFixed(1)}%` },
      { key: 'recall', label: 'Recall', value: `${(metrics.recall * 100).toFixed(1)}%` },
      { key: 'expected_cost', label: 'Expected cost/sample', value: Number(metrics.expectedCost.toFixed(4)) },
    ],
    [metrics]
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
        ctx.fillText('— Negative (density)', 14, 15);
        ctx.fillStyle = colors.plot3;
        ctx.fillText('— Positive (density)', 152, 15);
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
      'ROC (ranking)',
      'FPR →',
      metrics.rocAuc,
      'diag'
    );

    drawCurve(
      prRef.current,
      metrics.prPts.map((p) => ({ x: p.r, y: p.p })),
      { x: metrics.recall, y: metrics.precision },
      colors.plot2,
      'PR (prevalence-aware)',
      'Recall →',
      metrics.prAuc,
      metrics.prevalence,
      `π = ${metrics.prevalence.toFixed(3)}`
    );
  }, [colors, metrics, threshold, dPrime]);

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
            Interactive Lab: Ranking Separation, Prevalence &amp; Decision Cost
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed">
            Score model: <InlineMath tex="S_- \sim \mathcal{N}(0, 1),\; S_+ \sim \mathcal{N}(d', 1)" />. ROC-AUC measures ranking separation (<InlineMath tex="\Pr(S_+ > S_-)" />); Precision and expected cost shift with prevalence <InlineMath tex="\pi" />.
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[13px] shrink-0">
          <span className="text-[var(--muted)] mr-1">FP:FN cost</span>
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
              Decision threshold (<InlineMath tex="\tau" />)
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
              Imbalance (<InlineMath tex="N_+ : N_-" />)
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
              Separability (<InlineMath tex="d'" />)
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
            <div className="text-[var(--muted)]">TP (Hit)</div>
            <div className="text-[15px] font-semibold text-[var(--plot-3)]">{metrics.tp}</div>
          </div>
          <div className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]">
            <div className="text-[var(--muted)]">FP (False alarm)</div>
            <div className="text-[15px] font-semibold text-[var(--plot-2)]">{metrics.fp}</div>
          </div>
          <div className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]">
            <div className="text-[var(--muted)]">FN (Miss)</div>
            <div className="text-[15px] font-semibold text-[var(--plot-4)]">{metrics.fn}</div>
          </div>
          <div className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]">
            <div className="text-[var(--muted)]">TN (Correct neg)</div>
            <div className="text-[15px] font-semibold text-[var(--fg)]">{metrics.tn}</div>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px] font-mono tabular-nums text-[var(--muted)]">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            Precision: <strong className="text-[var(--fg)]">{(metrics.precision * 100).toFixed(1)}%</strong>
          </span>
          <span>
            Recall: <strong className="text-[var(--fg)]">{(metrics.recall * 100).toFixed(1)}%</strong>
          </span>
          <span>
            <InlineMath tex="F_1" />:{' '}
            <strong className="text-[var(--fg)]">{metrics.f1.toFixed(3)}</strong>
          </span>
          <span>
            FPR: <strong className="text-[var(--fg)]">{(metrics.fpr * 100).toFixed(1)}%</strong>
          </span>
          <span>
            Random PR baseline π:{' '}
            <strong className="text-[var(--fg)]">{metrics.prevalence.toFixed(3)}</strong>
          </span>
          <span>
            Expected cost/sample:{' '}
            <strong className="text-[var(--fg)]">{metrics.expectedCost.toFixed(3)}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-sans">
          <span className="text-[var(--muted)] font-medium">
            {negRatio >= 10 && metrics.rocAuc - metrics.prAuc > 0.35
              ? 'Low prevalence: ranking stays strong while Precision drops'
              : 'Compare prevalence-invariant ROC with cost-aware operating point'}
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
        tableCaption={`Threshold operating-point sweep (d'=${dPrime.toFixed(1)}, ratio=1:${negRatio}, cost=${COST_PRESETS[costIdx].label})`}
        tableColumns={['tau', 'TPR', 'FPR', 'Precision', 'F1', 'Expected cost']}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
