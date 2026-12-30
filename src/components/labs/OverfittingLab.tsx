import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';
import {
  LabWorkflowPanel,
  ProvenanceNote,
  type LabExperimentPreset,
} from './LabWorkflow';

interface XY {
  x: number;
  y: number;
}

const trueFn = (x: number) => Math.sin(1.4 * Math.PI * x) * 0.85;

function makeRng(initialSeed: number) {
  let s = initialSeed >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const randn = () => {
    let u = 0;
    let v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return { rand, randn };
}

function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) maxRow = r;
    }
    [M[col], M[maxRow]] = [M[maxRow], M[col]];
    const pivot = M[col][col];
    if (Math.abs(pivot) < 1e-12) continue;
    for (let j = col; j <= n; j++) M[col][j] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let j = col; j <= n; j++) M[r][j] -= f * M[col][j];
    }
  }
  return M.map((row) => row[n]);
}

function fitRidgePoly(data: XY[], degree: number, lambda: number): number[] {
  const m = degree + 1;
  const XtX = Array.from({ length: m }, () => Array<number>(m).fill(0));
  const Xty = Array<number>(m).fill(0);
  for (const pt of data) {
    const phi: number[] = [];
    let p = 1;
    for (let j = 0; j < m; j++) {
      phi.push(p);
      p *= pt.x;
    }
    for (let i = 0; i < m; i++) {
      Xty[i] += phi[i] * pt.y;
      for (let j = 0; j < m; j++) XtX[i][j] += phi[i] * phi[j];
    }
  }
  for (let i = 1; i < m; i++) XtX[i][i] += data.length * lambda + 1e-10;
  XtX[0][0] += 1e-10;
  return solveLinear(XtX, Xty);
}

function evalPoly(w: number[], x: number): number {
  let s = 0;
  let p = 1;
  for (let i = 0; i < w.length; i++) {
    s += w[i] * p;
    p *= x;
  }
  return s;
}

function mse(w: number[], data: XY[]): number {
  let sum = 0;
  for (const pt of data) {
    const d = evalPoly(w, pt.x) - pt.y;
    sum += d * d;
  }
  return sum / data.length;
}

export const OverfittingLab: React.FC = () => {
  const colors = useThemeColors();
  const fitRef = useRef<HTMLCanvasElement>(null);
  const errRef = useRef<HTMLCanvasElement>(null);

  const [degree, setDegree] = useState(9);
  const [logLam, setLogLam] = useState(-8);
  const [noise, setNoise] = useState(0.22);
  const [seed, setSeed] = useState(42);

  const lambda = logLam <= -7.99 ? 0 : Math.pow(10, logLam);

  const { trainData, valData } = useMemo(() => {
    const { rand, randn } = makeRng(seed);
    const tr: XY[] = [];
    const va: XY[] = [];
    for (let i = 0; i < 14; i++) {
      const x = -0.95 + (1.9 * i) / 13 + (rand() - 0.5) * 0.08;
      tr.push({ x, y: trueFn(x) + randn() * noise });
    }
    for (let i = 0; i < 60; i++) {
      const x = -0.98 + (1.96 * i) / 59;
      va.push({ x, y: trueFn(x) + randn() * noise });
    }
    return { trainData: tr, valData: va };
  }, [seed, noise]);

  const w = useMemo(() => fitRidgePoly(trainData, degree, lambda), [trainData, degree, lambda]);
  const tMse = mse(w, trainData);
  const vMse = mse(w, valData);
  const wNorm = Math.sqrt(w.slice(1).reduce((a, c) => a + c * c, 0));

  const draw = useCallback(() => {
    // 1. Function fit
    const fc = fitRef.current;
    if (fc) {
      const dpr = window.devicePixelRatio || 1;
      const rect = fc.getBoundingClientRect();
      fc.width = Math.max(1, Math.floor(rect.width * dpr));
      fc.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = fc.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 28, r: 12, t: 18, b: 22 };
        const mapX = (x: number) => pad.l + ((x + 1.05) / 2.1) * (W - pad.l - pad.r);
        const mapY = (y: number) => pad.t + ((1.6 - y) / 3.2) * (H - pad.t - pad.b);

        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.l, mapY(0));
        ctx.lineTo(W - pad.r, mapY(0));
        ctx.stroke();

        // True curve
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = colors.muted;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const x = -1 + (2 * i) / 120;
          const px = mapX(x);
          const py = mapY(trueFn(x));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();

        // Fitted curve
        ctx.strokeStyle = colors.plot1;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const x = -1 + (2 * i) / 160;
          const y = Math.max(-2.4, Math.min(2.4, evalPoly(w, x)));
          if (i === 0) ctx.moveTo(mapX(x), mapY(y));
          else ctx.lineTo(mapX(x), mapY(y));
        }
        ctx.stroke();

        // Points
        ctx.fillStyle = colors.fg;
        for (const pt of trainData) {
          ctx.beginPath();
          ctx.arc(mapX(pt.x), mapY(pt.y), 3.3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = colors.muted;
        ctx.fillText('--- true', pad.l + 4, 14);
        ctx.fillStyle = colors.plot1;
        ctx.fillText('— learned', pad.l + 64, 14);
      }
    }

    // 2. Bias-Variance Curve
    const ec = errRef.current;
    if (ec) {
      const dpr = window.devicePixelRatio || 1;
      const rect = ec.getBoundingClientRect();
      ec.width = Math.max(1, Math.floor(rect.width * dpr));
      ec.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = ec.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 38, r: 14, t: 18, b: 28 };
        const degrees = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
        const tErrs: number[] = [];
        const vErrs: number[] = [];
        for (const d of degrees) {
          const wd = fitRidgePoly(trainData, d, lambda);
          tErrs.push(Math.min(1.5, mse(wd, trainData)));
          vErrs.push(Math.min(1.5, mse(wd, valData)));
        }

        const maxE = 1.2;
        const ex = (d: number) => pad.l + ((d - 1) / 10) * (W - pad.l - pad.r);
        const ey = (e: number) => pad.t + (1 - Math.min(e, maxE) / maxE) * (H - pad.t - pad.b);

        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '12px JetBrains Mono, monospace';
        for (const tick of [0, 0.5, 1.0]) {
          ctx.beginPath();
          ctx.moveTo(pad.l, ey(tick));
          ctx.lineTo(W - pad.r, ey(tick));
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.fillText(tick.toFixed(1), 6, ey(tick) + 4);
        }

        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = colors.borderStrong;
        ctx.beginPath();
        ctx.moveTo(ex(degree), pad.t);
        ctx.lineTo(ex(degree), H - pad.b);
        ctx.stroke();
        ctx.restore();

        const plot = (arr: number[], color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          arr.forEach((v, i) => {
            if (i === 0) ctx.moveTo(ex(degrees[i]), ey(v));
            else ctx.lineTo(ex(degrees[i]), ey(v));
          });
          ctx.stroke();
        };

        plot(tErrs, colors.plot3);
        plot(vErrs, colors.plot2);

        const idx = degree - 1;
        ctx.fillStyle = colors.plot3;
        ctx.beginPath();
        ctx.arc(ex(degree), ey(tErrs[idx]), 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = colors.plot2;
        ctx.beginPath();
        ctx.arc(ex(degree), ey(vErrs[idx]), 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = colors.muted;
        ctx.fillText('Degree (1 → 11)', pad.l + (W - pad.l - pad.r) / 2 - 44, H - 7);
        ctx.fillStyle = colors.plot3;
        ctx.fillText('— train', pad.l + 4, 14);
        ctx.fillStyle = colors.plot2;
        ctx.fillText('— val', pad.l + 62, 14);
      }
    }
  }, [colors, w, trainData, valData, degree, lambda]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const regime =
    degree <= 2 ? (
      'High bias (underfitting)'
    ) : vMse > tMse * 3.0 && vMse > 0.14 ? (
      <>
        High variance (raise <InlineMath tex="\lambda" /> to regularize)
      </>
    ) : (
      'Balanced generalization regime'
    );

  const presets: LabExperimentPreset[] = useMemo(
    () => [
      {
        label: 'Ridge d=9, λ=1e-2',
        kind: 'controlled',
        values: { degree: 9, logLam: -2, noise: 0.22, seed: 42 },
      },
      {
        label: 'Low capacity d=3, λ=0',
        kind: 'equal-budget',
        values: { degree: 3, logLam: -8, noise: 0.22, seed: 42 },
      },
      {
        label: 'Unregularized d=9, λ=0',
        kind: 'counterexample',
        values: { degree: 9, logLam: -8, noise: 0.22, seed: 42 },
      },
    ],
    []
  );

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (typeof values.degree === 'number') setDegree(Math.max(1, Math.min(11, Math.round(values.degree))));
    if (typeof values.logLam === 'number') setLogLam(Math.max(-8, Math.min(0, values.logLam)));
    if (typeof values.noise === 'number') setNoise(Math.max(0.04, Math.min(0.45, values.noise)));
    if (typeof values.seed === 'number') setSeed(values.seed);
  }, []);

  const configSnapshot = useMemo(
    () => ({ degree, logLam: Number(logLam.toFixed(2)), lambda: lambda === 0 ? 0 : Number(lambda.toExponential(2)), noise, seed }),
    [degree, logLam, lambda, noise, seed]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'train_mse', label: 'Train MSE', value: Number(tMse.toFixed(4)) },
      { key: 'val_mse', label: 'Val MSE', value: Number(Math.min(vMse, 999).toFixed(4)) },
      { key: 'w_norm', label: '||w||2', value: wNorm > 999 ? wNorm.toExponential(2) : Number(wNorm.toFixed(3)) },
    ],
    [tMse, vMse, wNorm]
  );

  const tableRows = useMemo(() => {
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((d) => {
      const wd = fitRidgePoly(trainData, d, lambda);
      const tr = mse(wd, trainData);
      const va = mse(wd, valData);
      const norm = Math.sqrt(wd.slice(1).reduce((a, c) => a + c * c, 0));
      return [
        d,
        tr,
        Math.min(va, 999),
        norm > 999 ? norm.toExponential(2) : Number(norm.toFixed(3)),
      ];
    });
  }, [trainData, valData, lambda]);

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            Interactive Lab: Capacity vs. Weight Decay (<InlineMath tex="L_2" />)
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            Objective <InlineMath tex="\mathcal{L}(w) = \tfrac{1}{N}\|Xw - y\|_2^2 + \lambda \|w\|_2^2" />. Tune <InlineMath tex="d" /> and <InlineMath tex="\lambda" /> to observe oscillation, weight norm, and validation MSE.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSeed((s) => s + 17)}
          className="ui-transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] text-[13px] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Resample data
        </button>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Polynomial degree (<InlineMath tex="d" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{degree}</span>
          </div>
          <input type="range" min="1" max="11" step="1" value={degree} onChange={(e) => setDegree(parseInt(e.target.value, 10))} className="w-full" />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Weight decay (<InlineMath tex="\log_{10} \lambda" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{lambda === 0 ? '0' : lambda.toExponential(1)}</span>
          </div>
          <input type="range" min="-8" max="0" step="0.25" value={logLam} onChange={(e) => setLogLam(parseFloat(e.target.value))} className="w-full" />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Observation noise (<InlineMath tex="\sigma" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{noise.toFixed(2)}</span>
          </div>
          <input type="range" min="0.04" max="0.45" step="0.02" value={noise} onChange={(e) => setNoise(parseFloat(e.target.value))} className="w-full" />
        </label>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">Function Fit (1D Slice)</span>
            <span className="text-[var(--muted)]">True vs. learned</span>
          </div>
          <canvas ref={fitRef} className="w-full h-56 rounded-lg border border-[var(--border)] block" />
        </div>
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">Bias-Variance Curve</span>
            <span className="text-[var(--muted)]">MSE vs. degree</span>
          </div>
          <canvas ref={errRef} className="w-full h-56 rounded-lg border border-[var(--border)] block" />
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-[var(--muted)]">
          <span>Train MSE: <strong className="text-[var(--plot-3)]">{tMse.toFixed(3)}</strong></span>
          <span>Val MSE: <strong className="text-[var(--plot-2)]">{Math.min(vMse, 99.9).toFixed(3)}</strong></span>
          <span>
            <InlineMath tex="\|w\|_2" />:{' '}
            <strong className="text-[var(--fg)]">{wNorm > 999 ? wNorm.toExponential(1) : wNorm.toFixed(2)}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)] font-medium">{regime}</span>
          <ProvenanceNote kind="computed" note={`Seed ${seed}`} />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-1-2"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        presets={presets}
        currentMetrics={currentMetrics}
        seed={seed}
        onSeedChange={setSeed}
        tableCaption={`Polynomial degree sweep 1..11 (lambda=${lambda === 0 ? '0' : lambda.toExponential(1)}, noise=${noise.toFixed(2)}, seed=${seed})`}
        tableColumns={['Degree', 'Train MSE', 'Val MSE', '||w||2']}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
