import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

interface Vec2 {
  x: number;
  y: number;
}

const MODES: Vec2[] = [
  { x: 1.55, y: 1.55 },
  { x: -1.55, y: 1.55 },
  { x: -1.55, y: -1.55 },
  { x: 1.55, y: -1.55 },
];
const SIGMA_DATA = 0.25;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianPair(rng: () => number): Vec2 {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  const r = Math.sqrt(-2 * Math.log(u1));
  return { x: r * Math.cos(2 * Math.PI * u2), y: r * Math.sin(2 * Math.PI * u2) };
}

// Exact closed-form marginal velocity field for linear Flow Matching x_t = (1 - t) x_0 + t x_1
// where x_0 ~ N(0, I) and x_1 ~ (1/4) sum_k N(mu_k, SIGMA_DATA^2 I).
function flowMatchingVelocity(x: Vec2, t: number): Vec2 {
  const om = 1 - t;
  const st2 = om * om + t * t * SIGMA_DATA * SIGMA_DATA;
  const logW = MODES.map((m) => {
    const dx = x.x - t * m.x;
    const dy = x.y - t * m.y;
    return -(dx * dx + dy * dy) / (2 * st2);
  });
  const maxLogW = Math.max(...logW);
  const expW = logW.map((l) => Math.exp(l - maxLogW));
  const sumW = expW.reduce((a, b) => a + b, 0);

  let vx = 0;
  let vy = 0;
  const coefX = t * SIGMA_DATA * SIGMA_DATA - om;
  for (let k = 0; k < MODES.length; k++) {
    const w = expW[k] / sumW;
    vx += w * ((om * MODES[k].x + coefX * x.x) / st2);
    vy += w * ((om * MODES[k].y + coefX * x.y) / st2);
  }
  return { x: vx, y: vy };
}

// Exact score grad_x log p_t(x) for VP diffusion path: x_t = alpha_t x_1 + sigma_t eps
function vpAlphaSigma(t: number): { alpha: number; sigma: number; dBeta: number } {
  // Forward time tau = 1 - t in [0, 1] with linear beta(tau) in [0.1, 6.0]
  const tau = 1 - t;
  const b0 = 0.1;
  const b1 = 6.0;
  const intBeta = b0 * tau + 0.5 * (b1 - b0) * tau * tau;
  const alpha = Math.exp(-0.5 * intBeta);
  const sigma = Math.sqrt(Math.max(SIGMA_DATA * SIGMA_DATA, 1 - Math.exp(-intBeta) + Math.exp(-intBeta) * SIGMA_DATA * SIGMA_DATA));
  const dBeta = b0 + (b1 - b0) * tau;
  return { alpha, sigma, dBeta };
}

function vpScore(x: Vec2, alpha: number, sigma: number): Vec2 {
  const s2 = sigma * sigma;
  const logW = MODES.map((m) => {
    const dx = x.x - alpha * m.x;
    const dy = x.y - alpha * m.y;
    return -(dx * dx + dy * dy) / (2 * s2);
  });
  const maxLogW = Math.max(...logW);
  const expW = logW.map((l) => Math.exp(l - maxLogW));
  const sumW = expW.reduce((a, b) => a + b, 0);

  let sx = 0;
  let sy = 0;
  for (let k = 0; k < MODES.length; k++) {
    const w = expW[k] / sumW;
    sx += w * ((alpha * MODES[k].x - x.x) / s2);
    sy += w * ((alpha * MODES[k].y - x.y) / s2);
  }
  return { x: sx, y: sy };
}

function simulateTrajectories(numParticles: number, steps: number) {
  const rng = mulberry32(42);
  const noiseRng = mulberry32(1337);
  const initPts: Vec2[] = [];
  for (let i = 0; i < numParticles; i++) {
    const g = gaussianPair(rng);
    initPts.push({ x: g.x * 0.92, y: g.y * 0.92 });
  }

  const dt = 1.0 / steps;
  const fmPaths: Vec2[][] = initPts.map((p) => [{ ...p }]);
  const sdePaths: Vec2[][] = initPts.map((p) => [{ ...p }]);

  for (let s = 0; s < steps; s++) {
    const t = s * dt;
    const { alpha, sigma, dBeta } = vpAlphaSigma(t);
    const driftScale = 0.5 * dBeta;
    const diffStd = Math.sqrt(dBeta * dt) * 0.65;

    for (let i = 0; i < numParticles; i++) {
      // Flow Matching Euler step
      const fp = fmPaths[i][s];
      const v = flowMatchingVelocity(fp, t);
      fmPaths[i].push({
        x: Math.max(-3.6, Math.min(3.6, fp.x + dt * v.x)),
        y: Math.max(-3.6, Math.min(3.6, fp.y + dt * v.y)),
      });

      // Reverse DDPM Euler-Maruyama step (increasing t = decreasing tau)
      const sp = sdePaths[i][s];
      const sc = vpScore(sp, alpha, sigma);
      const z = gaussianPair(noiseRng);
      const isLast = s === steps - 1;
      sdePaths[i].push({
        x: Math.max(-3.6, Math.min(3.6, sp.x + driftScale * (sp.x + 2 * sc.x) * dt + (isLast ? 0 : diffStd * z.x))),
        y: Math.max(-3.6, Math.min(3.6, sp.y + driftScale * (sp.y + 2 * sc.y) * dt + (isLast ? 0 : diffStd * z.y))),
      });
    }
  }

  return { fmPaths, sdePaths };
}

function meanDistToModes(paths: Vec2[][], stepIdx: number): number {
  let sum = 0;
  for (const path of paths) {
    const p = path[stepIdx];
    let best = Infinity;
    for (const m of MODES) {
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < best) best = d;
    }
    sum += best;
  }
  return sum / paths.length;
}

export const GenerativeFlowLab: React.FC = () => {
  const colors = useThemeColors();
  const odeRef = useRef<HTMLCanvasElement>(null);
  const sdeRef = useRef<HTMLCanvasElement>(null);

  const [tVal, setTVal] = useState(1.0);
  const [steps, setSteps] = useState(16);
  const [playing, setPlaying] = useState(false);
  const [showTrails, setShowTrails] = useState(true);

  const numParticles = 52;
  const { fmPaths, sdePaths } = useMemo(() => simulateTrajectories(numParticles, steps), [steps]);

  const activeStep = Math.min(steps, Math.round(tVal * steps));
  const fmDist = meanDistToModes(fmPaths, activeStep);
  const sdeDist = meanDistToModes(sdePaths, activeStep);

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    setPlaying(false);
    if (typeof values.tVal === 'number') setTVal(Math.max(0, Math.min(1, values.tVal)));
    if (typeof values.steps === 'number') setSteps(Math.max(2, Math.min(32, Math.round(values.steps / 2) * 2)));
    if (typeof values.showTrails === 'boolean') setShowTrails(values.showTrails);
  }, []);

  const configSnapshot = useMemo(
    () => ({ tVal: Number(tVal.toFixed(2)), steps, showTrails }),
    [tVal, steps, showTrails]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'ode_dist', label: 'ODE mean dist', value: Number(fmDist.toFixed(4)) },
      { key: 'sde_dist', label: 'SDE mean dist', value: Number(sdeDist.toFixed(4)) },
      { key: 'gap', label: 'SDE - ODE dist', value: Number((sdeDist - fmDist).toFixed(4)) },
    ],
    [fmDist, sdeDist]
  );

  const tableRows = useMemo(() => {
    const idxs = Array.from(
      new Set(Array.from({ length: Math.min(9, steps + 1) }, (_, k) => Math.round((k * steps) / Math.max(1, Math.min(9, steps + 1) - 1))))
    );
    return idxs.map((idx) => {
      const odeD = meanDistToModes(fmPaths, idx);
      const sdeD = meanDistToModes(sdePaths, idx);
      return [idx, Number((idx / steps).toFixed(2)), odeD, sdeD, sdeD - odeD];
    });
  }, [fmPaths, sdePaths, steps]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTVal((prev) => {
        const next = prev + 0.025;
        if (next >= 1.0) {
          setPlaying(false);
          return 1.0;
        }
        return next;
      });
    }, 45);
    return () => window.clearInterval(id);
  }, [playing]);

  const drawPanel = useCallback(
    (canvas: HTMLCanvasElement | null, paths: Vec2[][], color: string, label: string) => {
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

      const bound = 2.85;
      const side = Math.min(W, H) * 0.9;
      const offX = (W - side) / 2;
      const offY = (H - side) / 2;
      const toX = (x: number) => offX + ((x + bound) / (2 * bound)) * side;
      const toY = (y: number) => offY + (1 - (y + bound) / (2 * bound)) * side;

      // Crosshair axes
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, toY(0));
      ctx.lineTo(W, toY(0));
      ctx.moveTo(toX(0), 0);
      ctx.lineTo(toX(0), H);
      ctx.stroke();

      // Target 4 Gaussian mode rings
      for (const m of MODES) {
        ctx.fillStyle = colors.theme === 'dark' ? 'rgba(63, 185, 80, 0.12)' : 'rgba(5, 150, 105, 0.11)';
        ctx.strokeStyle = colors.plot3;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(toX(m.x), toY(m.y), (SIGMA_DATA * 1.5 / (2 * bound)) * side, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Interpolate smoothly along segment for fluid Play/Pause motion
      const exactStep = tVal * steps;
      const baseIdx = Math.min(steps - 1, Math.floor(exactStep));
      const frac = Math.max(0, Math.min(1, exactStep - baseIdx));

      // Particle trails
      if (showTrails && exactStep > 0.01) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = 0.36;
        for (const path of paths) {
          ctx.beginPath();
          ctx.moveTo(toX(path[0].x), toY(path[0].y));
          for (let s = 1; s <= baseIdx; s++) {
            ctx.lineTo(toX(path[s].x), toY(path[s].y));
          }
          const curX = path[baseIdx].x + frac * (path[baseIdx + 1].x - path[baseIdx].x);
          const curY = path[baseIdx].y + frac * (path[baseIdx + 1].y - path[baseIdx].y);
          ctx.lineTo(toX(curX), toY(curY));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Active particles
      ctx.fillStyle = color;
      for (const path of paths) {
        const curX =
          exactStep >= steps
            ? path[steps].x
            : path[baseIdx].x + frac * (path[baseIdx + 1].x - path[baseIdx].x);
        const curY =
          exactStep >= steps
            ? path[steps].y
            : path[baseIdx].y + frac * (path[baseIdx + 1].y - path[baseIdx].y);
        ctx.beginPath();
        ctx.arc(toX(curX), toY(curY), 3.1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = colors.muted;
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(label, 10, 16);
    },
    [colors, tVal, steps, showTrails]
  );

  const draw = useCallback(() => {
    drawPanel(odeRef.current, fmPaths, colors.plot1, 'Flow Matching ODE');
    drawPanel(sdeRef.current, sdePaths, colors.plot2, 'Reverse DDPM SDE');
  }, [drawPanel, fmPaths, sdePaths, colors.plot1, colors.plot2]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            Interactive Lab: Flow Matching ODE vs. DDPM SDE
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            Transport <InlineMath tex="x_0 \sim \mathcal{N}(0, I)" /> to a 4-mode mixture (<InlineMath tex="\sigma = 0.25" />) via straight paths{' '}
            <InlineMath tex="x_t = (1-t)x_0 + t x_1" /> vs. stochastic denoising.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (tVal >= 0.99) setTVal(0.0);
              setPlaying((p) => !p);
            }}
            className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setTVal(1.0);
              setSteps(16);
              setShowTrails(true);
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            aria-label="Reset lab"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Time (<InlineMath tex="t" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{tVal.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={tVal}
            onChange={(e) => {
              setPlaying(false);
              setTVal(parseFloat(e.target.value));
            }}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Euler steps (<InlineMath tex="K" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{steps}</span>
          </div>
          <input
            type="range"
            min="2"
            max="32"
            step="2"
            value={steps}
            onChange={(e) => {
              setPlaying(false);
              setSteps(parseInt(e.target.value, 10));
            }}
            className="w-full"
          />
        </label>

        <div className="flex items-end">
          <button
            type="button"
            onClick={() => setShowTrails((v) => !v)}
            className={`ui-transition w-full px-3 py-1.5 rounded-md border text-[13px] font-medium cursor-pointer ${
              showTrails
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]'
                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]'
            }`}
          >
            Trajectory trails: {showTrails ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Canvases */}
      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">Deterministic Flow Matching ODE</span>
            <span className="font-mono text-[var(--plot-1)]">d = {fmDist.toFixed(3)}</span>
          </div>
          <canvas
            ref={odeRef}
            className="w-full h-60 rounded-lg border border-[var(--border)] block"
          />
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">Stochastic Reverse DDPM SDE</span>
            <span className="font-mono text-[var(--plot-2)]">d = {sdeDist.toFixed(3)}</span>
          </div>
          <canvas
            ref={sdeRef}
            className="w-full h-60 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <span className="font-mono tabular-nums text-[var(--muted)]">
          Mean dist to nearest mode at <InlineMath tex={`t = ${tVal.toFixed(2)}`} />: ODE{' '}
          <strong className="text-[var(--plot-1)]">{fmDist.toFixed(3)}</strong> vs. SDE{' '}
          <strong className="text-[var(--plot-2)]">{sdeDist.toFixed(3)}</strong>
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)]">
            {steps <= 6
              ? 'Low step count exposes curved SDE discretization noise'
              : tVal < 0.05
                ? 'Initial Gaussian prior'
                : tVal > 0.95
                  ? 'Target 4-mode mixture reached'
                  : 'Integrating marginal field forward in time'}
          </span>
          <ProvenanceNote kind="computed" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-3-4"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        tableCaption={`Flow Matching ODE vs. DDPM SDE distance to nearest mode (K=${steps} Euler steps)`}
        tableColumns={['Step', 'Time t', 'ODE dist', 'SDE dist', 'SDE - ODE']}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
