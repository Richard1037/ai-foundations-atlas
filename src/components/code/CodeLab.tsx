import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Code2 } from 'lucide-react';
import type { CodeExercise } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';
import { MathText } from '../math/MathText';

interface CodeLabCardProps {
  moduleSlug: string;
  moduleOrder: string;
  exercise: CodeExercise;
}

export const CodeLabCard: React.FC<CodeLabCardProps> = ({
  moduleSlug,
  moduleOrder,
  exercise,
}) => {
  const { state } = useStudyStore();
  const done = state.completedLabs.includes(exercise.id);

  return (
    <section
      aria-label={`Code Lab ${moduleOrder}`}
      className="rounded-xl border border-[var(--border-strong)] border-l-[3px] border-l-[var(--accent)] bg-[var(--surface)] px-5 py-[18px] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[var(--muted)] tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg)]">
            <Code2 className="w-3.5 h-3.5 text-[var(--accent)]" />
            Code Lab {moduleOrder}
          </span>
          <span>·</span>
          <span>{exercise.difficulty}</span>
          <span>·</span>
          <span>{exercise.estimatedMinutes} min</span>
          {done && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[var(--plot-3)] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified
              </span>
            </>
          )}
        </div>

        <h2 className="text-[16px] font-semibold tracking-tight text-[var(--fg)] m-0 leading-snug">
          <MathText text={exercise.title} />
        </h2>

        <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed max-w-[60ch]">
          <MathText text={exercise.goal} />
        </p>
      </div>

      <Link
        to={`/module/${moduleSlug}/lab`}
        className="ui-transition inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium hover:opacity-90 whitespace-nowrap shrink-0 no-underline"
      >
        Open Code Lab
        <ArrowRight className="w-4 h-4" />
      </Link>
    </section>
  );
};
