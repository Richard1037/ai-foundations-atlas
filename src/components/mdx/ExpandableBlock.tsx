import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { MathText } from '../math/MathText';
import { tr } from '../../lib/i18n';
import { useLocale } from '../../hooks/useLocalizedCurriculum';

interface ExpandableBlockProps {
  variant?: 'intuition' | 'math' | 'frontier';
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const VARIANT_LABEL: Record<
  NonNullable<ExpandableBlockProps['variant']>,
  { en: string; zh: string }
> = {
  intuition: { en: 'Intuition', zh: '直觉理解' },
  math: { en: 'Just-in-time math', zh: '按需数学' },
  frontier: { en: 'Research frontier', zh: '研究前沿' },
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
  const { locale } = useLocale();
  const [open, setOpen] = useState(defaultOpen);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const buttonId = useId();
  const barColor = VARIANT_BAR[variant];
  const label = tr(locale, VARIANT_LABEL[variant].en, VARIANT_LABEL[variant].zh);

  useEffect(() => {
    panelRef.current?.toggleAttribute('inert', !open);
  }, [open]);

  return (
    <div
      className="ui-transition my-3 rounded-r-lg border-l-[3px] bg-[var(--surface)]/60 overflow-hidden"
      style={{ borderLeftColor: barColor }}
    >
      <button
        id={buttonId}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="ui-transition w-full text-left px-4 py-3 cursor-pointer flex items-center justify-between gap-3 bg-transparent border-0 hover:bg-[var(--surface-elevated)]/70"
      >
        <span className="min-w-0">
          <span className="text-[13px] font-medium text-[var(--muted)] mr-1.5">
            {label}
            {tr(locale, ': ', '：')}
          </span>
          <span className="text-[14px] font-semibold text-[var(--fg)]">
            <MathText text={title} />
          </span>
        </span>
        <ChevronRight
          className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none ${
            open ? 'rotate-90 text-[var(--fg)]' : ''
          }`}
        />
      </button>

      <div
        ref={panelRef}
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        aria-hidden={!open}
        className="atlas-accordion-panel"
        data-open={open ? 'true' : 'false'}
      >
        <div className="overflow-hidden min-h-0">
          <div className="px-4 pt-3 pb-4 border-t border-[var(--border)]/55 text-[14.5px] leading-[1.7] text-[var(--fg)]/90 space-y-2.5">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
