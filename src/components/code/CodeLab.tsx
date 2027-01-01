import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Code2 } from 'lucide-react';
import type { CodeExercise } from '../../types/curriculum';
import { localizeDifficulty, tr } from '../../lib/i18n';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { useStudyStore } from '../../store/useStudyStore';
import { MathText } from '../math/MathText';

interface CodeLabCardProps {
  moduleSlug: string;
  moduleOrder: string;
  exercise: CodeExercise;
  accentColor?: string;
}

export const CodeLabCard: React.FC<CodeLabCardProps> = ({
  moduleSlug,
  moduleOrder,
  exercise,
  accentColor = 'var(--accent)',
}) => {
  const { state } = useStudyStore();
  const { locale } = useLocale();
  const done = state.completedLabs.includes(exercise.id);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLElement>) => {
    e.currentTarget.style.removeProperty('--mx');
    e.currentTarget.style.removeProperty('--my');
  };

  return (
    <section
      id="code-lab"
      data-outline-section="true"
      aria-label={tr(locale, `Code Lab ${moduleOrder}`, `代码实验 ${moduleOrder}`)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="atlas-spotlight scroll-mt-24 relative overflow-hidden rounded-xl border border-[var(--border-strong)] border-l-[3px] bg-[var(--surface)] px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
      style={{ borderLeftColor: accentColor }}
    >
      <div className="relative z-[1] space-y-2 min-w-0">
        <h2
          data-outline-label={tr(locale, 'Code Lab', '代码实验')}
          className="font-display text-[20px] font-medium tracking-[-0.015em] text-[var(--fg)] m-0 leading-[1.25]"
        >
          <MathText text={exercise.title} />
        </h2>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[var(--muted)] tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg)]/90">
            <Code2 className="w-3.5 h-3.5" style={{ color: accentColor }} />
            {tr(locale, `Code Lab ${moduleOrder}`, `代码实验 ${moduleOrder}`)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{localizeDifficulty(locale, exercise.difficulty)}</span>
          <span aria-hidden="true">·</span>
          <span>
            {exercise.estimatedMinutes} {tr(locale, 'min', '分钟')}
          </span>
          {done && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[var(--plot-3)] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 atlas-check-pop" />
                {tr(locale, 'Verified', '已完成')}
              </span>
            </>
          )}
        </div>

        <p className="text-[13.5px] text-[var(--muted)] m-0 leading-relaxed max-w-[60ch]">
          <MathText text={exercise.goal} />
        </p>
      </div>

      <Link
        to={`/module/${moduleSlug}/lab`}
        className="group relative z-[1] ui-transition inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium hover:opacity-90 whitespace-nowrap shrink-0 no-underline"
      >
        {tr(locale, 'Open Code Lab', '打开代码实验')}
        <ArrowRight className="w-4 h-4 transition-transform duration-200 ease-out group-hover:translate-x-[2px] motion-reduce:transition-none" />
      </Link>
    </section>
  );
};
