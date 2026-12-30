import React, { useState } from 'react';
import { MathText } from '../math/MathText';

interface ConceptTermProps {
  label: string;
  definition: string;
  children?: React.ReactNode;
}

export const ConceptTerm: React.FC<ConceptTermProps> = ({ label, definition, children }) => {
  const [open, setOpen] = useState(false);

  return (
    <span className="inline">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="ui-transition inline p-0 bg-transparent border-0 border-b border-dotted border-[var(--accent)] text-[var(--fg)] font-medium hover:text-[var(--accent)] cursor-pointer"
        title="Click to toggle English definition"
      >
        <MathText text={label} />
      </button>
      {open && (
        <span
          role="note"
          className="block my-2.5 px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-[13px] leading-relaxed text-[var(--muted)]"
        >
          <span className="font-semibold text-[var(--fg)]">
            <MathText text={label} />:{' '}
          </span>
          <MathText text={definition} />
          {children && <span className="block mt-1.5">{children}</span>}
        </span>
      )}
    </span>
  );
};
