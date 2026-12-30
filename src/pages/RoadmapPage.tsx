import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { MODULES, STAGES } from '../data/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import { MathText } from '../components/math/MathText';

export const RoadmapPage: React.FC = () => {
  const { state } = useStudyStore();
  const [selectedStage, setSelectedStage] = useState<'all' | string>('all');

  const totalModules = MODULES.length;
  const completedModules = MODULES.filter((m) => state.completedModules.includes(m.id)).length;
  const totalLabs = MODULES.filter((m) => m.codeExercise).length;
  const completedLabs = MODULES.filter(
    (m) => m.codeExercise && state.completedLabs.includes(m.codeExercise.id)
  ).length;

  const visibleStages =
    selectedStage === 'all' ? STAGES : STAGES.filter((stage) => stage.id === selectedStage);

  const filterTabClass = (active: boolean) =>
    `ui-transition whitespace-nowrap shrink-0 px-0 pt-0 pb-2.5 text-[13.5px] border-b-2 cursor-pointer bg-transparent ${
      active
        ? 'border-[var(--accent)] text-[var(--fg)] font-semibold'
        : 'border-transparent text-[var(--muted)] font-medium hover:text-[var(--fg)]'
    }`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Direct-to-content masthead & stage filter bar */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-[65ch]">
            <h1 className="text-[32px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.12] text-[var(--fg)] m-0">
              AI Research Foundations Atlas
            </h1>
            <p className="text-[15.5px] leading-relaxed text-[var(--muted)] m-0">
              Explore AI foundations visually, unfold math derivations on demand, verify every idea with runnable Python labs, and track notes privately.
            </p>
          </div>
          <Link
            to="/module/gradient-descent"
            className="ui-transition inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[14px] font-medium hover:opacity-90 whitespace-nowrap no-underline shrink-0"
          >
            Start Stage 1
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Stage filter tabs + compact 2-number progress readout */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 sm:gap-6 sm:border-b sm:border-[var(--border)]">
          <div
            className="flex items-center gap-4 sm:gap-5 overflow-x-auto shadow-[inset_0_-1px_0_var(--border)] sm:shadow-none sm:-mb-px"
            role="tablist"
            aria-label="Filter roadmap by stage"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedStage === 'all'}
              onClick={() => setSelectedStage('all')}
              className={filterTabClass(selectedStage === 'all')}
            >
              All stages
            </button>
            {STAGES.map((stage) => {
              const isActive = selectedStage === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedStage(stage.id)}
                  className={filterTabClass(isActive)}
                >
                  Stage {stage.order}
                </button>
              );
            })}
          </div>

          <div className="pt-1 sm:pt-0 sm:pb-2.5 text-[13px] text-[var(--muted)] tabular-nums whitespace-nowrap">
            Modules{' '}
            <strong className="font-mono font-semibold text-[var(--fg)]">
              {completedModules}/{totalModules}
            </strong>
            <span className="mx-2 text-[var(--border-strong)]" aria-hidden="true">
              ·
            </span>
            Labs{' '}
            <strong className="font-mono font-semibold text-[var(--fg)]">
              {completedLabs}/{totalLabs}
            </strong>
          </div>
        </div>
      </section>

      {/* 4-Stage Interactive Curriculum Grid */}
      <div className="space-y-12" role="tabpanel">
        {visibleStages.map((stage) => {
          const stageModules = MODULES.filter((m) => m.stageId === stage.id);
          const stageDone = stageModules.filter((m) => state.completedModules.includes(m.id)).length;
          return (
            <section key={stage.id} className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h2 className="text-[21px] font-semibold tracking-[-0.02em] leading-snug text-[var(--fg)] m-0">
                      Stage {stage.order}: {stage.title}
                    </h2>
                    <span className="text-[13px] text-[var(--muted)]">{stage.duration}</span>
                  </div>
                  <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
                    {stageDone}/{stageModules.length}
                  </span>
                </div>

                <p className="text-[14px] leading-relaxed text-[var(--muted)] m-0 max-w-[65ch]">
                  {stage.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stageModules.map((mod) => {
                  const isDone = state.completedModules.includes(mod.id);
                  return (
                    <Link
                      key={mod.id}
                      to={`/module/${mod.slug}`}
                      className="ui-transition group rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]/70 p-5 flex flex-col justify-between gap-4 no-underline"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="flex items-baseline gap-2.5 text-[15.5px] font-semibold text-[var(--fg)] leading-snug m-0 group-hover:text-[var(--accent)] ui-transition">
                            <span className="font-mono text-[13px] font-semibold text-[var(--accent)] tabular-nums shrink-0">
                              {mod.order}
                            </span>
                            <span>{mod.title}</span>
                          </h3>
                          {isDone ? (
                            <CheckCircle2
                              className="w-4.5 h-4.5 text-[var(--plot-3)] shrink-0 mt-0.5"
                              aria-label="Completed"
                            />
                          ) : (
                            <Circle
                              className="w-4.5 h-4.5 text-[var(--border-strong)] shrink-0 mt-0.5"
                              aria-label="Not completed"
                            />
                          )}
                        </div>
                        <p className="text-[13.5px] text-[var(--muted)] leading-relaxed m-0">
                          <MathText text={mod.subtitle} />
                        </p>
                      </div>

                      <div className="text-[12.5px] font-mono text-[var(--muted)] tabular-nums">
                        {mod.keyConcepts.length} concepts · {mod.estimatedTime}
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
