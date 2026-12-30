import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';

function normalPdf(x: number, mu: number, sigma = 1): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

// Fast error function approximation (Abramowitz & Stegun)
function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(x: number, mu: number, sigma = 1): number {
  return 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
}

export const EvaluationRigorLab: React.FC = () => {
  const colors = useThemeColors();
  const distRef = useRef<HTMLCanvasElement>(null);
  const rocRef = useRef<HTMLCanvasElement>(null);
  const prRef = useRef<HTMLCanvasElement>(null);

  const [threshold, setThreshold] = useState(1.2);
  const [negRatio, setNegRatio] = useState(20); // 1 : negRatio
  const [dPrime, setDPrime] = useState(1.6);

  const nPos = 100;
  const nNeg = nPos * negRatio;

  // Exact analytic rates from Gaussian score model: Neg ~ N(0,1), Pos ~ N(d',1)
  const metrics = useMemo(() => {
    const tpr = 1 - normalCdf(threshold, dPrime, 1);
    const fpr = 1 - normalCdf(threshold, 0, 1);
    const tp = Math.round(nPos * tpr);
    const fn = nPos - tp;
    const fp = Math.round(nNeg * fpr);
    const tn = nNeg - fp;
    const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
    const recall = tpr;
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

    // Sweep thresholds for exact ROC and PR curves
    const rocPts: Array<{ fpr: number; tpr: number }> = [{ fpr: 0, tpr: 0 }];
    const prPts: Array<{ r: number; p: number }> = [];
    for (let t = 6.0; t >= -4.0; t -= 0.08) {
      const rTpr = 1 - normalCdf(t, dPrime, 1);
      const rFpr = 1 - normalCdf(t, 0, 1);
      rocPts.push({ fpr: rFpr, tpr: rTpr });
      const denom = nPos * rTpr + nNeg * rFpr;
      if (denom > 1e-6) {
        prPts.push({ r: rTpr, p: (nPos * rTpr) / denom });
      }
    }
    rocPts.push({ fpr: 1, tpr: 1 });

    let rocAuc = 0;
    for (let i = 1; i < rocPts.length; i++) {
      rocAuc += (rocPts[i].fpr - rocPts[i - 1].fpr) * 0.5 * (rocPts[i].tpr + rocPts[i - 1].tpr);
    }

    let prAuc = 0;
    for (let i = 1; i < prPts.length; i++) {
      prAuc += (prPts[i].r - prPts[i - 1].r) * 0.5 * (prPts[i].p + prPts[i - 1].p);
    }

    return { tp, fn, fp, tn, tpr, fpr, precision, recall, f1, rocPts, prPts, rocAuc, prAuc };
  }, [threshold, nPos, nNeg, dPrime]);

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

        // Neg curve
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

        // Pos curve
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

        // Threshold line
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

    // Helper for ROC & PR unit squares
    const drawCurve = (
      canvas: HTMLCanvasElement | null,
      pts: Array<{ x: number; y: number }>,
      cur: { x: number; y: number },
      color: string,
      title: string,
      xLabel: string,
      auc: number,
      baseline: 'diag' | number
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

      // Curve
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      pts.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(px(pt.x), py(pt.y));
        else ctx.lineTo(px(pt.x), py(pt.y));
      });
      ctx.stroke();

      // Current point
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
      'ROC',
      'FPR →',
      metrics.rocAuc,
      'diag'
    );

    drawCurve(
      prRef.current,
      metrics.prPts.map((p) => ({ x: p.r, y: p.p })),
      { x: metrics.recall, y: metrics.precision },
      colors.plot2,
      'PR',
      'Recall →',
      metrics.prAuc,
      nPos / (nPos + nNeg)
    );
  }, [colors, metrics, threshold, dPrime, nPos, nNeg]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] space-y-1">
        <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
          Interactive Lab: Thresholds, Class Imbalance &amp; ROC vs. PR-AUC
        </h3>
        <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed">
          Score model: <InlineMath tex="S_- \sim \mathcal{N}(0, 1),\; S_+ \sim \mathcal{N}(d', 1)" />. Slide <InlineMath tex="N_+ : N_-" /> from <InlineMath tex="1:1" /> to <InlineMath tex="1:20" /> to watch PR-AUC collapse while ROC-AUC stays flat.
        </p>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Decision threshold (<InlineMath tex="\tau" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{threshold.toFixed(2)}</span>
          </div>
          <input type="range" min="-1.5" max="3.8" step="0.1" value={threshold} onChange={(e) => setThreshold(parseFloat(e.target.value))} className="w-full" />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Imbalance (<InlineMath tex="N_+ : N_-" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">1 : {negRatio}</span>
          </div>
          <input type="range" min="1" max="20" step="1" value={negRatio} onChange={(e) => setNegRatio(parseInt(e.target.value, 10))} className="w-full" />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Separability (<InlineMath tex="d'" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{dPrime.toFixed(1)}</span>
          </div>
          <input type="range" min="0.6" max="3.0" step="0.1" value={dPrime} onChange={(e) => setDPrime(parseFloat(e.target.value))} className="w-full" />
        </label>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <canvas ref={distRef} className="w-full h-40 rounded-lg border border-[var(--border)] block" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <canvas ref={rocRef} className="w-full h-52 rounded-lg border border-[var(--border)] block" />
          <canvas ref={prRef} className="w-full h-52 rounded-lg border border-[var(--border)] block" />
        </div>

        {/* Confusion Matrix Readout */}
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
        <div className="flex flex-wrap items-center gap-5">
          <span>Precision: <strong className="text-[var(--fg)]">{(metrics.precision * 100).toFixed(1)}%</strong></span>
          <span>Recall: <strong className="text-[var(--fg)]">{(metrics.recall * 100).toFixed(1)}%</strong></span>
          <span>
            <InlineMath tex="F_1" />:{' '}
            <strong className="text-[var(--fg)]">{metrics.f1.toFixed(3)}</strong>
          </span>
          <span>FPR: <strong className="text-[var(--fg)]">{(metrics.fpr * 100).toFixed(1)}%</strong></span>
        </div>
        <span className="font-sans text-[var(--muted)] font-medium">
          {negRatio >= 10 && metrics.rocAuc - metrics.prAuc > 0.35
            ? 'Skew alert: ROC hides the precision collapse'
            : 'Adjust imbalance to compare ROC vs. PR'}
        </span>
      </div>
    </section>
  );
};
