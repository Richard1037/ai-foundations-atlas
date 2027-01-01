import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronRight, Languages } from 'lucide-react';
import { MathText } from '../math/MathText';
import { tr } from '../../lib/i18n';
import { useLocale } from '../../hooks/useLocalizedCurriculum';

interface ConceptTermProps {
  label: string;
  definition: string;
  zhTerm?: string;
  zhNote?: string;
  children?: React.ReactNode;
}

export const ConceptTerm: React.FC<ConceptTermProps> = ({
  label,
  definition,
  zhTerm,
  zhNote,
  children,
}) => {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [zhOpen, setZhOpen] = useState(false);
  const zhPanelRef = useRef<HTMLSpanElement | null>(null);
  const uid = useId();
  const zhButtonId = `concept-term-zh-trigger-${uid}`;
  const zhPanelId = `concept-term-zh-panel-${uid}`;
  const hasZhGloss = locale !== 'zh' && Boolean(zhTerm || zhNote);

  useEffect(() => {
    zhPanelRef.current?.toggleAttribute('inert', !(open && zhOpen));
  }, [open, zhOpen]);

  return (
    <span className="inline">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`ui-transition inline p-0 bg-transparent border-0 underline decoration-1 underline-offset-[4px] text-[var(--fg)] font-medium hover:text-[var(--accent)] hover:decoration-solid hover:decoration-[var(--accent)] cursor-pointer rounded-[2px] ${
          open
            ? 'decoration-solid decoration-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]/45 px-0.5 -mx-0.5'
            : 'decoration-dotted decoration-[var(--accent)]/80'
        }`}
        title={tr(locale, 'Click to toggle definition', '点击展开或收起定义')}
      >
        <MathText text={label} />
      </button>
      {open && (
        <span
          role="note"
          className="atlas-reveal block my-3 pl-4 pr-3.5 py-2.5 border-l-2 border-[var(--accent)] bg-[var(--surface)]/75 rounded-r-md text-[13.5px] leading-[1.62] text-[var(--muted)]"
        >
          <span className="font-semibold text-[var(--fg)]">
            <MathText text={label} />
            {tr(locale, ': ', '：')}
          </span>
          <MathText text={definition} />
          {children && <span className="block mt-1.5">{children}</span>}
          {hasZhGloss && (
            <span className="block mt-2 pt-2 border-t border-[var(--border)]/70">
              <button
                id={zhButtonId}
                type="button"
                onClick={() => setZhOpen((v) => !v)}
                aria-expanded={zhOpen}
                aria-controls={zhPanelId}
                className="ui-transition inline-flex items-center gap-1.5 rounded-sm px-1 -mx-1 py-0.5 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer bg-transparent border-0"
              >
                <Languages className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>中文释义</span>
                <ChevronRight
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                    zhOpen ? 'rotate-90 text-[var(--accent)]' : ''
                  }`}
                />
              </button>
              <span
                ref={zhPanelRef}
                id={zhPanelId}
                aria-labelledby={zhButtonId}
                aria-hidden={!zhOpen}
                className="atlas-accordion-panel"
                data-open={zhOpen ? 'true' : 'false'}
              >
                <span className="overflow-hidden min-h-0 block">
                  <span className="block pt-1.5 space-y-1 text-[13.5px] leading-[1.62]">
                    {zhTerm && (
                      <span className="block font-semibold text-[var(--fg)]">
                        <MathText text={zhTerm} />
                      </span>
                    )}
                    {zhNote && (
                      <span className="block text-[var(--muted)]">
                        <MathText text={zhNote} />
                      </span>
                    )}
                  </span>
                </span>
              </span>
            </span>
          )}
        </span>
      )}
    </span>
  );
};
