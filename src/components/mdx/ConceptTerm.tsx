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
        className={`ui-transition inline p-0 bg-transparent border-0 underline decoration-1 underline-offset-[4px] text-[var(--fg)] font-medium hover:text-[var(--accent)] hover:decoration-solid hover:decoration-[var(--accent)] cursor-pointer ${
          open
            ? 'decoration-solid decoration-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]/45 rounded-[2px] px-0.5 -mx-0.5'
            : 'decoration-dotted decoration-[var(--accent)]/80'
        }`}
        title="Click to toggle definition"
      >
        <MathText text={label} />
      </button>
      {open && (
        <span
          role="note"
          className="atlas-reveal block my-3 pl-4 pr-3.5 py-2.5 border-l-2 border-[var(--accent)] bg-[var(--surface)]/75 rounded-r-md text-[13.5px] leading-[1.62] text-[var(--muted)]"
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
