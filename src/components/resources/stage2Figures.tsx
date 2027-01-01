import React from 'react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';

interface Stage2FigureProps {
  figureId: string;
}

export const Stage2Figure: React.FC<Stage2FigureProps> = ({ figureId }) => {
  const { locale } = useLocale();

  switch (figureId) {
    case 'autodiff-vjp-graph':
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Forward primal evaluation versus reverse-mode VJP gradient sweep through a computation graph',
            '计算图上的前向原始值计算与反向模式 VJP 梯度回传对比'
          )}
        >
          {/* Phase banners */}
          <text x="18" y="20" fill="var(--plot-1)" fontSize="11" fontFamily="Inter, sans-serif" fontWeight="600">
            {tr(locale, 'Forward pass (values cached) →', '前向传播（缓存中间值） →')}
          </text>
          <text x="342" y="176" textAnchor="end" fill="var(--plot-2)" fontSize="11" fontFamily="Inter, sans-serif" fontWeight="600">
            {tr(locale, '← Reverse pass (VJP: v', '← 反向传播（VJP: v')}
            <tspan baselineShift="super" fontSize="8">⊤</tspan>
            {tr(locale, 'J)', 'J）')}
          </text>

          {/* Forward edges (top) */}
          <line x1="76" y1="68" x2="124" y2="68" stroke="var(--plot-1)" strokeWidth="2" />
          <polygon points="124,68 117,64 117,72" fill="var(--plot-1)" />
          <line x1="184" y1="68" x2="232" y2="68" stroke="var(--plot-1)" strokeWidth="2" />
          <polygon points="232,68 225,64 225,72" fill="var(--plot-1)" />
          <line x1="292" y1="68" x2="314" y2="68" stroke="var(--plot-1)" strokeWidth="2" />
          <polygon points="314,68 307,64 307,72" fill="var(--plot-1)" />

          {/* Reverse edges (bottom) */}
          <line x1="314" y1="126" x2="292" y2="126" stroke="var(--plot-2)" strokeWidth="2" />
          <polygon points="292,126 299,122 299,130" fill="var(--plot-2)" />
          <line x1="232" y1="126" x2="184" y2="126" stroke="var(--plot-2)" strokeWidth="2" />
          <polygon points="184,126 191,122 191,130" fill="var(--plot-2)" />
          <line x1="124" y1="126" x2="76" y2="126" stroke="var(--plot-2)" strokeWidth="2" />
          <polygon points="76,126 83,122 83,130" fill="var(--plot-2)" />

          {/* Activation cache dashed connectors */}
          <line x1="154" y1="88" x2="154" y2="108" stroke="var(--plot-4)" strokeDasharray="3 3" strokeWidth="1.4" />
          <line x1="262" y1="88" x2="262" y2="108" stroke="var(--plot-4)" strokeDasharray="3 3" strokeWidth="1.4" />
          <text x="154" y="102" textAnchor="middle" fill="var(--plot-4)" fontSize="8.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'cache', '缓存')}
          </text>
          <text x="262" y="102" textAnchor="middle" fill="var(--plot-4)" fontSize="8.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'cache', '缓存')}
          </text>

          {/* Forward nodes */}
          <rect x="24" y="48" width="52" height="40" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="50" y="72" textAnchor="middle" fill="var(--fg)" fontSize="12" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">x</tspan>, <tspan fontStyle="italic">w</tspan>
          </text>

          <rect x="124" y="48" width="60" height="40" rx="6" fill="var(--surface)" stroke="var(--plot-1)" />
          <text x="154" y="72" textAnchor="middle" fill="var(--fg)" fontSize="11.5" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">z</tspan> = <tspan fontStyle="italic">wx</tspan>
          </text>

          <rect x="232" y="48" width="60" height="40" rx="6" fill="var(--surface)" stroke="var(--plot-1)" />
          <text x="262" y="72" textAnchor="middle" fill="var(--fg)" fontSize="11" fontFamily="Georgia, serif">
            tanh(<tspan fontStyle="italic">z</tspan>)
          </text>

          <circle cx="330" cy="68" r="16" fill="var(--surface)" stroke="var(--plot-3)" strokeWidth="1.6" />
          <text x="330" y="72" textAnchor="middle" fill="var(--plot-3)" fontSize="12" fontFamily="Georgia, serif" fontStyle="italic">
            L
          </text>

          {/* Reverse nodes */}
          <rect x="24" y="108" width="52" height="36" rx="6" fill="var(--surface)" stroke="var(--plot-2)" />
          <text x="50" y="130" textAnchor="middle" fill="var(--plot-2)" fontSize="11" fontFamily="Georgia, serif">
            ∂<tspan fontStyle="italic">L</tspan>/∂<tspan fontStyle="italic">w</tspan>
          </text>

          <rect x="124" y="108" width="60" height="36" rx="6" fill="var(--surface)" stroke="var(--plot-2)" />
          <text x="154" y="130" textAnchor="middle" fill="var(--fg)" fontSize="10.5" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">v</tspan>·<tspan fontStyle="italic">x</tspan>
          </text>

          <rect x="232" y="108" width="60" height="36" rx="6" fill="var(--surface)" stroke="var(--plot-2)" />
          <text x="262" y="130" textAnchor="middle" fill="var(--fg)" fontSize="10" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">v</tspan>(1−<tspan fontStyle="italic">a</tspan><tspan baselineShift="super" fontSize="7.5">2</tspan>)
          </text>

          <circle cx="330" cy="126" r="16" fill="var(--surface)" stroke="var(--plot-2)" strokeWidth="1.6" />
          <text x="330" y="130" textAnchor="middle" fill="var(--plot-2)" fontSize="11" fontFamily="JetBrains Mono, monospace">
            1.0
          </text>

          <line x1="330" y1="84" x2="330" y2="110" stroke="var(--muted)" strokeDasharray="3 2" strokeWidth="1.2" />
          <text x="180" y="158" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(
              locale,
              '1 backward pass computes all parameter gradients simultaneously',
              '1 次反向传播即可同时算出所有参数梯度'
            )}
          </text>
        </svg>
      );

    case 'signal-variance-depth':
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Activation variance across network depth comparing exploding, vanishing, and Kaiming plus RMSNorm initialization',
            '不同网络深度下的激活方差对比：爆炸、消失与 Kaiming + RMSNorm 初始化'
          )}
        >
          {/* Axes */}
          <line x1="46" y1="152" x2="338" y2="152" stroke="var(--border-strong)" strokeWidth="1.2" />
          <line x1="46" y1="152" x2="46" y2="24" stroke="var(--border-strong)" strokeWidth="1.2" />

          {/* Healthy band */}
          <rect x="46" y="76" width="292" height="24" fill="var(--plot-3)" opacity="0.14" />
          <line x1="46" y1="88" x2="338" y2="88" stroke="var(--plot-3)" strokeDasharray="4 4" strokeWidth="1.2" />

          {/* Exploding curve */}
          <path d="M 46,88 Q 140,84 210,30" fill="none" stroke="var(--plot-2)" strokeWidth="2.4" />
          <polygon points="210,30 202,32 207,38" fill="var(--plot-2)" />

          {/* Vanishing curve */}
          <path d="M 46,88 Q 120,124 334,146" fill="none" stroke="var(--plot-4)" strokeWidth="2.2" />

          {/* Kaiming + RMSNorm stable curve */}
          <path d="M 46,88 L 96,86 L 146,90 L 196,87 L 246,89 L 296,88 L 334,88" fill="none" stroke="var(--plot-1)" strokeWidth="2.5" />

          {/* Labels */}
          <text x="150" y="36" fill="var(--plot-2)" fontSize="11" fontFamily="Inter, sans-serif">
            {tr(locale, 'Exploding (σ', '爆炸 (σ')}
            <tspan baselineShift="super" fontSize="8">2</tspan>
            {' ≫ 1)'}
          </text>
          <text x="198" y="80" fill="var(--plot-1)" fontSize="11" fontFamily="Inter, sans-serif" fontWeight="600">
            Kaiming + RMSNorm (≈ 1)
          </text>
          <text x="198" y="136" fill="var(--plot-4)" fontSize="11" fontFamily="Inter, sans-serif">
            {tr(locale, 'Vanishing (σ', '消失 (σ')}
            <tspan baselineShift="super" fontSize="8">2</tspan>
            {' → 0)'}
          </text>

          {/* Y axis labels */}
          <text x="40" y="34" textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">
            10<tspan baselineShift="super" fontSize="7">8</tspan>
          </text>
          <text x="40" y="92" textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">
            10<tspan baselineShift="super" fontSize="7">0</tspan>
          </text>
          <text x="40" y="150" textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">
            10<tspan baselineShift="super" fontSize="7">−8</tspan>
          </text>

          <text x="192" y="174" textAnchor="middle" fill="var(--fg)" fontSize="11.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Layer depth ', '网络层深 ')}
            <tspan fontFamily="Georgia, serif" fontStyle="italic">l</tspan> (1 → 24)
          </text>
        </svg>
      );

    case 'resnet-landscape-skip':
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Chaotic loss landscape of a plain deep network versus smooth convex-like basin with residual skip connections',
            '普通深层网络的混沌损失地形与残差跳跃连接后的平滑盆地对比'
          )}
        >
          {/* Left panel: Plain deep net */}
          <rect x="18" y="32" width="152" height="122" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <path
            d="M 28,118 L 42,66 L 54,126 L 68,52 L 82,112 L 96,46 L 108,136 L 122,62 L 136,120 L 148,58 L 160,110"
            fill="none"
            stroke="var(--plot-2)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="108" cy="136" r="3.5" fill="var(--plot-2)" />
          <text x="94" y="23" textAnchor="middle" fill="var(--fg)" fontSize="11.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Plain deep net (no skip)', '普通深层网络（无跳连）')}
          </text>
          <text x="94" y="146" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Chaotic ravines & traps', '剧烈起伏与局部陷阱')}
          </text>

          {/* Right panel: ResNet skip */}
          <rect x="190" y="32" width="152" height="122" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <path
            d="M 200,52 Q 266,184 332,52"
            fill="none"
            stroke="var(--plot-1)"
            strokeWidth="2.4"
          />
          <path
            d="M 218,52 Q 266,144 314,52"
            fill="none"
            stroke="var(--plot-3)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <circle cx="266" cy="118" r="4" fill="var(--plot-3)" />
          <text x="266" y="23" textAnchor="middle" fill="var(--fg)" fontSize="11.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'With skip: ', '残差跳连：')}
            <tspan fontFamily="Georgia, serif" fontStyle="italic">x</tspan> + <tspan fontFamily="Georgia, serif" fontStyle="italic">F</tspan>(<tspan fontFamily="Georgia, serif" fontStyle="italic">x</tspan>)
          </text>
          <text x="266" y="146" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Smooth, wide basin', '平滑宽广的极小盆地')}
          </text>

          <text x="180" y="176" textAnchor="middle" fill="var(--muted)" fontSize="10.5" fontFamily="Inter, sans-serif">
            {tr(
              locale,
              'Filter-normalized 1D loss slices (schematic after Li et al., 2018)',
              '滤波器归一化一维损失切片（参照 Li et al., 2018 绘制）'
            )}
          </text>
        </svg>
      );

    case 'arch-inductive-masks':
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Connectivity masks for dense MLP, 1D convolution, causal RNN, and full attention',
            '全连接 MLP、一维卷积、因果 RNN 与全注意力的连接掩码对比'
          )}
        >
          {/* 4 mini 4x4 mask panels */}
          {[
            { label: tr(locale, 'Dense MLP', '全连接 MLP'), x: 18, note: tr(locale, 'Unshared', '无参数共享') },
            { label: tr(locale, '1D Conv', '1D 卷积'), x: 102, note: tr(locale, 'Local band', '局部带状') },
            { label: tr(locale, 'Causal RNN', '因果 RNN'), x: 186, note: tr(locale, 'Triangular', '下三角') },
            { label: tr(locale, 'Attention', '注意力'), x: 270, note: tr(locale, 'Dynamic', '动态路由') },
          ].map((p, idx) => (
            <g key={idx}>
              <text x={p.x + 36} y="28" textAnchor="middle" fill="var(--fg)" fontSize="11" fontFamily="Inter, sans-serif" fontWeight="600">
                {p.label}
              </text>
              <rect x={p.x} y="38" width="72" height="72" rx="4" fill="var(--surface)" stroke="var(--border-strong)" />
              {Array.from({ length: 4 }, (_, r) =>
                Array.from({ length: 4 }, (_, c) => {
                  let fill = 'transparent';
                  let opacity = 1;
                  if (idx === 0) {
                    const colors = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)', 'var(--plot-4)'];
                    fill = colors[(r * 3 + c) % 4];
                    opacity = 0.55;
                  } else if (idx === 1) {
                    if (Math.abs(r - c) <= 1) {
                      fill = r === c ? 'var(--plot-1)' : r > c ? 'var(--plot-3)' : 'var(--plot-4)';
                      opacity = 0.9;
                    }
                  } else if (idx === 2) {
                    if (c <= r) {
                      fill = 'var(--plot-3)';
                      opacity = Math.max(0.25, 1 - (r - c) * 0.24);
                    }
                  } else {
                    const sparse =
                      (r === 0 && (c === 0 || c === 3)) ||
                      (r === 1 && (c === 1 || c === 2)) ||
                      (r === 2 && (c === 0 || c === 2)) ||
                      (r === 3 && (c === 1 || c === 3));
                    fill = 'var(--plot-1)';
                    opacity = sparse ? 0.92 : 0.16;
                  }
                  return (
                    <rect
                      key={`${r}-${c}`}
                      x={p.x + 4 + c * 16.5}
                      y={42 + r * 16.5}
                      width="14.5"
                      height="14.5"
                      rx="2"
                      fill={fill}
                      opacity={opacity}
                    />
                  );
                })
              )}
              <text x={p.x + 36} y="128" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="Inter, sans-serif">
                {p.note}
              </text>
            </g>
          ))}

          {/* Symmetry arrow footer */}
          <line x1="28" y1="154" x2="332" y2="154" stroke="var(--border-strong)" strokeWidth="1.4" />
          <polygon points="332,154 325,150 325,158" fill="var(--border-strong)" />
          <polygon points="28,154 35,150 35,158" fill="var(--border-strong)" />
          <text x="58" y="172" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Rigid prior', '强先验')}
          </text>
          <text x="180" y="172" textAnchor="middle" fill="var(--fg)" fontSize="10.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'Structural inductive bias spectrum', '结构归纳偏置谱系')}
          </text>
          <text x="304" y="172" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(locale, 'Flexible routing', '灵活路由')}
          </text>
        </svg>
      );

    default:
      return null;
  }
};
