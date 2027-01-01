import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

// Hoffmann et al. (2022) Approach 3 parametric Chinchilla constants
const E_LOSS = 1.69;
const A_COEFF = 406.4;
const B_COEFF = 410.7;
const ALPHA = 0.34;
const BETA = 0.28;

function chinchillaLoss(n: number, d: number): number {
  return E_LOSS + A_COEFF * Math.pow(n, -ALPHA) + B_COEFF * Math.pow(d, -BETA);
}

function optimalAllocation(flops: number): { nStar: number; dStar: number; lossStar: number } {
  const factor = (ALPHA * A_COEFF) / (BETA * B_COEFF);
  const nStar = Math.pow(factor * Math.pow(flops / 6.0, BETA), 1.0 / (ALPHA + BETA));
  const dStar = flops / (6.0 * nStar);
  return { nStar, dStar, lossStar: chinchillaLoss(nStar, dStar) };
}

function formatSI(val: number): string {
  if (val >= 1e12) return `${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `${(val / 1e6).toFixed(1)}M`;
  return val.toExponential(2);
}

export const ScalingLawsLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const isoRef = useRef<HTMLCanvasElement>(null);
  const frontierRef = useRef<HTMLCanvasElement>(null);

  const [logC, setLogC] = useState(22.0); // 10^22 FLOPs
  const [logNOffset, setLogNOffset] = useState(0.0); // log10(N / N*)
  const [showNeighbors, setShowNeighbors] = useState(true);

  const flops = Math.pow(10, logC);
  const { nStar, dStar, lossStar } = useMemo(() => optimalAllocation(flops), [flops]);

  const userN = nStar * Math.pow(10, logNOffset);
  const userD = flops / (6.0 * userN);
  const userLoss = chinchillaLoss(userN, userD);
  const excessLoss = userLoss - lossStar;

  // Inference-overtrained comparison: 4x smaller N, 4x more tokens D (same FLOPs)
  const overN = nStar * 0.25;
  const overD = flops / (6.0 * overN);
  const overLoss = chinchillaLoss(overN, overD);

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (typeof values.logC === 'number') setLogC(Math.max(18, Math.min(25, values.logC)));
    if (typeof values.logNOffset === 'number') setLogNOffset(Math.max(-1, Math.min(1, values.logNOffset)));
    if (typeof values.showNeighbors === 'boolean') setShowNeighbors(values.showNeighbors);
  }, []);

  const configSnapshot = useMemo(
    () => ({
      logC: Number(logC.toFixed(2)),
      logNOffset: Number(logNOffset.toFixed(2)),
      showNeighbors,
    }),
    [logC, logNOffset, showNeighbors]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'user_n', label: tr(locale, 'Selected N', '所选 N'), value: formatSI(userN) },
      { key: 'user_d', label: tr(locale, 'Selected D', '所选 D'), value: formatSI(userD) },
      { key: 'd_over_n', label: tr(locale, 'D / N ratio', 'D / N 比值'), value: Number((userD / userN).toFixed(1)) },
      { key: 'loss', label: tr(locale, 'Loss L(N, D)', '损失 L(N, D)'), value: Number(userLoss.toFixed(4)) },
      { key: 'excess_loss', label: tr(locale, 'Excess ΔL', '超额损失 ΔL'), value: Number(excessLoss.toFixed(4)) },
    ],
    [locale, userN, userD, userLoss, excessLoss]
  );

  const tableRows = useMemo(
    () =>
      [0.125, 0.25, 0.5, 1.0, 2.0, 4.0, 8.0].map((mult) => {
        const n = nStar * mult;
        const d = flops / (6.0 * n);
        const l = chinchillaLoss(n, d);
        return [`${mult}x N*`, formatSI(n), formatSI(d), Number((d / n).toFixed(1)), l, l - lossStar];
      }),
    [flops, lossStar, nStar]
  );

  const draw = useCallback(() => {
    // 1. IsoFLOP U-Curve
    const ic = isoRef.current;
    if (ic) {
      const dpr = window.devicePixelRatio || 1;
      const rect = ic.getBoundingClientRect();
      ic.width = Math.max(1, Math.floor(rect.width * dpr));
      ic.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = ic.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 42, r: 16, t: 22, b: 28 };
        const xMin = Math.log10(nStar) - 1.35;
        const xMax = Math.log10(nStar) + 1.35;
        const yMin = Math.max(1.65, lossStar - 0.14);
        const yMax = lossStar + 0.95;

        const toX = (logN: number) => pad.l + ((logN - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);
        const toY = (l: number) => pad.t + (1 - (l - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);

        // Horizontal grid lines
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        for (let k = 0; k <= 4; k++) {
          const val = yMin + (k / 4) * (yMax - yMin);
          const py = toY(val);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(W - pad.r, py);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.fillText(val.toFixed(2), pad.l - 6, py + 3);
        }

        // X ticks (log10 N)
        ctx.textAlign = 'center';
        const tickStart = Math.ceil(xMin * 2) / 2;
        for (let lx = tickStart; lx <= xMax; lx += 0.5) {
          const px = toX(lx);
          ctx.fillStyle = colors.muted;
          ctx.fillText(formatSI(Math.pow(10, lx)), px, H - 10);
        }

        const plotCurve = (cVal: number, color: string, width: number, dashed = false) => {
          ctx.save();
          if (dashed) ctx.setLineDash([4, 4]);
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          let started = false;
          for (let i = 0; i <= 120; i++) {
            const lx = xMin + (i / 120) * (xMax - xMin);
            const n = Math.pow(10, lx);
            const d = cVal / (6.0 * n);
            const l = chinchillaLoss(n, d);
            if (l > yMax + 0.3) continue;
            const px = toX(lx);
            const py = Math.max(pad.t - 4, toY(l));
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
          }
          ctx.stroke();
          ctx.restore();
        };

        if (showNeighbors) {
          plotCurve(flops * 0.1, colors.muted, 1.3, true);
          plotCurve(flops * 10, colors.muted, 1.3, true);
        }

        plotCurve(flops, colors.plot1, 2.5);

        // Inference-overtrained marker (4x smaller N, 4x larger D)
        const ox = toX(Math.log10(overN));
        const oy = toY(Math.min(yMax, overLoss));
        ctx.fillStyle = colors.plot4;
        ctx.beginPath();
        ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '10px Inter, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(tr(locale, '4x over-trained', '4倍过训练'), ox - 7, oy - 7);

        // Optimal marker (N*, D*)
        const sx = toX(Math.log10(nStar));
        const sy = toY(lossStar);
        ctx.strokeStyle = colors.plot3;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, H - pad.b);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = colors.plot3;
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = 'left';
        ctx.fillText('N*, D*', sx + 7, sy + 14);

        // User selection marker
        const ux = toX(Math.log10(userN));
        const uy = Math.max(pad.t + 4, Math.min(H - pad.b, toY(userLoss)));
        ctx.strokeStyle = colors.plot2;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ux, uy, 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = colors.plot2;
        ctx.beginPath();
        ctx.arc(ux, uy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Compute-optimal frontier: log10(N*) & log10(D*) vs log10(C)
    const fc = frontierRef.current;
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

        const pad = { l: 42, r: 16, t: 22, b: 28 };
        const cMin = 18;
        const cMax = 25;
        const yMin = 7;
        const yMax = 13.5;

        const toX = (lc: number) => pad.l + ((lc - cMin) / (cMax - cMin)) * (W - pad.l - pad.r);
        const toY = (lv: number) => pad.t + (1 - (lv - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);

        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        for (const tick of [8, 9, 10, 11, 12, 13]) {
          const py = toY(tick);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(W - pad.r, py);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.fillText(`1e${tick}`, pad.l - 5, py + 3);
        }

        ctx.textAlign = 'center';
        for (let lc = 18; lc <= 25; lc++) {
          ctx.fillStyle = colors.muted;
          ctx.fillText(`${lc}`, toX(lc), H - 10);
        }

        // Plot N* and D* lines
        const drawLine = (isN: boolean, color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const lc = cMin + (i / 40) * (cMax - cMin);
            const opt = optimalAllocation(Math.pow(10, lc));
            const lv = Math.log10(isN ? opt.nStar : opt.dStar);
            const px = toX(lc);
            const py = toY(lv);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        };

        drawLine(true, colors.plot1);
        drawLine(false, colors.plot3);

        // Current vertical line
        const cx = toX(logC);
        ctx.strokeStyle = colors.borderStrong;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(cx, pad.t);
        ctx.lineTo(cx, H - pad.b);
        ctx.stroke();
        ctx.setLineDash([]);

        // Markers for optimal N*, D* and user N, D
        ctx.fillStyle = colors.plot1;
        ctx.beginPath();
        ctx.arc(cx, toY(Math.log10(nStar)), 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.plot3;
        ctx.beginPath();
        ctx.arc(cx, toY(Math.log10(dStar)), 4.5, 0, Math.PI * 2);
        ctx.fill();

        // User ring
        ctx.strokeStyle = colors.plot2;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, Math.max(pad.t, Math.min(H - pad.b, toY(Math.log10(userN)))), 5.5, 0, Math.PI * 2);
        ctx.stroke();

        // Legend
        ctx.textAlign = 'left';
        ctx.font = '11px Inter, sans-serif';
        const dLeg = tr(locale, '— Optimal tokens D*', '— 最优 token 数 D*');
        const nLeg = tr(locale, '— Optimal params N*', '— 最优参数量 N*');
        ctx.fillStyle = colors.plot3;
        ctx.fillText(dLeg, pad.l + 8, 16);
        ctx.fillStyle = colors.plot1;
        const nLegX = pad.l + 8 + (locale === 'zh' ? ctx.measureText(dLeg).width + 14 : 124);
        ctx.fillText(nLeg, nLegX, 16);
      }
    }
  }, [colors, locale, flops, nStar, dStar, lossStar, userN, userLoss, overN, overLoss, logC, showNeighbors]);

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
            {tr(locale, 'Interactive Lab: Chinchilla IsoFLOP Allocation', '交互实验：Chinchilla IsoFLOP 算力分配')}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                Balance parameters <InlineMath tex="N" /> and tokens <InlineMath tex="D = C / (6N)" /> on{' '}
                <InlineMath tex="L(N, D) = 1.69 + 406.4 N^{-0.34} + 410.7 D^{-0.28}" />.
              </>,
              <>
                在 <InlineMath tex="L(N, D) = 1.69 + 406.4 N^{-0.34} + 410.7 D^{-0.28}" /> 上权衡参数量 <InlineMath tex="N" /> 与 token 数 <InlineMath tex="D = C / (6N)" />。
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLogNOffset(0)}
            className="ui-transition px-2.5 py-1 rounded-md border border-[var(--plot-3)] bg-[var(--success-soft)] text-[var(--fg)] text-[13px] font-medium cursor-pointer"
          >
            {tr(locale, 'Snap', '对齐')} <InlineMath tex="N^*" />
          </button>
          <button
            type="button"
            onClick={() => setLogNOffset(Math.log10(0.25))}
            className="ui-transition px-2.5 py-1 rounded-md border border-[var(--plot-4)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] text-[13px] font-medium cursor-pointer"
          >
            {tr(locale, '4x Over-train', '4倍过训练')}
          </button>
          <button
            type="button"
            onClick={() => {
              setLogC(22.0);
              setLogNOffset(0.0);
              setShowNeighbors(true);
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            aria-label={tr(locale, 'Reset lab', '重置实验')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Compute budget', '算力预算')} (<InlineMath tex="\log_{10} C" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{logC.toFixed(2)} FLOPs</span>
          </div>
          <input
            type="range"
            min="18"
            max="25"
            step="0.25"
            value={logC}
            onChange={(e) => setLogC(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Allocation', '分配比例')} (<InlineMath tex="\log_{10}(N / N^*)" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">
              {logNOffset >= 0 ? '+' : ''}
              {logNOffset.toFixed(2)} ({Math.pow(10, logNOffset).toFixed(2)}x)
            </span>
          </div>
          <input
            type="range"
            min="-1.0"
            max="1.0"
            step="0.02"
            value={logNOffset}
            onChange={(e) => setLogNOffset(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <div className="flex items-end">
          <button
            type="button"
            onClick={() => setShowNeighbors((v) => !v)}
            className={`ui-transition w-full px-3 py-1.5 rounded-md border text-[13px] font-medium cursor-pointer ${
              showNeighbors
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]'
                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]'
            }`}
          >
            {tr(locale, 'Adjacent', '相邻')} <InlineMath tex="0.1C" /> / <InlineMath tex="10C" /> {tr(locale, `curves: ${showNeighbors ? 'ON' : 'OFF'}`, `曲线：${showNeighbors ? '开' : '关'}`)}
          </button>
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
                  IsoFLOP U-Curve (<InlineMath tex="L" /> vs. <InlineMath tex="N" />)
                </>,
                <>
                  IsoFLOP U 型曲线（<InlineMath tex="L" /> 对 <InlineMath tex="N" />）
                </>
              )}
            </span>
            <span className="text-[var(--muted)]">
              <InlineMath tex={`C = 10^{${logC.toFixed(2)}}`} />
            </span>
          </div>
          <canvas
            ref={isoRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'Scaling Frontier vs.', '缩放前沿（对')} <InlineMath tex="\log_{10} C" />{tr(locale, '', '）')}
            </span>
            <span className="text-[var(--muted)]">
              <InlineMath tex="N^* \propto C^{0.45},\; D^* \propto C^{0.55}" />
            </span>
          </div>
          <canvas
            ref={frontierRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
        </div>
      </div>

      {/* Footer readout */}
      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[var(--muted)]">
          <span>
            <InlineMath tex="N^*" />: <strong className="text-[var(--plot-3)]">{formatSI(nStar)}</strong>
          </span>
          <span>
            <InlineMath tex="D^*" />: <strong className="text-[var(--plot-3)]">{formatSI(dStar)}</strong>
          </span>
          <span>
            {tr(locale, 'Selected', '所选')} <InlineMath tex="(N, D)" />:{' '}
            <strong className="text-[var(--plot-2)]">
              ({formatSI(userN)}, {formatSI(userD)})
            </strong>
          </span>
          <span>
            <InlineMath tex="D/N" />: <strong className="text-[var(--fg)]">{(userD / userN).toFixed(1)}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono tabular-nums text-[var(--muted)]">
            <InlineMath tex="L" />=<strong className="text-[var(--fg)]">{userLoss.toFixed(4)}</strong> (
            <InlineMath tex="\Delta L" />=
            <strong className={excessLoss > 0.05 ? 'text-[var(--plot-2)]' : 'text-[var(--plot-3)]'}>
              +{excessLoss.toFixed(4)}
            </strong>
            )
          </span>
          <ProvenanceNote kind="parametric" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-3-2"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        tableCaption={tr(
          locale,
          `IsoFLOP allocation sweep at C = 10^${logC.toFixed(2)} FLOPs`,
          `C = 10^${logC.toFixed(2)} FLOPs 下的 IsoFLOP 算力分配扫描`
        )}
        tableColumns={tr(
          locale,
          ['Scale vs N*', 'Params N', 'Tokens D', 'D / N', 'Loss L', 'Delta L'],
          ['相对 N* 倍率', '参数量 N', 'Token 数 D', 'D / N', '损失 L', 'ΔL']
        )}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
