import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

type InitKind = 'naive' | 'too_small' | 'xavier' | 'kaiming';
type ActKind = 'relu' | 'tanh';

const DEPTH = 24;
const WIDTH = 64;
const BATCH = 64;
const EPS = 1e-6;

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

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

function computeStd(arr: Float64Array): number {
  const n = arr.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += arr[i];
  mean /= n;
  let varSum = 0;
  for (let i = 0; i < n; i++) {
    const d = arr[i] - mean;
    varSum += d * d;
  }
  const std = Math.sqrt(varSum / n);
  return Number.isFinite(std) ? std : 1e30;
}

function simulateNetwork(
  init: InitKind,
  act: ActKind,
  useRmsNorm: boolean,
  seed: number
): { fwdStds: number[]; bwdStds: number[] } {
  const rng = mulberry32(seed + 1337);
  const wScale =
    init === 'naive'
      ? 1.0
      : init === 'too_small'
        ? 0.05
        : init === 'xavier'
          ? 1.0 / Math.sqrt(WIDTH)
          : Math.sqrt(2.0 / WIDTH);

  // Store weights and forward buffers for exact analytic backprop
  const weights: Float64Array[] = [];
  const xs: Float64Array[] = []; // input to RMSNorm (or linear if off)
  const xNorms: Float64Array[] = []; // input to linear
  const rmsVals: Float64Array[] = []; // per-sample rms
  const zs: Float64Array[] = []; // pre-activation

  const fwdStds: number[] = [];

  let h = new Float64Array(BATCH * WIDTH);
  for (let i = 0; i < h.length; i++) h[i] = gaussian(rng);

  for (let l = 0; l < DEPTH; l++) {
    xs.push(h);

    const xIn = new Float64Array(BATCH * WIDTH);
    const rmsArr = new Float64Array(BATCH);
    if (useRmsNorm) {
      for (let b = 0; b < BATCH; b++) {
        let sq = 0;
        const off = b * WIDTH;
        for (let j = 0; j < WIDTH; j++) sq += h[off + j] * h[off + j];
        const r = Math.sqrt(sq / WIDTH + EPS);
        rmsArr[b] = r;
        const inv = 1.0 / r;
        for (let j = 0; j < WIDTH; j++) xIn[off + j] = h[off + j] * inv;
      }
    } else {
      xIn.set(h);
      rmsArr.fill(1.0);
    }
    xNorms.push(xIn);
    rmsVals.push(rmsArr);

    const W = new Float64Array(WIDTH * WIDTH);
    for (let i = 0; i < W.length; i++) W[i] = gaussian(rng) * wScale;
    weights.push(W);

    const z = new Float64Array(BATCH * WIDTH);
    for (let b = 0; b < BATCH; b++) {
      const off = b * WIDTH;
      for (let o = 0; o < WIDTH; o++) {
        let acc = 0;
        for (let j = 0; j < WIDTH; j++) acc += xIn[off + j] * W[j * WIDTH + o];
        z[off + o] = acc;
      }
    }
    zs.push(z);
    fwdStds.push(computeStd(z));

    const nextH = new Float64Array(BATCH * WIDTH);
    for (let i = 0; i < z.length; i++) {
      nextH[i] = act === 'relu' ? (z[i] > 0 ? z[i] : 0) : Math.tanh(z[i]);
    }
    h = nextH;
  }

  // Backward pass with unit Gaussian upstream gradient dL/dh_L
  const bwdStds = new Array<number>(DEPTH).fill(0);
  let dh = new Float64Array(BATCH * WIDTH);
  for (let i = 0; i < dh.length; i++) dh[i] = gaussian(rng);

  for (let l = DEPTH - 1; l >= 0; l--) {
    const z = zs[l];
    const dz = new Float64Array(BATCH * WIDTH);
    for (let i = 0; i < z.length; i++) {
      if (act === 'relu') {
        dz[i] = z[i] > 0 ? dh[i] : 0;
      } else {
        const t = Math.tanh(z[i]);
        dz[i] = dh[i] * (1.0 - t * t);
      }
    }
    bwdStds[l] = computeStd(dz);

    const W = weights[l];
    const dxIn = new Float64Array(BATCH * WIDTH);
    for (let b = 0; b < BATCH; b++) {
      const off = b * WIDTH;
      for (let j = 0; j < WIDTH; j++) {
        let acc = 0;
        const wOff = j * WIDTH;
        for (let o = 0; o < WIDTH; o++) acc += dz[off + o] * W[wOff + o];
        dxIn[off + j] = acc;
      }
    }

    if (useRmsNorm) {
      const xOrig = xs[l];
      const rmsArr = rmsVals[l];
      const prevDh = new Float64Array(BATCH * WIDTH);
      for (let b = 0; b < BATCH; b++) {
        const off = b * WIDTH;
        const r = rmsArr[b];
        const inv = 1.0 / r;
        let dot = 0;
        for (let j = 0; j < WIDTH; j++) dot += xOrig[off + j] * dxIn[off + j];
        const coeff = dot / (WIDTH * r * r);
        for (let j = 0; j < WIDTH; j++) {
          prevDh[off + j] = (dxIn[off + j] - coeff * xOrig[off + j]) * inv;
        }
      }
      dh = prevDh;
    } else {
      dh = dxIn;
    }
  }

  return { fwdStds, bwdStds };
}

function formatSci(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  if (v === 0) return '0.00';
  if (v >= 0.01 && v < 100) return v.toFixed(2);
  return v.toExponential(1);
}

const INIT_OPTIONS: { id: InitKind; label: string; labelZh: string; tex: string }[] = [
  { id: 'naive', label: 'Naive', labelZh: '朴素', tex: '\\sigma_w = 1' },
  { id: 'too_small', label: 'Too small', labelZh: '过小', tex: '\\sigma_w = 0.05' },
  { id: 'xavier', label: 'Xavier', labelZh: 'Xavier', tex: '1/\\sqrt{d}' },
  { id: 'kaiming', label: 'Kaiming', labelZh: 'Kaiming', tex: '\\sqrt{2/d}' },
];

export const SignalPropLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const fwdRef = useRef<HTMLCanvasElement>(null);
  const bwdRef = useRef<HTMLCanvasElement>(null);

  const [init, setInit] = useState<InitKind>('naive');
  const [act, setAct] = useState<ActKind>('relu');
  const [useRmsNorm, setUseRmsNorm] = useState(false);
  const [seed, setSeed] = useState(7);

  const activeSim = useMemo(
    () => simulateNetwork(init, act, useRmsNorm, seed),
    [init, act, useRmsNorm, seed]
  );

  // Reference baseline: Kaiming (ReLU) or Xavier (Tanh) without norm
  const refInit: InitKind = act === 'relu' ? 'kaiming' : 'xavier';
  const refSim = useMemo(
    () => simulateNetwork(refInit, act, false, seed),
    [refInit, act, seed]
  );

  const drawChart = useCallback(
    (
      canvas: HTMLCanvasElement | null,
      series: number[],
      refSeries: number[],
      color: string,
      title: string
    ) => {
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = rect.width;
      const H = rect.height;

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, W, H);

      const pad = { l: 46, r: 16, t: 26, b: 30 };
      const plotW = W - pad.l - pad.r;
      const plotH = H - pad.t - pad.b;
      const minLog = -10;
      const maxLog = 10;

      const toX = (idx: number) => pad.l + (idx / (DEPTH - 1)) * plotW;
      const clampLog = (v: number) => {
        if (!Number.isFinite(v) || v > 1e10) return maxLog;
        if (v < 1e-10) return minLog;
        return Math.max(minLog, Math.min(maxLog, Math.log10(v)));
      };
      const toY = (v: number) => pad.t + (1 - (clampLog(v) - minLog) / (maxLog - minLog)) * plotH;

      // Healthy band [0.5, 2.0]
      const yTop = toY(2.0);
      const yBot = toY(0.5);
      ctx.fillStyle = colors.theme === 'dark' ? 'rgba(63, 185, 80, 0.13)' : 'rgba(63, 185, 80, 0.18)';
      ctx.fillRect(pad.l, yTop, plotW, Math.max(4, yBot - yTop));

      // Horizontal ticks
      const ticks: { val: number; label: string }[] = [
        { val: -10, label: '10⁻¹⁰' },
        { val: -5, label: '10⁻⁵' },
        { val: 0, label: '10⁰' },
        { val: 5, label: '10⁵' },
        { val: 10, label: '10¹⁰' },
      ];
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      for (const tk of ticks) {
        const py = pad.t + (1 - (tk.val - minLog) / (maxLog - minLog)) * plotH;
        ctx.beginPath();
        ctx.moveTo(pad.l, py);
        ctx.lineTo(W - pad.r, py);
        ctx.stroke();
        ctx.fillStyle = colors.muted;
        ctx.fillText(tk.label, pad.l - 6, py + 4);
      }

      // Layer x ticks
      ctx.textAlign = 'center';
      for (const l of [1, 6, 12, 18, 24]) {
        const px = toX(l - 1);
        ctx.fillStyle = colors.muted;
        ctx.fillText(`${l}`, px, H - 10);
      }

      // Dashed reference baseline when different
      if (init !== refInit || useRmsNorm) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = colors.muted;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < DEPTH; i++) {
          const px = toX(i);
          const py = toY(refSeries[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Active curve
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < DEPTH; i++) {
        const px = toX(i);
        const py = toY(series[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Points + clip indicator if saturated at +/-10
      for (let i = 0; i < DEPTH; i++) {
        const v = series[i];
        const px = toX(i);
        const py = toY(v);
        const clipped = v > 1e10 || v < 1e-10 || !Number.isFinite(v);
        ctx.fillStyle = clipped ? colors.plot4 : color;
        ctx.beginPath();
        ctx.arc(px, py, clipped ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chart title / legend
      ctx.textAlign = 'left';
      ctx.font = '12px Inter, sans-serif';
      ctx.fillStyle = colors.fg;
      ctx.fillText(title, pad.l, 16);
      ctx.textAlign = 'right';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillStyle = colors.plot3;
      ctx.fillText(tr(locale, 'Healthy [0.5, 2]', '健康区间 [0.5, 2]'), W - pad.r, 16);
    },
    [colors, init, locale, refInit, useRmsNorm]
  );

  const drawAll = useCallback(() => {
    drawChart(
      fwdRef.current,
      activeSim.fwdStds,
      refSim.fwdStds,
      colors.plot1,
      tr(locale, 'Forward std', '前向标准差')
    );
    drawChart(
      bwdRef.current,
      activeSim.bwdStds,
      refSim.bwdStds,
      colors.plot2,
      tr(locale, 'Backward grad std', '反向梯度标准差')
    );
  }, [activeSim, colors.plot1, colors.plot2, drawChart, locale, refSim]);

  useEffect(() => {
    drawAll();
    window.addEventListener('resize', drawAll);
    return () => window.removeEventListener('resize', drawAll);
  }, [drawAll]);

  const fwdLast = activeSim.fwdStds[DEPTH - 1];
  const bwdFirst = activeSim.bwdStds[0];

  const diagnosis =
    fwdLast > 1e4 || bwdFirst > 1e4
      ? tr(
          locale,
          'Exploding signal: variance compounds exponentially across depth.',
          '信号爆炸：方差随深度呈指数级放大。'
        )
      : fwdLast < 1e-3 || bwdFirst < 1e-3
        ? tr(
            locale,
            'Vanishing signal: early layers receive near-zero learning signal.',
            '信号消失：浅层几乎接收不到有效学习信号。'
          )
        : tr(
            locale,
            'Healthy propagation: forward and backward magnitudes stay O(1) across all 24 layers.',
            '传播健康：全部 24 层的前向与反向幅值均保持在 O(1) 量级。'
          );

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (
      values.init === 'naive' ||
      values.init === 'too_small' ||
      values.init === 'xavier' ||
      values.init === 'kaiming'
    ) {
      setInit(values.init);
    }
    if (values.act === 'relu' || values.act === 'tanh') setAct(values.act);
    if (typeof values.useRmsNorm === 'boolean') setUseRmsNorm(values.useRmsNorm);
    if (typeof values.seed === 'number') setSeed(values.seed);
  }, []);

  const configSnapshot = useMemo(
    () => ({ init, act, useRmsNorm, seed }),
    [init, act, useRmsNorm, seed]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'fwd_l24', label: tr(locale, 'Forward std (L=24)', '前向标准差 (L=24)'), value: formatSci(fwdLast) },
      { key: 'bwd_l1', label: tr(locale, 'Backward std (L=1)', '反向标准差 (L=1)'), value: formatSci(bwdFirst) },
      { key: 'ref_fwd_l24', label: tr(locale, 'Ref fwd std (L=24)', '参考前向标准差 (L=24)'), value: formatSci(refSim.fwdStds[DEPTH - 1]) },
    ],
    [locale, fwdLast, bwdFirst, refSim.fwdStds]
  );

  const tableRows = useMemo(
    () =>
      [0, 3, 7, 11, 15, 19, 23].map((idx) => [
        idx + 1,
        formatSci(activeSim.fwdStds[idx]),
        formatSci(activeSim.bwdStds[idx]),
        formatSci(refSim.fwdStds[idx]),
        formatSci(refSim.bwdStds[idx]),
      ]),
    [activeSim, refSim]
  );

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {tr(locale, 'Interactive Lab: 24-Layer Signal & Gradient Propagation', '交互实验：24 层信号与梯度传播')}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                Width <InlineMath tex="d = 64" />, batch <InlineMath tex="B = 64" />. Inspect log-scale pre-activation std <InlineMath tex="\sigma(z^{(\ell)})" /> and exact VJP gradient std <InlineMath tex="\sigma(\partial \mathcal{L} / \partial z^{(\ell)})" />.
              </>,
              <>
                宽度 <InlineMath tex="d = 64" />，批大小 <InlineMath tex="B = 64" />。观察对数尺度下的预激活标准差 <InlineMath tex="\sigma(z^{(\ell)})" /> 与精确 VJP 梯度标准差 <InlineMath tex="\sigma(\partial \mathcal{L} / \partial z^{(\ell)})" />。
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] text-[13px] font-medium cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {tr(locale, 'Resample seed', '重新采样种子')}
        </button>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center gap-4 text-[13px]">
        <div className="space-y-1.5">
          <div className="text-[var(--muted)]">{tr(locale, 'Initialization', '初始化')}</div>
          <div className="flex flex-wrap gap-1.5">
            {INIT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setInit(opt.id)}
                className={`ui-transition px-2.5 py-1 rounded-md border text-[13px] cursor-pointer ${
                  init === opt.id
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent font-medium'
                    : 'bg-[var(--bg)] text-[var(--fg)] border-[var(--border)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                {tr(locale, opt.label, opt.labelZh)} (<InlineMath tex={opt.tex} />)
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[var(--muted)]">{tr(locale, 'Activation', '激活函数')}</div>
          <div className="flex gap-1.5">
            {(['relu', 'tanh'] as ActKind[]).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAct(a)}
                className={`ui-transition px-2.5 py-1 rounded-md border text-[13px] cursor-pointer ${
                  act === a
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent font-medium'
                    : 'bg-[var(--bg)] text-[var(--fg)] border-[var(--border)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                {a === 'relu' ? 'ReLU' : 'Tanh'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[var(--muted)]">{tr(locale, 'Normalization', '归一化')}</div>
          <button
            type="button"
            onClick={() => setUseRmsNorm((v) => !v)}
            aria-pressed={useRmsNorm}
            className={`ui-transition px-3 py-1 rounded-md border text-[13px] cursor-pointer ${
              useRmsNorm
                ? 'bg-[var(--plot-3)]/20 text-[var(--fg)] border-[var(--plot-3)] font-medium'
                : 'bg-[var(--bg)] text-[var(--muted)] border-[var(--border)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            {tr(locale, `Pre-RMSNorm: ${useRmsNorm ? 'ON' : 'OFF'}`, `Pre-RMSNorm：${useRmsNorm ? '开' : '关'}`)}
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'Forward Activation Std', '前向激活标准差')} (<InlineMath tex="\log_{10} \sigma" />)
            </span>
            <span className="text-[var(--muted)]">
              {tr(locale, 'Layer', '层')} <InlineMath tex="\ell = 1 \to 24" />
            </span>
          </div>
          <canvas
            ref={fwdRef}
            className="w-full h-60 rounded-lg border border-[var(--border)] block"
          />
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'Backward Gradient Std', '反向梯度标准差')} (<InlineMath tex="\log_{10} \sigma" />)
            </span>
            <span className="text-[var(--muted)]">
              {tr(
                locale,
                `Dashed: ${refInit === 'kaiming' ? 'Kaiming' : 'Xavier'} ref`,
                `虚线：${refInit === 'kaiming' ? 'Kaiming' : 'Xavier'} 参考`
              )}
            </span>
          </div>
          <canvas
            ref={bwdRef}
            className="w-full h-60 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-[var(--muted)]">
          <span>
            <InlineMath tex="\sigma(z^{(24)})" />:{' '}
            <strong className="text-[var(--plot-1)]">{formatSci(fwdLast)}</strong>
          </span>
          <span>
            <InlineMath tex="\sigma(\nabla_{z^{(1)}}\mathcal{L})" />:{' '}
            <strong className="text-[var(--plot-2)]">{formatSci(bwdFirst)}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)] font-medium">{diagnosis}</span>
          <ProvenanceNote kind="computed" note={tr(locale, `Seed ${seed}`, `种子 ${seed}`)} />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-2-2"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        seed={seed}
        onSeedChange={setSeed}
        tableCaption={tr(
          locale,
          `24-layer signal std by depth (init=${init}, act=${act}, rmsnorm=${useRmsNorm ? 'ON' : 'OFF'}, seed=${seed})`,
          `按深度统计的 24 层信号标准差（init=${init}，act=${act}，rmsnorm=${useRmsNorm ? '开' : '关'}，种子=${seed}）`
        )}
        tableColumns={tr(
          locale,
          ['Layer', 'Active fwd std', 'Active bwd std', 'Ref fwd std', 'Ref bwd std'],
          ['层', '当前前向标准差', '当前反向标准差', '参考前向标准差', '参考反向标准差']
        )}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
