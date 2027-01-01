import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, StepForward, FastForward } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

type CellType = 'empty' | 'wall' | 'hazard' | 'goal';

const ROWS = 5;
const COLS = 5;
const START_CELL: [number, number] = [4, 0];
// Actions: 0=Up, 1=Right, 2=Down, 3=Left
const DELTAS: ReadonlyArray<[number, number]> = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

function makeDefaultGrid(): CellType[][] {
  const g: CellType[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 'empty' as CellType)
  );
  g[0][4] = 'goal';
  g[1][4] = 'hazard';
  g[2][2] = 'hazard';
  g[1][1] = 'wall';
  g[2][1] = 'wall';
  g[3][3] = 'wall';
  return g;
}

function cloneGrid(grid: CellType[][]): CellType[][] {
  return grid.map((row) => [...row]);
}

function computeBellmanSweep(
  grid: CellType[][],
  V: number[][],
  gamma: number,
  slip: number,
  stepReward: number
): { nextV: number[][]; policy: number[][]; maxDelta: number } {
  const nextV: number[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  const policy: number[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(-1));
  let maxDelta = 0;

  const transition = (r: number, c: number, a: number): [number, number, number] => {
    const [dr, dc] = DELTAS[a];
    let nr = r + dr;
    let nc = c + dc;
    if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || grid[nr][nc] === 'wall') {
      nr = r;
      nc = c;
    }
    const ct = grid[nr][nc];
    if (ct === 'goal') return [nr, nc, 1.0];
    if (ct === 'hazard') return [nr, nc, -1.0];
    return [nr, nc, stepReward];
  };

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] !== 'empty') {
        nextV[r][c] = 0;
        policy[r][c] = -1;
        continue;
      }

      let bestQ = -Infinity;
      let bestA = 0;
      for (let a = 0; a < 4; a++) {
        const candidates: Array<[number, number]> = [
          [a, 1 - slip],
          [(a + 3) % 4, slip * 0.5],
          [(a + 1) % 4, slip * 0.5],
        ];
        let q = 0;
        for (const [act, prob] of candidates) {
          if (prob <= 0) continue;
          const [nr, nc, rew] = transition(r, c, act);
          const terminal = grid[nr][nc] === 'goal' || grid[nr][nc] === 'hazard';
          q += prob * (rew + (terminal ? 0 : gamma * V[nr][nc]));
        }
        if (q > bestQ + 1e-12) {
          bestQ = q;
          bestA = a;
        }
      }
      nextV[r][c] = bestQ;
      policy[r][c] = bestA;
      maxDelta = Math.max(maxDelta, Math.abs(bestQ - V[r][c]));
    }
  }

  return { nextV, policy, maxDelta };
}

function zeroValues(): number[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgba(baseHex: string, tintHex: string, alpha: number): string {
  const [br, bg, bb] = hexToRgb(baseHex);
  const [tr, tg, tb] = hexToRgb(tintHex);
  const a = Math.max(0, Math.min(1, alpha));
  const r = Math.round(br * (1 - a) + tr * a);
  const g = Math.round(bg * (1 - a) + tg * a);
  const b = Math.round(bb * (1 - a) + tb * a);
  return `rgb(${r}, ${g}, ${b})`;
}

export const MdpBellmanLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [grid, setGrid] = useState<CellType[][]>(makeDefaultGrid);
  const [gamma, setGamma] = useState(0.9);
  const [slip, setSlip] = useState(0.15);
  const [stepReward, setStepReward] = useState(-0.04);
  const [values, setValues] = useState<number[][]>(zeroValues);
  const [iters, setIters] = useState(0);
  const [residual, setResidual] = useState(1.0);
  const [playing, setPlaying] = useState(false);

  const sweepPreview = useMemo(
    () => computeBellmanSweep(grid, values, gamma, slip, stepReward),
    [grid, values, gamma, slip, stepReward]
  );

  const solveExact = useCallback(
    (g: CellType[][], gm: number, sl: number, sr: number) => {
      let curV = zeroValues();
      let count = 0;
      let delta = Infinity;
      while (count < 500 && delta > 1e-9) {
        const res = computeBellmanSweep(g, curV, gm, sl, sr);
        curV = res.nextV;
        delta = res.maxDelta;
        count++;
      }
      setValues(curV);
      setIters(count);
      setResidual(delta);
    },
    []
  );

  // Initialize converged values on first mount for immediate visual payoff
  useEffect(() => {
    solveExact(makeDefaultGrid(), 0.9, 0.15, -0.04);
  }, [solveExact]);

  const stepOnce = useCallback(() => {
    const res = computeBellmanSweep(grid, values, gamma, slip, stepReward);
    setValues(res.nextV);
    setIters((k) => k + 1);
    setResidual(res.maxDelta);
    if (res.maxDelta < 1e-6) {
      setPlaying(false);
    }
  }, [grid, values, gamma, slip, stepReward]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(stepOnce, 180);
    return () => window.clearInterval(id);
  }, [playing, stepOnce]);

  const resetValuesForEdit = useCallback(
    (nextGrid: CellType[][], nextGamma: number, nextSlip: number, nextStep: number) => {
      setPlaying(false);
      solveExact(nextGrid, nextGamma, nextSlip, nextStep);
    },
    [solveExact]
  );

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pad = 16;
    const availW = rect.width - pad * 2;
    const availH = rect.height - pad * 2;
    const cellSize = Math.min(availW / COLS, availH / ROWS);
    const ox = pad + (availW - cellSize * COLS) / 2;
    const oy = pad + (availH - cellSize * ROWS) / 2;
    const c = Math.floor((e.clientX - rect.left - ox) / cellSize);
    const r = Math.floor((e.clientY - rect.top - oy) / cellSize);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    if (r === START_CELL[0] && c === START_CELL[1]) return;

    const cycle: Record<CellType, CellType> = {
      empty: 'wall',
      wall: 'hazard',
      hazard: 'goal',
      goal: 'empty',
    };
    const next = cloneGrid(grid);
    next[r][c] = cycle[next[r][c]];
    setGrid(next);
    resetValuesForEdit(next, gamma, slip, stepReward);
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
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

    const pad = 16;
    const availW = W - pad * 2;
    const availH = H - pad * 2;
    const cellSize = Math.min(availW / COLS, availH / ROWS);
    const ox = pad + (availW - cellSize * COLS) / 2;
    const oy = pad + (availH - cellSize * ROWS) / 2;

    const arrowGlyphs = ['↑', '→', '↓', '←'];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = ox + c * cellSize;
        const y = oy + r * cellSize;
        const ct = grid[r][c];
        const v = values[r][c];

        // Cell background fill
        if (ct === 'wall') {
          ctx.fillStyle = colors.surfaceElevated;
        } else if (ct === 'goal') {
          ctx.fillStyle = mixRgba(colors.bg, colors.plot3, colors.theme === 'dark' ? 0.32 : 0.25);
        } else if (ct === 'hazard') {
          ctx.fillStyle = mixRgba(colors.bg, colors.plot2, colors.theme === 'dark' ? 0.32 : 0.25);
        } else {
          const clamped = Math.max(-1, Math.min(1, v));
          if (clamped >= 0) {
            ctx.fillStyle = mixRgba(colors.surface, colors.plot3, clamped * 0.42);
          } else {
            ctx.fillStyle = mixRgba(colors.surface, colors.plot2, -clamped * 0.42);
          }
        }

        const gap = 3;
        const rx = x + gap;
        const ry = y + gap;
        const rw = cellSize - gap * 2;
        const rh = cellSize - gap * 2;

        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 6);
        ctx.fill();

        // Border
        ctx.lineWidth = ct === 'goal' || ct === 'hazard' ? 1.8 : 1;
        ctx.strokeStyle =
          ct === 'goal'
            ? colors.plot3
            : ct === 'hazard'
              ? colors.plot2
              : r === START_CELL[0] && c === START_CELL[1]
                ? colors.accent
                : colors.borderStrong;
        ctx.stroke();

        // Wall diagonal hatch
        if (ct === 'wall') {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(rx, ry, rw, rh, 6);
          ctx.clip();
          ctx.strokeStyle = colors.border;
          ctx.lineWidth = 1.5;
          for (let d = -rh; d < rw + rh; d += 10) {
            ctx.beginPath();
            ctx.moveTo(rx + d, ry);
            ctx.lineTo(rx + d - rh, ry + rh);
            ctx.stroke();
          }
          ctx.restore();
          ctx.fillStyle = colors.muted;
          ctx.font = '600 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tr(locale, 'WALL', '墙体'), rx + rw / 2, ry + rh / 2);
          continue;
        }

        // Goal / Hazard labels
        if (ct === 'goal' || ct === 'hazard') {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = ct === 'goal' ? colors.plot3 : colors.plot2;
          ctx.font = `700 ${Math.max(12, Math.round(cellSize * 0.22))}px Inter, sans-serif`;
          ctx.fillText(
            ct === 'goal' ? tr(locale, 'GOAL', '目标') : tr(locale, 'HAZARD', '陷阱'),
            rx + rw / 2,
            ry + rh * 0.38
          );
          ctx.font = `600 ${Math.max(11, Math.round(cellSize * 0.2))}px JetBrains Mono, monospace`;
          ctx.fillText(ct === 'goal' ? '+1.00' : '-1.00', rx + rw / 2, ry + rh * 0.68);
          continue;
        }

        // Start tag
        if (r === START_CELL[0] && c === START_CELL[1]) {
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillStyle = colors.accent;
          ctx.font = '700 9px JetBrains Mono, monospace';
          ctx.fillText('S0', rx + 5, ry + 4);
        }

        // Policy arrow
        const act = sweepPreview.policy[r][c];
        if (act >= 0) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = colors.fg;
          ctx.font = `700 ${Math.max(16, Math.round(cellSize * 0.34))}px Inter, sans-serif`;
          ctx.fillText(arrowGlyphs[act], rx + rw / 2, ry + rh * 0.42);
        }

        // Numeric value V(s)
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = colors.fg;
        ctx.font = `500 ${Math.max(10, Math.round(cellSize * 0.165))}px JetBrains Mono, monospace`;
        ctx.fillText(v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2), rx + rw / 2, ry + rh * 0.78);
      }
    }
  }, [colors, grid, locale, values, sweepPreview.policy]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const startVal = values[START_CELL[0]][START_CELL[1]];
  const converged = residual < 1e-6 && iters > 0;

  const handleRestoreConfig = useCallback(
    (vals: Record<string, string | number | boolean>) => {
      const nextGamma =
        typeof vals.gamma === 'number' ? Math.max(0.1, Math.min(0.99, vals.gamma)) : gamma;
      const nextSlip =
        typeof vals.slip === 'number' ? Math.max(0, Math.min(0.5, vals.slip)) : slip;
      const nextStep =
        typeof vals.stepReward === 'number'
          ? Math.max(-0.25, Math.min(0, vals.stepReward))
          : stepReward;
      setGamma(nextGamma);
      setSlip(nextSlip);
      setStepReward(nextStep);
      resetValuesForEdit(grid, nextGamma, nextSlip, nextStep);
    },
    [gamma, slip, stepReward, grid, resetValuesForEdit]
  );

  const configSnapshot = useMemo(
    () => ({
      gamma: Number(gamma.toFixed(2)),
      slip: Number(slip.toFixed(2)),
      stepReward: Number(stepReward.toFixed(2)),
    }),
    [gamma, slip, stepReward]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'v_start', label: 'V(s0)', value: Number(startVal.toFixed(4)) },
      { key: 'iters', label: tr(locale, 'Sweeps k', '迭代轮次 k'), value: iters },
      {
        key: 'residual',
        label: tr(locale, 'Bellman residual', 'Bellman 残差'),
        value: residual < 1e-4 ? residual.toExponential(1) : Number(residual.toFixed(4)),
      },
    ],
    [locale, startVal, iters, residual]
  );

  const tableRows = useMemo(
    () =>
      values.map((row, r) => [
        tr(locale, `Row ${r}`, `第 ${r} 行`),
        ...row.map((v, c) => {
          const ct = grid[r][c];
          if (ct === 'wall') return tr(locale, 'WALL', '墙体');
          if (ct === 'goal') return tr(locale, '+1.00 (G)', '+1.00 (目标)');
          if (ct === 'hazard') return tr(locale, '-1.00 (H)', '-1.00 (陷阱)');
          return Number(v.toFixed(3));
        }),
      ]),
    [grid, locale, values]
  );

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {tr(
              locale,
              <>
                Interactive Lab: <InlineMath tex="5 \times 5" /> GridWorld Value Iteration
              </>,
              <>
                交互实验：<InlineMath tex="5 \times 5" /> 网格世界值迭代（MDP）
              </>
            )}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                Click any cell (except <InlineMath tex="s_0" />) to cycle Empty / Wall / Hazard (<InlineMath tex="-1" />) / Goal (<InlineMath tex="+1" />).
              </>,
              <>
                点击任意格子（除起点 <InlineMath tex="s_0" /> 外）循环切换：空地 / 墙体 / 陷阱（<InlineMath tex="-1" />）/ 目标（<InlineMath tex="+1" />）。
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (converged) {
                setValues(zeroValues());
                setIters(0);
                setResidual(1.0);
                setPlaying(true);
              } else {
                setPlaying((p) => !p);
              }
            }}
            className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing
              ? tr(locale, 'Pause', '暂停')
              : converged
                ? tr(locale, 'Replay', '重播')
                : tr(locale, 'Play', '播放')}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              stepOnce();
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title={tr(locale, 'Step one Bellman sweep', '执行一次 Bellman 扫描')}
            aria-label={tr(locale, 'Step one Bellman sweep', '执行一次 Bellman 扫描')}
          >
            <StepForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              solveExact(grid, gamma, slip, stepReward);
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title={tr(locale, 'Jump to exact fixed point', '跳转至精确不动点')}
            aria-label={tr(locale, 'Jump to exact fixed point', '跳转至精确不动点')}
          >
            <FastForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const g = makeDefaultGrid();
              setGrid(g);
              setGamma(0.9);
              setSlip(0.15);
              setStepReward(-0.04);
              resetValuesForEdit(g, 0.9, 0.15, -0.04);
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title={tr(locale, 'Reset grid and parameters', '重置网格与参数')}
            aria-label={tr(locale, 'Reset grid and parameters', '重置网格与参数')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Discount factor', '折扣因子')} (<InlineMath tex="\gamma" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{gamma.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.10"
            max="0.99"
            step="0.01"
            value={gamma}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setGamma(v);
              resetValuesForEdit(grid, v, slip, stepReward);
            }}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Slip noise', '滑移概率')} (<InlineMath tex="p_{\text{slip}}" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{slip.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0"
            max="0.5"
            step="0.05"
            value={slip}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setSlip(v);
              resetValuesForEdit(grid, gamma, v, stepReward);
            }}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Step penalty', '步长惩罚')} (<InlineMath tex="r_{\text{step}}" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{stepReward.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="-0.25"
            max="0"
            step="0.01"
            value={stepReward}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setStepReward(v);
              resetValuesForEdit(grid, gamma, slip, v);
            }}
            className="w-full"
          />
        </label>
      </div>

      <div className="p-4 sm:p-5 flex flex-col items-center gap-2">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full max-w-[460px] h-[340px] sm:h-[370px] rounded-lg border border-[var(--border)] block cursor-pointer"
        />
        <p className="text-[13px] text-[var(--muted)] m-0 text-center leading-relaxed">
          {tr(
            locale,
            <>
              Greedy policy <InlineMath tex="\pi_k(s) = \arg\max_a Q_k(s,a)" /> with{' '}
              <InlineMath tex="1 - p_{\text{slip}}" /> intended action and{' '}
              <InlineMath tex="p_{\text{slip}}/2" /> to each perpendicular move.
            </>,
            <>
              贪心策略 <InlineMath tex="\pi_k(s) = \arg\max_a Q_k(s,a)" />：以{' '}
              <InlineMath tex="1 - p_{\text{slip}}" /> 概率按预期方向移动，以{' '}
              <InlineMath tex="p_{\text{slip}}/2" /> 概率向两侧垂直方向偏移。
            </>
          )}
        </p>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-[var(--muted)]">
          <span>
            {tr(locale, 'Sweep', '轮次')} <InlineMath tex="k" />: <strong className="text-[var(--fg)]">{iters}</strong>
          </span>
          <span>
            <InlineMath tex="V(s_0)" />:{' '}
            <strong className={startVal >= 0 ? 'text-[var(--plot-3)]' : 'text-[var(--plot-2)]'}>
              {startVal >= 0 ? `+${startVal.toFixed(4)}` : startVal.toFixed(4)}
            </strong>
          </span>
          <span>
            {tr(locale, 'Residual', '残差')} <InlineMath tex="\Delta" />:{' '}
            <strong className="text-[var(--fg)]">
              {residual < 1e-4 ? residual.toExponential(1) : residual.toFixed(4)}
            </strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)] font-medium">
            {converged
              ? tr(
                  locale,
                  <>
                    Converged to <InlineMath tex="V^*" /> within <InlineMath tex="10^{-6}" />
                  </>,
                  <>
                    已在 <InlineMath tex="10^{-6}" /> 精度内收敛至 <InlineMath tex="V^*" />
                  </>
                )
              : tr(
                  locale,
                  <>
                    Updating <InlineMath tex="V_{k+1} = \mathcal{T}^* V_k" />
                  </>,
                  <>
                    正在更新 <InlineMath tex="V_{k+1} = \mathcal{T}^* V_k" />
                  </>
                )}
          </span>
          <ProvenanceNote kind="computed" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-4-1"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        tableCaption={tr(
          locale,
          `5x5 GridWorld values V(s) (gamma=${gamma.toFixed(2)}, slip=${slip.toFixed(2)}, step=${stepReward.toFixed(2)})`,
          `5×5 网格世界状态价值 V(s)（gamma=${gamma.toFixed(2)}，slip=${slip.toFixed(2)}，步长惩罚=${stepReward.toFixed(2)}）`
        )}
        tableColumns={tr(
          locale,
          ['Row', 'Col 0', 'Col 1', 'Col 2', 'Col 3', 'Col 4'],
          ['行', '列 0', '列 1', '列 2', '列 3', '列 4']
        )}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
