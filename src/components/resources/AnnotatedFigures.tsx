import React from 'react';
import { Stage0Figure } from './stage0Figures';
import { Stage2Figure } from './stage2Figures';
import { Stage3Figure } from './stage3Figures';
import { Stage4Figure } from './stage4Figures';

export type FigureProvenanceKind = 'schematic' | 'computed' | 'paper';

export const FIGURE_PROVENANCE: Record<string, { kind: FigureProvenanceKind; label: string }> = {
  // Stage 0 (3)
  'stage0-pipeline-mle': {
    kind: 'schematic',
    label: 'Conceptual schematic · Not empirical paper data',
  },
  'stage0-families-pca': {
    kind: 'schematic',
    label: 'Conceptual schematic · Not empirical paper data',
  },
  'stage0-pytorch-loop': {
    kind: 'schematic',
    label: 'Conceptual schematic · Not empirical paper data',
  },
  // Stage 1 (5)
  'momentum-trajectory': {
    kind: 'schematic',
    label: 'Redrawn schematic after Goh (2017) · Conceptual contours',
  },
  'udl-bias-variance': {
    kind: 'schematic',
    label: 'Redrawn schematic after Prince (2023) · Conceptual decomposition',
  },
  'double-descent': {
    kind: 'schematic',
    label: 'Redrawn schematic after Belkin et al. (2019) · Conceptual curve',
  },
  'tree-vs-linear': {
    kind: 'schematic',
    label: 'Redrawn schematic after Grinsztajn et al. (2022) · Conceptual boundary',
  },
  'roc-vs-pr-imbalance': {
    kind: 'schematic',
    label: 'Redrawn schematic after Saito & Rehmsmeier (2015) · Conceptual 1:20 skew',
  },
  // Stage 2 (4)
  'autodiff-vjp-graph': {
    kind: 'schematic',
    label: 'Conceptual schematic after Baydin et al. (2018) · Illustrative graph',
  },
  'signal-variance-depth': {
    kind: 'schematic',
    label: 'Redrawn schematic after He et al. (2015) · Conceptual variance trend',
  },
  'resnet-landscape-skip': {
    kind: 'schematic',
    label: 'Redrawn schematic after Li et al. (2018) · Conceptual 1D slice',
  },
  'arch-inductive-masks': {
    kind: 'schematic',
    label: 'Conceptual schematic after Bronstein et al. (2021) · Illustrative masks',
  },
  // Stage 3 (4)
  'rope-relative-rotation': {
    kind: 'schematic',
    label: 'Conceptual schematic after Su et al. (2021) · Illustrative 2D pair',
  },
  'chinchilla-isoflop': {
    kind: 'schematic',
    label: 'Redrawn schematic after Hoffmann et al. (2022) · Conceptual IsoFLOP curves',
  },
  'dpo-grpo-pipeline': {
    kind: 'schematic',
    label: 'Conceptual schematic after Rafailov et al. (2023) & Shao et al. (2024)',
  },
  'flow-matching-ode-vs-sde': {
    kind: 'schematic',
    label: 'Conceptual schematic after Lipman et al. (2023) · Illustrative paths',
  },
  // Stage 4 (4)
  'bellman-backup-tree': {
    kind: 'schematic',
    label: 'Redrawn schematic after Sutton & Barto (2nd ed.) · Illustrative backup',
  },
  'ppo-clip-surrogate': {
    kind: 'schematic',
    label: 'Redrawn schematic after Schulman et al. (2017) · Conceptual objective',
  },
  'gpu-roofline-hbm-sram': {
    kind: 'schematic',
    label: 'Redrawn schematic after Dao et al. (2022) · Conceptual roofline',
  },
  'ablation-seed-ci': {
    kind: 'schematic',
    label: 'Redrawn schematic after Agarwal et al. (2021) · Conceptual 95% CIs',
  },
};

interface AnnotatedFigureProps {
  figureId: string;
}

export const AnnotatedFigure: React.FC<AnnotatedFigureProps> = ({ figureId }) => {
  const stageFigure =
    Stage0Figure({ figureId }) ||
    Stage2Figure({ figureId }) ||
    Stage3Figure({ figureId }) ||
    Stage4Figure({ figureId });
  if (stageFigure) return stageFigure;

  switch (figureId) {
    case 'momentum-trajectory':
      return (
        <svg viewBox="0 0 360 190" className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]" role="img" aria-label="Vanilla gradient descent zig-zag versus momentum damped trajectory">
          <ellipse cx="290" cy="95" rx="230" ry="70" fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          <ellipse cx="290" cy="95" rx="170" ry="49" fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          <ellipse cx="290" cy="95" rx="112" ry="30" fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          <ellipse cx="290" cy="95" rx="56" ry="15" fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          <circle cx="290" cy="95" r="4" fill="var(--plot-3)" />
          <text x="298" y="99" fill="var(--plot-3)" fontSize="12" fontFamily="Georgia, serif">
            <tspan fontStyle="italic">w</tspan>
            <tspan baselineShift="super" fontSize="9">*</tspan>
          </text>
          <polyline
            points="44,44 74,142 108,54 140,130 172,66 202,118 232,78"
            fill="none"
            stroke="var(--plot-2)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="44" cy="44" r="3.5" fill="var(--fg)" />
          <path
            d="M 44,44 Q 95,112 155,97 T 286,95"
            fill="none"
            stroke="var(--plot-1)"
            strokeWidth="2.5"
          />
          <text x="16" y="22" fill="var(--plot-2)" fontSize="12" fontFamily="Inter, sans-serif">Vanilla GD: zig-zags across steep axis</text>
          <text x="16" y="176" fill="var(--plot-1)" fontSize="12" fontFamily="Inter, sans-serif">Momentum: cancels vertical oscillation</text>
        </svg>
      );

    case 'udl-bias-variance':
      return (
        <svg viewBox="0 0 360 190" className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]" role="img" aria-label="Bias-variance decomposition curve">
          <line x1="42" y1="152" x2="338" y2="152" stroke="var(--border-strong)" strokeWidth="1.2" />
          <line x1="42" y1="152" x2="42" y2="24" stroke="var(--border-strong)" strokeWidth="1.2" />
          <line x1="42" y1="132" x2="338" y2="132" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth="1.2" />
          <text x="236" y="126" fill="var(--muted)" fontSize="12" fontFamily="Inter, sans-serif">Noise floor</text>
          <path d="M 48,46 Q 130,118 332,126" fill="none" stroke="var(--plot-4)" strokeWidth="2" />
          <path d="M 48,128 Q 210,126 332,42" fill="none" stroke="var(--plot-2)" strokeWidth="2" />
          <path d="M 48,36 Q 178,136 332,26" fill="none" stroke="var(--plot-1)" strokeWidth="2.5" />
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
          <line x1="40" y1="152" x2="340" y2="152" stroke="var(--border-strong)" strokeWidth="1.2" />
          <line x1="40" y1="152" x2="40" y2="24" stroke="var(--border-strong)" strokeWidth="1.2" />
          <rect x="176" y="24" width="4" height="128" fill="var(--accent-soft)" />
          <line x1="178" y1="24" x2="178" y2="152" stroke="var(--plot-4)" strokeDasharray="4 4" strokeWidth="1.4" />
          <path
            d="M 46,66 Q 94,126 126,112 T 178,28 C 194,88 228,126 334,132"
            fill="none"
            stroke="var(--plot-2)"
            strokeWidth="2.4"
          />
          <path d="M 46,84 Q 130,130 178,150 L 334,150" fill="none" stroke="var(--plot-3)" strokeWidth="2" />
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
          <rect x="20" y="34" width="145" height="122" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <line x1="20" y1="126" x2="165" y2="54" stroke="var(--plot-1)" strokeWidth="2.2" />
          <circle cx="52" cy="64" r="4" fill="var(--plot-1)" />
          <circle cx="88" cy="76" r="4" fill="var(--plot-1)" />
          <circle cx="110" cy="56" r="4" fill="var(--plot-1)" />
          <circle cx="122" cy="120" r="4" fill="var(--plot-2)" />
          <circle cx="96" cy="134" r="4" fill="var(--plot-2)" />
          <circle cx="144" cy="96" r="4" fill="var(--plot-2)" />
          <text x="36" y="24" fill="var(--fg)" fontSize="12" fontFamily="Inter, sans-serif">Linear half-space</text>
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
        <svg viewBox="0 0 360 190" className="w-full h-auto block rounded-lg border border-[var(--border)] bg-[var(--bg)]" role="img" aria-label="Prevalence-invariant ROC curve versus prevalence-sensitive PR curve at 1:20 skew">
          <rect x="28" y="34" width="130" height="118" fill="var(--surface)" stroke="var(--border-strong)" />
          <line x1="28" y1="152" x2="158" y2="34" stroke="var(--muted)" strokeDasharray="3 3" strokeWidth="1" />
          <path d="M 28,152 Q 36,42 158,34" fill="none" stroke="var(--plot-1)" strokeWidth="2.4" />
          <text x="32" y="24" fill="var(--fg)" fontSize="11.5" fontFamily="Inter, sans-serif">ROC (ranking, 1:20)</text>
          <text x="74" y="102" fill="var(--plot-1)" fontSize="12" fontFamily="JetBrains Mono, monospace">AUC ≈ 0.87</text>
          <text x="58" y="172" fill="var(--muted)" fontSize="12" fontFamily="Inter, sans-serif">FPR →</text>
          <rect x="198" y="34" width="130" height="118" fill="var(--surface)" stroke="var(--border-strong)" />
          <line x1="198" y1="145" x2="328" y2="145" stroke="var(--muted)" strokeDasharray="3 3" strokeWidth="1" />
          <path d="M 198,66 Q 230,118 328,145" fill="none" stroke="var(--plot-2)" strokeWidth="2.4" />
          <text x="201" y="24" fill="var(--fg)" fontSize="11.5" fontFamily="Inter, sans-serif">PR (π = 0.048 base)</text>
          <text x="234" y="96" fill="var(--plot-2)" fontSize="12" fontFamily="JetBrains Mono, monospace">AUC ≈ 0.37</text>
          <text x="232" y="172" fill="var(--muted)" fontSize="12" fontFamily="Inter, sans-serif">Recall →</text>
        </svg>
      );
  }
};
