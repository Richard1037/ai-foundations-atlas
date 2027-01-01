import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Languages } from 'lucide-react';
import type { ConceptExplainer } from '../../types/curriculum';
import { tr } from '../../lib/i18n';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { MathText } from '../math/MathText';

interface ConceptAccordionProps {
  concepts: ConceptExplainer[];
  heading?: string;
  accentColor?: string;
}

export const ConceptAccordion: React.FC<ConceptAccordionProps> = ({
  concepts,
  heading,
  accentColor = 'var(--accent)',
}) => {
  const { locale } = useLocale();
  const resolvedHeading = heading ?? tr(locale, 'Key Concepts', '核心概念');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [openZhIds, setOpenZhIds] = useState<Record<string, boolean>>({});
  const panelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const zhPanelRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    for (const item of concepts) {
      const el = panelRefs.current[item.id];
      el?.toggleAttribute('inert', !openIds[item.id]);
      const zhEl = zhPanelRefs.current[item.id];
      zhEl?.toggleAttribute('inert', !(openIds[item.id] && openZhIds[item.id]));
    }
  }, [concepts, openIds, openZhIds]);

  if (!concepts.length) return null;

  const allExpanded = concepts.every((c) => Boolean(openIds[c.id]));

  const toggleAll = () => {
    if (allExpanded) {
      setOpenIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const c of concepts) next[c.id] = true;
      setOpenIds(next);
    }
  };

  const toggleOne = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleZh = (id: string) => {
    setOpenZhIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="key-concepts"
      data-outline-section="true"
      className="pt-8 border-t border-[var(--border)] space-y-3"
      aria-label={resolvedHeading}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-[23px] font-medium tracking-[-0.02em] leading-[1.28] text-[var(--fg)] m-0">
          {resolvedHeading}
        </h2>
        <button
          type="button"
          onClick={toggleAll}
          className="ui-transition text-[13px] font-medium text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer bg-transparent border-0 p-0"
        >
          {allExpanded
            ? tr(locale, 'Collapse all', '全部收起')
            : tr(locale, 'Expand all', '全部展开')}
        </button>
      </div>

      <p className="text-[13.5px] text-[var(--muted)] m-0 max-w-[65ch]">
        {tr(
          locale,
          'Concise definitions with expandable intuition and research significance.',
          '简洁定义，可展开查看直觉解释与研究意义。'
        )}
      </p>

      <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {concepts.map((item) => {
          const isOpen = Boolean(openIds[item.id]);
          const zhOpen = Boolean(openZhIds[item.id]);
          const hasZhGloss = locale !== 'zh' && Boolean(item.zhTerm || item.zhNote);
          const buttonId = `concept-trigger-${item.id}`;
          const panelId = `concept-panel-${item.id}`;
          const zhButtonId = `concept-zh-trigger-${item.id}`;
          const zhPanelId = `concept-zh-panel-${item.id}`;

          return (
            <div key={item.id}>
              <button
                id={buttonId}
                type="button"
                onClick={() => toggleOne(item.id)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="ui-transition w-full text-left px-2 sm:px-3 py-3.5 flex items-start justify-between gap-3 hover:bg-[var(--surface)]/60 cursor-pointer bg-transparent border-0"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[15px] font-semibold text-[var(--fg)] leading-snug">
                    <MathText text={item.term} />
                  </div>
                  <div className="text-[13.5px] text-[var(--muted)] leading-snug">
                    <MathText text={item.oneLiner} />
                  </div>
                </div>
                <ChevronRight
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 mt-1 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                    isOpen ? 'rotate-90' : 'text-[var(--muted)]'
                  }`}
                  style={isOpen ? { color: accentColor } : undefined}
                />
              </button>

              <div
                ref={(el) => {
                  panelRefs.current[item.id] = el;
                }}
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                aria-hidden={!isOpen}
                className="atlas-accordion-panel"
                data-open={isOpen ? 'true' : 'false'}
              >
                <div className="overflow-hidden min-h-0">
                  <div
                    className="bg-[var(--surface)]/60 px-4 py-3.5 border-l-2 space-y-2.5 text-[14.5px] leading-[1.68]"
                    style={{ borderLeftColor: accentColor }}
                  >
                    <p className="text-[var(--fg)] m-0 max-w-[65ch]">
                      <MathText text={item.explanation} />
                    </p>
                    <p className="text-[13.5px] text-[var(--muted)] m-0 max-w-[65ch]">
                      <strong className="text-[var(--fg)] font-semibold">
                        {tr(locale, 'Why it matters in research: ', '研究意义：')}
                      </strong>
                      <MathText text={item.whyItMatters} />
                    </p>
                    {hasZhGloss && (
                      <div className="pt-2 border-t border-[var(--border)]/70">
                        <button
                          id={zhButtonId}
                          type="button"
                          onClick={() => toggleZh(item.id)}
                          aria-expanded={zhOpen}
                          aria-controls={zhPanelId}
                          className="ui-transition inline-flex items-center gap-1.5 rounded-sm px-1 -mx-1 py-0.5 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer bg-transparent border-0"
                        >
                          <Languages className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>中文释义</span>
                          <ChevronRight
                            aria-hidden="true"
                            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                              zhOpen ? 'rotate-90' : ''
                            }`}
                            style={zhOpen ? { color: accentColor } : undefined}
                          />
                        </button>
                        <div
                          ref={(el) => {
                            zhPanelRefs.current[item.id] = el;
                          }}
                          id={zhPanelId}
                          aria-labelledby={zhButtonId}
                          aria-hidden={!zhOpen}
                          className="atlas-accordion-panel"
                          data-open={zhOpen ? 'true' : 'false'}
                        >
                          <div className="overflow-hidden min-h-0">
                            <div className="pt-2 space-y-1 text-[13.5px] leading-[1.68] max-w-[65ch]">
                              {item.zhTerm && (
                                <div className="font-semibold text-[var(--fg)] leading-snug">
                                  <MathText text={item.zhTerm} />
                                </div>
                              )}
                              {item.zhNote && (
                                <p className="text-[var(--muted)] m-0">
                                  <MathText text={item.zhNote} />
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
