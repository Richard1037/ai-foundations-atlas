import React from 'react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';

interface Stage3FigureProps {
  figureId: string;
}

export const Stage3Figure: React.FC<Stage3FigureProps> = ({ figureId }) => {
  const { locale } = useLocale();

  switch (figureId) {
    case 'rope-relative-rotation':
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'RoPE 2D rotation vectors showing shift-invariant relative angle between query and key',
            'RoPE 二维旋转向量示意：查询与键之间保持平移不变的相对夹角'
          )}
        >
          {/* Left circle: (m, n) = (2, 1) */}
          <rect x="16" y="28" width="154" height="132" rx="6" fill="var(--surface)" stroke="var(--border)" />
          <circle cx="93" cy="96" r="46" fill="none" stroke="var(--border-strong)" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="40" y1="96" x2="146" y2="96" stroke="var(--border)" strokeWidth="1" />
          <line x1="93" y1="43" x2="93" y2="149" stroke="var(--border)" strokeWidth="1" />
          {/* Angle wedge between n=1 (28 deg) and m=2 (68 deg) */}
          <path d="M 93,96 L 114,84 A 24,24 0 0,0 102,74 Z" fill="var(--accent-soft)" stroke="var(--plot-4)" strokeWidth="1.1" />
          {/* k_n */}
          <line x1="93" y1="96" x2="133" y2="74" stroke="var(--plot-3)" strokeWidth="2.3" />
          <circle cx="133" cy="74" r="3.5" fill="var(--plot-3)" />
          {/* q_m */}
          <line x1="93" y1="96" x2="110" y2="53" stroke="var(--plot-1)" strokeWidth="2.3" />
          <circle cx="110" cy="53" r="3.5" fill="var(--plot-1)" />
          <text x="26" y="21" fill="var(--fg)" fontSize="11.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Positions ', '位置 ')}
            (<tspan fontStyle="italic">m</tspan>, <tspan fontStyle="italic">n</tspan>) = (2, 1)
          </text>
          <text x="115" y="48" fill="var(--plot-1)" fontSize="11" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">q</tspan>
            <tspan baselineShift="sub" fontSize="8.5" fontStyle="italic">m</tspan>
          </text>
          <text x="137" y="75" fill="var(--plot-3)" fontSize="11" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">k</tspan>
            <tspan baselineShift="sub" fontSize="8.5" fontStyle="italic">n</tspan>
          </text>
          <text x="108" y="84" fill="var(--plot-4)" fontSize="10.5" fontFamily="Georgia, serif">
            Δ<tspan fontStyle="italic">θ</tspan>
          </text>
          <text x="58" y="152" fill="var(--muted)" fontSize="10.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'offset ', '偏移 ')}
            <tspan fontStyle="italic">m</tspan> − <tspan fontStyle="italic">n</tspan> = 1
          </text>

          {/* Right circle: shifted (m+s, n+s) = (5, 4) */}
          <rect x="190" y="28" width="154" height="132" rx="6" fill="var(--surface)" stroke="var(--border)" />
          <circle cx="267" cy="96" r="46" fill="none" stroke="var(--border-strong)" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="214" y1="96" x2="320" y2="96" stroke="var(--border)" strokeWidth="1" />
          <line x1="267" y1="43" x2="267" y2="149" stroke="var(--border)" strokeWidth="1" />
          {/* Shifted angle wedge (+95 deg rotation): k at 123 deg, q at 163 deg */}
          <path d="M 267,96 L 254,76 A 24,24 0 0,0 244,89 Z" fill="var(--accent-soft)" stroke="var(--plot-4)" strokeWidth="1.1" />
          {/* k_{n+s} */}
          <line x1="267" y1="96" x2="242" y2="57" stroke="var(--plot-3)" strokeWidth="2.3" />
          <circle cx="242" cy="57" r="3.5" fill="var(--plot-3)" />
          {/* q_{m+s} */}
          <line x1="267" y1="96" x2="223" y2="83" stroke="var(--plot-1)" strokeWidth="2.3" />
          <circle cx="223" cy="83" r="3.5" fill="var(--plot-1)" />
          <text x="198" y="21" fill="var(--fg)" fontSize="11.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Shifted ', '平移后 ')}
            (<tspan fontStyle="italic">m</tspan>+<tspan fontStyle="italic">s</tspan>, <tspan fontStyle="italic">n</tspan>+<tspan fontStyle="italic">s</tspan>) = (5, 4)
          </text>
          <text x="200" y="81" fill="var(--plot-1)" fontSize="10.5" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">q</tspan>
            <tspan baselineShift="sub" fontSize="8" fontStyle="italic">m+s</tspan>
          </text>
          <text x="234" y="51" fill="var(--plot-3)" fontSize="10.5" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">k</tspan>
            <tspan baselineShift="sub" fontSize="8" fontStyle="italic">n+s</tspan>
          </text>
          <text x="232" y="76" fill="var(--plot-4)" fontSize="10.5" fontFamily="Georgia, serif">
            Δ<tspan fontStyle="italic">θ</tspan>
          </text>
          <text x="230" y="152" fill="var(--muted)" fontSize="10.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'same ', '相同 ')}
            Δ<tspan fontStyle="italic">θ</tspan> = (<tspan fontStyle="italic">m</tspan>−<tspan fontStyle="italic">n</tspan>)<tspan fontStyle="italic">θ</tspan>
          </text>

          {/* Bottom formula */}
          <text x={tr(locale, 64, 58)} y="179" fill="var(--fg)" fontSize="11" fontFamily="Georgia, serif">
            (<tspan fontStyle="italic">R</tspan>
            <tspan baselineShift="sub" fontSize="8.5" fontStyle="italic">m</tspan>
            <tspan fontStyle="italic">q</tspan>)
            <tspan baselineShift="super" fontSize="8.5">T</tspan>
            (<tspan fontStyle="italic">R</tspan>
            <tspan baselineShift="sub" fontSize="8.5" fontStyle="italic">n</tspan>
            <tspan fontStyle="italic">k</tspan>) = <tspan fontStyle="italic">q</tspan>
            <tspan baselineShift="super" fontSize="8.5">T</tspan>
            <tspan fontStyle="italic">R</tspan>
            <tspan baselineShift="sub" fontSize="8.5" fontStyle="italic">n−m</tspan>
            <tspan fontStyle="italic">k</tspan>
            {tr(locale, '  (shift invariant)', '（平移不变）')}
          </text>
        </svg>
      );

    case 'chinchilla-isoflop':
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Chinchilla IsoFLOP U-curves across three compute budgets with compute-optimal frontier',
            '三种算力预算下的 Chinchilla 等 FLOP U 型曲线与算力最优前沿'
          )}
        >
          {/* Axes */}
          <line x1="46" y1="148" x2="338" y2="148" stroke="var(--border-strong)" strokeWidth="1.2" />
          <line x1="46" y1="148" x2="46" y2="20" stroke="var(--border-strong)" strokeWidth="1.2" />
          {/* IsoFLOP U-curves */}
          <path d="M 60,34 Q 112,92 178,44" fill="none" stroke="var(--plot-1)" strokeWidth="2" />
          <path d="M 116,58 Q 180,126 258,66" fill="none" stroke="var(--plot-4)" strokeWidth="2" />
          <path d="M 176,82 Q 254,152 332,90" fill="none" stroke="var(--plot-3)" strokeWidth="2.2" />
          {/* Frontier dashed line connecting minima */}
          <line x1="115" y1="69" x2="255" y2="120" stroke="var(--fg)" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* Optimal dots */}
          <circle cx="115" cy="69" r="3.8" fill="var(--plot-1)" />
          <circle cx="183" cy="94" r="3.8" fill="var(--plot-4)" />
          <circle cx="255" cy="120" r="4" fill="var(--plot-3)" />
          {/* Over-trained arrow on C3 */}
          <path d="M 218,112 L 246,119" stroke="var(--plot-2)" strokeWidth="1.5" strokeDasharray="2 2" />
          <circle cx="218" cy="112" r="3.2" fill="var(--plot-2)" />
          <text x="164" y="138" fill="var(--plot-2)" fontSize="9.8" fontFamily="Inter, sans-serif">
            {tr(locale, 'Over-trained (smaller ', '过训练（更小 ')}
            <tspan fontStyle="italic">N</tspan>
            {tr(locale, ')', '）')}
          </text>
          {/* Labels */}
          <text x="64" y="30" fill="var(--plot-1)" fontSize="10.5" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">C</tspan><tspan baselineShift="sub" fontSize="8">1</tspan>
          </text>
          <text x="122" y="54" fill="var(--plot-4)" fontSize="10.5" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">C</tspan><tspan baselineShift="sub" fontSize="8">2</tspan>
          </text>
          <text x="292" y="84" fill="var(--plot-3)" fontSize="10.5" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">C</tspan><tspan baselineShift="sub" fontSize="8">3</tspan>
          </text>
          <text x="218" y="42" fill="var(--fg)" fontSize="10.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Compute-optimal locus', '算力最优轨迹')}
          </text>
          <text x="218" y="56" fill="var(--muted)" fontSize="10" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">D</tspan><tspan baselineShift="super" fontSize="7.5">*</tspan> ≈ 20<tspan fontStyle="italic">N</tspan><tspan baselineShift="super" fontSize="7.5">*</tspan>, <tspan fontStyle="italic">C</tspan> = 6<tspan fontStyle="italic">ND</tspan>
          </text>
          <text x={tr(locale, 132, 128)} y="172" fill="var(--fg)" fontSize="11.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Model parameters ', '模型参数量 ')}
            <tspan fontStyle="italic">N</tspan>
            {tr(locale, ' (log scale)', '（对数刻度）')}
          </text>
          <text x="12" y="88" fill="var(--muted)" fontSize="11" fontFamily="Inter, sans-serif" transform="rotate(-90 12 88)">
            {tr(locale, 'Loss ', '损失 ')}
            <tspan fontStyle="italic">L</tspan>
          </text>
        </svg>
      );

    case 'dpo-grpo-pipeline':
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Comparison between offline DPO pairwise preference pipeline and online GRPO group-relative advantage pipeline',
            '离线 DPO 成对偏好流水线与在线 GRPO 组相对优势流水线对比'
          )}
        >
          {/* Top Lane: DPO */}
          <text x="16" y="24" fill="var(--plot-1)" fontSize="11.5" fontFamily="Inter, sans-serif" fontWeight="600">
            {tr(locale, 'DPO (offline preference pairs)', 'DPO（离线偏好对）')}
          </text>
          <rect x="16" y="34" width="60" height="42" rx="5" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="26" y="52" fill="var(--fg)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Prompt ', '提示 ')}
            <tspan fontStyle="italic">x</tspan>
          </text>
          <text x="26" y="66" fill="var(--muted)" fontSize="9.5" fontFamily="Georgia, serif">(<tspan fontStyle="italic">y</tspan><tspan baselineShift="sub" fontSize="7">w</tspan>, <tspan fontStyle="italic">y</tspan><tspan baselineShift="sub" fontSize="7">l</tspan>)</text>

          <line x1="76" y1="55" x2="98" y2="55" stroke="var(--border-strong)" strokeWidth="1.5" />
          <polygon points="98,55 92,51 92,59" fill="var(--border-strong)" />

          <rect x="98" y="34" width="96" height="42" rx="5" fill="var(--surface)" stroke="var(--plot-1)" strokeWidth="1.2" />
          <text x="108" y="52" fill="var(--fg)" fontSize="10" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">π</tspan><tspan baselineShift="sub" fontSize="7">θ</tspan>
            {tr(locale, ' vs. frozen ', ' vs. 冻结 ')}
            <tspan fontStyle="italic">π</tspan><tspan baselineShift="sub" fontSize="7">ref</tspan>
          </text>
          <text x="108" y="67" fill="var(--muted)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'log-ratio ', '对数比 ')}
            Δ<tspan fontStyle="italic">w</tspan>, Δ<tspan fontStyle="italic">l</tspan>
          </text>

          <line x1="194" y1="55" x2="216" y2="55" stroke="var(--border-strong)" strokeWidth="1.5" />
          <polygon points="216,55 210,51 210,59" fill="var(--border-strong)" />

          <rect x="216" y="34" width="128" height="42" rx="5" fill="var(--accent-soft)" stroke="var(--plot-1)" strokeWidth="1.2" />
          <text x="226" y="52" fill="var(--fg)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Binary sigmoid loss', '二元 sigmoid 损失')}
          </text>
          <text x="226" y="67" fill="var(--plot-1)" fontSize="9.8" fontFamily="Georgia, serif">
            −log <tspan fontStyle="italic">σ</tspan>(<tspan fontStyle="italic">β</tspan>(Δ<tspan fontStyle="italic">w</tspan> − Δ<tspan fontStyle="italic">l</tspan>))
          </text>

          {/* Divider */}
          <line x1="16" y1="96" x2="344" y2="96" stroke="var(--border)" strokeDasharray="3 3" />

          {/* Bottom Lane: GRPO */}
          <text x="16" y="118" fill="var(--plot-3)" fontSize="11.5" fontFamily="Inter, sans-serif" fontWeight="600">
            {tr(
              locale,
              'GRPO (online verifiable rollouts, no critic)',
              'GRPO（在线可验证采样，无 Critic）'
            )}
          </text>
          <rect x="16" y="128" width="68" height="44" rx="5" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="24" y="146" fill="var(--fg)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Sample ', '采样 ')}
            <tspan fontStyle="italic">G</tspan>
          </text>
          <text x="24" y="161" fill="var(--muted)" fontSize="9.5" fontFamily="Georgia, serif">
            {'{'}<tspan fontStyle="italic">o</tspan><tspan baselineShift="sub" fontSize="7">1</tspan>..<tspan fontStyle="italic">o</tspan><tspan baselineShift="sub" fontSize="7">G</tspan>{'}'}
          </text>

          <line x1="84" y1="150" x2="104" y2="150" stroke="var(--border-strong)" strokeWidth="1.5" />
          <polygon points="104,150 98,146 98,154" fill="var(--border-strong)" />

          <rect x="104" y="128" width="84" height="44" rx="5" fill="var(--surface)" stroke="var(--plot-4)" strokeWidth="1.2" />
          <text x="114" y="146" fill="var(--fg)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Verifier rule', '验证规则')}
          </text>
          <text x="114" y="161" fill="var(--plot-4)" fontSize="9.8" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">r</tspan><tspan baselineShift="sub" fontSize="7">i</tspan> ∈ {'{'}0, 1{'}'}
          </text>

          <line x1="188" y1="150" x2="208" y2="150" stroke="var(--border-strong)" strokeWidth="1.5" />
          <polygon points="208,150 202,146 202,154" fill="var(--border-strong)" />

          <rect x="208" y="128" width="136" height="44" rx="5" fill="var(--surface)" stroke="var(--plot-3)" strokeWidth="1.2" />
          <text x="218" y="146" fill="var(--fg)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Group advantage', '组内相对优势')}
          </text>
          <text x="218" y="161" fill="var(--plot-3)" fontSize="9.8" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">A</tspan><tspan baselineShift="sub" fontSize="7">i</tspan> = (<tspan fontStyle="italic">r</tspan><tspan baselineShift="sub" fontSize="7">i</tspan> − <tspan fontStyle="italic">μ</tspan>) / (<tspan fontStyle="italic">σ</tspan> + <tspan fontStyle="italic">ε</tspan>)
          </text>
        </svg>
      );

    case 'flow-matching-ode-vs-sde':
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Straight optimal transport Flow Matching ODE paths versus jittery stochastic DDPM SDE paths',
            '直线最优传输 Flow Matching ODE 路径与随机抖动的 DDPM SDE 路径对比'
          )}
        >
          {/* Left Panel: Flow Matching ODE */}
          <rect x="16" y="28" width="156" height="132" rx="6" fill="var(--surface)" stroke="var(--border)" />
          <text x="24" y="20" fill="var(--plot-1)" fontSize="11.5" fontFamily="Inter, sans-serif" fontWeight="600">
            {tr(locale, 'Flow Matching (ODE)', 'Flow Matching（ODE）')}
          </text>
          {/* Noise cloud */}
          <circle cx="44" cy="64" r="3" fill="var(--muted)" />
          <circle cx="38" cy="88" r="3" fill="var(--muted)" />
          <circle cx="48" cy="108" r="3" fill="var(--muted)" />
          <circle cx="40" cy="130" r="3" fill="var(--muted)" />
          {/* Target modes */}
          <circle cx="144" cy="58" r="10" fill="var(--accent-soft)" stroke="var(--plot-3)" strokeWidth="1.2" />
          <circle cx="144" cy="126" r="10" fill="var(--accent-soft)" stroke="var(--plot-3)" strokeWidth="1.2" />
          {/* Straight transport paths */}
          <line x1="44" y1="64" x2="140" y2="56" stroke="var(--plot-1)" strokeWidth="2" />
          <line x1="38" y1="88" x2="140" y2="62" stroke="var(--plot-1)" strokeWidth="1.7" />
          <line x1="48" y1="108" x2="140" y2="123" stroke="var(--plot-1)" strokeWidth="1.7" />
          <line x1="40" y1="130" x2="140" y2="129" stroke="var(--plot-1)" strokeWidth="2" />
          <text x="28" y="150" fill="var(--muted)" fontSize="10" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">t</tspan>
            {tr(locale, ' = 0 (noise)', ' = 0（噪声）')}
          </text>
          <text x="116" y="150" fill="var(--plot-3)" fontSize="10" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">t</tspan> = 1
          </text>

          {/* Right Panel: DDPM SDE */}
          <rect x="188" y="28" width="156" height="132" rx="6" fill="var(--surface)" stroke="var(--border)" />
          <text x="196" y="20" fill="var(--plot-2)" fontSize="11.5" fontFamily="Inter, sans-serif" fontWeight="600">
            {tr(locale, 'Reverse DDPM (SDE)', '反向 DDPM（SDE）')}
          </text>
          <circle cx="216" cy="64" r="3" fill="var(--muted)" />
          <circle cx="210" cy="88" r="3" fill="var(--muted)" />
          <circle cx="220" cy="108" r="3" fill="var(--muted)" />
          <circle cx="212" cy="130" r="3" fill="var(--muted)" />
          <circle cx="316" cy="58" r="10" fill="var(--accent-soft)" stroke="var(--plot-3)" strokeWidth="1.2" />
          <circle cx="316" cy="126" r="10" fill="var(--accent-soft)" stroke="var(--plot-3)" strokeWidth="1.2" />
          {/* Curved stochastic trajectories */}
          <polyline points="216,64 232,52 246,74 264,50 280,68 296,52 312,58" fill="none" stroke="var(--plot-2)" strokeWidth="1.7" strokeLinejoin="round" />
          <polyline points="210,88 228,98 242,78 260,86 278,66 296,74 312,62" fill="none" stroke="var(--plot-2)" strokeWidth="1.5" strokeLinejoin="round" />
          <polyline points="220,108 236,96 254,122 272,104 288,128 302,114 312,124" fill="none" stroke="var(--plot-2)" strokeWidth="1.5" strokeLinejoin="round" />
          <polyline points="212,130 230,140 248,120 266,138 282,116 298,132 312,128" fill="none" stroke="var(--plot-2)" strokeWidth="1.7" strokeLinejoin="round" />
          <text x="200" y="150" fill="var(--muted)" fontSize="10" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">t</tspan>
            {tr(locale, ' = 0 (noise)', ' = 0（噪声）')}
          </text>
          <text x="288" y="150" fill="var(--plot-3)" fontSize="10" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">t</tspan> = 1
          </text>

          {/* Bottom caption */}
          <text x={tr(locale, 58, 72)} y="179" fill="var(--muted)" fontSize="10.8" fontFamily="Georgia, serif">
            {tr(locale, 'Straight ', '直线 ')}
            <tspan fontStyle="italic">x</tspan><tspan baselineShift="sub" fontSize="8">t</tspan> = (1 − <tspan fontStyle="italic">t</tspan>)<tspan fontStyle="italic">x</tspan><tspan baselineShift="sub" fontSize="8">0</tspan> + <tspan fontStyle="italic">t x</tspan><tspan baselineShift="sub" fontSize="8">1</tspan>
            {tr(locale, ' needs far fewer Euler steps', ' 仅需更少欧拉步')}
          </text>
        </svg>
      );

    default:
      return null;
  }
};
