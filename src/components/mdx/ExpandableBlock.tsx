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
      className="my-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
    >
      <summary className="ui-transition px-4 py-3 cursor-pointer flex items-center justify-between gap-3 hover:bg-[var(--surface-elevated)] select-none">
        <span className="flex items-center gap-3 min-w-0">
          <span
            className="w-1 h-4 rounded-full shrink-0"
            style={{ backgroundColor: VARIANT_BAR[variant] }}
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="text-[13px] font-medium text-[var(--muted)] mr-2">
              {VARIANT_LABEL[variant]}:
            </span>
            <span className="text-[14px] font-semibold text-[var(--fg)]">
              <MathText text={title} />
            </span>
          </span>
        </span>
        <ChevronRight className="chevron-icon w-4 h-4 text-[var(--muted)] shrink-0" />
      </summary>
      <div className="px-4 pb-4 pt-3 border-t border-[var(--border)] bg-[var(--bg)]/45 text-[14px] leading-relaxed text-[var(--muted)] space-y-2.5">
        {children}
      </div>
    </details>
  );
};
