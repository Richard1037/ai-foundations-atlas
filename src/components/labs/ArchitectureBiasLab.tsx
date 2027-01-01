import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

type ArchKind = 'mlp' | 'conv1d' | 'rnn' | 'causal_attn' | 'full_attn';

const N = 12;

interface ArchMeta {
  id: ArchKind;
  label: string;
  labelZh: string;
  paramsTex: string;
  timeTex: string;
  seqStepsTex: string;
  sharing: string;
  sharingZh: string;
  symmetry: string;
  symmetryZh: string;
}

const ARCH_LIST: ArchMeta[] = [
  {
    id: 'mlp',
    label: 'Dense MLP',
    labelZh: '稠密 MLP',
    paramsTex: 'N^2 d^2',
    timeTex: 'O(N^2 d^2)',
    seqStepsTex: 'O(1)',
    sharing: 'None — every (i, j) pair owns a distinct weight',
    sharingZh: '无 — 每对 (i, j) 都拥有独立权重',
    symmetry: 'None (fixed positional wiring)',
    symmetryZh: '无（固定位置连接）',
  },
  {
    id: 'conv1d',
    label: '1D Conv',
    labelZh: '一维卷积',
    paramsTex: 'k d^2',
    timeTex: 'O(N k d^2)',
    seqStepsTex: 'O(1)',
    sharing: 'Toeplitz band — color shows shared offset (i - j)',
    sharingZh: 'Toeplitz 带状 — 颜色表示共享偏移 (i - j)',
    symmetry: 'Translation equivariance',
    symmetryZh: '平移等变性',
  },
  {
    id: 'rnn',
    label: 'Causal RNN / SSM',
    labelZh: '因果 RNN / SSM',
    paramsTex: 'O(d^2)',
    timeTex: 'O(N d^2)',
    seqStepsTex: 'O(N)',
    sharing: 'Shared transition state across time steps',
    sharingZh: '跨时间步共享状态转移参数',
    symmetry: 'Time-shift invariance + causality',
    symmetryZh: '时间平移不变性 + 因果性',
  },
  {
    id: 'causal_attn',
    label: 'Causal Attention',
    labelZh: '因果注意力',
    paramsTex: 'O(d^2)',
    timeTex: 'O(N^2 d)',
    seqStepsTex: 'O(1)',
    sharing: 'Shared Q, K, V projections; dynamic routing weights',
    sharingZh: '共享 Q、K、V 投影；动态路由权重',
    symmetry: 'Causal + content-based permutation over history',
    symmetryZh: '因果性 + 历史上的内容置换等变性',
  },
  {
    id: 'full_attn',
    label: 'Full Attention',
    labelZh: '全注意力',
    paramsTex: 'O(d^2)',
    timeTex: 'O(N^2 d)',
    seqStepsTex: 'O(1)',
    sharing: 'Shared Q, K, V projections; bidirectional routing',
    sharingZh: '共享 Q、K、V 投影；双向动态路由',
    symmetry: 'Permutation equivariance (without positions)',
    symmetryZh: '置换等变性（无位置编码时）',
  },
];

// Deterministic semantic token vectors for realistic content-based attention patterns
const TOKENS = ['The', 'cat', 'sat', 'on', 'the', 'warm', 'mat', 'and', 'it', 'slept', 'all', 'day'];
const TOKEN_KEYS: number[][] = [
  [1.0, 0.1, 0.0], // 0: The
  [0.2, 1.0, 0.1], // 1: cat
  [0.1, 0.2, 1.0], // 2: sat
  [0.5, 0.0, 0.4], // 3: on
  [1.0, 0.1, 0.0], // 4: the
  [0.3, 0.6, 0.3], // 5: warm
  [0.2, 0.9, 0.2], // 6: mat
  [0.8, 0.1, 0.2], // 7: and
  [0.2, 1.0, 0.15], // 8: it (-> cat!)
  [0.1, 0.25, 0.98], // 9: slept (-> sat!)
  [0.4, 0.3, 0.5], // 10: all
  [0.3, 0.7, 0.4], // 11: day
];

function computeMatrix(arch: ArchKind, kernel: number, decay: number): {
  weights: number[][];
  groups: number[][]; // shared-weight id (-1 = zero, >=0 = color bucket)
} {
  const weights: number[][] = Array.from({ length: N }, () => new Array(N).fill(0));
  const groups: number[][] = Array.from({ length: N }, () => new Array(N).fill(-1));

  if (arch === 'mlp') {
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        // Distinct unshared weights
        const pseudo = 0.28 + 0.62 * (((i * 37 + j * 17 + i * j * 7) % 23) / 22);
        weights[i][j] = pseudo;
        groups[i][j] = (i * N + j) % 4;
      }
    }
  } else if (arch === 'conv1d') {
    const half = Math.floor(kernel / 2);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const d = j - i;
        if (Math.abs(d) <= half) {
          weights[i][j] = 1.0;
          groups[i][j] = d + half; // same color along each Toeplitz diagonal
        }
      }
    }
  } else if (arch === 'rnn') {
    for (let i = 0; i < N; i++) {
      for (let j = 0; j <= i; j++) {
        weights[i][j] = Math.pow(decay, i - j);
        groups[i][j] = 0;
      }
    }
  } else {
    const causal = arch === 'causal_attn';
    for (let i = 0; i < N; i++) {
      const q = TOKEN_KEYS[i];
      const logits: number[] = [];
      for (let j = 0; j < N; j++) {
        if (causal && j > i) {
          logits.push(-Infinity);
        } else {
          const k = TOKEN_KEYS[j];
          const dot = (q[0] * k[0] + q[1] * k[1] + q[2] * k[2]) * 4.2;
          logits.push(dot);
        }
      }
      const maxL = Math.max(...logits);
      const exps = logits.map((l) => (Number.isFinite(l) ? Math.exp(l - maxL) : 0));
      const sum = exps.reduce((a, b) => a + b, 0) || 1;
      for (let j = 0; j < N; j++) {
        weights[i][j] = exps[j] / sum;
        groups[i][j] = weights[i][j] > 0.02 ? 1 : -1;
      }
    }
  }

  return { weights, groups };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
  }
  return hex;
}

export const ArchitectureBiasLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [arch, setArch] = useState<ArchKind>('conv1d');
  const [kernel, setKernel] = useState(5);
  const [decay, setDecay] = useState(0.75);
  const [selectedRow, setSelectedRow] = useState(8); // "it" shows coreference in attention!

  const meta = ARCH_LIST.find((a) => a.id === arch) ?? ARCH_LIST[0];
  const { weights, groups } = useMemo(
    () => computeMatrix(arch, kernel, decay),
    [arch, kernel, decay]
  );

  const rfIndices = useMemo(() => {
    const res: number[] = [];
    for (let j = 0; j < N; j++) {
      if (weights[selectedRow][j] > 0.03) res.push(j);
    }
    return res;
  }, [selectedRow, weights]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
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

    const padL = 56;
    const padT = 36;
    const padR = 14;
    const padB = 34;
    const size = Math.min(W - padL - padR, H - padT - padB);
    const cell = size / N;
    const ox = padL + (W - padL - padR - size) / 2;
    const oy = padT;

    const palette = [colors.plot1, colors.plot3, colors.plot4, colors.plot2, colors.accent];

    // Column labels (inputs j)
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    for (let j = 0; j < N; j++) {
      const cx = ox + (j + 0.5) * cell;
      ctx.fillStyle = rfIndices.includes(j) ? colors.fg : colors.muted;
      ctx.fillText(`${j}`, cx, oy - 16);
      if (arch === 'causal_attn' || arch === 'full_attn') {
        ctx.font = '9px Inter, sans-serif';
        ctx.fillText(TOKENS[j].slice(0, 4), cx, oy - 5);
        ctx.font = '10px JetBrains Mono, monospace';
      }
    }

    // Matrix cells
    for (let i = 0; i < N; i++) {
      // Row label (output i)
      const cy = oy + (i + 0.5) * cell;
      ctx.textAlign = 'right';
      ctx.font = i === selectedRow ? 'bold 10.5px JetBrains Mono, monospace' : '10px JetBrains Mono, monospace';
      ctx.fillStyle = i === selectedRow ? colors.accent : colors.muted;
      const lbl = arch === 'causal_attn' || arch === 'full_attn' ? `${i}:${TOKENS[i].slice(0, 3)}` : `y${i}`;
      ctx.fillText(lbl, ox - 6, cy + 3.5);

      for (let j = 0; j < N; j++) {
        const w = weights[i][j];
        const x = ox + j * cell;
        const y = oy + i * cell;

        let fill = colors.surface;
        if (w > 0.005) {
          if (arch === 'conv1d') {
            const g = groups[i][j] % palette.length;
            fill = hexToRgba(palette[g], i === selectedRow ? 0.92 : 0.45);
          } else if (arch === 'mlp') {
            const g = groups[i][j] % palette.length;
            fill = hexToRgba(palette[g], (i === selectedRow ? 0.95 : 0.36) * w);
          } else if (arch === 'rnn') {
            fill = hexToRgba(colors.plot3, (i === selectedRow ? 0.95 : 0.6) * Math.max(0.1, w));
          } else {
            const boost = i === selectedRow ? 1.0 : 0.72;
            const scaled = Math.min(1, Math.pow(w * 2.2, 0.85));
            fill = hexToRgba(colors.plot1, Math.max(0.08, scaled * boost));
          }
        }

        ctx.fillStyle = fill;
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);

        if (i === selectedRow && w > 0.03) {
          ctx.strokeStyle = colors.fg;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
        }
      }
    }

    // Selected row border frame
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy + selectedRow * cell, size, cell);

    // Axis captions
    ctx.textAlign = 'center';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = colors.muted;
    ctx.fillText(
      tr(
        locale,
        'Input j (cols) — click any row i for receptive field',
        '输入 j（列）— 点击任意行 i 查看感受野'
      ),
      W / 2,
      H - 10
    );
  }, [arch, colors, groups, locale, rfIndices, selectedRow, weights]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const my = e.clientY - rect.top;
    const padL = 56, padT = 36, padR = 14, padB = 34;
    const size = Math.min(rect.width - padL - padR, rect.height - padT - padB);
    const cell = size / N;
    const idx = Math.floor((my - padT) / cell);
    if (idx >= 0 && idx < N) setSelectedRow(idx);
  };

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (
      values.arch === 'mlp' ||
      values.arch === 'conv1d' ||
      values.arch === 'rnn' ||
      values.arch === 'causal_attn' ||
      values.arch === 'full_attn'
    ) {
      setArch(values.arch);
    }
    if (typeof values.kernel === 'number') setKernel(values.kernel);
    if (typeof values.decay === 'number') setDecay(values.decay);
    if (typeof values.selectedRow === 'number') {
      setSelectedRow(Math.max(0, Math.min(N - 1, Math.round(values.selectedRow))));
    }
  }, []);

  const configSnapshot = useMemo(
    () => ({ arch, kernel, decay: Number(decay.toFixed(2)), selectedRow }),
    [arch, kernel, decay, selectedRow]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'arch', label: tr(locale, 'Architecture', '架构'), value: tr(locale, meta.label, meta.labelZh) },
      { key: 'active_rf', label: tr(locale, 'Active RF inputs', '活跃感受野输入'), value: `${rfIndices.length}/${N}` },
      {
        key: 'max_weight',
        label: tr(locale, `Max weight (row ${selectedRow})`, `最大权重（行 ${selectedRow}）`),
        value: Number(Math.max(...weights[selectedRow]).toFixed(4)),
      },
    ],
    [locale, meta.label, meta.labelZh, rfIndices.length, selectedRow, weights]
  );

  const tableRows = useMemo(
    () =>
      Array.from({ length: N }, (_, j) => [
        j,
        arch === 'causal_attn' || arch === 'full_attn' ? TOKENS[j] : `x${j}`,
        weights[selectedRow][j],
        weights[selectedRow][j] > 0.03 ? tr(locale, 'active', '活跃') : tr(locale, 'masked/zero', '掩码/零'),
      ]),
    [arch, locale, selectedRow, weights]
  );

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {tr(locale, 'Interactive Lab: Receptive-Field & Connectivity Matrix', '交互实验：感受野与连接矩阵')}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                Sequence length <InlineMath tex="N = 12" />. Entry <InlineMath tex="(i, j)" /> measures how strongly input <InlineMath tex="x_j" /> influences output <InlineMath tex="y_i" />.
              </>,
              <>
                序列长度 <InlineMath tex="N = 12" />。矩阵元素 <InlineMath tex="(i, j)" /> 表示输入 <InlineMath tex="x_j" /> 对输出 <InlineMath tex="y_i" /> 的影响强度。
              </>
            )}
          </p>
        </div>

        <span className="font-mono text-[13px] px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]">
          {tr(locale, 'Selected output:', '当前输出：')} <strong className="text-[var(--fg)]">i = {selectedRow}</strong>
        </span>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap gap-1.5">
          {ARCH_LIST.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setArch(a.id)}
              className={`ui-transition px-2.5 py-1.5 rounded-md border text-[13px] cursor-pointer ${
                arch === a.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent font-medium'
                  : 'bg-[var(--bg)] text-[var(--fg)] border-[var(--border)] hover:bg-[var(--surface-elevated)]'
              }`}
            >
              {tr(locale, a.label, a.labelZh)}
            </button>
          ))}
        </div>

        {arch === 'conv1d' && (
          <label className="flex items-center gap-2.5">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Kernel', '卷积核')} (<InlineMath tex="k" />){tr(locale, ':', '：')}
            </span>
            <input
              type="range"
              min="3"
              max="7"
              step="2"
              value={kernel}
              onChange={(e) => setKernel(parseInt(e.target.value, 10))}
              className="w-24"
            />
            <span className="font-mono tabular-nums text-[var(--fg)] w-4">{kernel}</span>
          </label>
        )}

        {arch === 'rnn' && (
          <label className="flex items-center gap-2.5">
            <span className="text-[var(--muted)]">
              {tr(locale, 'State decay', '状态衰减')} (<InlineMath tex="\alpha" />){tr(locale, ':', '：')}
            </span>
            <input
              type="range"
              min="0.4"
              max="0.95"
              step="0.05"
              value={decay}
              onChange={(e) => setDecay(parseFloat(e.target.value))}
              className="w-24"
            />
            <span className="font-mono tabular-nums text-[var(--fg)] w-8">{decay.toFixed(2)}</span>
          </label>
        )}
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-5 items-start">
        <div className="min-w-0 space-y-2">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="w-full h-[360px] rounded-lg border border-[var(--border)] block cursor-pointer"
          />
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)]/60 p-4 space-y-3 text-[13px]">
          <div>
            <div className="text-[13px] font-medium uppercase tracking-wide text-[var(--muted)]">
              {tr(locale, 'Architecture Profile', '架构特征概览')}
            </div>
            <div className="text-[15px] font-semibold text-[var(--fg)] mt-0.5">
              {tr(locale, meta.label, meta.labelZh)}
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-[13px] m-0">
            <div className="p-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)]">
              <dt className="text-[var(--muted)]">{tr(locale, 'Params', '参数量')}</dt>
              <dd className="m-0 mt-0.5 font-medium text-[var(--fg)]">
                <InlineMath tex={meta.paramsTex} />
              </dd>
            </div>
            <div className="p-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)]">
              <dt className="text-[var(--muted)]">{tr(locale, 'Compute', '计算量')}</dt>
              <dd className="m-0 mt-0.5 font-medium text-[var(--fg)]">
                <InlineMath tex={meta.timeTex} />
              </dd>
            </div>
            <div className="p-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)]">
              <dt className="text-[var(--muted)]">{tr(locale, 'Seq. depth', '串行深度')}</dt>
              <dd className="m-0 mt-0.5 font-medium text-[var(--fg)]">
                <InlineMath tex={meta.seqStepsTex} />
              </dd>
            </div>
            <div className="p-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)]">
              <dt className="text-[var(--muted)]">{tr(locale, 'Active RF', '活跃感受野')}</dt>
              <dd className="m-0 mt-0.5 font-mono tabular-nums text-[var(--fg)]">
                {tr(locale, `${rfIndices.length}/${N} inputs`, `${rfIndices.length}/${N} 个输入`)}
              </dd>
            </div>
          </dl>

          <div className="space-y-1.5 text-[13px]">
            <div>
              <span className="text-[var(--muted)]">{tr(locale, 'Weight sharing: ', '权重共享：')}</span>
              <span className="text-[var(--fg)]">{tr(locale, meta.sharing, meta.sharingZh)}</span>
            </div>
            <div>
              <span className="text-[var(--muted)]">{tr(locale, 'Symmetry prior: ', '对称性先验：')}</span>
              <span className="text-[var(--fg)]">{tr(locale, meta.symmetry, meta.symmetryZh)}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border)] space-y-1.5 text-[13px]">
            <div className="text-[var(--muted)]">
              {tr(
                locale,
                <>
                  Receptive field for output <InlineMath tex={`y_{${selectedRow}}`} />
                  {(arch === 'causal_attn' || arch === 'full_attn') && (
                    <span> (“{TOKENS[selectedRow]}”)</span>
                  )}
                  :
                </>,
                <>
                  输出 <InlineMath tex={`y_{${selectedRow}}`} />
                  {(arch === 'causal_attn' || arch === 'full_attn') && (
                    <span>（“{TOKENS[selectedRow]}”）</span>
                  )}
                  的感受野：
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {Array.from({ length: N }, (_, j) => {
                const active = weights[selectedRow][j] > 0.03;
                return (
                  <span
                    key={j}
                    className={`px-2 py-0.5 rounded text-[13px] font-mono border ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--fg)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] opacity-55'
                    }`}
                  >
                    {arch === 'causal_attn' || arch === 'full_attn' ? TOKENS[j] : `x${j}`}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-2.5 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--muted)]">
        <div>
          {arch === 'conv1d' && (
            <span>
              {tr(
                locale,
                'Each diagonal shares identical weights: shifting the input shifts the output identically (equivariance).',
                '每条对角线共享完全相同的权重：输入平移时输出随之等量平移（等变性）。'
              )}
            </span>
          )}
          {arch === 'mlp' && (
            <span>
              {tr(
                locale,
                'Zero weight sharing: learning an edge at position 2 teaches nothing about position 9.',
                '无权重共享：在位置 2 学到的特征无法迁移到位置 9。'
              )}
            </span>
          )}
          {arch === 'rnn' && (
            <span>
              {tr(
                locale,
                <>
                  Past tokens fade geometrically as <InlineMath tex="\alpha^{i-j}" />, compressing all history into one fixed-size state.
                </>,
                <>
                  历史 token 按 <InlineMath tex="\alpha^{i-j}" /> 几何衰减，所有历史信息被压缩进一个定长状态。
                </>
              )}
            </span>
          )}
          {(arch === 'causal_attn' || arch === 'full_attn') && (
            <span>
              {tr(
                locale,
                'Weights depend dynamically on token similarity: notice how token 8 (“it”) routes directly back to token 1 (“cat”) and 6 (“mat”).',
                '权重随 token 相似度动态变化：注意 token 8（“it”）直接回连到 token 1（“cat”）与 token 6（“mat”）。'
              )}
            </span>
          )}
        </div>
        <ProvenanceNote kind="computed" />
      </div>

      <LabWorkflowPanel
        labId="lab-2-4"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        tableCaption={tr(
          locale,
          `Receptive field weights for output i=${selectedRow} (${meta.label})`,
          `输出 i=${selectedRow} 的感受野权重（${meta.labelZh}）`
        )}
        tableColumns={tr(
          locale,
          ['Input j', 'Token', 'Weight w(i, j)', 'Status'],
          ['输入 j', 'Token', '权重 w(i, j)', '状态']
        )}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
