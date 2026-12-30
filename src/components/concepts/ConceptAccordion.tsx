import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { ConceptExplainer } from '../../types/curriculum';
import { MathText } from '../math/MathText';

interface ConceptAccordionProps {
  concepts: ConceptExplainer[];
  heading?: string;
}

export const ConceptAccordion: React.FC<ConceptAccordionProps> = ({
  concepts,
  heading = 'Key Concepts',
}) => {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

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
    <section className="space-y-3" aria-label={heading}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[18px] font-semibold tracking-tight text-[var(--fg)] m-0">
          {heading}
        </h2>
        <button
          type="button"
          onClick={toggleAll}
          className="ui-transition text-[13px] font-medium text-[var(--accent)] hover:underline cursor-pointer bg-transparent border-0 p-0"
        >
          {allExpanded ? 'Collapse all' : 'Expand all'}
        </button>
      </div>

      <p className="text-[13px] text-[var(--muted)] m-0 max-w-[65ch]">
        Concise English definitions with expandable intuition and research significance.
      </p>

      <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl bg-[var(--surface)] overflow-hidden">
        {concepts.map((item) => {
          const isOpen = Boolean(openIds[item.id]);
          return (
            <div key={item.id}>
              <button
                type="button"
                onClick={() => toggleOne(item.id)}
                aria-expanded={isOpen}
                className="ui-transition w-full text-left px-4 py-3.5 flex items-start justify-between gap-3 hover:bg-[var(--surface-elevated)] cursor-pointer bg-transparent border-0"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[15px] font-semibold text-[var(--fg)] leading-snug">
                    <MathText text={item.term} />
                  </div>
                  <div className="text-[13px] text-[var(--muted)] leading-snug">
                    <MathText text={item.oneLiner} />
                  </div>
                </div>
                <ChevronRight
                  className={`w-4 h-4 text-[var(--muted)] shrink-0 mt-1 transition-transform duration-200 ${
                    isOpen ? 'rotate-90 text-[var(--accent)]' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-1 border-t border-[var(--border)] bg-[var(--bg)]/45 space-y-2.5 text-[14px] leading-relaxed">
                  <p className="text-[var(--fg)] m-0 max-w-[65ch]">
                    <MathText text={item.explanation} />
                  </p>
                  <p className="text-[13px] text-[var(--muted)] m-0 max-w-[65ch]">
                    <strong className="text-[var(--fg)] font-semibold">Why it matters in research: </strong>
                    <MathText text={item.whyItMatters} />
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
