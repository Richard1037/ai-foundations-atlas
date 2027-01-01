import React from 'react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';

interface Stage4FigureProps {
  figureId: string;
}

export const Stage4Figure: React.FC<Stage4FigureProps> = ({ figureId }) => {
  const { locale } = useLocale();

  switch (figureId) {
    case 'bellman-backup-tree':
      return (
        <svg
          viewBox="0 0 360 196"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Bellman optimality backup tree from state s through max actions to expected next states',
            '贝尔曼最优回溯树：从状态 s 经 max 动作到期望下一状态'
          )}
        >
          {/* Root state s */}
          <circle cx="180" cy="30" r="14" fill="var(--surface)" stroke="var(--plot-1)" strokeWidth="2" />
          <text x="180" y="34" textAnchor="middle" fill="var(--fg)" fontSize="12" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">s</tspan>
          </text>

          {/* Max arc indicator */}
          <path d="M 140,62 Q 180,50 220,62" fill="none" stroke="var(--plot-3)" strokeWidth="1.5" />
          <text x="234" y="59" fill="var(--plot-3)" fontSize="10" fontFamily="Inter, sans-serif">
            max<tspan baselineShift="sub" fontSize="8">a</tspan>
          </text>

          {/* Lines from s to action nodes */}
          <line x1="170" y1="41" x2="102" y2="86" stroke="var(--border-strong)" strokeWidth="1.6" />
          <line x1="190" y1="41" x2="258" y2="86" stroke="var(--plot-1)" strokeWidth="2" />

          {/* Action nodes (filled dots) */}
          <circle cx="102" cy="88" r="7" fill="var(--muted)" />
          <text x="80" y="92" textAnchor="end" fill="var(--muted)" fontSize="11" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">a</tspan>
            <tspan baselineShift="sub" fontSize="8">1</tspan>
          </text>
          <circle cx="258" cy="88" r="7" fill="var(--plot-1)" />
          <text x="278" y="92" fill="var(--plot-1)" fontSize="11" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">a</tspan>
            <tspan baselineShift="sub" fontSize="8">2</tspan>
          </text>

          {/* Branches to next states s' */}
          <line x1="98" y1="94" x2="62" y2="142" stroke="var(--border-strong)" strokeWidth="1.4" />
          <line x1="106" y1="94" x2="138" y2="142" stroke="var(--border-strong)" strokeWidth="1.4" />
          <line x1="252" y1="94" x2="218" y2="142" stroke="var(--plot-1)" strokeWidth="1.6" />
          <line x1="264" y1="94" x2="300" y2="142" stroke="var(--plot-1)" strokeWidth="1.6" />

          {/* Transition labels */}
          <text x="64" y="122" fill="var(--muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">r,p</text>
          <text x="128" y="122" fill="var(--muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">r,p</text>
          <text x="208" y="122" fill="var(--plot-3)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">1−ε</text>
          <text x="288" y="122" fill="var(--plot-4)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">ε</text>

          {/* Next state nodes */}
          {[
            { x: 62, lbl: '1', stroke: 'var(--border-strong)' },
            { x: 138, lbl: '2', stroke: 'var(--border-strong)' },
            { x: 218, lbl: '3', stroke: 'var(--plot-3)' },
            { x: 300, lbl: '4', stroke: 'var(--plot-4)' },
          ].map((n) => (
            <g key={n.lbl}>
              <circle cx={n.x} cy="150" r="13" fill="var(--surface)" stroke={n.stroke} strokeWidth="1.8" />
              <text x={n.x} y="154" textAnchor="middle" fill="var(--fg)" fontSize="11" fontFamily="Georgia, serif">
                <tspan fontStyle="italic">s</tspan>′<tspan baselineShift="sub" fontSize="8">{n.lbl}</tspan>
              </text>
            </g>
          ))}

          {/* Caption */}
          <text x="180" y="184" textAnchor="middle" fill="var(--muted)" fontSize="11" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">V</tspan>
            <tspan baselineShift="super" fontSize="8">*</tspan>(<tspan fontStyle="italic">s</tspan>) = max<tspan baselineShift="sub" fontSize="8">a</tspan> Σ <tspan fontStyle="italic">P</tspan>(<tspan fontStyle="italic">s</tspan>′|<tspan fontStyle="italic">s,a</tspan>) [<tspan fontStyle="italic">r</tspan> + <tspan fontStyle="italic">γV</tspan><tspan baselineShift="super" fontSize="8">*</tspan>(<tspan fontStyle="italic">s</tspan>′)]
          </text>
        </svg>
      );

    case 'ppo-clip-surrogate':
      return (
        <svg
          viewBox="0 0 360 196"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'PPO clipped surrogate objective curves for positive and negative advantages',
            '正负优势下的 PPO 裁剪代理目标函数曲线'
          )}
        >
          {/* Left panel: A > 0 */}
          <rect x="24" y="30" width="142" height="122" rx="5" fill="var(--surface)" stroke="var(--border-strong)" />
          <rect x="74" y="30" width="42" height="122" fill="var(--plot-1)" opacity="0.1" />
          <line x1="24" y1="106" x2="166" y2="106" stroke="var(--border)" strokeWidth="1" />
          <line x1="95" y1="30" x2="95" y2="152" stroke="var(--border-strong)" strokeDasharray="3 3" strokeWidth="1" />
          <line x1="116" y1="30" x2="116" y2="152" stroke="var(--plot-2)" strokeDasharray="3 2" strokeWidth="1.2" />
          {/* Unclipped line */}
          <line x1="36" y1="138" x2="154" y2="42" stroke="var(--muted)" strokeDasharray="4 3" strokeWidth="1.4" />
          {/* Clipped curve */}
          <polyline points="36,138 116,73 158,73" fill="none" stroke="var(--plot-1)" strokeWidth="2.5" />
          <circle cx="116" cy="73" r="3.5" fill="var(--plot-2)" />
          <text x="95" y="20" textAnchor="middle" fill="var(--fg)" fontSize="11.5" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">A</tspan>
            {tr(locale, ' > 0 (good action)', ' > 0（好动作）')}
          </text>
          <text x="116" y="168" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">1+ε</text>
          <text x="95" y="168" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">1</text>
          <text x="137" y="64" textAnchor="middle" fill="var(--plot-2)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'flat cap', '裁剪平台')}
          </text>

          {/* Right panel: A < 0 */}
          <rect x="194" y="30" width="142" height="122" rx="5" fill="var(--surface)" stroke="var(--border-strong)" />
          <rect x="244" y="30" width="42" height="122" fill="var(--plot-1)" opacity="0.1" />
          <line x1="194" y1="76" x2="336" y2="76" stroke="var(--border)" strokeWidth="1" />
          <line x1="265" y1="30" x2="265" y2="152" stroke="var(--border-strong)" strokeDasharray="3 3" strokeWidth="1" />
          <line x1="244" y1="30" x2="244" y2="152" stroke="var(--plot-2)" strokeDasharray="3 2" strokeWidth="1.2" />
          {/* Unclipped line */}
          <line x1="206" y1="42" x2="324" y2="138" stroke="var(--muted)" strokeDasharray="4 3" strokeWidth="1.4" />
          {/* Clipped curve */}
          <polyline points="202,73 244,73 324,138" fill="none" stroke="var(--plot-1)" strokeWidth="2.5" />
          <circle cx="244" cy="73" r="3.5" fill="var(--plot-2)" />
          <text x="265" y="20" textAnchor="middle" fill="var(--fg)" fontSize="11.5" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">A</tspan>
            {tr(locale, ' < 0 (bad action)', ' < 0（坏动作）')}
          </text>
          <text x="244" y="168" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">1−ε</text>
          <text x="265" y="168" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">1</text>
          <text x="223" y="64" textAnchor="middle" fill="var(--plot-2)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'flat cap', '裁剪平台')}
          </text>

          <text x="180" y="186" textAnchor="middle" fill="var(--muted)" fontSize="10.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Importance ratio ', '重要性比率 ')}
            <tspan fontFamily="Georgia, serif" fontStyle="italic">r</tspan><tspan baselineShift="sub" fontSize="8">t</tspan> = <tspan fontFamily="Georgia, serif">π</tspan><tspan baselineShift="sub" fontSize="8">new</tspan> / <tspan fontFamily="Georgia, serif">π</tspan><tspan baselineShift="sub" fontSize="8">old</tspan>
          </text>
        </svg>
      );

    case 'gpu-roofline-hbm-sram':
      return (
        <svg
          viewBox="0 0 360 196"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'GPU Roofline ceiling separating memory-bandwidth bound operations from compute bound matmuls',
            'GPU 屋顶线模型：区分显存带宽受限操作与算力受限矩阵乘法'
          )}
        >
          {/* Axes */}
          <line x1="48" y1="150" x2="334" y2="150" stroke="var(--border-strong)" strokeWidth="1.4" />
          <line x1="48" y1="150" x2="48" y2="26" stroke="var(--border-strong)" strokeWidth="1.4" />

          {/* Shaded regions */}
          <polygon points="48,150 182,150 182,46 48,136" fill="var(--plot-2)" opacity="0.08" />
          <rect x="182" y="46" width="150" height="104" fill="var(--plot-3)" opacity="0.08" />

          {/* Ridge point */}
          <line x1="182" y1="30" x2="182" y2="150" stroke="var(--muted)" strokeDasharray="4 3" strokeWidth="1.2" />
          <text x="182" y="22" textAnchor="middle" fill="var(--fg)" fontSize="10.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Ridge ', '拐点 ')}
            <tspan fontFamily="Georgia, serif" fontStyle="italic">I</tspan><tspan baselineShift="super" fontSize="8">*</tspan> = <tspan fontFamily="Georgia, serif" fontStyle="italic">P</tspan><tspan baselineShift="sub" fontSize="7.5">peak</tspan> / BW
          </text>

          {/* Roofline curve */}
          <polyline points="48,136 182,46 332,46" fill="none" stroke="var(--fg)" strokeWidth="2.5" strokeLinejoin="round" />

          {/* Labels for regions */}
          <text x="108" y="140" textAnchor="middle" fill="var(--plot-2)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Memory-bound (HBM)', '带宽受限（HBM）')}
          </text>
          <text x="258" y="140" textAnchor="middle" fill="var(--plot-3)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Compute-bound', '算力受限')}
          </text>

          {/* Kernel markers */}
          <circle cx="80" cy="115" r="4.5" fill="var(--plot-2)" />
          <text x="80" y="102" textAnchor="middle" fill="var(--plot-2)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Decode', '解码')}
          </text>

          <circle cx="132" cy="80" r="4.5" fill="var(--plot-4)" />
          <text x="122" y="67" textAnchor="middle" fill="var(--plot-4)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Naive Attn', '朴素注意力')}
          </text>

          <circle cx="238" cy="46" r="5" fill="var(--plot-1)" />
          <text x="238" y="64" textAnchor="middle" fill="var(--plot-1)" fontSize="9.5" fontFamily="Inter, sans-serif">FlashAttn</text>

          <circle cx="302" cy="46" r="4.5" fill="var(--plot-3)" />
          <text x="302" y="64" textAnchor="middle" fill="var(--plot-3)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Prefill', '预填充')}
          </text>

          {/* Arrow from Naive Attn to FlashAttn */}
          <line x1="140" y1="76" x2="229" y2="49" stroke="var(--plot-1)" strokeDasharray="3 2" strokeWidth="1.4" />

          {/* Axes labels */}
          <text x="192" y="172" textAnchor="middle" fill="var(--muted)" fontSize="10.5" fontFamily="Inter, sans-serif">
            {tr(
              locale,
              'Arithmetic Intensity (FLOPs / Byte, log scale)',
              '算术强度（FLOPs / Byte，对数刻度）'
            )}
          </text>
          <text x="16" y="88" textAnchor="middle" fill="var(--muted)" fontSize="10.5" fontFamily="Inter, sans-serif" transform="rotate(-90 16 88)">
            {tr(locale, 'TFLOP/s (log)', 'TFLOP/s（对数）')}
          </text>
        </svg>
      );

    case 'ablation-seed-ci':
      return (
        <svg
          viewBox="0 0 360 196"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Multi-seed paired confidence intervals versus misleading single-seed cherry-picking',
            '多种子配对置信区间与误导性单种子挑拣对比'
          )}
        >
          {/* Zero difference vertical line */}
          <line x1="138" y1="24" x2="138" y2="154" stroke="var(--border-strong)" strokeDasharray="4 3" strokeWidth="1.4" />
          <text x="138" y="169" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">Δ = 0</text>

          {/* Row 1: Single best seed (cherry-pick) */}
          <text x="18" y="49" fill="var(--plot-2)" fontSize="10.5" fontFamily="Inter, sans-serif" fontWeight="600">
            {tr(locale, 'Cherry-pick', '单点挑拣')}
          </text>
          <text x="18" y="61" fill="var(--muted)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, '(best of 8)', '（8 次最佳）')}
          </text>
          <circle cx="294" cy="52" r="5" fill="var(--plot-2)" />
          <line x1="138" y1="52" x2="288" y2="52" stroke="var(--plot-2)" strokeDasharray="2 2" strokeWidth="1.4" />
          <text x="294" y="39" textAnchor="middle" fill="var(--plot-2)" fontSize="10" fontFamily="JetBrains Mono, monospace">+1.60</text>

          {/* Row 2: Null ablation (honest 95% CI spans 0) */}
          <text x="18" y="96" fill="var(--plot-4)" fontSize="10.5" fontFamily="Inter, sans-serif" fontWeight="600">
            {tr(locale, 'Null candidate', '无效候选')}
          </text>
          <text x="18" y="108" fill="var(--muted)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, '(8 seeds, 95% CI)', '8 种子 95% CI')}
          </text>
          <line x1="98" y1="100" x2="180" y2="100" stroke="var(--plot-4)" strokeWidth="2.8" />
          <line x1="98" y1="92" x2="98" y2="108" stroke="var(--plot-4)" strokeWidth="2" />
          <line x1="180" y1="92" x2="180" y2="108" stroke="var(--plot-4)" strokeWidth="2" />
          <circle cx="138" cy="100" r="4.5" fill="var(--plot-4)" />
          <text x="206" y="104" fill="var(--muted)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'spans 0 (noise)', '跨越 0（噪声）')}
          </text>

          {/* Row 3: Real ablation (honest 95% CI > 0) */}
          <text x="18" y="140" fill="var(--plot-3)" fontSize="10.5" fontFamily="Inter, sans-serif" fontWeight="600">
            {tr(locale, 'Real gain', '真实增益')}
          </text>
          <text x="18" y="152" fill="var(--muted)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, '(8 seeds, 95% CI)', '8 种子 95% CI')}
          </text>
          <line x1="182" y1="142" x2="262" y2="142" stroke="var(--plot-3)" strokeWidth="2.8" />
          <line x1="182" y1="134" x2="182" y2="150" stroke="var(--plot-3)" strokeWidth="2" />
          <line x1="262" y1="134" x2="262" y2="150" stroke="var(--plot-3)" strokeWidth="2" />
          <circle cx="222" cy="142" r="4.5" fill="var(--plot-3)" />
          <text x="272" y="146" fill="var(--plot-3)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, '> 0 (robust)', '> 0（稳健）')}
          </text>

          {/* Axis label */}
          <text x="200" y="186" textAnchor="middle" fill="var(--muted)" fontSize="10.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Paired improvement (', '配对提升 (')}
            <tspan fontFamily="Georgia, serif" fontStyle="italic">y</tspan><tspan baselineShift="sub" fontSize="8">cand</tspan> − <tspan fontFamily="Georgia, serif" fontStyle="italic">y</tspan><tspan baselineShift="sub" fontSize="8">base</tspan>)
          </text>
        </svg>
      );

    default:
      return null;
  }
};
