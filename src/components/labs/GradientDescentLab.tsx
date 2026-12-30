import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, StepForward } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';

interface Point {
  x: number;
  y: number;
}

function lossFn(p: Point, kappa: number): number {
  return 0.5 * (p.x * p.x + kappa * p.y * p.y);
}

function gradFn(p: Point, kappa: number): Point {
  return { x: p.x, y: kappa * p.y };
}

function computeTrajectories(start: Point, kappa: number, lr: number, beta: number, maxSteps: number) {
  const gd: Point[] = [{ ...start }];
  const mom: Point[] = [{ ...start }];
  let pG = { ...start };
  let pM = { ...start };
  let v = { x: 0, y: 0 };

  for (let i = 0; i < maxSteps; i++) {
    const gG = gradFn(pG, kappa);
    pG = {
      x: Math.max(-12, Math.min(12, pG.x - lr * gG.x)),
      y: Math.max(-12, Math.min(12, pG.y - lr * gG.y)),
    };
    gd.push(pG);

    const gM = gradFn(pM, kappa);
    v = { x: beta * v.x + gM.x, y: beta * v.y + gM.y };
    pM = {
      x: Math.max(-12, Math.min(12, pM.x - lr * v.x)),
      y: Math.max(-12, Math.min(12, pM.y - lr * v.y)),
    };
    mom.push(pM);
  }
  return { gd, mom };
}

export const GradientDescentLab: React.FC = () => {
  const colors = useThemeColors();
  const contourRef = useRef<HTMLCanvasElement>(null);
  const lossRef = useRef<HTMLCanvasElement>(null);

  const [lr, setLr] = useState(0.06);
  const [beta, setBeta] = useState(0.65);
  const [kappa, setKappa] = useState(25);
  const [start, setStart] = useState<Point>({ x: -2.6, y: 0.9 });
  const [step, setStep] = useState(40);
  const [playing, setPlaying] = useState(false);

  const maxSteps = 50;
  const { gd, mom } = computeTrajectories(start, kappa, lr, beta, maxSteps);
  const clampedStep = Math.min(step, maxSteps);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= maxSteps) {
          setPlaying(false);
          return maxSteps;
        }
        return s + 1;
      });
    }, 90);
    return () => window.clearInterval(id);
  }, [playing]);

  const draw = useCallback(() => {
    // 1. Contour Canvas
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

        const xMin = -3.2;
        const xMax = 3.2;
        const yMin = -1.6;
        const yMax = 1.6;
        const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
        const toY = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

        // Draw elliptical contour levels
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

        // Draw GD path
        const drawPath = (pts: Point[], color: string, dashed = false) => {
          ctx.save();
          if (dashed) ctx.setLineDash([4, 3]);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i <= clampedStep; i++) {
            const px = toX(pts[i].x);
            const py = toY(pts[i].y);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();

          // Current dot
          const cur = pts[clampedStep];
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(toX(cur.x), toY(cur.y), 4.5, 0, Math.PI * 2);
          ctx.fill();
        };

        drawPath(gd, colors.plot2);
        drawPath(mom, colors.plot1);

        // Start point
        ctx.fillStyle = colors.fg;
        ctx.beginPath();
        ctx.arc(toX(start.x), toY(start.y), 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Legend
        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = colors.plot2;
        ctx.fillText('— Vanilla GD', 10, 18);
        ctx.fillStyle = colors.plot1;
        ctx.fillText('— Momentum', 104, 18);
      }
    }

    // 2. Loss Curve Canvas (log10 scale)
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
        const maxLog = 2;
        const toX = (i: number) => pad.l + (i / maxSteps) * (W - pad.l - pad.r);
        const toY = (l: number) => {
          const val = Math.max(minLog, Math.min(maxLog, Math.log10(Math.max(1e-7, l))));
          return pad.t + (1 - (val - minLog) / (maxLog - minLog)) * (H - pad.t - pad.b);
        };

        // Grid ticks
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '12px JetBrains Mono, monospace';
        for (const tick of [-6, -4, -2, 0, 2]) {
          const py = pad.t + (1 - (tick - minLog) / (maxLog - minLog)) * (H - pad.t - pad.b);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(W - pad.r, py);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          const supMap: Record<number, string> = { [-6]: '⁻⁶', [-4]: '⁻⁴', [-2]: '⁻²', 0: '⁰', 2: '²' };
          ctx.fillText(`10${supMap[tick]}`, 8, py + 4);
        }

        const plot = (pts: Point[], color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i <= clampedStep; i++) {
            const px = toX(i);
            const py = toY(lossFn(pts[i], kappa));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        };

        plot(gd, colors.plot2);
        plot(mom, colors.plot1);

        ctx.fillStyle = colors.muted;
        ctx.font = '12px Inter, sans-serif';
        ctx.fillText(`Step (0 → ${maxSteps})`, pad.l + (W - pad.l - pad.r) / 2 - 38, H - 7);
      }
    }
  }, [colors, gd, mom, kappa, clampedStep, start]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    const x = -3.2 + rx * 6.4;
    const y = 1.6 - ry * 3.2;
    setStart({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
    setPlaying(false);
    setStep(maxSteps);
  };

  const curGdLoss = lossFn(gd[clampedStep], kappa);
  const curMomLoss = lossFn(mom[clampedStep], kappa);
  const diverging = curGdLoss > 100 || curMomLoss > 100;

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            Interactive Lab: Anisotropic Contours &amp; Momentum
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            Objective <InlineMath tex="f(x, y) = \tfrac{1}{2}(x^2 + \kappa y^2)" />. Click anywhere on the contour plot to move <InlineMath tex="(x_0, y_0)" />, then tune <InlineMath tex="\eta" />, <InlineMath tex="\beta" />, and <InlineMath tex="\kappa" />.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (clampedStep >= maxSteps) setStep(0);
              setPlaying((p) => !p);
            }}
            className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : 'Animate'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep((s) => (s >= maxSteps ? 1 : s + 1));
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title="Step forward"
            aria-label="Step forward"
          >
            <StepForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setLr(0.06);
              setBeta(0.65);
              setKappa(25);
              setStart({ x: -2.6, y: 0.9 });
              setStep(40);
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title="Reset lab"
            aria-label="Reset lab"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Learning rate (<InlineMath tex="\eta" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{lr.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min="0.01"
            max="0.11"
            step="0.005"
            value={lr}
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
              Momentum (<InlineMath tex="\beta" />)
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
              Condition number (<InlineMath tex="\kappa" />)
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
            <span className="font-medium text-[var(--fg)]">Loss Surface Slice</span>
            <span className="text-[var(--muted)]">
              Click to set <InlineMath tex="(x_0, y_0)" />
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
              Convergence Curve (<InlineMath tex="\log_{10} f" />)
            </span>
            <span className="text-[var(--muted)]">
              <InlineMath tex="f(x_t, y_t)" /> over <InlineMath tex="t" />
            </span>
          </div>
          <canvas
            ref={lossRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-[var(--muted)]">
          <span>Step: <strong className="text-[var(--fg)]">{clampedStep}</strong></span>
          <span>GD loss: <strong className="text-[var(--plot-2)]">{curGdLoss > 99 ? curGdLoss.toExponential(1) : curGdLoss.toFixed(5)}</strong></span>
          <span>Mom loss: <strong className="text-[var(--plot-1)]">{curMomLoss > 99 ? curMomLoss.toExponential(1) : curMomLoss.toFixed(6)}</strong></span>
        </div>
        <span className="text-[var(--muted)] font-medium">
          {diverging ? (
            <>
              Diverging: <InlineMath tex="\eta > 2/\kappa" /> stability limit
            </>
          ) : kappa === 1 ? (
            <>
              Isotropic bowl: GD moves straight to <InlineMath tex="w^*" />
            </>
          ) : curMomLoss < curGdLoss ? (
            'Momentum dominates along shallow axis'
          ) : (
            <>
              Try lowering <InlineMath tex="\beta" /> or <InlineMath tex="\eta" /> to damp overshoot
            </>
          )}
        </span>
      </div>
    </section>
  );
};
