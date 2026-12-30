import React from 'react';

export interface ModuleGlyphProps {
  slug: string;
  accentVar: string;
  className?: string;
}

export const ModuleGlyph: React.FC<ModuleGlyphProps> = ({ slug, accentVar, className }) => {
  const renderPlate = () => {
    switch (slug) {
      case 'data-objectives-linear-models':
        return (
          <>
            <line
              x1="10"
              y1="37"
              x2="78"
              y2="37"
              stroke="var(--border-strong)"
              strokeWidth="1.15"
              opacity="0.55"
            />
            <line x1="18" y1="22" x2="18" y2="29.1" stroke="var(--border-strong)" strokeWidth="1.1" opacity="0.8" />
            <line x1="28" y1="26" x2="28" y2="32" stroke="var(--border-strong)" strokeWidth="1.1" opacity="0.8" />
            <line x1="38" y1="16.5" x2="38" y2="22.9" stroke="var(--border-strong)" strokeWidth="1.1" opacity="0.8" />
            <line x1="50" y1="19.1" x2="50" y2="25.5" stroke="var(--border-strong)" strokeWidth="1.1" opacity="0.8" />
            <line x1="61" y1="10.5" x2="61" y2="15.7" stroke="var(--border-strong)" strokeWidth="1.1" opacity="0.8" />
            <line x1="70" y1="12.9" x2="70" y2="18.5" stroke="var(--border-strong)" strokeWidth="1.1" opacity="0.8" />
            <line x1="12" y1="31" x2="76" y2="11" stroke={accentVar} strokeWidth="1.5" />
            <circle cx="18" cy="22" r="2" fill={accentVar} />
            <circle cx="28" cy="32" r="2" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
            <circle cx="38" cy="16.5" r="2" fill={accentVar} />
            <circle cx="50" cy="25.5" r="2" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
            <circle cx="61" cy="10.5" r="2" fill={accentVar} />
            <circle cx="70" cy="18.5" r="2" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
          </>
        );

      case 'classical-models-unsupervised':
        return (
          <>
            <circle
              cx="29"
              cy="26"
              r="11"
              stroke="var(--border-strong)"
              strokeWidth="1.15"
              strokeDasharray="2.5 2"
              opacity="0.8"
            />
            <circle
              cx="59"
              cy="17"
              r="11.5"
              stroke="var(--border-strong)"
              strokeWidth="1.15"
              strokeDasharray="2.5 2"
              opacity="0.8"
            />
            <line
              x1="41.5"
              y1="14"
              x2="46.5"
              y2="29"
              stroke="var(--border-strong)"
              strokeWidth="1.1"
              strokeDasharray="2 2"
              opacity="0.75"
            />
            <line x1="13" y1="31" x2="74" y2="12.5" stroke={accentVar} strokeWidth="1.45" />
            <path d="M70 11.2 L74.5 12.3 L71.4 15.8" stroke={accentVar} strokeWidth="1.35" />
            <circle cx="24" cy="29" r="1.7" fill="currentColor" opacity="0.55" />
            <circle cx="31" cy="21" r="1.7" fill="currentColor" opacity="0.55" />
            <circle cx="29" cy="26" r="2.2" fill={accentVar} />
            <circle cx="55" cy="13" r="1.7" fill="currentColor" opacity="0.55" />
            <circle cx="64" cy="20" r="1.7" fill="currentColor" opacity="0.55" />
            <circle cx="59" cy="17" r="2.2" fill={accentVar} />
          </>
        );

      case 'numpy-vectorization-pytorch-loop':
        return (
          <>
            <rect
              x="12"
              y="18"
              width="32"
              height="8"
              fill={accentVar}
              opacity="0.14"
            />
            <rect x="12" y="10" width="32" height="24" rx="1.5" stroke="var(--border-strong)" strokeWidth="1.2" />
            <line x1="20" y1="10" x2="20" y2="34" stroke="var(--border-strong)" strokeWidth="1.05" opacity="0.75" />
            <line x1="28" y1="10" x2="28" y2="34" stroke="var(--border-strong)" strokeWidth="1.05" opacity="0.75" />
            <line x1="36" y1="10" x2="36" y2="34" stroke="var(--border-strong)" strokeWidth="1.05" opacity="0.75" />
            <line x1="12" y1="18" x2="44" y2="18" stroke={accentVar} strokeWidth="1.25" />
            <line x1="12" y1="26" x2="44" y2="26" stroke={accentVar} strokeWidth="1.25" />
            <line x1="46.5" y1="22" x2="53.5" y2="22" stroke="var(--border-strong)" strokeWidth="1.15" />
            <path d="M51 19.8 L53.8 22 L51 24.2" stroke="var(--border-strong)" strokeWidth="1.15" />
            <path
              d="M67 12 A10.5 10.5 0 1 1 57.5 18.1"
              stroke={accentVar}
              strokeWidth="1.45"
            />
            <path d="M55.4 21.4 L57.5 18.1 L60.6 20.1" stroke={accentVar} strokeWidth="1.35" />
            <circle cx="67" cy="12" r="1.9" fill={accentVar} />
            <circle cx="77.5" cy="22.5" r="1.7" fill="currentColor" opacity="0.65" />
            <circle cx="67" cy="33" r="1.7" fill="currentColor" opacity="0.65" />
          </>
        );

      case 'gradient-descent':
        return (
          <>
            <ellipse
              cx="52"
              cy="22"
              rx="30"
              ry="14"
              transform="rotate(-14 52 22)"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              opacity="0.7"
            />
            <ellipse
              cx="52"
              cy="22"
              rx="18"
              ry="8.5"
              transform="rotate(-14 52 22)"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              opacity="0.85"
            />
            <path
              d="M12 18 L21 31 L30 16 L38 27 L46 20"
              stroke="var(--border-strong)"
              strokeWidth="1.25"
              strokeDasharray="2.5 2"
            />
            <path
              d="M12 18 Q28 31 52 22"
              stroke={accentVar}
              strokeWidth="1.5"
            />
            <circle cx="12" cy="18" r="2" fill="currentColor" opacity="0.65" />
            <circle cx="52" cy="22" r="2.6" fill={accentVar} />
          </>
        );

      case 'overfitting-weight-decay':
        return (
          <>
            <path d="M10 37 L78 37" stroke="var(--border-strong)" strokeWidth="1.2" />
            <path
              d="M12 13 C24 27, 46 31, 76 33"
              stroke="var(--border-strong)"
              strokeWidth="1.3"
            />
            <path
              d="M12 15 C24 29, 36 27, 44 22 C54 16, 65 11, 76 8"
              stroke={accentVar}
              strokeWidth="1.5"
            />
            <line
              x1="40"
              y1="8"
              x2="40"
              y2="37"
              stroke={accentVar}
              strokeWidth="1.2"
              strokeDasharray="2.5 2.5"
              opacity="0.65"
            />
            <circle cx="40" cy="24.3" r="2.4" fill={accentVar} />
          </>
        );

      case 'inductive-bias':
        return (
          <>
            <line
              x1="10"
              y1="26"
              x2="78"
              y2="16"
              stroke="var(--border-strong)"
              strokeWidth="1.25"
              strokeDasharray="3 2.5"
            />
            <path
              d="M10 29 C22 10, 35 10, 44 22 C53 34, 66 34, 78 14"
              stroke={accentVar}
              strokeWidth="1.5"
            />
            <circle cx="17" cy="20" r="1.9" fill="currentColor" opacity="0.6" />
            <circle cx="29" cy="12.5" r="1.9" fill="currentColor" opacity="0.6" />
            <circle cx="44" cy="22" r="2.1" fill={accentVar} />
            <circle cx="59" cy="31" r="1.9" fill="currentColor" opacity="0.6" />
            <circle cx="71" cy="21" r="1.9" fill="currentColor" opacity="0.6" />
          </>
        );

      case 'evaluation-rigor':
        return (
          <>
            <line
              x1="48"
              y1="6"
              x2="48"
              y2="38"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
            />
            <line x1="14" y1="13" x2="40" y2="13" stroke="var(--border-strong)" strokeWidth="1.3" />
            <line x1="14" y1="10" x2="14" y2="16" stroke="var(--border-strong)" strokeWidth="1.25" />
            <line x1="40" y1="10" x2="40" y2="16" stroke="var(--border-strong)" strokeWidth="1.25" />
            <circle cx="27" cy="13" r="2" fill="currentColor" opacity="0.65" />

            <line x1="34" y1="23" x2="64" y2="23" stroke="var(--border-strong)" strokeWidth="1.3" />
            <line x1="34" y1="20" x2="34" y2="26" stroke="var(--border-strong)" strokeWidth="1.25" />
            <line x1="64" y1="20" x2="64" y2="26" stroke="var(--border-strong)" strokeWidth="1.25" />
            <circle cx="49" cy="23" r="2" fill="currentColor" opacity="0.65" />

            <line x1="51" y1="33" x2="77" y2="33" stroke={accentVar} strokeWidth="1.45" />
            <line x1="51" y1="30" x2="51" y2="36" stroke={accentVar} strokeWidth="1.4" />
            <line x1="77" y1="30" x2="77" y2="36" stroke={accentVar} strokeWidth="1.4" />
            <circle cx="64" cy="33" r="2.4" fill={accentVar} />
          </>
        );

      case 'autodiff-computational-graphs':
        return (
          <>
            <path d="M16 14 L38 14 L60 22 L76 22" stroke="var(--border-strong)" strokeWidth="1.25" />
            <path d="M16 30 L38 30 L60 22" stroke="var(--border-strong)" strokeWidth="1.25" />
            <path d="M16 14 L38 30" stroke="var(--border-strong)" strokeWidth="1.15" opacity="0.65" />
            <path
              d="M72 16 C64 5, 29 5, 19 10"
              stroke={accentVar}
              strokeWidth="1.4"
              strokeDasharray="3 2"
            />
            <path d="M22 7.5 L18.5 10.2 L23 11.5" stroke={accentVar} strokeWidth="1.3" />
            <circle cx="14" cy="14" r="3" stroke="currentColor" strokeWidth="1.25" opacity="0.7" />
            <circle cx="14" cy="30" r="3" stroke="currentColor" strokeWidth="1.25" opacity="0.7" />
            <circle cx="38" cy="14" r="3.2" stroke="var(--border-strong)" strokeWidth="1.25" />
            <circle cx="38" cy="30" r="3.2" stroke="var(--border-strong)" strokeWidth="1.25" />
            <circle cx="60" cy="22" r="3.4" stroke={accentVar} strokeWidth="1.45" />
            <circle cx="76" cy="22" r="2.2" fill={accentVar} />
          </>
        );

      case 'signal-propagation-normalization':
        return (
          <>
            {[16, 34, 52, 70].map((x) => (
              <line
                key={x}
                x1={x}
                y1="9"
                x2={x}
                y2="35"
                stroke="var(--border-strong)"
                strokeWidth="1.2"
                opacity="0.75"
              />
            ))}
            <path
              d="M16 15 C32 7, 56 4, 70 6"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
            />
            <path
              d="M16 29 C32 37, 56 40, 70 38"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
            />
            <path
              d="M16 22 Q25 14 34 22 T52 22 T70 22"
              stroke={accentVar}
              strokeWidth="1.5"
            />
            {[16, 34, 52, 70].map((x) => (
              <circle key={`d-${x}`} cx={x} cy="22" r="2.1" fill={accentVar} />
            ))}
          </>
        );

      case 'optimization-dynamics':
        return (
          <>
            <path
              d="M10 34 C24 34, 34 10, 78 10"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              opacity="0.65"
            />
            <path
              d="M10 40 C30 40, 42 18, 78 18"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              opacity="0.65"
            />
            <path
              d="M10 27 C20 27, 29 5, 78 5"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              opacity="0.45"
            />
            <path
              d="M12 31 C28 31, 37 14, 72 13"
              stroke={accentVar}
              strokeWidth="1.55"
            />
            <circle cx="12" cy="31" r="2" fill="currentColor" opacity="0.65" />
            <circle cx="38" cy="21" r="1.8" fill={accentVar} opacity="0.7" />
            <circle cx="72" cy="13" r="2.5" fill={accentVar} />
          </>
        );

      case 'architectural-inductive-biases':
        return (
          <>
            <rect x="10" y="10" width="24" height="24" rx="2" stroke="var(--border-strong)" strokeWidth="1.2" />
            <line x1="18" y1="10" x2="18" y2="34" stroke="var(--border-strong)" strokeWidth="1.05" opacity="0.75" />
            <line x1="26" y1="10" x2="26" y2="34" stroke="var(--border-strong)" strokeWidth="1.05" opacity="0.75" />
            <line x1="10" y1="18" x2="34" y2="18" stroke="var(--border-strong)" strokeWidth="1.05" opacity="0.75" />
            <line x1="10" y1="26" x2="34" y2="26" stroke="var(--border-strong)" strokeWidth="1.05" opacity="0.75" />
            <rect x="18" y="18" width="8" height="8" stroke="currentColor" strokeWidth="1.3" opacity="0.85" />

            <line x1="44" y1="8" x2="44" y2="36" stroke="var(--border)" strokeWidth="1.15" />

            <path d="M55 15 L75 13 L65 31 Z" stroke={accentVar} strokeWidth="1.35" opacity="0.85" />
            <path d="M55 15 L65 22 L75 13" stroke="var(--border-strong)" strokeWidth="1.15" />
            <circle cx="55" cy="15" r="2.2" fill={accentVar} />
            <circle cx="75" cy="13" r="2.2" fill={accentVar} />
            <circle cx="65" cy="31" r="2.2" fill={accentVar} />
          </>
        );

      case 'transformer-internals':
        return (
          <>
            <line x1="12" y1="34" x2="76" y2="34" stroke="var(--border-strong)" strokeWidth="1.25" />
            <path d="M16 34 Q24 22 32 34" stroke={accentVar} strokeWidth="1.35" opacity="0.75" />
            <path d="M32 34 Q40 22 48 34" stroke={accentVar} strokeWidth="1.35" opacity="0.9" />
            <path d="M16 34 Q32 10 48 34" stroke={accentVar} strokeWidth="1.4" opacity="0.6" />
            <path d="M32 34 Q48 12 64 34" stroke="var(--border-strong)" strokeWidth="1.25" opacity="0.85" />
            <path d="M16 34 Q44 0 72 34" stroke={accentVar} strokeWidth="1.45" />
            {[16, 32, 48, 64, 72].map((x, idx) => (
              <circle
                key={x}
                cx={x}
                cy="34"
                r={idx === 4 ? 2.4 : 1.9}
                fill={idx === 4 ? accentVar : 'currentColor'}
                opacity={idx === 4 ? 1 : 0.65}
              />
            ))}
          </>
        );

      case 'pretraining-scaling-laws':
        return (
          <>
            <path d="M14 8 L14 36 L76 36" stroke="var(--border-strong)" strokeWidth="1.25" />
            <path
              d="M20 11 C32 25, 48 30, 74 33"
              stroke="var(--border-strong)"
              strokeWidth="1.15"
              strokeDasharray="2.5 2"
              opacity="0.7"
            />
            <path
              d="M19 10 L74 32"
              stroke={accentVar}
              strokeWidth="1.5"
            />
            <circle cx="24" cy="12" r="2" fill={accentVar} />
            <circle cx="40" cy="18.4" r="2" fill={accentVar} />
            <circle cx="56" cy="24.8" r="2" fill={accentVar} />
            <circle cx="71" cy="30.8" r="2.2" fill={accentVar} />
          </>
        );

      case 'post-training-reasoning':
        return (
          <>
            <path d="M12 22 L30 22" stroke="var(--border-strong)" strokeWidth="1.35" />
            <path
              d="M30 22 C38 22, 40 10, 52 10 L62 10"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
              opacity="0.7"
            />
            <path
              d="M30 22 C38 22, 40 34, 52 34 L64 34"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
              opacity="0.7"
            />
            <path d="M30 22 L52 22 L73 22" stroke={accentVar} strokeWidth="1.55" />
            <circle cx="12" cy="22" r="2.2" fill="currentColor" opacity="0.65" />
            <circle cx="30" cy="22" r="2.2" fill={accentVar} />
            <circle cx="52" cy="22" r="2.1" fill={accentVar} />
            <circle cx="73" cy="22" r="4.4" stroke={accentVar} strokeWidth="1.2" />
            <circle cx="73" cy="22" r="1.9" fill={accentVar} />
          </>
        );

      case 'generative-ssl':
        return (
          <>
            <circle cx="15" cy="14" r="1.6" fill="currentColor" opacity="0.55" />
            <circle cx="21" cy="24" r="1.5" fill="currentColor" opacity="0.45" />
            <circle cx="14" cy="31" r="1.6" fill="currentColor" opacity="0.55" />
            <circle cx="26" cy="16" r="1.5" fill="currentColor" opacity="0.45" />
            <path d="M31 15 Q42 13 52 16" stroke={accentVar} strokeWidth="1.35" />
            <path d="M29 24 Q41 21 51 22" stroke={accentVar} strokeWidth="1.45" />
            <path d="M28 31 Q41 31 53 28" stroke={accentVar} strokeWidth="1.3" opacity="0.8" />
            <path d="M49 19.6 L52.5 22 L49 24.4" stroke={accentVar} strokeWidth="1.3" />
            <path
              d="M62 11 C74 12, 76 32, 62 33 C69 27, 69 17, 62 11 Z"
              stroke={accentVar}
              strokeWidth="1.45"
            />
          </>
        );

      case 'mdps-value-methods':
        return (
          <>
            <path
              d="M16 32 Q28 32 36 22 Q44 12 70 12"
              stroke={accentVar}
              strokeWidth="1.5"
            />
            <path d="M65.5 9 L70 12 L65.5 15" stroke={accentVar} strokeWidth="1.35" />
            <path
              d="M16 14 Q36 10 46 22 Q54 31 70 31"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
              opacity="0.7"
            />
            <circle cx="16" cy="14" r="2.2" stroke="var(--border-strong)" strokeWidth="1.2" />
            <circle cx="16" cy="32" r="2.4" fill="currentColor" opacity="0.75" />
            <circle cx="36" cy="22" r="2.3" fill={accentVar} />
            <circle cx="70" cy="31" r="2.2" stroke="var(--border-strong)" strokeWidth="1.2" />
            <circle cx="72" cy="12" r="4.6" stroke={accentVar} strokeWidth="1.2" />
            <circle cx="72" cy="12" r="1.9" fill={accentVar} />
          </>
        );

      case 'policy-gradients-ppo':
        return (
          <>
            <rect
              x="34"
              y="7"
              width="20"
              height="30"
              fill={accentVar}
              opacity="0.11"
            />
            <line x1="34" y1="7" x2="34" y2="37" stroke={accentVar} strokeWidth="1.15" strokeDasharray="2.5 2" opacity="0.7" />
            <line x1="54" y1="7" x2="54" y2="37" stroke={accentVar} strokeWidth="1.15" strokeDasharray="2.5 2" opacity="0.7" />
            <line x1="10" y1="36" x2="78" y2="36" stroke="var(--border-strong)" strokeWidth="1.2" />
            <path
              d="M12 36 C24 35, 30 14, 38 14 C46 14, 52 35, 64 36"
              stroke="var(--border-strong)"
              strokeWidth="1.25"
              strokeDasharray="2.5 2"
            />
            <path
              d="M22 36 C34 35, 42 11, 50 11 C58 11, 66 35, 76 36"
              stroke={accentVar}
              strokeWidth="1.5"
            />
          </>
        );

      case 'systems-aware-research':
        return (
          <>
            <path d="M12 8 L12 36 L76 36" stroke="var(--border-strong)" strokeWidth="1.25" />
            <path
              d="M14 34 L45 18 L74 18"
              stroke="var(--border-strong)"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
              opacity="0.75"
            />
            <path d="M14 33 L41 11 L74 11" stroke={accentVar} strokeWidth="1.55" />
            <line
              x1="41"
              y1="11"
              x2="41"
              y2="36"
              stroke={accentVar}
              strokeWidth="1.1"
              strokeDasharray="2 2.5"
              opacity="0.55"
            />
            <circle cx="41" cy="11" r="2.5" fill={accentVar} />
          </>
        );

      case 'research-methodology':
        return (
          <>
            <line x1="14" y1="8" x2="14" y2="36" stroke="var(--border-strong)" strokeWidth="1.25" />
            <line x1="14" y1="14" x2="42" y2="14" stroke="var(--border-strong)" strokeWidth="2.4" opacity="0.65" />
            <line x1="14" y1="22" x2="54" y2="22" stroke="var(--border-strong)" strokeWidth="2.4" opacity="0.85" />
            <line x1="14" y1="30" x2="71" y2="30" stroke={accentVar} strokeWidth="2.6" />
            <circle cx="71" cy="30" r="2.3" fill={accentVar} />
            <line x1="54" y1="18" x2="71" y2="18" stroke={accentVar} strokeWidth="1.15" strokeDasharray="2 2" opacity="0.65" />
            <path d="M68 15.8 L71 18 L68 20.2" stroke={accentVar} strokeWidth="1.15" opacity="0.8" />
          </>
        );

      default:
        return (
          <>
            <ellipse
              cx="44"
              cy="22"
              rx="26"
              ry="12"
              stroke="var(--border-strong)"
              strokeWidth="1.25"
            />
            <circle cx="44" cy="22" r="2.4" fill={accentVar} />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 88 44"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ?? 'w-[84px] h-[42px] shrink-0'}
    >
      {renderPlate()}
    </svg>
  );
};
