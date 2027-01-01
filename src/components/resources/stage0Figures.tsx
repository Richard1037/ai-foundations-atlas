import React from 'react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';

interface Stage0FigureProps {
  figureId: string;
}

export const Stage0Figure: React.FC<Stage0FigureProps> = ({ figureId }) => {
  const { locale } = useLocale();

  switch (figureId) {
    case 'stage0-pipeline-mle':
      return (
        <svg
          viewBox="0 0 360 194"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Unified Stage 0 supervised learning pipeline linking data features, objectives, fitting, prediction, and validation',
            '统一的 Stage 0 监督学习流水线：连接数据特征、目标函数、拟合、预测与验证'
          )}
        >
          {/* Five connected pipeline stages */}
          {[
            { x: 12, w: 60, label: tr(locale, 'Data', '数据'), sub: 'x₁, x₂' },
            { x: 82, w: 60, label: tr(locale, 'Loss', '损失'), sub: '−log p' },
            { x: 152, w: 60, label: tr(locale, 'Fit', '拟合'), sub: 'w, b' },
            { x: 222, w: 60, label: tr(locale, 'Predict', '预测'), sub: 'ŷ, σ(t)' },
            { x: 292, w: 56, label: tr(locale, 'Eval', '评估'), sub: tr(locale, 'val set', '验证集') },
          ].map((box, idx, arr) => (
            <g key={idx}>
              <rect
                x={box.x}
                y="24"
                width={box.w}
                height="46"
                rx="6"
                fill="var(--surface)"
                stroke={idx === 1 ? 'var(--plot-2)' : idx === 4 ? 'var(--plot-3)' : 'var(--border-strong)'}
                strokeWidth="1.4"
              />
              <text
                x={box.x + box.w / 2}
                y="43"
                textAnchor="middle"
                fill="var(--fg)"
                fontSize="11"
                fontWeight="600"
                fontFamily="Inter, sans-serif"
              >
                {box.label}
              </text>
              <text
                x={box.x + box.w / 2}
                y="59"
                textAnchor="middle"
                fill="var(--muted)"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {box.sub}
              </text>
              {idx < arr.length - 1 && (
                <path
                  d={`M ${box.x + box.w + 1},47 L ${arr[idx + 1].x - 2},47`}
                  fill="none"
                  stroke="var(--muted)"
                  strokeWidth="1.3"
                />
              )}
              {idx < arr.length - 1 && (
                <polygon
                  points={`${arr[idx + 1].x - 1},47 ${arr[idx + 1].x - 6},44 ${arr[idx + 1].x - 6},50`}
                  fill="var(--muted)"
                />
              )}
            </g>
          ))}

          {/* Left mini-panel: Gaussian noise -> MSE */}
          <rect x="16" y="92" width="154" height="84" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="93" y="108" textAnchor="middle" fill="var(--plot-1)" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
            {tr(locale, 'Gaussian MLE → MSE', '高斯 MLE → MSE')}
          </text>
          <line x1="30" y1="158" x2="154" y2="118" stroke="var(--plot-1)" strokeWidth="2" />
          {[
            [42, 146, 154],
            [68, 154, 146],
            [95, 126, 137],
            [122, 139, 128],
            [144, 114, 121],
          ].map(([cx, py, ly], idx) => (
            <g key={idx}>
              <line x1={cx} y1={py} x2={cx} y2={ly} stroke="var(--plot-4)" strokeDasharray="2 2" strokeWidth="1.2" />
              <circle cx={cx} cy={py} r="3" fill="var(--fg)" />
            </g>
          ))}
          <text x="93" y="170" textAnchor="middle" fill="var(--muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            min (ŷ − y)<tspan baselineShift="super" fontSize="7.5">2</tspan>
          </text>

          {/* Right mini-panel: Bernoulli MLE -> BCE */}
          <rect x="190" y="92" width="154" height="84" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="267" y="108" textAnchor="middle" fill="var(--plot-2)" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
            {tr(locale, 'Bernoulli MLE → BCE', '伯努利 MLE → BCE')}
          </text>
          <path d="M 206,158 C 236,158 250,152 267,138 C 284,124 298,118 328,118" fill="none" stroke="var(--plot-2)" strokeWidth="2" />
          <line x1="206" y1="138" x2="328" y2="138" stroke="var(--border-strong)" strokeDasharray="3 3" strokeWidth="1" />
          <circle cx="232" cy="154" r="2.8" fill="var(--plot-2)" />
          <circle cx="246" cy="152" r="2.8" fill="var(--plot-2)" />
          <circle cx="290" cy="122" r="2.8" fill="var(--plot-3)" />
          <circle cx="308" cy="119" r="2.8" fill="var(--plot-3)" />
          <text x="267" y="170" textAnchor="middle" fill="var(--muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            min −log p<tspan baselineShift="sub" fontSize="7.5">true</tspan>
          </text>
        </svg>
      );

    case 'stage0-families-pca':
      return (
        <svg
          viewBox="0 0 360 194"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Comparison of SVM margin boundary, K-means clusters, and PCA principal axis projection',
            'SVM 间隔边界、K-means 聚类与 PCA 主轴投影对比'
          )}
        >
          {/* Left panel: SVM max margin */}
          <rect x="12" y="28" width="104" height="132" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="64" y="19" textAnchor="middle" fill="var(--fg)" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
            {tr(locale, 'SVM margin', 'SVM 间隔')}
          </text>
          <line x1="22" y1="126" x2="106" y2="54" stroke="var(--plot-1)" strokeWidth="2" />
          <line x1="16" y1="114" x2="96" y2="45" stroke="var(--muted)" strokeDasharray="3 3" strokeWidth="1" />
          <line x1="30" y1="138" x2="110" y2="69" stroke="var(--muted)" strokeDasharray="3 3" strokeWidth="1" />
          <circle cx="38" cy="70" r="3" fill="var(--plot-1)" />
          <circle cx="52" cy="56" r="3" fill="var(--plot-1)" />
          <circle cx="50" cy="84" r="3.4" fill="var(--plot-1)" stroke="var(--fg)" strokeWidth="1" />
          <circle cx="88" cy="116" r="3" fill="var(--plot-2)" />
          <circle cx="96" cy="98" r="3" fill="var(--plot-2)" />
          <circle cx="76" cy="99" r="3.4" fill="var(--plot-2)" stroke="var(--fg)" strokeWidth="1" />
          <text x="64" y="150" textAnchor="middle" fill="var(--muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            hinge + λ‖w‖<tspan baselineShift="super" fontSize="7">2</tspan>/2
          </text>

          {/* Middle panel: K-means */}
          <rect x="128" y="28" width="104" height="132" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="180" y="19" textAnchor="middle" fill="var(--fg)" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
            K-means (K=3)
          </text>
          <circle cx="154" cy="68" r="20" fill="var(--plot-1)" opacity="0.12" stroke="var(--plot-1)" strokeDasharray="3 3" />
          <circle cx="204" cy="74" r="18" fill="var(--plot-3)" opacity="0.12" stroke="var(--plot-3)" strokeDasharray="3 3" />
          <circle cx="178" cy="118" r="19" fill="var(--plot-4)" opacity="0.12" stroke="var(--plot-4)" strokeDasharray="3 3" />
          <circle cx="146" cy="64" r="2.6" fill="var(--plot-1)" />
          <circle cx="162" cy="74" r="2.6" fill="var(--plot-1)" />
          <circle cx="198" cy="68" r="2.6" fill="var(--plot-3)" />
          <circle cx="212" cy="80" r="2.6" fill="var(--plot-3)" />
          <circle cx="170" cy="114" r="2.6" fill="var(--plot-4)" />
          <circle cx="186" cy="122" r="2.6" fill="var(--plot-4)" />
          <path d="M151,65 L157,71 M157,65 L151,71" stroke="var(--fg)" strokeWidth="1.6" />
          <path d="M201,71 L207,77 M207,71 L201,77" stroke="var(--fg)" strokeWidth="1.6" />
          <path d="M175,115 L181,121 M181,115 L175,121" stroke="var(--fg)" strokeWidth="1.6" />
          <text x="180" y="150" textAnchor="middle" fill="var(--muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            {tr(locale, 'WCSS ↓ monotonic', 'WCSS ↓ 单调下降')}
          </text>

          {/* Right panel: PCA rank-1 projection */}
          <rect x="244" y="28" width="104" height="132" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="296" y="19" textAnchor="middle" fill="var(--fg)" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
            {tr(locale, 'PCA rank-1', 'PCA 秩 1')}
          </text>
          <line x1="256" y1="126" x2="338" y2="54" stroke="var(--plot-1)" strokeWidth="2.2" />
          <line x1="297" y1="90" x2="313" y2="108" stroke="var(--plot-4)" strokeWidth="1.4" strokeDasharray="2 2" />
          {[
            [266, 108, 271, 113],
            [282, 84, 290, 96],
            [308, 96, 298, 89],
            [322, 60, 326, 65],
            [334, 72, 326, 65],
          ].map(([x, y, px, py], idx) => (
            <g key={idx}>
              <line x1={x} y1={y} x2={px} y2={py} stroke="var(--muted)" strokeWidth="1" />
              <circle cx={x} cy={y} r="2.7" fill="var(--fg)" />
            </g>
          ))}
          <text x="296" y="150" textAnchor="middle" fill="var(--muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            MSE = λ<tspan baselineShift="sub" fontSize="7">2</tspan>
          </text>

          <text x="180" y="180" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(
              locale,
              'Different inductive biases on the same 2D sensor plane',
              '同一二维传感器平面上的不同归纳偏置'
            )}
          </text>
        </svg>
      );

    case 'stage0-pytorch-loop':
    default:
      if (figureId !== 'stage0-pytorch-loop') return null;
      return (
        <svg
          viewBox="0 0 360 196"
          className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]"
          role="img"
          aria-label={tr(
            locale,
            'Five-step PyTorch training loop alongside contiguous row-major stride memory layout',
            '五步 PyTorch 训练循环与行主序连续内存步长布局'
          )}
        >
          {/* Left: contiguous row-major memory strip */}
          <rect x="14" y="26" width="142" height="142" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="85" y="45" textAnchor="middle" fill="var(--fg)" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
            {tr(locale, 'Row-major strides', '行主序步长')}
          </text>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <g key={`${r}-${c}`}>
                <rect
                  x={34 + c * 34}
                  y={58 + r * 24}
                  width="30"
                  height="20"
                  rx="3"
                  fill={r === 0 ? 'var(--plot-1)' : 'var(--bg)'}
                  fillOpacity={r === 0 ? 0.22 : 1}
                  stroke={r === 0 ? 'var(--plot-1)' : 'var(--border-strong)'}
                />
                <text
                  x={49 + c * 34}
                  y={72 + r * 24}
                  textAnchor="middle"
                  fill="var(--fg)"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {r * 3 + c}
                </text>
              </g>
            ))
          )}
          <text x="85" y="142" textAnchor="middle" fill="var(--muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            stride = (3·8B, 8B)
          </text>
          <text x="85" y="157" textAnchor="middle" fill="var(--plot-3)" fontSize="9.5" fontFamily="Inter, sans-serif">
            {tr(locale, 'transpose = O(1) view', '转置 = O(1) 视图')}
          </text>

          {/* Right: 5-step training cycle */}
          <rect x="172" y="26" width="174" height="142" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="259" y="45" textAnchor="middle" fill="var(--fg)" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
            {tr(locale, '5-step training loop', '5 步训练循环')}
          </text>
          {[
            { y: 58, num: '1', label: 'forward', color: 'var(--plot-1)' },
            { y: 80, num: '2', label: 'loss', color: 'var(--plot-2)' },
            { y: 102, num: '3', label: 'zero_grad', color: 'var(--muted)' },
            { y: 124, num: '4', label: 'backward', color: 'var(--plot-4)' },
            { y: 146, num: '5', label: 'step', color: 'var(--plot-3)' },
          ].map((s) => (
            <g key={s.num}>
              <circle cx="204" cy={s.y + 6} r="7.5" fill="var(--bg)" stroke={s.color} strokeWidth="1.4" />
              <text x="204" y={s.y + 9.5} textAnchor="middle" fill={s.color} fontSize="8.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                {s.num}
              </text>
              <text x="220" y={s.y + 10} fill="var(--fg)" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
                {s.label}
              </text>
            </g>
          ))}
          {/* Return arc */}
          <path d="M 304,152 Q 332,108 304,64" fill="none" stroke="var(--plot-3)" strokeWidth="1.5" strokeDasharray="3 2" />
          <polygon points="303,63 309,65 305,70" fill="var(--plot-3)" />

          <text x="180" y="185" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="Inter, sans-serif">
            {tr(
              locale,
              'Eval mode: model.eval() + torch.no_grad()',
              '评估模式：model.eval() + torch.no_grad()'
            )}
          </text>
        </svg>
      );
  }
};
