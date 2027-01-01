import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

const TOKENS = ['The', 'cat', 'sat', 'on', 'the', 'mat'];
const SEQ_LENGTHS = [512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072];
const KV_HEAD_OPTIONS = [1, 2, 4, 8, 16, 32];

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

function gaussianRand(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// Build deterministic Q, K matrices in R^{6 x d_k} with gentle semantic affinity structure
function buildQK(dk: number): { q: number[][]; k: number[][] } {
  const rng = mulberry32(2026);
  const q: number[][] = [];
  const k: number[][] = [];
  for (let i = 0; i < 6; i++) {
    const qRow: number[] = [];
    const kRow: number[] = [];
    for (let d = 0; d < dk; d++) {
      qRow.push(gaussianRand(rng) * 0.72);
      kRow.push(gaussianRand(rng) * 0.72);
    }
    q.push(qRow);
    k.push(kRow);
  }
  // Inject subtle semantic affinity along first 2 dims so attention patterns remain legible
  const boostPairs: Array<[number, number, number]> = [
    [1, 0, 1.15], // cat -> The
    [2, 1, 1.55], // sat -> cat
    [3, 2, 1.35], // on -> sat
    [4, 3, 1.05], // the -> on
    [5, 1, 1.45], // mat -> cat
    [5, 3, 1.10], // mat -> on
  ];
  for (const [qi, ki, gain] of boostPairs) {
    const scale = Math.sqrt(dk) * 0.14 * gain;
    q[qi][0] += scale;
    k[ki][0] += scale;
    if (dk > 1) {
      q[qi][1] += (qi % 2 === 0 ? 1 : -1) * scale * 0.45;
      k[ki][1] += (qi % 2 === 0 ? 1 : -1) * scale * 0.45;
    }
  }
  return { q, k };
}

function softmaxRow(row: number[], maskedCount: number): number[] {
  const valid = row.slice(0, maskedCount);
  const maxVal = Math.max(...valid);
  const exps = valid.map((v) => Math.exp(Math.max(-60, Math.min(60, v - maxVal))));
  const sum = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map((e) => e / sum);
  while (probs.length < row.length) probs.push(0);
  return probs;
}

function rotate2D(vec: [number, number], angle: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [vec[0] * c - vec[1] * s, vec[0] * s + vec[1] * c];
}

export const TransformerInternalsLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const attnRef = useRef<HTMLCanvasElement>(null);
  const ropeRef = useRef<HTMLCanvasElement>(null);

  const [dk, setDk] = useState(64);
  const [scaleEnabled, setScaleEnabled] = useState(true);
  const [causalMask, setCausalMask] = useState(true);

  const [posM, setPosM] = useState(5);
  const [posN, setPosN] = useState(2);
  const [shiftS, setShiftS] = useState(3);

  const [seqIdx, setSeqIdx] = useState(3); // 4096
  const [nKvHeads, setNKvHeads] = useState(8);

  const { attnWeights, logitStd, lastRowMax, lastRowEntropy } = useMemo(() => {
    const { q, k } = buildQK(dk);
    const divisor = scaleEnabled ? Math.sqrt(dk) : 1.0;
    const rawLogits: number[] = [];
    const weights: number[][] = [];

    for (let i = 0; i < 6; i++) {
      const row: number[] = [];
      const limit = causalMask ? i + 1 : 6;
      for (let j = 0; j < 6; j++) {
        let dot = 0;
        for (let d = 0; d < dk; d++) dot += q[i][d] * k[j][d];
        const scaled = dot / divisor;
        row.push(scaled);
        if (j < limit) rawLogits.push(scaled);
      }
      weights.push(softmaxRow(row, limit));
    }

    const mean = rawLogits.reduce((a, b) => a + b, 0) / rawLogits.length;
    const variance = rawLogits.reduce((a, b) => a + (b - mean) ** 2, 0) / rawLogits.length;
    const lastRow = weights[5];
    const maxP = Math.max(...lastRow);
    const ent = -lastRow.reduce((acc, p) => acc + (p > 1e-12 ? p * Math.log(p) : 0), 0);

    return {
      attnWeights: weights,
      logitStd: Math.sqrt(variance),
      lastRowMax: maxP,
      lastRowEntropy: ent,
    };
  }, [dk, scaleEnabled, causalMask]);

  // 2D RoPE proof vectors
  const ropeAngleUnit = 0.38; // radians per token step (2D subspace)
  const qBase: [number, number] = [0.92, 0.39];
  const kBase: [number, number] = [0.45, 0.89];
  const qM = rotate2D(qBase, posM * ropeAngleUnit);
  const kN = rotate2D(kBase, posN * ropeAngleUnit);
  const qMs = rotate2D(qBase, (posM + shiftS) * ropeAngleUnit);
  const kNs = rotate2D(kBase, (posN + shiftS) * ropeAngleUnit);
  const dotOrig = qM[0] * kN[0] + qM[1] * kN[1];
  const dotShift = qMs[0] * kNs[0] + qMs[1] * kNs[1];

  // KV Cache calculation (Llama-3-8B style reference: 32 layers, 32 Q heads, d_head=128, BF16=2 bytes)
  const seqLen = SEQ_LENGTHS[seqIdx];
  const nLayers = 32;
  const nQHeads = 32;
  const dHead = 128;
  const bytesPerElem = 2;
  const kvBytes = 2 * nLayers * seqLen * nKvHeads * dHead * bytesPerElem;
  const mhaBytes = 2 * nLayers * seqLen * nQHeads * dHead * bytesPerElem;
  const kvGB = kvBytes / 1024 ** 3;
  const mhaGB = mhaBytes / 1024 ** 3;
  const compression = nQHeads / nKvHeads;

  const draw = useCallback(() => {
    // 1. Attention 6x6 heatmap
    const ac = attnRef.current;
    if (ac) {
      const dpr = window.devicePixelRatio || 1;
      const rect = ac.getBoundingClientRect();
      ac.width = Math.max(1, Math.floor(rect.width * dpr));
      ac.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = ac.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const padL = 44;
        const padT = 26;
        const padR = 12;
        const padB = 12;
        const gridW = Math.max(60, W - padL - padR);
        const gridH = Math.max(60, H - padT - padB);
        const cellW = gridW / 6;
        const cellH = gridH / 6;

        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Column headers (keys)
        for (let j = 0; j < 6; j++) {
          ctx.fillStyle = colors.muted;
          ctx.fillText(TOKENS[j], padL + (j + 0.5) * cellW, 13);
        }

        // Cells & row headers (queries)
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = colors.muted;
          ctx.textAlign = 'right';
          ctx.fillText(TOKENS[i], padL - 7, padT + (i + 0.5) * cellH);
          ctx.textAlign = 'center';

          for (let j = 0; j < 6; j++) {
            const x = padL + j * cellW;
            const y = padT + i * cellH;
            const isMasked = causalMask && j > i;
            const p = attnWeights[i][j];

            if (isMasked) {
              ctx.fillStyle = colors.surface;
              ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
              ctx.strokeStyle = colors.border;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(x + 4, y + cellH - 4);
              ctx.lineTo(x + cellW - 4, y + 4);
              ctx.stroke();
            } else {
              const alpha = Math.max(0.06, Math.min(0.95, p));
              ctx.fillStyle = colors.plot1;
              ctx.globalAlpha = alpha;
              ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
              ctx.globalAlpha = 1;
              ctx.strokeStyle = colors.border;
              ctx.lineWidth = 0.8;
              ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);

              ctx.fillStyle = alpha > 0.52 ? colors.bg : colors.fg;
              ctx.font = '10px JetBrains Mono, monospace';
              ctx.fillText(p.toFixed(2), x + cellW / 2, y + cellH / 2);
              ctx.font = '11px JetBrains Mono, monospace';
            }
          }
        }
      }
    }

    // 2. 2D RoPE vector plot
    const rc = ropeRef.current;
    if (rc) {
      const dpr = window.devicePixelRatio || 1;
      const rect = rc.getBoundingClientRect();
      rc.width = Math.max(1, Math.floor(rect.width * dpr));
      rc.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = rc.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const cx = W / 2;
        const cy = H / 2 + 8;
        const R = Math.min(W, H) * 0.34;

        // Crosshair & unit circle
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - R * 1.18, cy);
        ctx.lineTo(cx + R * 1.18, cy);
        ctx.moveTo(cx, cy - R * 1.18);
        ctx.lineTo(cx, cy + R * 1.18);
        ctx.stroke();

        ctx.strokeStyle = colors.borderStrong;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Draw arc showing relative angle between q_m and k_n
        const angQ = Math.atan2(-qM[1], qM[0]);
        const angK = Math.atan2(-kN[1], kN[0]);
        let diff = angK - angQ;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ctx.fillStyle = colors.theme === 'dark' ? 'rgba(227, 179, 65, 0.14)' : 'rgba(217, 119, 6, 0.14)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R * 0.34, angQ, angQ + diff, diff < 0);
        ctx.closePath();
        ctx.fill();

        const drawVec = (vec: [number, number], color: string, label: string, dashed = false) => {
          const ex = cx + vec[0] * R;
          const ey = cy - vec[1] * R;
          ctx.save();
          if (dashed) ctx.setLineDash([4, 3]);
          ctx.strokeStyle = color;
          ctx.lineWidth = dashed ? 1.8 : 2.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(ex, ey, dashed ? 3.5 : 4.5, 0, Math.PI * 2);
          ctx.fill();

          const lx = cx + vec[0] * (R + 18);
          const ly = cy - vec[1] * (R + 16);
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, lx, ly);
        };

        if (shiftS > 0) {
          drawVec(qMs, colors.plot1, `q(${posM + shiftS})`, true);
          drawVec(kNs, colors.plot3, `k(${posN + shiftS})`, true);
        }
        drawVec(qM, colors.plot1, `q(${posM})`);
        drawVec(kN, colors.plot3, `k(${posN})`);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = '10.5px Inter, sans-serif';
        ctx.fillStyle = colors.muted;
        ctx.fillText(
          tr(
            locale,
            'Solid: (m, n)   ·   Dashed: (m+s, n+s)',
            '实线：(m, n)   ·   虚线：(m+s, n+s)'
          ),
          W / 2,
          8
        );
      }
    }
  }, [colors, locale, attnWeights, causalMask, qM, kN, qMs, kNs, posM, posN, shiftS]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const saturated = !scaleEnabled && lastRowMax > 0.9;

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (typeof values.dk === 'number') setDk(Math.max(4, Math.min(128, Math.round(values.dk / 4) * 4)));
    if (typeof values.scaleEnabled === 'boolean') setScaleEnabled(values.scaleEnabled);
    if (typeof values.causalMask === 'boolean') setCausalMask(values.causalMask);
    if (typeof values.posM === 'number') setPosM(Math.max(0, Math.min(12, Math.round(values.posM))));
    if (typeof values.posN === 'number') setPosN(Math.max(0, Math.min(12, Math.round(values.posN))));
    if (typeof values.shiftS === 'number') setShiftS(Math.max(0, Math.min(8, Math.round(values.shiftS))));
    if (typeof values.seqIdx === 'number') {
      setSeqIdx(Math.max(0, Math.min(SEQ_LENGTHS.length - 1, Math.round(values.seqIdx))));
    }
    if (typeof values.nKvHeads === 'number' && KV_HEAD_OPTIONS.includes(values.nKvHeads)) {
      setNKvHeads(values.nKvHeads);
    }
  }, []);

  const configSnapshot = useMemo(
    () => ({
      dk,
      scaleEnabled,
      causalMask,
      posM,
      posN,
      shiftS,
      seqLen,
      seqIdx,
      nKvHeads,
    }),
    [dk, scaleEnabled, causalMask, posM, posN, shiftS, seqLen, seqIdx, nKvHeads]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'logit_std', label: tr(locale, 'Logit std', 'Logit 标准差'), value: Number(logitStd.toFixed(3)) },
      { key: 'row6_entropy', label: tr(locale, 'Row 6 entropy (nats)', '第 6 行熵 (nats)'), value: Number(lastRowEntropy.toFixed(3)) },
      { key: 'rope_diff', label: tr(locale, 'RoPE shift diff', 'RoPE 平移误差'), value: Math.abs(dotOrig - dotShift).toExponential(1) },
      {
        key: 'kv_cache',
        label: tr(locale, 'KV cache', 'KV Cache'),
        value: kvGB < 1 ? `${(kvGB * 1024).toFixed(1)} MB` : `${kvGB.toFixed(2)} GB`,
      },
      { key: 'compression', label: tr(locale, 'KV compression', 'KV 压缩比'), value: `${compression}×` },
    ],
    [locale, logitStd, lastRowEntropy, dotOrig, dotShift, kvGB, compression]
  );

  const tableRows = useMemo(
    () =>
      TOKENS.map((tok, i) => [
        tok,
        ...attnWeights[i].map((w, j) => (causalMask && j > i ? tr(locale, 'masked', '已掩码') : Number(w.toFixed(3)))),
      ]),
    [attnWeights, causalMask, locale]
  );

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {tr(
              locale,
              'Interactive Lab: Attention Scaling, RoPE & KV Cache',
              '交互实验：注意力缩放、RoPE 与 KV Cache'
            )}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                Inspect <InlineMath tex="\operatorname{softmax}(QK^\top / \sqrt{d_k})" />, verify RoPE shift invariance for offset <InlineMath tex="m - n" />, and size GQA memory.
              </>,
              <>
                观察 <InlineMath tex="\operatorname{softmax}(QK^\top / \sqrt{d_k})" />，验证 RoPE 对相对偏移 <InlineMath tex="m - n" /> 的平移不变性，并估算 GQA 显存占用。
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDk(64);
            setScaleEnabled(true);
            setCausalMask(true);
            setPosM(5);
            setPosN(2);
            setShiftS(3);
            setSeqIdx(3);
            setNKvHeads(8);
          }}
          className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] text-[13px] font-medium cursor-pointer"
          aria-label={tr(locale, 'Reset lab', '重置实验')}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {tr(locale, 'Reset', '重置')}
        </button>
      </div>

      {/* Controls row */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 md:grid-cols-[minmax(0,1.26fr)_minmax(0,0.97fr)_minmax(0,1.02fr)] gap-3.5 text-[13px]">
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Head dimension', '头维度')} (<InlineMath tex="d_k" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{dk}</span>
          </div>
          <input
            type="range"
            min="4"
            max="128"
            step="4"
            value={dk}
            onChange={(e) => setDk(parseInt(e.target.value, 10))}
            className="w-full"
          />
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => setScaleEnabled((v) => !v)}
              className={`ui-transition px-2.5 py-1 rounded-md border text-[13px] font-medium whitespace-nowrap cursor-pointer ${
                scaleEnabled
                  ? 'border-[var(--plot-1)] bg-[var(--accent-soft)] text-[var(--fg)]'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]'
              }`}
            >
              {tr(locale, 'Scale', '缩放')} <InlineMath tex="1/\sqrt{d_k}" />{tr(locale, `: ${scaleEnabled ? 'ON' : 'OFF'}`, `：${scaleEnabled ? '开' : '关'}`)}
            </button>
            <button
              type="button"
              onClick={() => setCausalMask((v) => !v)}
              className={`ui-transition px-2.5 py-1 rounded-md border text-[13px] font-medium whitespace-nowrap cursor-pointer ${
                causalMask
                  ? 'border-[var(--plot-3)] bg-[var(--success-soft)] text-[var(--fg)]'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]'
              }`}
            >
              {tr(locale, `Causal mask: ${causalMask ? 'ON' : 'OFF'}`, `因果掩码：${causalMask ? '开' : '关'}`)}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5">
            <span className="text-[var(--muted)]">
              RoPE <InlineMath tex="m" /> / <InlineMath tex="n" />
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">
              {posM} / {posN} (<InlineMath tex={`m-n=${posM - posN}`} />)
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="range"
              min="0"
              max="12"
              step="1"
              value={posM}
              onChange={(e) => setPosM(parseInt(e.target.value, 10))}
              aria-label={tr(locale, 'Query position m', '查询位置 m')}
              className="w-full"
            />
            <input
              type="range"
              min="0"
              max="12"
              step="1"
              value={posN}
              onChange={(e) => setPosN(parseInt(e.target.value, 10))}
              aria-label={tr(locale, 'Key position n', '键位置 n')}
              className="w-full"
            />
          </div>
          <label className="block space-y-1 pt-0.5">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">
                {tr(locale, 'Global shift', '全局平移')} (<InlineMath tex="s" />)
              </span>
              <span className="font-mono tabular-nums text-[var(--fg)]">+{shiftS}</span>
            </div>
            <input
              type="range"
              min="0"
              max="8"
              step="1"
              value={shiftS}
              onChange={(e) => setShiftS(parseInt(e.target.value, 10))}
              className="w-full"
            />
          </label>
        </div>

        <div className="space-y-2">
          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">
                {tr(locale, 'Context length', '上下文长度')} (<InlineMath tex="L" />)
              </span>
              <span className="font-mono tabular-nums text-[var(--fg)]">{seqLen.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min="0"
              max={SEQ_LENGTHS.length - 1}
              step="1"
              value={seqIdx}
              onChange={(e) => setSeqIdx(parseInt(e.target.value, 10))}
              className="w-full"
            />
          </label>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">
                {tr(
                  locale,
                  <>
                    KV heads (<InlineMath tex="n_{\text{kv}}" /> of {nQHeads})
                  </>,
                  <>
                    KV 头数（共 {nQHeads} 中的 <InlineMath tex="n_{\text{kv}}" />）
                  </>
                )}
              </span>
              <span className="font-mono tabular-nums text-[var(--fg)]">{nKvHeads}</span>
            </div>
            <div className="flex gap-1 flex-wrap">
              {KV_HEAD_OPTIONS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setNKvHeads(h)}
                  className={`ui-transition px-2.5 py-1 rounded border text-[13px] font-mono cursor-pointer ${
                    nKvHeads === h
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Canvases */}
      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(
                locale,
                <>
                  <InlineMath tex="6 \times 6" /> Attention Matrix (<InlineMath tex="Q" /> rows, <InlineMath tex="K" /> cols)
                </>,
                <>
                  <InlineMath tex="6 \times 6" /> 注意力矩阵（<InlineMath tex="Q" /> 行，<InlineMath tex="K" /> 列）
                </>
              )}
            </span>
            <span className="font-mono text-[var(--muted)]">
              <InlineMath tex="\sigma_{\text{logit}}" />={logitStd.toFixed(2)}
            </span>
          </div>
          <canvas
            ref={attnRef}
            className="w-full h-60 rounded-lg border border-[var(--border)] block"
          />
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, '2D RoPE Subspace', '二维 RoPE 子空间')} (<InlineMath tex="\langle R_m q, R_n k \rangle" />)
            </span>
            <span className="font-mono text-[var(--plot-3)]">
              {dotOrig.toFixed(6)} = {dotShift.toFixed(6)}
            </span>
          </div>
          <canvas
            ref={ropeRef}
            className="w-full h-60 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      {/* KV Cache & GQA readout bar */}
      <div className="px-4 sm:px-5 py-3.5 border-t border-[var(--border)] bg-[var(--bg)]/50 space-y-3 text-[13px]">
        {/* Row 1: KV-cache readout paired directly with its ratio bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="font-mono tabular-nums text-[var(--muted)]">
              {tr(locale, 'KV Cache:', 'KV Cache：')}{' '}
              <strong className="text-[var(--plot-1)]">
                {kvGB < 1 ? `${(kvGB * 1024).toFixed(1)} MB` : `${kvGB.toFixed(2)} GB`}
              </strong>{' '}
              {tr(locale, 'vs. MHA', '对比 MHA')}{' '}
              <strong className="text-[var(--fg)]">
                {mhaGB < 1 ? `${(mhaGB * 1024).toFixed(1)} MB` : `${mhaGB.toFixed(2)} GB`}
              </strong>{' '}
              {tr(locale, `(${compression}× smaller)`, `（缩减 ${compression}×）`)}
            </span>
            <span className="text-[var(--muted)]">
              {seqLen >= 32768
                ? tr(locale, 'Decode strongly HBM bandwidth-bound', '解码阶段显著受限于 HBM 带宽')
                : nKvHeads === 1
                  ? tr(locale, 'MQA (single shared KV head)', 'MQA（单组共享 KV 头）')
                  : nKvHeads === nQHeads
                    ? tr(locale, 'Full MHA (no KV sharing)', '完整 MHA（无 KV 共享）')
                    : tr(locale, 'GQA shared KV groups', 'GQA 共享 KV 分组')}
              <span aria-hidden="true" className="mx-1.5 opacity-60">·</span>
              {tr(locale, '32 layers', '32 层')}{tr(locale, ', ', '，')}<InlineMath tex="d_{\text{head}}=128" />{tr(locale, ', BF16', '，BF16')}
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[var(--surface-elevated)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--plot-1)] ui-transition"
              style={{ width: `${Math.max(3, (nKvHeads / nQHeads) * 100)}%` }}
            />
          </div>
        </div>

        {/* Row 2: Distinct aligned metric row for attention entropy & RoPE invariance */}
        <div className="pt-2.5 border-t border-[var(--border)]/60 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1.5 text-[var(--muted)]">
          <span className="font-mono tabular-nums">
            {tr(locale, 'Row 6 entropy:', '第 6 行熵：')} <strong className="text-[var(--fg)]">{lastRowEntropy.toFixed(2)}</strong> nats
          </span>
          <span>
            {saturated ? (
              <strong className="text-[var(--plot-2)]">
                {tr(
                  locale,
                  <>
                    Softmax saturated (max <InlineMath tex="p" /> = {lastRowMax.toFixed(3)}): enable <InlineMath tex="1/\sqrt{d_k}" /> to restore gradient flow.
                  </>,
                  <>
                    Softmax 已饱和（最大 <InlineMath tex="p" /> = {lastRowMax.toFixed(3)}）：启用 <InlineMath tex="1/\sqrt{d_k}" /> 以恢复梯度流动。
                  </>
                )}
              </strong>
            ) : (
              <>
                {tr(locale, 'Shift difference', '平移差值')} <InlineMath tex="|\langle R_m q, R_n k \rangle - \langle R_{m+s} q, R_{n+s} k \rangle|" /> ={' '}
                <strong className="font-mono tabular-nums text-[var(--plot-3)]">{Math.abs(dotOrig - dotShift).toExponential(1)}</strong>
              </>
            )}
          </span>
          <ProvenanceNote kind="computed" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-3-1"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        tableCaption={tr(
          locale,
          `6x6 attention weights (dk=${dk}, scale=${scaleEnabled ? 'ON' : 'OFF'}, causal=${causalMask ? 'ON' : 'OFF'})`,
          `6×6 注意力权重（dk=${dk}，缩放=${scaleEnabled ? '开' : '关'}，因果掩码=${causalMask ? '开' : '关'}）`
        )}
        tableColumns={[tr(locale, 'Query \\ Key', '查询 \\ 键'), ...TOKENS]}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
