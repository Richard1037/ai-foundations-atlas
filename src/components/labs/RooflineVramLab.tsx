import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

interface GpuSpec {
  id: 'a100' | 'h100' | 'rtx4090';
  label: string;
  peakTflops: number; // BF16 dense Tensor Core TFLOP/s
  hbmTbps: number; // TB/s
  vramGb: number;
}

const GPUS: GpuSpec[] = [
  { id: 'a100', label: 'A100 80GB', peakTflops: 312, hbmTbps: 2.04, vramGb: 80 },
  { id: 'h100', label: 'H100 SXM', peakTflops: 989, hbmTbps: 3.35, vramGb: 80 },
  { id: 'rtx4090', label: 'RTX 4090', peakTflops: 165, hbmTbps: 1.01, vramGb: 24 },
];

const N_LAYERS = 24;
const D_HEAD = 128;

interface KernelPoint {
  name: string;
  short: string;
  intensity: number; // FLOPs / Byte
  colorKey: 'plot1' | 'plot2' | 'plot3' | 'plot4' | 'accent' | 'muted';
}

export const RooflineVramLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const roofRef = useRef<HTMLCanvasElement>(null);
  const vramRef = useRef<HTMLCanvasElement>(null);

  const [gpuId, setGpuId] = useState<GpuSpec['id']>('a100');
  const [batch, setBatch] = useState(8);
  const [seqLen, setSeqLen] = useState(2048);
  const [dModel, setDModel] = useState(2048);

  const gpu = GPUS.find((g) => g.id === gpuId) ?? GPUS[0];
  const ridgePoint = gpu.peakTflops / gpu.hbmTbps; // FLOPs/Byte (since 1e12 / 1e12 = 1)

  const model = useMemo(() => {
    const B = batch;
    const L = seqLen;
    const d = dModel;
    const nTokens = B * L;

    // 1. Prefill FFN Linear (BF16: 2B/elem, up-proj d -> 4d)
    const prefillFlops = 2 * nTokens * d * (4 * d);
    const prefillBytes = 2 * (nTokens * d + d * 4 * d + nTokens * 4 * d);
    const prefillAI = prefillFlops / prefillBytes;

    // 2. Decode Linear (L_q = 1 per batch element)
    const decodeFlops = 2 * B * d * (4 * d);
    const decodeBytes = 2 * (B * d + d * 4 * d + B * 4 * d);
    const decodeAI = decodeFlops / decodeBytes;

    // 3. RMSNorm / LayerNorm (elementwise ~ 5 FLOPs per elem, read+write BF16 = 4B)
    const normAI = 5 / 4;

    // 4. Naive Attention (reads/writes full B*H*L*L scores + probs matrix to HBM)
    const nHeads = Math.max(1, Math.floor(d / D_HEAD));
    const naiveFlops = 4 * B * nHeads * L * L * D_HEAD; // QK^T + PV
    const naiveBytes =
      2 * (3 * B * L * d + B * L * d) + // Q, K, V, O
      2 * (2 * B * nHeads * L * L); // Write & read S and P
    const naiveAI = naiveFlops / naiveBytes;

    // 5. FlashAttention (SRAM tiled, only O(B*L*d) HBM traffic!)
    const flashFlops = 4 * B * nHeads * L * L * D_HEAD;
    const flashBytes = 2 * (4 * B * L * d); // Q, K, V read + O write
    const flashAI = flashFlops / flashBytes;

    const kernels: KernelPoint[] = [
      {
        name: tr(locale, 'Prefill FFN', '预填充 FFN'),
        short: 'Prefill',
        intensity: prefillAI,
        colorKey: 'plot3',
      },
      {
        name: tr(locale, 'Decode FFN', '解码 FFN'),
        short: 'Decode',
        intensity: decodeAI,
        colorKey: 'plot2',
      },
      { name: 'RMSNorm', short: 'Norm', intensity: normAI, colorKey: 'muted' },
      {
        name: tr(locale, 'Naive Attn', '朴素注意力'),
        short: 'Naive Attn',
        intensity: naiveAI,
        colorKey: 'plot4',
      },
      { name: 'FlashAttn', short: 'FlashAttn', intensity: flashAI, colorKey: 'plot1' },
    ];

    // Parameter count (approx 12 * N_LAYERS * d^2 for standard Transformer block)
    const params = 12 * N_LAYERS * d * d;
    const gb = 1e9;
    // Standard activation memory rough formula: ~ 10 * B * L * d * n_layers elements (with FlashAttn)
    const actElems = 10 * B * L * d * N_LAYERS;
    const kvElems = 2 * N_LAYERS * B * L * d; // K and V

    const fp32 = {
      params: (4 * params) / gb,
      grads: (4 * params) / gb,
      opt: (8 * params) / gb, // Adam m, v in FP32
      act: (4 * actElems) / gb,
      kv: 0,
    };

    const bf16Train = {
      params: (2 * params) / gb,
      grads: (2 * params) / gb,
      opt: (12 * params) / gb, // FP32 master + m + v
      act: (2 * actElems) / gb,
      kv: 0,
    };

    const bf16Infer = {
      params: (2 * params) / gb,
      grads: 0,
      opt: 0,
      act: 0,
      kv: (2 * kvElems) / gb,
    };

    const fp32Total = fp32.params + fp32.grads + fp32.opt + fp32.act;
    const bf16Total = bf16Train.params + bf16Train.grads + bf16Train.opt + bf16Train.act;
    const inferTotal = bf16Infer.params + bf16Infer.kv;

    return {
      params,
      kernels,
      fp32,
      bf16Train,
      bf16Infer,
      fp32Total,
      bf16Total,
      inferTotal,
    };
  }, [batch, seqLen, dModel, locale]);

  const draw = useCallback(() => {
    // 1. Log-Log Roofline Canvas
    const rCanvas = roofRef.current;
    if (rCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = rCanvas.getBoundingClientRect();
      rCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      rCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = rCanvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 48, r: 16, t: 24, b: 32 };
        const minLogX = Math.log10(0.5);
        const maxLogX = Math.log10(4096);
        const minLogY = Math.log10(0.5);
        const maxLogY = Math.log10(2000);

        const toX = (ai: number) => {
          const lx = Math.max(minLogX, Math.min(maxLogX, Math.log10(Math.max(0.5, ai))));
          return pad.l + ((lx - minLogX) / (maxLogX - minLogX)) * (W - pad.l - pad.r);
        };
        const toY = (tf: number) => {
          const ly = Math.max(minLogY, Math.min(maxLogY, Math.log10(Math.max(0.5, tf))));
          return pad.t + (1 - (ly - minLogY) / (maxLogY - minLogY)) * (H - pad.t - pad.b);
        };

        // Subtle log gridlines
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '10px JetBrains Mono, monospace';
        for (const xt of [1, 10, 100, 1000]) {
          const px = toX(xt);
          ctx.beginPath();
          ctx.moveTo(px, pad.t);
          ctx.lineTo(px, H - pad.b);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.textAlign = 'center';
          ctx.fillText(String(xt), px, H - 14);
        }
        for (const yt of [1, 10, 100, 1000]) {
          const py = toY(yt);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(W - pad.r, py);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.textAlign = 'right';
          ctx.fillText(String(yt), pad.l - 6, py + 3);
        }

        // Ridge point vertical line
        const rx = toX(ridgePoint);
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = colors.borderStrong;
        ctx.beginPath();
        ctx.moveTo(rx, pad.t);
        ctx.lineTo(rx, H - pad.b);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = colors.muted;
        ctx.textAlign = 'center';
        ctx.font = '10px Inter, sans-serif';
        ctx.fillText(
          tr(locale, `Ridge ${Math.round(ridgePoint)}`, `拐点 ${Math.round(ridgePoint)}`),
          Math.min(W - 36, Math.max(pad.l + 30, rx)),
          pad.t - 8
        );

        // Roofline curve
        ctx.strokeStyle = colors.fg;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const lx = minLogX + ((maxLogX - minLogX) * i) / 140;
          const ai = Math.pow(10, lx);
          const perf = Math.min(gpu.peakTflops, ai * gpu.hbmTbps);
          const px = toX(ai);
          const py = toY(perf);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Kernel dots with vertical offset to prevent overlap
        const offsets: Record<string, [number, number]> = {
          Prefill: [10, -14],
          Decode: [8, -12],
          Norm: [8, 16],
          'Naive Attn': [0, 18],
          FlashAttn: [-14, 18],
        };

        const colorMap: Record<string, string> = {
          plot1: colors.plot1,
          plot2: colors.plot2,
          plot3: colors.plot3,
          plot4: colors.plot4,
          muted: colors.muted,
          accent: colors.accent,
        };

        for (const k of model.kernels) {
          const perf = Math.min(gpu.peakTflops, k.intensity * gpu.hbmTbps);
          const px = toX(k.intensity);
          const py = toY(perf);
          const col = colorMap[k.colorKey] ?? colors.plot1;

          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = colors.bg;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          const [ox, oy] = offsets[k.short] ?? [0, -12];
          const shortDisplay =
            locale === 'zh'
              ? k.short === 'Prefill'
                ? '预填充'
                : k.short === 'Decode'
                  ? '解码'
                  : k.short === 'Naive Attn'
                    ? '朴素注意力'
                    : k.short
              : k.short;
          ctx.font = '600 10.5px Inter, sans-serif';
          ctx.fillStyle = col;
          const lx = Math.max(pad.l + 24, Math.min(W - pad.r - 24, px + ox));
          const ly = Math.max(pad.t + 10, Math.min(H - pad.b - 6, py + oy));
          ctx.textAlign = 'center';
          ctx.fillText(shortDisplay, lx, ly);
        }

        // Axis titles
        ctx.fillStyle = colors.muted;
        ctx.font = '10.5px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          tr(
            locale,
            'Arithmetic Intensity (FLOPs / Byte, log)',
            '算术强度（FLOPs/Byte，对数）'
          ),
          pad.l + (W - pad.l - pad.r) / 2,
          H - 3
        );
        ctx.save();
        ctx.translate(12, pad.t + (H - pad.t - pad.b) / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(tr(locale, 'TFLOP/s (log)', 'TFLOP/s（对数）'), 0, 0);
        ctx.restore();
      }
    }

    // 2. Stacked VRAM Breakdown Canvas
    const vCanvas = vramRef.current;
    if (vCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = vCanvas.getBoundingClientRect();
      vCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      vCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = vCanvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 46, r: 16, t: 28, b: 42 };
        const maxGb = Math.max(gpu.vramGb * 1.18, model.fp32Total * 1.12, model.bf16Total * 1.12, 20);
        const toY = (gb: number) => pad.t + (1 - gb / maxGb) * (H - pad.t - pad.b);

        // Y-axis grid
        const step = maxGb > 300 ? 100 : maxGb > 120 ? 40 : 20;
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '10px JetBrains Mono, monospace';
        for (let g = 0; g <= maxGb; g += step) {
          const py = toY(g);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(W - pad.r, py);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.textAlign = 'right';
          ctx.fillText(`${g}`, pad.l - 6, py + 3);
        }

        // Stacked bars
        const bars = [
          {
            label: tr(locale, 'FP32 Train', 'FP32 训练'),
            total: model.fp32Total,
            segs: [
              { val: model.fp32.params, color: colors.plot1 },
              { val: model.fp32.grads, color: colors.plot3 },
              { val: model.fp32.opt, color: colors.plot4 },
              { val: model.fp32.act, color: colors.plot2 },
            ],
          },
          {
            label: tr(locale, 'BF16 Train', 'BF16 训练'),
            total: model.bf16Total,
            segs: [
              { val: model.bf16Train.params, color: colors.plot1 },
              { val: model.bf16Train.grads, color: colors.plot3 },
              { val: model.bf16Train.opt, color: colors.plot4 },
              { val: model.bf16Train.act, color: colors.plot2 },
            ],
          },
          {
            label: tr(locale, 'BF16 Infer', 'BF16 推理'),
            total: model.inferTotal,
            segs: [
              { val: model.bf16Infer.params, color: colors.plot1 },
              { val: model.bf16Infer.kv, color: colors.accent },
            ],
          },
        ];

        const slotW = (W - pad.l - pad.r) / bars.length;
        const barW = Math.min(62, slotW * 0.56);

        bars.forEach((b, idx) => {
          const bx = pad.l + idx * slotW + (slotW - barW) / 2;
          let acc = 0;
          for (const seg of b.segs) {
            if (seg.val <= 0) continue;
            const yTop = toY(acc + seg.val);
            const yBot = toY(acc);
            ctx.fillStyle = seg.color;
            ctx.fillRect(bx, yTop, barW, Math.max(1, yBot - yTop));
            acc += seg.val;
          }

          ctx.fillStyle = b.total > gpu.vramGb ? colors.plot2 : colors.fg;
          ctx.font = '600 10.5px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${b.total.toFixed(1)}G`, bx + barW / 2, Math.max(pad.t + 10, toY(b.total) - 5));

          ctx.fillStyle = colors.muted;
          ctx.font = '11px Inter, sans-serif';
          ctx.fillText(b.label, bx + barW / 2, H - 22);
        });

        // VRAM Capacity line
        const capY = toY(gpu.vramGb);
        ctx.save();
        ctx.setLineDash([5, 3]);
        ctx.strokeStyle = colors.plot2;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(pad.l, capY);
        ctx.lineTo(W - pad.r, capY);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = colors.plot2;
        ctx.font = '600 10px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
          tr(
            locale,
            `${gpu.label} VRAM: ${gpu.vramGb} GB`,
            `${gpu.label} 显存：${gpu.vramGb} GB`
          ),
          W - pad.r - 2,
          Math.max(12, capY - 5)
        );

        // Compact legend at bottom
        const legend = [
          { lbl: tr(locale, 'Params', '参数'), col: colors.plot1 },
          { lbl: tr(locale, 'Grads', '梯度'), col: colors.plot3 },
          { lbl: 'AdamW', col: colors.plot4 },
          { lbl: tr(locale, 'Act', '激活'), col: colors.plot2 },
          { lbl: 'KV', col: colors.accent },
        ];
        let lx = pad.l;
        ctx.font = '10px Inter, sans-serif';
        ctx.textAlign = 'left';
        for (const item of legend) {
          ctx.fillStyle = item.col;
          ctx.fillRect(lx, H - 11, 8, 8);
          ctx.fillStyle = colors.muted;
          ctx.fillText(item.lbl, lx + 11, H - 4);
          lx += locale === 'zh' ? Math.max(40, ctx.measureText(item.lbl).width + 21) : 52;
        }
      }
    }
  }, [colors, gpu, locale, ridgePoint, model]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const flashGain =
    model.kernels[4].intensity / Math.max(1e-6, model.kernels[3].intensity);

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (values.gpuId === 'a100' || values.gpuId === 'h100' || values.gpuId === 'rtx4090') {
      setGpuId(values.gpuId);
    }
    if (typeof values.batch === 'number') setBatch(Math.max(1, Math.min(32, Math.round(values.batch))));
    if (typeof values.seqLen === 'number') setSeqLen(Math.max(256, Math.min(8192, Math.round(values.seqLen / 256) * 256)));
    if (typeof values.dModel === 'number') setDModel(Math.max(512, Math.min(4096, Math.round(values.dModel / 512) * 512)));
  }, []);

  const configSnapshot = useMemo(
    () => ({ gpuId, batch, seqLen, dModel }),
    [gpuId, batch, seqLen, dModel]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'ridge', label: tr(locale, 'Ridge I* (FLOP/B)', '拐点 I* (FLOPs/Byte)'), value: Math.round(ridgePoint) },
      { key: 'naive_ai', label: tr(locale, 'Naive Attn AI', '朴素注意力 AI'), value: Number(model.kernels[3].intensity.toFixed(1)) },
      { key: 'flash_ai', label: 'FlashAttn AI', value: Number(model.kernels[4].intensity.toFixed(1)) },
      { key: 'bf16_vram', label: tr(locale, 'BF16 Train VRAM', 'BF16 训练显存'), value: `${model.bf16Total.toFixed(1)} GB` },
      { key: 'infer_vram', label: tr(locale, 'BF16 Infer VRAM', 'BF16 推理显存'), value: `${model.inferTotal.toFixed(1)} GB` },
    ],
    [locale, ridgePoint, model]
  );

  const tableRows = useMemo(
    () =>
      model.kernels.map((k) => {
        const perf = Math.min(gpu.peakTflops, k.intensity * gpu.hbmTbps);
        return [
          k.name,
          k.intensity,
          perf,
          k.intensity >= ridgePoint
            ? tr(locale, 'Compute-bound', '算力受限')
            : tr(locale, 'Memory-bound', '带宽受限'),
        ];
      }),
    [gpu, locale, model.kernels, ridgePoint]
  );

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {tr(locale, 'Interactive Lab: GPU Roofline & VRAM Budget', '交互实验：GPU Roofline 模型与显存预算')}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                <InlineMath tex={`${N_LAYERS}`} />-layer Transformer (<InlineMath tex={`P \\approx ${(model.params / 1e9).toFixed(2)}\\text{B}`} /> params). Compare arithmetic intensity against the hardware ridge point <InlineMath tex="I^* = P_{\text{peak}} / \text{BW}" />.
              </>,
              <>
                <InlineMath tex={`${N_LAYERS}`} /> 层 Transformer（<InlineMath tex={`P \\approx ${(model.params / 1e9).toFixed(2)}\\text{B}`} /> 参数）。对比算术强度与硬件拐点 <InlineMath tex="I^* = P_{\text{peak}} / \text{BW}" />。
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5">
          {GPUS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGpuId(g.id)}
              className={`ui-transition px-2.5 py-1 rounded-md text-[13px] font-medium cursor-pointer border-0 ${
                gpuId === g.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'bg-transparent text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Batch size', '批大小')} (<InlineMath tex="B" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{batch}</span>
          </div>
          <input
            type="range"
            min="1"
            max="32"
            step="1"
            value={batch}
            onChange={(e) => setBatch(parseInt(e.target.value, 10))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Sequence length', '序列长度')} (<InlineMath tex="L" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{seqLen}</span>
          </div>
          <input
            type="range"
            min="256"
            max="8192"
            step="256"
            value={seqLen}
            onChange={(e) => setSeqLen(parseInt(e.target.value, 10))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Model width', '模型宽度')} (<InlineMath tex="d_{\text{model}}" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{dModel}</span>
          </div>
          <input
            type="range"
            min="512"
            max="4096"
            step="512"
            value={dModel}
            onChange={(e) => setDModel(parseInt(e.target.value, 10))}
            className="w-full"
          />
        </label>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'Log-Log Roofline Model', '双对数 Roofline 模型')}
            </span>
            <span className="text-[var(--muted)]">
              {tr(locale, 'Ridge', '拐点')} <InlineMath tex={`I^* \\approx ${Math.round(ridgePoint)}\\text{ FLOP/B}`} />
            </span>
          </div>
          <canvas
            ref={roofRef}
            className="w-full h-60 rounded-lg border border-[var(--border)] block"
          />
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'Stacked VRAM Breakdown', '堆叠显存构成')}
            </span>
            <span className="text-[var(--muted)]">
              <InlineMath tex="1\text{ GB} = 10^9\text{ B}" />
            </span>
          </div>
          <canvas
            ref={vramRef}
            className="w-full h-60 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[var(--muted)]">
          <span>
            {tr(locale, 'Naive Attn:', '朴素注意力：')} <strong className="text-[var(--plot-4)]">{model.kernels[3].intensity.toFixed(1)}</strong> FLOPs/Byte
          </span>
          <span>
            FlashAttn: <strong className="text-[var(--plot-1)]">{model.kernels[4].intensity.toFixed(0)}</strong> FLOPs/Byte
          </span>
          <span>
            {tr(locale, 'IO gain:', 'IO 增益：')} <strong className="text-[var(--plot-3)]">{flashGain.toFixed(1)}×</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)] font-medium">
            {model.bf16Total > gpu.vramGb
              ? tr(
                  locale,
                  `BF16 training OOM (${model.bf16Total.toFixed(1)} GB > ${gpu.vramGb} GB)`,
                  `BF16 训练显存溢出 OOM（${model.bf16Total.toFixed(1)} GB > ${gpu.vramGb} GB）`
                )
              : tr(
                  locale,
                  `Fits in ${gpu.label} VRAM during BF16 training`,
                  `BF16 训练可容纳于 ${gpu.label} 显存内`
                )}
          </span>
          <ProvenanceNote kind="parametric" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-4-3"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        tableCaption={tr(
          locale,
          `Kernel arithmetic intensity vs. ${gpu.label} ridge (${Math.round(ridgePoint)} FLOP/B)`,
          `各算子算术强度与 ${gpu.label} 拐点对比（${Math.round(ridgePoint)} FLOPs/Byte）`
        )}
        tableColumns={tr(
          locale,
          ['Kernel', 'AI (FLOP/B)', 'Peak TFLOP/s', 'Regime'],
          ['算子', 'AI (FLOPs/Byte)', '峰值 TFLOP/s', '瓶颈类型']
        )}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
