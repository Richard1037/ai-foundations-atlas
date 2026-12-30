import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, GitBranch, LayoutGrid, X } from 'lucide-react';
import { MODULES, STAGES } from '../data/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import { MathText } from '../components/math/MathText';
import { AtlasFieldCanvas, type AtlasPointer } from '../components/visuals/AtlasFieldCanvas';
import { DependencyGraph } from '../components/visuals/DependencyGraph';
import { ModuleGlyph } from '../components/visuals/ModuleGlyphs';
import type { ModuleLearningProgress } from '../types/curriculum';

function getStageColor(order: number): string {
  switch (order) {
    case 0:
      return 'var(--stage-0)';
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

const LEARNING_STEPS: Array<{ key: keyof Pick<ModuleLearningProgress, 'read' | 'explain' | 'implement' | 'transfer'>; label: string }> = [
  { key: 'read', label: 'Read' },
  { key: 'explain', label: 'Explain' },
  { key: 'implement', label: 'Implement' },
  { key: 'transfer', label: 'Transfer' },
];

function countCompletedSteps(progress?: ModuleLearningProgress): number {
  if (!progress) return 0;
  return LEARNING_STEPS.reduce((sum, step) => sum + (progress[step.key] ? 1 : 0), 0);
}

interface RoadmapMastheadProps {
  activeStage: 'all' | string;
  ctaLabel: string;
  ctaTo: string;
  secondaryLink?: { label: string; to: string } | null;
}

const RoadmapMasthead: React.FC<RoadmapMastheadProps> = ({
  activeStage,
  ctaLabel,
  ctaTo,
  secondaryLink,
}) => {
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
      className="relative -mt-[81px] pt-[98px] md:-mt-14 md:pt-22 pb-6 sm:pb-8 overflow-hidden"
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
        <div className="max-w-5xl space-y-3.5">
          <h1 className="font-display text-[clamp(2.15rem,3.8vw,3.35rem)] font-medium tracking-[-0.028em] leading-[1.08] text-[var(--fg)] text-balance m-0">
            AI Research Foundations Atlas
          </h1>
          <p className="text-[15.5px] leading-[1.6] text-[var(--muted)] m-0 max-w-[58ch]">
            Explore AI foundations visually, unfold math derivations on demand, and verify each idea with runnable Python labs across five stages.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2.5">
            <Link
              to={ctaTo}
              className="ui-transition inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[14px] font-medium hover:opacity-90 whitespace-nowrap no-underline shrink-0"
            >
              {ctaLabel}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            {secondaryLink && (
              <Link
                to={secondaryLink.to}
                className="ui-transition inline-flex items-center gap-1.5 text-[13.5px] text-[var(--muted)] hover:text-[var(--fg)] no-underline"
              >
                {secondaryLink.label}
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export const RoadmapPage: React.FC = () => {
  const { state, toggleReviewModule } = useStudyStore();
  const [selectedStage, setSelectedStage] = useState<'all' | string>('all');
  const [viewMode, setViewMode] = useState<'curriculum' | 'graph'>('curriculum');

  const stageById = useMemo(() => {
    const map = new Map<string, (typeof STAGES)[number]>();
    for (const stage of STAGES) map.set(stage.id, stage);
    return map;
  }, []);

  const {
    totalModules,
    completedModules,
    totalLabs,
    completedLabs,
    ctaLabel,
    ctaTo,
    secondaryLink,
    lastVisited,
  } = useMemo(() => {
    const completedSet = new Set(state.completedModules);
    const completedLabSet = new Set(state.completedLabs);
    const doneCount = MODULES.filter((m) => completedSet.has(m.id)).length;
    const labs = MODULES.filter((m) => m.codeExercise);
    const labsDone = labs.filter((m) => m.codeExercise && completedLabSet.has(m.codeExercise.id)).length;

    const visitedSlug = state.lastVisitedModule?.slug;
    const visitedMod = visitedSlug ? MODULES.find((m) => m.slug === visitedSlug) ?? null : null;
    const firstStage0Mod = MODULES.find((m) => m.stageId === 'stage-0') ?? MODULES[0];
    const firstStage1Mod = MODULES.find((m) => m.stageId === 'stage-1') ?? MODULES[0];

    let label = 'Start Stage 0';
    let target = `/module/${firstStage0Mod.slug}`;
    let secondary: { label: string; to: string } | null = {
      label: 'Experienced in ML basics? Jump to Stage 1',
      to: `/module/${firstStage1Mod.slug}`,
    };

    if (visitedMod) {
      label = `Continue ${visitedMod.order}`;
      target = `/module/${visitedMod.slug}`;
      secondary = null;
    }

    return {
      totalModules: MODULES.length,
      completedModules: doneCount,
      totalLabs: labs.length,
      completedLabs: labsDone,
      ctaLabel: label,
      ctaTo: target,
      secondaryLink: secondary,
      lastVisited: visitedMod,
    };
  }, [state.completedModules, state.completedLabs, state.lastVisitedModule]);

  const reviewItems = useMemo(() => {
    const explicitSet = new Set(state.reviewQueue ?? []);
    const seen = new Set<string>();
    const items: Array<{ mod: (typeof MODULES)[number]; explicit: boolean; stageColor: string }> = [];

    // Explicit review queue items first
    for (const id of state.reviewQueue ?? []) {
      const mod = MODULES.find((m) => m.id === id);
      if (!mod || seen.has(mod.id)) continue;
      seen.add(mod.id);
      const order = stageById.get(mod.stageId)?.order ?? 0;
      items.push({ mod, explicit: true, stageColor: getStageColor(order) });
    }

    // Partially completed modules (read done, implement or transfer pending)
    for (const mod of MODULES) {
      if (seen.has(mod.id)) continue;
      const prog = state.moduleProgress?.[mod.id];
      if (prog?.read && (!prog.implement || !prog.transfer)) {
        seen.add(mod.id);
        const order = stageById.get(mod.stageId)?.order ?? 0;
        items.push({ mod, explicit: explicitSet.has(mod.id), stageColor: getStageColor(order) });
      }
    }

    return items;
  }, [state.reviewQueue, state.moduleProgress, stageById]);

  const visibleStages = useMemo(
    () => (selectedStage === 'all' ? STAGES : STAGES.filter((stage) => stage.id === selectedStage)),
    [selectedStage]
  );

  const handleSelectStage = useCallback((stageId: 'all' | string) => {
    setSelectedStage(stageId);
    setViewMode('curriculum');
  }, []);

  const handleCardPointerMove = useCallback((event: React.PointerEvent<HTMLAnchorElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }, []);

  const lastVisitedProgress = lastVisited ? state.moduleProgress?.[lastVisited.id] : undefined;
  const lastVisitedStepsDone = countCompletedSteps(lastVisitedProgress);
  const lastVisitedColor = lastVisited
    ? getStageColor(stageById.get(lastVisited.stageId)?.order ?? 0)
    : 'var(--accent)';

  const visibleReviewItems = reviewItems.slice(0, 4);
  const extraReviewCount = Math.max(0, reviewItems.length - visibleReviewItems.length);

  return (
    <div className="pb-12">
      <RoadmapMasthead
        activeStage={selectedStage}
        ctaLabel={ctaLabel}
        ctaTo={ctaTo}
        secondaryLink={secondaryLink}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
        {/* Hairline Continue Learning + Review Queue strips */}
        {(lastVisited || reviewItems.length > 0) && (
          <div className="border-t border-[var(--border)]">
            {lastVisited && (
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-6 py-3 border-b border-[var(--border)]">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 min-w-0">
                  <span className="text-[13px] font-medium text-[var(--muted)] whitespace-nowrap">
                    Continue learning
                  </span>
                  <Link
                    to={`/module/${lastVisited.slug}`}
                    className="ui-transition inline-flex items-baseline gap-2 text-[14px] font-medium text-[var(--fg)] hover:text-[var(--accent)] no-underline min-w-0"
                  >
                    <span
                      className="font-mono text-[13px] font-semibold tabular-nums shrink-0"
                      style={{ color: lastVisitedColor }}
                    >
                      {lastVisited.order}
                    </span>
                    <span className="truncate">{lastVisited.title}</span>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 shrink-0">
                  <div
                    className="flex items-center gap-2.5 text-[13px] text-[var(--muted)]"
                    aria-label={`Learning step progress: ${lastVisitedStepsDone} of 4 completed`}
                  >
                    <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                      {LEARNING_STEPS.map((step) => {
                        const done = Boolean(lastVisitedProgress?.[step.key]);
                        return (
                          <span
                            key={step.key}
                            title={`${step.label}: ${done ? 'done' : 'pending'}`}
                            className="w-2 h-2 rounded-full"
                            style={{
                              backgroundColor: done ? 'var(--plot-3)' : 'transparent',
                              border: done ? '1px solid var(--plot-3)' : '1px solid var(--border-strong)',
                            }}
                          />
                        );
                      })}
                    </span>
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      {lastVisitedStepsDone}/4 steps
                    </span>
                  </div>
                  <Link
                    to={`/module/${lastVisited.slug}`}
                    className="ui-transition inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent)] hover:opacity-85 whitespace-nowrap no-underline"
                  >
                    Resume
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}

            {reviewItems.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-5 py-3 border-b border-[var(--border)]">
                <span className="text-[13px] font-medium text-[var(--muted)] whitespace-nowrap shrink-0">
                  Review queue{' '}
                  <span className="font-mono tabular-nums text-[var(--fg)]">
                    ({reviewItems.length})
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] min-w-0">
                  {visibleReviewItems.map(({ mod, explicit, stageColor }) => (
                    <span key={mod.id} className="inline-flex items-center gap-1.5 min-w-0">
                      <Link
                        to={`/module/${mod.slug}`}
                        className="ui-transition inline-flex items-baseline gap-1.5 text-[var(--fg)] hover:text-[var(--accent)] no-underline min-w-0"
                      >
                        <span
                          className="font-mono font-semibold tabular-nums shrink-0"
                          style={{ color: stageColor }}
                        >
                          {mod.order}
                        </span>
                        <span className="truncate max-w-[200px] sm:max-w-[220px]">
                          {mod.title}
                        </span>
                      </Link>
                      {explicit && (
                        <button
                          type="button"
                          onClick={() => toggleReviewModule(mod.id)}
                          aria-label={`Remove ${mod.order} ${mod.title} from review queue`}
                          className="ui-transition inline-flex items-center gap-0.5 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer bg-transparent border-0 p-0 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="sr-only">Remove</span>
                        </button>
                      )}
                    </span>
                  ))}
                  {extraReviewCount > 0 && (
                    <span className="text-[13px] font-mono tabular-nums text-[var(--muted)] whitespace-nowrap">
                      +{extraReviewCount} more
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stage filter bar + tabular readout + Curriculum / Dependency graph switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-2.5 lg:gap-6 lg:border-b lg:border-[var(--border)]">
          <div
            className="flex flex-nowrap items-center justify-between min-[460px]:justify-start gap-2 min-[460px]:gap-2.5 sm:gap-5 shadow-[inset_0_-1px_0_var(--border)] lg:shadow-none lg:-mb-px"
            role="tablist"
            aria-label="Filter roadmap by stage"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'curriculum' && selectedStage === 'all'}
              onClick={() => handleSelectStage('all')}
              className={`ui-transition whitespace-nowrap shrink-0 px-0 pt-1 pb-2.5 text-[13px] sm:text-[13.5px] border-b-2 cursor-pointer bg-transparent ${
                viewMode === 'curriculum' && selectedStage === 'all'
                  ? 'text-[var(--fg)] font-semibold'
                  : 'text-[var(--muted)] font-medium hover:text-[var(--fg)]'
              }`}
              style={{
                borderBottomColor:
                  viewMode === 'curriculum' && selectedStage === 'all' ? 'var(--accent)' : 'transparent',
              }}
            >
              All<span className="sr-only min-[460px]:not-sr-only"> stages</span>
            </button>
            {STAGES.map((stage) => {
              const isActive = viewMode === 'curriculum' && selectedStage === stage.id;
              const stageColor = getStageColor(stage.order);
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectStage(stage.id)}
                  className={`ui-transition inline-flex items-center gap-1 min-[460px]:gap-1.5 whitespace-nowrap shrink-0 px-0 pt-1 pb-2.5 text-[13px] sm:text-[13.5px] border-b-2 cursor-pointer bg-transparent ${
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
                  <span className="min-[460px]:hidden" aria-hidden="true">
                    S{stage.order}
                  </span>
                  <span className="sr-only min-[460px]:not-sr-only">
                    Stage {stage.order}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-5 gap-y-2 pt-0.5 lg:pt-0 lg:pb-1.5">
            <div className="text-[13px] text-[var(--muted)] tabular-nums whitespace-nowrap">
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

            <div
              className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 shrink-0"
              role="group"
              aria-label="Roadmap view"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'curriculum'}
                onClick={() => setViewMode('curriculum')}
                className={`ui-transition inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[13px] cursor-pointer border-0 whitespace-nowrap ${
                  viewMode === 'curriculum'
                    ? 'bg-[var(--surface-elevated)] text-[var(--fg)] font-medium'
                    : 'bg-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Curriculum
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'graph'}
                onClick={() => setViewMode('graph')}
                className={`ui-transition inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[13px] cursor-pointer border-0 whitespace-nowrap ${
                  viewMode === 'graph'
                    ? 'bg-[var(--surface-elevated)] text-[var(--fg)] font-medium'
                    : 'bg-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Dependency graph
              </button>
            </div>
          </div>
        </div>

        {/* Main view: Curriculum 12-column editorial grid OR Interactive Prerequisite DAG */}
        {viewMode === 'graph' ? (
          <div className="pt-1">
            <DependencyGraph />
          </div>
        ) : (
          <div className="space-y-16 sm:space-y-24 pt-2" role="tabpanel">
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
                          className="h-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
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
                      const stepsDone = countCompletedSteps(state.moduleProgress?.[mod.id]);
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
                                {stepsDone > 0 && (
                                  <span
                                    className="font-mono text-[13px] tabular-nums text-[var(--muted)]"
                                    aria-label={`${stepsDone} of 4 learning steps completed`}
                                  >
                                    {stepsDone}/4
                                  </span>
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
                              {mod.optionalFrontier && (
                                <span className="font-sans"> · Optional frontier</span>
                              )}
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
        )}
      </div>
    </div>
  );
};
