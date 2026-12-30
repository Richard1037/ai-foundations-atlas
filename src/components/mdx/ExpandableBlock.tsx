import React from 'react';
import { ChevronRight } from 'lucide-react';
import { MathText } from '../math/MathText';

interface ExpandableBlockProps {
  variant?: 'intuition' | 'math' | 'frontier';
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const VARIANT_LABEL: Record<NonNullable<ExpandableBlockProps['variant']>, string> = {
  intuition: 'Intuition',
  math: 'Just-in-Time Math',
  frontier: 'Research Frontier',
};

const VARIANT_BAR: Record<NonNullable<ExpandableBlockProps['variant']>, string> = {
  intuition: 'var(--plot-1)',
  math: 'var(--plot-3)',
  frontier: 'var(--plot-4)',
};

export const ExpandableBlock: React.FC<ExpandableBlockProps> = ({
  variant = 'intuition',
  title,
  defaultOpen = false,
  children,
}) => {
  return (
    <details
      open={defaultOpen}
      className="my-2.5 rounded-lg border border-[var(--border)]/75 bg-[var(--surface)]/45 overflow-hidden"
    >
      <summary className="ui-transition px-4 py-2.5 cursor-pointer flex items-center justify-between gap-3 hover:bg-[var(--surface-elevated)]/60 select-none">
        <span className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-[3px] h-4 rounded-full shrink-0"
            style={{ backgroundColor: VARIANT_BAR[variant] }}
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="text-[12.5px] font-medium text-[var(--muted)] mr-1.5">
              {VARIANT_LABEL[variant]}:
            </span>
            <span className="text-[14px] font-semibold text-[var(--fg)]">
              <MathText text={title} />
            </span>
          </span>
        </span>
        <ChevronRight className="chevron-icon w-4 h-4 text-[var(--muted)] shrink-0" />
      </summary>
      <div className="px-4 py-3.5 border-t border-[var(--border)]/65 bg-transparent text-[14.5px] leading-[1.7] text-[var(--fg)]/90 space-y-2.5">
        {children}
      </div>
    </details>
  );
};
