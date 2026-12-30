import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { MODULES, STAGES } from '../data/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import { MathText } from '../components/math/MathText';

export const RoadmapPage: React.FC = () => {
  const { state } = useStudyStore();

  const totalModules = MODULES.length;
  const completedModules = MODULES.filter((m) => state.completedModules.includes(m.id)).length;
  const liveCount = MODULES.filter((m) => m.status === 'live').length;
  const totalLabs = MODULES.filter((m) => m.codeExercise).length;
  const completedLabs = MODULES.filter(
    (m) => m.codeExercise && state.completedLabs.includes(m.codeExercise.id)
  ).length;
  const totalConcepts = MODULES.reduce((acc, m) => acc + m.keyConcepts.length, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      {/* Direct-to-content header & compact telemetry */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-[65ch]">
            <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-tight text-[var(--fg)] m-0">
              AI Research Foundations Atlas
            </h1>
            <p className="text-[15px] leading-relaxed text-[var(--muted)] m-0">
              A code-first, visual-first learning workbench built for general AI research. Understand intuition and geometry live, open math derivations only when needed, verify every core idea with runnable Python checks, and sync your English research log privately via GitHub Gist.
            </p>
          </div>
          <Link
            to="/module/gradient-descent"
            className="ui-transition inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[14px] font-medium hover:opacity-90 whitespace-nowrap"
          >
            Start Stage 1
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Clean single-line progress ledger */}
        <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center gap-x-8 gap-y-2 text-[13px] text-[var(--muted)] tabular-nums">
          <span>
            Modules completed:{' '}
            <strong className="font-mono text-[var(--fg)]">
              {completedModules} / {totalModules}
            </strong>
          </span>
          <span>
            Live interactive modules:{' '}
            <strong className="font-mono text-[var(--fg)]">
              {liveCount} / {totalModules}
            </strong>
          </span>
          <span>
            Code labs verified:{' '}
            <strong className="font-mono text-[var(--fg)]">
              {completedLabs} / {totalLabs}
            </strong>
          </span>
          <span>
            Collapsible English concepts:{' '}
            <strong className="font-mono text-[var(--fg)]">{totalConcepts}</strong>
          </span>
          <span>
            Research log entries:{' '}
            <strong className="font-mono text-[var(--fg)]">{state.researchLogs.length}</strong>
          </span>
        </div>
      </section>

      {/* 4-Stage Interactive Curriculum Grid */}
      <div className="space-y-10">
        {STAGES.map((stage) => {
          const stageModules = MODULES.filter((m) => m.stageId === stage.id);
          const stageDone = stageModules.filter((m) => state.completedModules.includes(m.id)).length;
          return (
            <section key={stage.id} className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="text-[20px] font-semibold tracking-tight text-[var(--fg)] m-0">
                    Stage {stage.order}: {stage.title}
                  </h2>
                  <span className="text-[13px] text-[var(--muted)]">{stage.duration}</span>
                </div>
                <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
                  {stage.status === 'live'
                    ? `${stageModules.filter((m) => m.status === 'live').length} live modules`
                    : 'Syllabus skeleton'}{' '}
                  · {stageDone}/{stageModules.length}
                </span>
              </div>

              <p className="text-[14px] text-[var(--muted)] m-0 max-w-[65ch]">
                {stage.summary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stageModules.map((mod) => {
                  const isDone = state.completedModules.includes(mod.id);
                  return (
                    <Link
                      key={mod.id}
                      to={`/module/${mod.slug}`}
                      className="ui-transition group rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] p-5 flex flex-col justify-between gap-4 no-underline"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-[16px] font-semibold text-[var(--fg)] leading-snug m-0 group-hover:text-[var(--accent)] ui-transition">
                            {mod.order} {mod.title}
                          </h3>
                          {isDone ? (
                            <CheckCircle2 className="w-4.5 h-4.5 text-[var(--plot-3)] shrink-0 mt-0.5" aria-label="Completed" />
                          ) : (
                            <Circle className="w-4.5 h-4.5 text-[var(--border-strong)] shrink-0 mt-0.5" aria-label="Not completed" />
                          )}
                        </div>
                        <p className="text-[13px] text-[var(--muted)] leading-relaxed m-0">
                          <MathText text={mod.subtitle} />
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border)] text-[12px] text-[var(--muted)] tabular-nums">
                        <span>
                          {mod.status === 'live'
                            ? 'Live lab · Code lab · Zero-hunting sources'
                            : 'Syllabus skeleton · Primary sources'}
                        </span>
                        <span className="font-mono">
                          {mod.keyConcepts.length} concepts · {mod.estimatedTime}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
