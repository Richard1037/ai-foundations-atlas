import React from 'react';
import { Stage2Figure } from './stage2Figures';
import { Stage3Figure } from './stage3Figures';
import { Stage4Figure } from './stage4Figures';

interface AnnotatedFigureProps {
  figureId: string;
}

export const AnnotatedFigure: React.FC<AnnotatedFigureProps> = ({ figureId }) => {
  const stageFigure =
    Stage2Figure({ figureId }) ||
    Stage3Figure({ figureId }) ||
    Stage4Figure({ figureId });
  if (stageFigure) return stageFigure;

  switch (figureId) {
    case 'momentum-trajectory':
      return (
        <svg viewBox="0 0 360 190" className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]" role="img" aria-label="Vanilla gradient descent zig-zag versus momentum damped trajectory">
          {/* Anisotropic contours */}
          <ellipse cx="290" cy="95" rx="230" ry="70" fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          <ellipse cx="290" cy="95" rx="170" ry="49" fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          <ellipse cx="290" cy="95" rx="112" ry="30" fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          <ellipse cx="290" cy="95" rx="56" ry="15" fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          {/* Optimum */}
          <circle cx="290" cy="95" r="4" fill="var(--plot-3)" />
          <text x="298" y="99" fill="var(--plot-3)" fontSize="12" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">w</tspan>
            <tspan baselineShift="super" fontSize="9">*</tspan>
          </text>
          {/* Vanilla GD zig-zag */}
          <polyline
            points="44,44 74,142 108,54 140,130 172,66 202,118 232,78"
            fill="none"
            stroke="var(--plot-2)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="44" cy="44" r="3.5" fill="var(--fg)" />
          {/* Momentum smooth path */}
          <path
            d="M 44,44 Q 95,112 155,97 T 286,95"
            fill="none"
            stroke="var(--plot-1)"
            strokeWidth="2.5"
          />
          {/* Labels */}
          <text x="16" y="22" fill="var(--plot-2)" fontSize="12" fontFamily="Inter, sans-serif">Vanilla GD: zig-zags across steep axis</text>
          <text x="16" y="176" fill="var(--plot-1)" fontSize="12" fontFamily="Inter, sans-serif">Momentum: cancels vertical oscillation</text>
        </svg>
      );

    case 'udl-bias-variance':
      return (
        <svg viewBox="0 0 360 190" className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]" role="img" aria-label="Bias-variance decomposition curve">
          {/* Axes */}
          <line x1="42" y1="152" x2="338" y2="152" stroke="var(--border-strong)" strokeWidth="1.2" />
          <line x1="42" y1="152" x2="42" y2="24" stroke="var(--border-strong)" strokeWidth="1.2" />
          {/* Irreducible noise */}
          <line x1="42" y1="132" x2="338" y2="132" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth="1.2" />
          <text x="236" y="126" fill="var(--muted)" fontSize="12" fontFamily="Inter, sans-serif">Noise floor</text>
          {/* Bias^2 */}
          <path d="M 48,46 Q 130,118 332,126" fill="none" stroke="var(--plot-4)" strokeWidth="2" />
          {/* Variance */}
          <path d="M 48,128 Q 210,126 332,42" fill="none" stroke="var(--plot-2)" strokeWidth="2" />
          {/* Total test error */}
          <path d="M 48,36 Q 178,136 332,26" fill="none" stroke="var(--plot-1)" strokeWidth="2.5" />
          {/* Sweet spot */}
          <line x1="184" y1="152" x2="184" y2="82" stroke="var(--plot-3)" strokeDasharray="3 3" strokeWidth="1.3" />
          <circle cx="184" cy="88" r="4" fill="var(--plot-3)" />
          <text x="148" y="170" fill="var(--fg)" fontSize="12" fontFamily="Inter, sans-serif">Model capacity</text>
          <text x="54" y="34" fill="var(--plot-1)" fontSize="12" fontFamily="Inter, sans-serif">Total test error</text>
          <text x="54" y="68" fill="var(--plot-4)" fontSize="12" fontFamily="Inter, sans-serif">
            Bias<tspan baselineShift="super" fontSize="9">2</tspan>
          </text>
          <text x="256" y="66" fill="var(--plot-2)" fontSize="12" fontFamily="Inter, sans-serif">Variance</text>
        </svg>
      );

    case 'double-descent':
      return (
        <svg viewBox="0 0 360 190" className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]" role="img" aria-label="Double descent test risk curve">
          {/* Axes */}
          <line x1="40" y1="152" x2="340" y2="152" stroke="var(--border-strong)" strokeWidth="1.2" />
          <line x1="40" y1="152" x2="40" y2="24" stroke="var(--border-strong)" strokeWidth="1.2" />
          {/* Interpolation threshold */}
          <rect x="176" y="24" width="4" height="128" fill="var(--accent-soft)" />
          <line x1="178" y1="24" x2="178" y2="152" stroke="var(--plot-4)" strokeDasharray="4 4" strokeWidth="1.4" />
          {/* Test risk curve */}
          <path
            d="M 46,66 Q 94,126 126,112 T 178,28 C 194,88 228,126 334,132"
            fill="none"
            stroke="var(--plot-2)"
            strokeWidth="2.4"
          />
          {/* Train risk curve */}
          <path d="M 46,84 Q 130,130 178,150 L 334,150" fill="none" stroke="var(--plot-3)" strokeWidth="2" />
          {/* Annotations */}
          <text x="64" y="42" fill="var(--muted)" fontSize="12" fontFamily="Inter, sans-serif">Classical U</text>
          <text x="184" y="42" fill="var(--plot-4)" fontSize="12" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">P</tspan> ≈ <tspan fontStyle="italic">N</tspan>
          </text>
          <text x="228" y="114" fill="var(--plot-2)" fontSize="12" fontFamily="Inter, sans-serif">Modern descent</text>
          <text x="266" y="144" fill="var(--plot-3)" fontSize="12" fontFamily="Inter, sans-serif">Train ≈ 0</text>
          <text x="130" y="174" fill="var(--fg)" fontSize="12" fontFamily="Inter, sans-serif">Parameters / Complexity</text>
        </svg>
      );

    case 'tree-vs-linear':
      return (
        <svg viewBox="0 0 360 190" className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]" role="img" aria-label="Linear half-space versus axis-aligned decision tree boundary">
          {/* Left box: Linear */}
          <rect x="20" y="34" width="145" height="122" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <line x1="20" y1="126" x2="165" y2="54" stroke="var(--plot-1)" strokeWidth="2.2" />
          <circle cx="52" cy="64" r="4" fill="var(--plot-1)" />
          <circle cx="88" cy="76" r="4" fill="var(--plot-1)" />
          <circle cx="110" cy="56" r="4" fill="var(--plot-1)" />
          <circle cx="122" cy="120" r="4" fill="var(--plot-2)" />
          <circle cx="96" cy="134" r="4" fill="var(--plot-2)" />
          <circle cx="144" cy="96" r="4" fill="var(--plot-2)" />
          <text x="36" y="24" fill="var(--fg)" fontSize="12" fontFamily="Inter, sans-serif">Linear half-space</text>
          {/* Right box: Axis-aligned tree */}
          <rect x="195" y="34" width="145" height="122" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <line x1="268" y1="34" x2="268" y2="156" stroke="var(--plot-3)" strokeWidth="2" />
          <line x1="195" y1="95" x2="268" y2="95" stroke="var(--plot-3)" strokeWidth="2" />
          <line x1="268" y1="95" x2="340" y2="95" stroke="var(--plot-3)" strokeWidth="2" />
          <circle cx="228" cy="64" r="4" fill="var(--plot-1)" />
          <circle cx="304" cy="126" r="4" fill="var(--plot-1)" />
          <circle cx="228" cy="126" r="4" fill="var(--plot-2)" />
          <circle cx="304" cy="64" r="4" fill="var(--plot-2)" />
          <text x="206" y="24" fill="var(--fg)" fontSize="12" fontFamily="Inter, sans-serif">Axis-aligned splits</text>
          <text x="74" y="176" fill="var(--muted)" fontSize="12" fontFamily="Inter, sans-serif">Smooth global boundary vs. local rectangles</text>
        </svg>
      );

    case 'roc-vs-pr-imbalance':
    default:
      return (
        <svg viewBox="0 0 360 190" className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]" role="img" aria-label="ROC curve optimism versus PR curve drop under severe class imbalance">
          {/* Left: ROC */}
          <rect x="28" y="34" width="130" height="118" fill="var(--surface)" stroke="var(--border-strong)" />
          <line x1="28" y1="152" x2="158" y2="34" stroke="var(--muted)" strokeDasharray="3 3" strokeWidth="1" />
          <path d="M 28,152 Q 36,42 158,34" fill="none" stroke="var(--plot-1)" strokeWidth="2.4" />
          <text x="38" y="24" fill="var(--fg)" fontSize="12" fontFamily="Inter, sans-serif">ROC (1:20 skew)</text>
          <text x="76" y="102" fill="var(--plot-1)" fontSize="12" fontFamily="JetBrains Mono, monospace">AUC ≈ 0.87</text>
          <text x="58" y="172" fill="var(--muted)" fontSize="12" fontFamily="Inter, sans-serif">FPR →</text>
          {/* Right: PR */}
          <rect x="198" y="34" width="130" height="118" fill="var(--surface)" stroke="var(--border-strong)" />
          <line x1="198" y1="145" x2="328" y2="145" stroke="var(--muted)" strokeDasharray="3 3" strokeWidth="1" />
          <path d="M 198,66 Q 230,118 328,145" fill="none" stroke="var(--plot-2)" strokeWidth="2.4" />
          <text x="206" y="24" fill="var(--fg)" fontSize="12" fontFamily="Inter, sans-serif">PR (1:20 skew)</text>
          <text x="234" y="96" fill="var(--plot-2)" fontSize="12" fontFamily="JetBrains Mono, monospace">AUC ≈ 0.31</text>
          <text x="232" y="172" fill="var(--muted)" fontSize="12" fontFamily="Inter, sans-serif">Recall →</text>
        </svg>
      );
  }
};
