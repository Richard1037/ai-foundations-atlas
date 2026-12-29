import React, { useState } from 'react';
import { Check, Copy, ChevronRight } from 'lucide-react';
import type { CodeExercise } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';

interface CodeLabProps {
  exercise: CodeExercise;
}

export const CodeLab: React.FC<CodeLabProps> = ({ exercise }) => {
  const { state, toggleLab } = useStudyStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const done = state.completedLabs.includes(exercise.id);

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // Clipboard may be restricted in headless contexts
    }
  };

  return (
    <section
      aria-label={`Code Lab: ${exercise.title}`}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-4 border-b border-[var(--border)] flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2 className="text-[18px] font-semibold tracking-tight text-[var(--fg)] m-0">
            Code Lab: {exercise.title}
          </h2>
          <p className="text-[13px] text-[var(--muted)] m-0 max-w-[65ch]">
            {exercise.goal} ({exercise.estimatedMinutes} min)
          </p>
        </div>

        <label className="flex items-center gap-2 text-[13px] text-[var(--muted)] cursor-pointer select-none whitespace-nowrap pt-0.5">
          <input
            type="checkbox"
            checked={done}
            onChange={() => toggleLab(exercise.id)}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={`w-4 h-4 rounded flex items-center justify-center border ui-transition ${
              done
                ? 'bg-[var(--plot-3)] border-[var(--plot-3)] text-[var(--accent-fg)]'
                : 'border-[var(--border-strong)] bg-[var(--bg)]'
            }`}
          >
            {done && <Check className="w-3 h-3 stroke-[2.5]" />}
          </span>
          <span className={done ? 'text-[var(--fg)] font-medium' : ''}>
            {done ? 'Lab complete' : 'Mark lab complete'}
          </span>
        </label>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {/* Starter Code */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[var(--fg)] m-0">Starter Code (Python / NumPy)</h3>
            <button
              type="button"
              onClick={() => copyText(exercise.starterCode, 'starter')}
              className="ui-transition inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer"
            >
              {copiedId === 'starter' ? <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === 'starter' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="m-0 p-3.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto text-[12.5px] leading-relaxed text-[var(--fg)] font-mono">
            <code>{exercise.starterCode}</code>
          </pre>
        </div>

        {/* Deterministic Sample I/O */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="text-[13px] font-semibold text-[var(--fg)]">Sample Input</div>
            <pre className="m-0 p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto text-[12.5px] leading-relaxed text-[var(--muted)] font-mono">
              <code>{exercise.sampleIO.input}</code>
            </pre>
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="text-[13px] font-semibold text-[var(--fg)]">Expected Output (Verified)</div>
            <pre className="m-0 p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto text-[12.5px] leading-relaxed text-[var(--plot-3)] font-mono">
              <code>{exercise.sampleIO.expectedOutput}</code>
            </pre>
          </div>
        </div>

        {/* Runnable Self-Check Assertions */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[var(--fg)] m-0">Self-Check Assertions</h3>
            <button
              type="button"
              onClick={() => copyText(exercise.assertions, 'assert')}
              className="ui-transition inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer"
            >
              {copiedId === 'assert' ? <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === 'assert' ? 'Copied' : 'Copy assertions'}
            </button>
          </div>
          <pre className="m-0 p-3.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto text-[12.5px] leading-relaxed text-[var(--fg)] font-mono">
            <code>{exercise.assertions}</code>
          </pre>
        </div>

        {/* Collapsible Reference Solution */}
        <details className="rounded-lg border border-[var(--border)] bg-[var(--bg)]/50 overflow-hidden">
          <summary className="ui-transition px-4 py-3 cursor-pointer flex items-center justify-between gap-2 text-[14px] font-semibold text-[var(--fg)] hover:bg-[var(--surface-elevated)] select-none">
            <span>Reference Solution (Try it yourself first)</span>
            <ChevronRight className="chevron-icon w-4 h-4 text-[var(--muted)] shrink-0" />
          </summary>
          <div className="p-3.5 pt-2 border-t border-[var(--border)] space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => copyText(exercise.referenceSolution, 'ref')}
                className="ui-transition inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer"
              >
                {copiedId === 'ref' ? <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'ref' ? 'Copied' : 'Copy solution'}
              </button>
            </div>
            <pre className="m-0 p-3.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto text-[12.5px] leading-relaxed text-[var(--fg)] font-mono">
              <code>{exercise.referenceSolution}</code>
            </pre>
          </div>
        </details>

        {/* Research Extension */}
        <p className="m-0 text-[13px] leading-relaxed text-[var(--muted)] border-t border-[var(--border)] pt-3.5 max-w-[65ch]">
          <strong className="text-[var(--fg)] font-semibold">Research extension: </strong>
          {exercise.researchExtension}
        </p>
      </div>
    </section>
  );
};
