import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { ConceptExplainer } from '../../types/curriculum';
import { MathText } from '../math/MathText';

interface ConceptAccordionProps {
  concepts: ConceptExplainer[];
  heading?: string;
  accentColor?: string;
}

export const ConceptAccordion: React.FC<ConceptAccordionProps> = ({
  concepts,
  heading = 'Key Concepts',
  accentColor = 'var(--accent)',
}) => {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const panelRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    for (const item of concepts) {
      const el = panelRefs.current[item.id];
      el?.toggleAttribute('inert', !openIds[item.id]);
    }
  }, [concepts, openIds]);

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

  return (
    <section
      id="key-concepts"
      data-outline-section="true"
      className="pt-8 border-t border-[var(--border)] space-y-3"
      aria-label={heading}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-[23px] font-medium tracking-[-0.02em] leading-[1.28] text-[var(--fg)] m-0">
          {heading}
        </h2>
        <button
          type="button"
          onClick={toggleAll}
          className="ui-transition text-[13px] font-medium text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer bg-transparent border-0 p-0"
        >
          {allExpanded ? 'Collapse all' : 'Expand all'}
        </button>
      </div>

      <p className="text-[13.5px] text-[var(--muted)] m-0 max-w-[65ch]">
        Concise definitions with expandable intuition and research significance.
      </p>

      <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {concepts.map((item) => {
          const isOpen = Boolean(openIds[item.id]);
          const buttonId = `concept-trigger-${item.id}`;
          const panelId = `concept-panel-${item.id}`;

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
                      <strong className="text-[var(--fg)] font-semibold">Why it matters in research: </strong>
                      <MathText text={item.whyItMatters} />
                    </p>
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
