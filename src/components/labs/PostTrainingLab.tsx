import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

function sigmoid(x: number): number {
  if (x >= 0) {
    const z = Math.exp(-x);
    return 1 / (1 + z);
  }
  const z = Math.exp(x);
  return z / (1 + z);
}

function softplus(x: number): number {
  if (x > 30) return x;
  if (x < -30) return Math.exp(x);
  return Math.log1p(Math.exp(x));
}

export const PostTrainingLab: React.FC = () => {
  const { locale } = useLocale();
  const colors = useThemeColors();
  const dpoRef = useRef<HTMLCanvasElement>(null);
  const grpoRef = useRef<HTMLCanvasElement>(null);

  const [beta, setBeta] = useState(0.2);
  const [deltaW, setDeltaW] = useState(1.8);
  const [deltaL, setDeltaL] = useState(-1.2);
  const [rewards, setRewards] = useState<number[]>([1, 0, 0, 1, 0, 0, 1, 0]);

  const gap = deltaW - deltaL;
  const rW = beta * deltaW;
  const rL = beta * deltaL;
  const margin = beta * gap;
  const dpoLoss = softplus(-margin);
  const prefProb = sigmoid(margin);
  const gradWeight = sigmoid(-margin);

  const grpo = useMemo(() => {
    const mean = rewards.reduce((a, b) => a + b, 0) / rewards.length;
    const variance = rewards.reduce((a, b) => a + (b - mean) ** 2, 0) / rewards.length;
    const std = Math.sqrt(variance);
    const zeroVar = std < 1e-12;
    const advs = zeroVar ? rewards.map(() => 0) : rewards.map((r) => (r - mean) / (std + 1e-6));
    return { mean, std, zeroVar, advs };
  }, [rewards]);

  const draw = useCallback(() => {
    // 1. DPO loss & gradient-weight curves vs log-ratio gap
    const dc = dpoRef.current;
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

        const pad = { l: 38, r: 16, t: 22, b: 28 };
        const xMin = -6;
        const xMax = 6;
        const yMax = 3.2;

        const toX = (m: number) => pad.l + ((m - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);
        const toY = (v: number) => pad.t + (1 - v / yMax) * (H - pad.t - pad.b);

        // Grid
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        for (const tick of [0, 1, 2, 3]) {
          const py = toY(tick);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(W - pad.r, py);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.fillText(tick.toFixed(0), pad.l - 6, py + 3);
        }

        // Zero vertical axis
        ctx.strokeStyle = colors.borderStrong;
        ctx.beginPath();
        ctx.moveTo(toX(0), pad.t);
        ctx.lineTo(toX(0), H - pad.b);
        ctx.stroke();

        ctx.textAlign = 'center';
        for (const tx of [-6, -3, 0, 3, 6]) {
          ctx.fillStyle = colors.muted;
          ctx.fillText(`${tx}`, toX(tx), H - 10);
        }

        const plotLoss = (bVal: number, color: string, lw: number, dashed = false) => {
          ctx.save();
          if (dashed) ctx.setLineDash([4, 4]);
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.beginPath();
          for (let i = 0; i <= 100; i++) {
            const g = xMin + (i / 100) * (xMax - xMin);
            const l = Math.min(yMax + 0.1, softplus(-bVal * g));
            const px = toX(g);
            const py = toY(l);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        };

        // Reference betas
        plotLoss(0.1, colors.muted, 1.2, true);
        plotLoss(0.5, colors.muted, 1.2, true);

        // Active beta loss curve
        plotLoss(beta, colors.plot1, 2.5);

        // Gradient weight sigmoid(-beta * gap) scaled onto same axis [0,1] -> bottom band
        ctx.strokeStyle = colors.plot4;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const g = xMin + (i / 100) * (xMax - xMin);
          const gw = sigmoid(-beta * g);
          const px = toX(g);
          const py = toY(gw);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Active point marker
        const cg = Math.max(xMin, Math.min(xMax, gap));
        const px = toX(cg);
        const py = toY(Math.min(yMax, dpoLoss));
        ctx.fillStyle = colors.plot2;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();

        // Legend
        ctx.textAlign = 'left';
        ctx.font = '10.5px Inter, sans-serif';
        const dpoLeg = tr(locale, '— DPO loss', '— DPO 损失');
        const gwLeg = tr(locale, '— Grad weight', '— 梯度权重');
        ctx.fillStyle = colors.plot1;
        ctx.fillText(dpoLeg, pad.l + 6, 15);
        ctx.fillStyle = colors.plot4;
        const gwX = pad.l + 6 + (locale === 'zh' ? ctx.measureText(dpoLeg).width + 12 : 72);
        ctx.fillText(gwLeg, gwX, 15);
      }
    }

    // 2. GRPO group advantage bar chart (G = 8)
    const gc = grpoRef.current;
    if (gc) {
      const dpr = window.devicePixelRatio || 1;
      const rect = gc.getBoundingClientRect();
      gc.width = Math.max(1, Math.floor(rect.width * dpr));
      gc.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = gc.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const W = rect.width;
        const H = rect.height;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        const pad = { l: 38, r: 14, t: 22, b: 28 };
        const aBound = 2.8;
        const toY = (a: number) => pad.t + ((aBound - a) / (2 * aBound)) * (H - pad.t - pad.b);
        const y0 = toY(0);

        // Horizontal ticks
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        for (const tick of [-2, -1, 0, 1, 2]) {
          const py = toY(tick);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(W - pad.r, py);
          ctx.stroke();
          ctx.fillStyle = colors.muted;
          ctx.fillText(tick > 0 ? `+${tick}` : `${tick}`, pad.l - 5, py + 3);
        }

        // Zero baseline stronger
        ctx.strokeStyle = colors.borderStrong;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pad.l, y0);
        ctx.lineTo(W - pad.r, y0);
        ctx.stroke();

        const barSlot = (W - pad.l - pad.r) / 8;
        const barW = Math.max(10, barSlot * 0.62);

        for (let i = 0; i < 8; i++) {
          const a = grpo.advs[i];
          const x = pad.l + i * barSlot + (barSlot - barW) / 2;
          const py = toY(Math.max(-aBound, Math.min(aBound, a)));
          ctx.fillStyle = grpo.zeroVar
            ? colors.muted
            : a >= 0
              ? colors.plot3
              : colors.plot2;
          const top = Math.min(py, y0);
          const height = Math.max(grpo.zeroVar ? 2 : 1, Math.abs(py - y0));
          ctx.fillRect(x, top, barW, height);

          ctx.fillStyle = colors.muted;
          ctx.font = '10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`o${i + 1}`, x + barW / 2, H - 10);

          if (!grpo.zeroVar) {
            ctx.fillStyle = colors.fg;
            ctx.fillText(
              a >= 0 ? `+${a.toFixed(1)}` : a.toFixed(1),
              x + barW / 2,
              a >= 0 ? top - 6 : top + height + 11
            );
          }
        }

        if (grpo.zeroVar) {
          ctx.fillStyle = colors.plot4;
          ctx.font = '12px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            tr(
              locale,
              'Zero variance (all rewards equal) → zero advantage',
              '方差为零（所有奖励相等）→ 优势值为零'
            ),
            pad.l + (W - pad.l - pad.r) / 2,
            pad.t + 26
          );
        }
      }
    }
  }, [colors, locale, beta, gap, dpoLoss, grpo]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const toggleReward = (idx: number) => {
    setRewards((prev) => prev.map((r, i) => (i === idx ? 1 - r : r)));
  };

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (typeof values.beta === 'number') setBeta(Math.max(0.05, Math.min(1.0, values.beta)));
    if (typeof values.deltaW === 'number') setDeltaW(Math.max(-4, Math.min(4, values.deltaW)));
    if (typeof values.deltaL === 'number') setDeltaL(Math.max(-4, Math.min(4, values.deltaL)));
    if (typeof values.rewardsStr === 'string') {
      const parsed = values.rewardsStr.split(',').map((s) => (s.trim() === '1' ? 1 : 0));
      if (parsed.length === 8) setRewards(parsed);
    }
  }, []);

  const configSnapshot = useMemo(
    () => ({
      beta: Number(beta.toFixed(2)),
      deltaW: Number(deltaW.toFixed(2)),
      deltaL: Number(deltaL.toFixed(2)),
      rewardsStr: rewards.join(','),
    }),
    [beta, deltaW, deltaL, rewards]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'dpo_loss', label: tr(locale, 'DPO loss', 'DPO 损失'), value: Number(dpoLoss.toFixed(4)) },
      { key: 'pref_prob', label: 'P(yw > yl)', value: `${(prefProb * 100).toFixed(1)}%` },
      { key: 'grad_weight', label: tr(locale, 'Grad weight', '梯度权重'), value: Number(gradWeight.toFixed(3)) },
      { key: 'grpo_std', label: tr(locale, 'GRPO reward std', 'GRPO 奖励标准差'), value: Number(grpo.std.toFixed(3)) },
    ],
    [locale, dpoLoss, prefProb, gradWeight, grpo.std]
  );

  const tableRows = useMemo(
    () =>
      rewards.map((r, i) => [
        `o${i + 1}`,
        r,
        grpo.mean,
        grpo.std,
        grpo.advs[i],
      ]),
    [grpo, rewards]
  );

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            {tr(
              locale,
              'Interactive Lab: DPO Margin & GRPO Group Normalizer',
              '交互实验：DPO 间隔与 GRPO 组内归一化'
            )}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            {tr(
              locale,
              <>
                Explore <InlineMath tex="\mathcal{L}_{\text{DPO}} = -\log\sigma(\beta(\Delta_w - \Delta_l))" /> and click <InlineMath tex="G=8" /> binary rewards <InlineMath tex="r_i \in \{0,1\}" /> to normalize advantages.
              </>,
              <>
                探索 <InlineMath tex="\mathcal{L}_{\text{DPO}} = -\log\sigma(\beta(\Delta_w - \Delta_l))" />，并点击切换 <InlineMath tex="G=8" /> 个二元奖励 <InlineMath tex="r_i \in \{0,1\}" /> 以查看组内优势归一化。
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setBeta(0.2);
            setDeltaW(1.8);
            setDeltaL(-1.2);
            setRewards([1, 0, 0, 1, 0, 0, 1, 0]);
          }}
          className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
          aria-label={tr(locale, 'Reset lab', '重置实验')}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* DPO sliders */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'KL weight', 'KL 权重')} (<InlineMath tex="\beta" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--fg)]">{beta.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.05"
            max="1.0"
            step="0.05"
            value={beta}
            onChange={(e) => setBeta(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Chosen log-ratio', '偏好对数比')} (<InlineMath tex="\Delta_w" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--plot-3)]">{deltaW.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="-4"
            max="4"
            step="0.1"
            value={deltaW}
            onChange={(e) => setDeltaW(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="space-y-1.5 block">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              {tr(locale, 'Rejected log-ratio', '拒绝对数比')} (<InlineMath tex="\Delta_l" />)
            </span>
            <span className="font-mono tabular-nums text-[var(--plot-2)]">{deltaL.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="-4"
            max="4"
            step="0.1"
            value={deltaL}
            onChange={(e) => setDeltaL(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
      </div>

      {/* Dual canvases */}
      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'DPO Loss vs.', 'DPO 损失（对')} <InlineMath tex="\Delta_w - \Delta_l" />{tr(locale, '', '）')}
            </span>
            <span className="font-mono text-[var(--muted)]">
              <InlineMath tex="P(y_w \succ y_l)" />={(prefProb * 100).toFixed(1)}%
            </span>
          </div>
          <canvas
            ref={dpoRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-mono tabular-nums text-[var(--muted)]">
            <span>
              <InlineMath tex="r_w" />=<strong className="text-[var(--plot-3)]">{rW.toFixed(2)}</strong>
            </span>
            <span>
              <InlineMath tex="r_l" />=<strong className="text-[var(--plot-2)]">{rL.toFixed(2)}</strong>
            </span>
            <span>
              <InlineMath tex="\text{margin}" />=<strong className="text-[var(--fg)]">{margin.toFixed(2)}</strong>
            </span>
            <span>
              <InlineMath tex="\sigma(-\text{margin})" />=<strong className="text-[var(--plot-4)]">{gradWeight.toFixed(2)}</strong>
            </span>
          </div>
        </div>

        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px]">
            <span className="font-medium text-[var(--fg)]">
              {tr(locale, 'GRPO Advantages', 'GRPO 优势值')} (<InlineMath tex="G=8" />)
            </span>
            <span className="font-mono text-[var(--muted)]">
              <InlineMath tex="\mu" />={grpo.mean.toFixed(2)}, <InlineMath tex="\sigma" />={grpo.std.toFixed(2)}
            </span>
          </div>
          <canvas
            ref={grpoRef}
            className="w-full h-56 rounded-lg border border-[var(--border)] block"
          />
          {/* Clickable rewards */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {rewards.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleReward(i)}
                  className={`ui-transition w-8 h-8 rounded border text-[13px] font-mono font-semibold cursor-pointer ${
                    r === 1
                      ? 'border-[var(--plot-3)] bg-[var(--success-soft)] text-[var(--plot-3)]'
                      : 'border-[var(--plot-2)] bg-[var(--danger-soft)] text-[var(--plot-2)]'
                  }`}
                  title={tr(
                    locale,
                    `Toggle reward for completion o${i + 1}`,
                    `切换回复 o${i + 1} 的奖励`
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setRewards([0, 0, 0, 0, 0, 0, 0, 0])}
                className="ui-transition px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--bg)] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                {tr(locale, 'All 0', '全 0')}
              </button>
              <button
                type="button"
                onClick={() => setRewards([1, 1, 1, 1, 1, 1, 1, 1])}
                className="ui-transition px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--bg)] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                {tr(locale, 'All 1', '全 1')}
              </button>
              <button
                type="button"
                onClick={() => setRewards([1, 0, 0, 0, 0, 0, 0, 0])}
                className="ui-transition px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--bg)] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                1/8
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <span className="font-mono tabular-nums text-[var(--muted)]">
          <InlineMath tex="\mathcal{L}_{\text{DPO}}" />=<strong className="text-[var(--plot-1)]">{dpoLoss.toFixed(4)}</strong>
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)]">
            {grpo.zeroVar ? (
              <strong className="text-[var(--plot-4)]">
                {tr(
                  locale,
                  <>
                    Prompt gives zero GRPO gradient (<InlineMath tex="\sigma = 0" />): sample harder/easier prompts.
                  </>,
                  <>
                    该提示词产生零 GRPO 梯度（<InlineMath tex="\sigma = 0" />）：请调整题目难度或重新采样。
                  </>
                )}
              </strong>
            ) : (
              tr(
                locale,
                <>
                  Passing rollouts get{' '}
                  <strong className="font-mono text-[var(--plot-3)]">
                    +{(Math.max(...grpo.advs)).toFixed(2)}
                  </strong>{' '}
                  and failures get{' '}
                  <strong className="font-mono text-[var(--plot-2)]">
                    {(Math.min(...grpo.advs)).toFixed(2)}
                  </strong>
                  .
                </>,
                <>
                  通过样本获得{' '}
                  <strong className="font-mono text-[var(--plot-3)]">
                    +{(Math.max(...grpo.advs)).toFixed(2)}
                  </strong>
                  ，失败样本获得{' '}
                  <strong className="font-mono text-[var(--plot-2)]">
                    {(Math.min(...grpo.advs)).toFixed(2)}
                  </strong>
                  。
                </>
              )
            )}
          </span>
          <ProvenanceNote kind="computed" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-3-3"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        tableCaption={tr(
          locale,
          `GRPO group advantage normalization (G=8, rewards=${rewards.join(',')})`,
          `GRPO 组内优势归一化（G=8，奖励=${rewards.join(',')}）`
        )}
        tableColumns={tr(
          locale,
          ['Rollout', 'Reward r_i', 'Group mean', 'Group std', 'Advantage A_i'],
          ['采样', '奖励 r_i', '组均值', '组标准差', '优势值 A_i']
        )}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
