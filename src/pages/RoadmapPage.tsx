import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { MODULES, STAGES } from '../data/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import { MathText } from '../components/math/MathText';
import { AtlasFieldCanvas, type AtlasPointer } from '../components/visuals/AtlasFieldCanvas';
import { ModuleGlyph } from '../components/visuals/ModuleGlyphs';

function getStageColor(order: number): string {
  switch (order) {
    case 1:
      return 'var(--stage-1)';
    case 2:
      return 'var(--stage-2)';
    case 3:
      return 'var(--stage-3)';
    case 4:
      return 'var(--stage-4)';
    default:
      return 'var(--accent)';
  }
}

interface RoadmapMastheadProps {
  activeStage: 'all' | string;
  ctaLabel: string;
  ctaTo: string;
}

const RoadmapMasthead: React.FC<RoadmapMastheadProps> = ({ activeStage, ctaLabel, ctaTo }) => {
  const [pointer, setPointer] = useState<AtlasPointer>({ x: 0, y: 0, active: false });
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<AtlasPointer | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleMouseMove = useCallback((event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    pendingRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      active: true,
    };
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        if (pendingRef.current) {
          setPointer(pendingRef.current);
        }
      });
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    pendingRef.current = null;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPointer((prev) => (prev.active ? { ...prev, active: false } : prev));
  }, []);

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative -mt-[81px] pt-[102px] md:-mt-14 md:pt-24 pb-8 sm:pb-10 overflow-hidden"
    >
      {/* Full-bleed scientific cartography field */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <AtlasFieldCanvas activeStage={activeStage} pointer={pointer} />
        {/* Desktop left legibility scrim behind H1 and supporting sentence */}
        <div
          className="hidden sm:block absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, var(--bg) 0%, color-mix(in srgb, var(--bg) 95%, transparent) 30%, color-mix(in srgb, var(--bg) 62%, transparent) 52%, transparent 74%)',
          }}
        />
        {/* Subtle desktop top scrim keeping header chrome crisp */}
        <div
          className="hidden sm:block absolute inset-x-0 top-0 h-20"
          style={{
            background:
              'linear-gradient(180deg, color-mix(in srgb, var(--bg) 72%, transparent) 0%, transparent 100%)',
          }}
        />
        {/* Stronger mobile legibility scrim behind centered/left copy */}
        <div
          className="sm:hidden absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 95% 85% at 24% 62%, var(--bg) 22%, color-mix(in srgb, var(--bg) 88%, transparent) 58%, color-mix(in srgb, var(--bg) 42%, transparent) 100%)',
          }}
        />
        {/* Seamless bottom dissolve into page background */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, transparent 56%, color-mix(in srgb, var(--bg) 78%, transparent) 84%, var(--bg) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-5xl space-y-4">
          <h1 className="font-display text-[clamp(2.15rem,3.9vw,3.35rem)] font-medium tracking-[-0.028em] leading-[1.08] text-[var(--fg)] text-balance m-0">
            AI Research Foundations Atlas
          </h1>
          <p className="text-[15.5px] leading-[1.6] text-[var(--muted)] m-0 max-w-[58ch]">
            Explore AI foundations visually, unfold math derivations on demand, and verify each idea with runnable Python labs across four stages.
          </p>
          <div className="pt-1">
            <Link
              to={ctaTo}
              className="ui-transition inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[14px] font-medium hover:opacity-90 whitespace-nowrap no-underline shrink-0"
            >
              {ctaLabel}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export const RoadmapPage: React.FC = () => {
  const { state } = useStudyStore();
  const [selectedStage, setSelectedStage] = useState<'all' | string>('all');

  const { totalModules, completedModules, totalLabs, completedLabs, ctaLabel, ctaTo } = useMemo(() => {
    const completedSet = new Set(state.completedModules);
    const completedLabSet = new Set(state.completedLabs);
    const doneCount = MODULES.filter((m) => completedSet.has(m.id)).length;
    const labs = MODULES.filter((m) => m.codeExercise);
    const labsDone = labs.filter((m) => m.codeExercise && completedLabSet.has(m.codeExercise.id)).length;
    const firstIncomplete = MODULES.find((m) => !completedSet.has(m.id));

    let label = 'Start Stage 1';
    let target = `/module/${MODULES[0].slug}`;

    if (doneCount > 0 && firstIncomplete) {
      const stageOrder = STAGES.find((s) => s.id === firstIncomplete.stageId)?.order ?? 1;
      label = `Continue Stage ${stageOrder}`;
      target = `/module/${firstIncomplete.slug}`;
    } else if (doneCount === MODULES.length && MODULES.length > 0) {
      label = 'Review Stage 1';
      target = `/module/${MODULES[0].slug}`;
    }

    return {
      totalModules: MODULES.length,
      completedModules: doneCount,
      totalLabs: labs.length,
      completedLabs: labsDone,
      ctaLabel: label,
      ctaTo: target,
    };
  }, [state.completedModules, state.completedLabs]);

  const visibleStages = useMemo(
    () => (selectedStage === 'all' ? STAGES : STAGES.filter((stage) => stage.id === selectedStage)),
    [selectedStage]
  );

  const handleCardPointerMove = useCallback((event: React.PointerEvent<HTMLAnchorElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }, []);

  return (
    <div className="pb-12">
      <RoadmapMasthead activeStage={selectedStage} ctaLabel={ctaLabel} ctaTo={ctaTo} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10 sm:space-y-12">
        {/* Stage filter bar + compact tabular readout */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2.5 sm:gap-6 sm:border-b sm:border-[var(--border)]">
          <div
            className="no-scrollbar flex flex-nowrap items-center gap-2.5 sm:gap-5 overflow-x-auto shadow-[inset_0_-1px_0_var(--border)] sm:shadow-none sm:-mb-px"
            role="tablist"
            aria-label="Filter roadmap by stage"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedStage === 'all'}
              onClick={() => setSelectedStage('all')}
              className={`ui-transition whitespace-nowrap shrink-0 px-0 pt-1 pb-2.5 text-[13px] sm:text-[13.5px] border-b-2 cursor-pointer bg-transparent ${
                selectedStage === 'all'
                  ? 'text-[var(--fg)] font-semibold'
                  : 'text-[var(--muted)] font-medium hover:text-[var(--fg)]'
              }`}
              style={{ borderBottomColor: selectedStage === 'all' ? 'var(--accent)' : 'transparent' }}
            >
              All stages
            </button>
            {STAGES.map((stage) => {
              const isActive = selectedStage === stage.id;
              const stageColor = getStageColor(stage.order);
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedStage(stage.id)}
                  className={`ui-transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-0 pt-1 pb-2.5 text-[13px] sm:text-[13.5px] border-b-2 cursor-pointer bg-transparent ${
                    isActive
                      ? 'text-[var(--fg)] font-semibold'
                      : 'text-[var(--muted)] font-medium hover:text-[var(--fg)]'
                  }`}
                  style={{ borderBottomColor: isActive ? stageColor : 'transparent' }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: stageColor }}
                    aria-hidden="true"
                  />
                  Stage {stage.order}
                </button>
              );
            })}
          </div>

          <div className="pt-0.5 sm:pt-0 sm:pb-2.5 text-[13px] text-[var(--muted)] tabular-nums whitespace-nowrap">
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

        {/* Swiss 12-column asymmetric stage editorial layout */}
        <div className="space-y-16 sm:space-y-24" role="tabpanel">
          {visibleStages.map((stage, stageIdx) => {
            const stageColor = getStageColor(stage.order);
            const stageModules = MODULES.filter((m) => m.stageId === stage.id);
            const stageDone = stageModules.filter((m) => state.completedModules.includes(m.id)).length;
            const progressPct =
              stageModules.length > 0 ? Math.round((stageDone / stageModules.length) * 100) : 0;

            return (
              <section
                key={stage.id}
                className={`atlas-reveal grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start ${
                  stageIdx > 0 ? 'pt-12 sm:pt-16 border-t border-[var(--border)]' : ''
                }`}
                style={{ animationDelay: `${stageIdx * 65}ms` }}
              >
                {/* Left sticky editorial rail */}
                <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
                  <div
                    className="w-10 h-[2px]"
                    style={{ backgroundColor: stageColor }}
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-[26px] sm:text-[28px] font-medium leading-[1.18] tracking-[-0.02em] text-[var(--fg)] m-0">
                    Stage {stage.order}: {stage.title}
                  </h2>
                  <p className="text-[14.5px] sm:text-[15px] leading-[1.62] text-[var(--muted)] m-0 max-w-[42ch]">
                    {stage.summary}
                  </p>
                  <div className="pt-1 space-y-2 max-w-[260px]">
                    <div
                      className="h-[2px] w-full overflow-hidden"
                      style={{ backgroundColor: `color-mix(in srgb, ${stageColor} 16%, var(--border))` }}
                      role="progressbar"
                      aria-valuenow={stageDone}
                      aria-valuemin={0}
                      aria-valuemax={stageModules.length}
                      aria-label={`Stage ${stage.order} progress`}
                    >
                      <div
                        className="h-full transition-[width] duration-300 ease-out"
                        style={{
                          width: `${progressPct}%`,
                          backgroundColor: stageColor,
                        }}
                      />
                    </div>
                    <div className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
                      {stageDone}/{stageModules.length} completed · {stage.duration}
                    </div>
                  </div>
                </div>

                {/* Right 2-column tactile module plates */}
                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  {stageModules.map((mod) => {
                    const isDone = state.completedModules.includes(mod.id);
                    return (
                      <Link
                        key={mod.id}
                        to={`/module/${mod.slug}`}
                        onPointerMove={handleCardPointerMove}
                        style={
                          {
                            '--spot-color': `color-mix(in srgb, ${stageColor} 12%, transparent)`,
                          } as React.CSSProperties
                        }
                        className="atlas-spotlight ui-transition group flex flex-col justify-between gap-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] p-5 sm:p-6 no-underline"
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2 pt-0.5">
                              <span
                                className="font-mono text-[13px] font-semibold tabular-nums"
                                style={{ color: stageColor }}
                              >
                                {mod.order}
                              </span>
                              {isDone ? (
                                <CheckCircle2
                                  className="w-4 h-4 text-[var(--plot-3)] atlas-check-pop shrink-0"
                                  aria-label="Completed"
                                />
                              ) : (
                                <Circle
                                  className="w-4 h-4 text-[var(--border-strong)] shrink-0"
                                  aria-label="Not completed"
                                />
                              )}
                            </div>
                            <ModuleGlyph
                              slug={mod.slug}
                              accentVar={stageColor}
                              className="w-[84px] h-[42px] text-[var(--muted)] shrink-0 opacity-85 group-hover:opacity-100 ui-transition"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] leading-[1.35] m-0">
                              {mod.title}
                            </h3>
                            <p className="text-[13.5px] text-[var(--muted)] leading-[1.58] m-0 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:border-0 [&_code]:bg-[var(--surface-elevated)]/75 [&_code]:text-[0.9em] [&_code]:rounded">
                              <MathText text={mod.subtitle} />
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 text-[13px] font-mono text-[var(--muted)] tabular-nums">
                          <span>
                            {mod.keyConcepts.length} concepts · {mod.estimatedTime}
                          </span>
                          <ArrowRight
                            className="w-4 h-4 text-[var(--muted)] opacity-55 group-hover:opacity-100 group-hover:text-[var(--fg)] group-hover:translate-x-0.5 ui-transition shrink-0"
                            aria-hidden="true"
                          />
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
    </div>
  );
};
