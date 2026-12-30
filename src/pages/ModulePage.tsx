import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, BookOpen, Plus } from 'lucide-react';
import { getAdjacentModules, getModuleBySlug, getStageById } from '../data/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import { ConceptAccordion } from '../components/concepts/ConceptAccordion';
import { ResourceCompanion } from '../components/resources/ResourceCompanion';
import { CodeLabCard } from '../components/code/CodeLab';
import { MathText } from '../components/math/MathText';

const LIVE_MDX_MAP: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  // Stage 1
  'gradient-descent': React.lazy(() => import('../content/stage1/m1-gradient-descent.mdx')),
  'overfitting-weight-decay': React.lazy(() => import('../content/stage1/m2-overfitting-weight-decay.mdx')),
  'inductive-bias': React.lazy(() => import('../content/stage1/m3-inductive-bias.mdx')),
  'evaluation-rigor': React.lazy(() => import('../content/stage1/m4-evaluation-rigor.mdx')),
  // Stage 2
  'autodiff-computational-graphs': React.lazy(() => import('../content/stage2/m1-autodiff.mdx')),
  'signal-propagation-normalization': React.lazy(() => import('../content/stage2/m2-signal-prop.mdx')),
  'optimization-dynamics': React.lazy(() => import('../content/stage2/m3-optimization-dynamics.mdx')),
  'architectural-inductive-biases': React.lazy(() => import('../content/stage2/m4-architectural-biases.mdx')),
  // Stage 3
  'transformer-internals': React.lazy(() => import('../content/stage3/m1-transformer-internals.mdx')),
  'pretraining-scaling-laws': React.lazy(() => import('../content/stage3/m2-pretraining-scaling-laws.mdx')),
  'post-training-reasoning': React.lazy(() => import('../content/stage3/m3-post-training-reasoning.mdx')),
  'generative-ssl': React.lazy(() => import('../content/stage3/m4-generative-ssl.mdx')),
  // Stage 4
  'mdps-value-methods': React.lazy(() => import('../content/stage4/m1-mdps-value-methods.mdx')),
  'policy-gradients-ppo': React.lazy(() => import('../content/stage4/m2-policy-gradients-ppo.mdx')),
  'systems-aware-research': React.lazy(() => import('../content/stage4/m3-systems-aware-research.mdx')),
  'research-methodology': React.lazy(() => import('../content/stage4/m4-research-methodology.mdx')),
};

type CompanionTab = 'resources' | 'questions' | 'notes';
const COMPANION_TABS: CompanionTab[] = ['resources', 'questions', 'notes'];

export const ModulePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { state, toggleModule, upsertLog } = useStudyStore();
  const [activeTab, setActiveTab] = useState<CompanionTab>('resources');
  const [noteText, setNoteText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveTab('resources');
    setNoteText('');
    setNoteSaved(false);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
      savedTimerRef.current = null;
    }
  }, [slug]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const mod = slug ? getModuleBySlug(slug) : undefined;
  if (!mod) return <Navigate to="/" replace />;

  const stage = getStageById(mod.stageId);
  const { prev, next } = getAdjacentModules(mod.slug);
  const isCompleted = state.completedModules.includes(mod.id);
  const moduleNoteCount = state.researchLogs.filter((entry) => entry.moduleId === mod.id).length;
  const LiveMdx = LIVE_MDX_MAP[mod.slug];

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    upsertLog({
      id: `note-${Date.now()}`,
      moduleId: mod.id,
      title: `${mod.order} ${mod.title}`,
      type: 'note',
      body: trimmed,
    });
    setNoteText('');
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    setNoteSaved(true);
    savedTimerRef.current = window.setTimeout(() => {
      setNoteSaved(false);
      savedTimerRef.current = null;
    }, 2200);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = COMPANION_TABS.indexOf(activeTab);
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % COMPANION_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + COMPANION_TABS.length) % COMPANION_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = COMPANION_TABS.length - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    const nextTab = COMPANION_TABS[nextIdx];
    setActiveTab(nextTab);
    document.getElementById(`companion-tab-${nextTab}`)?.focus();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Compact Breadcrumb + Completion Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 text-[13px] text-[var(--muted)] min-w-0">
          <Link to="/" className="ui-transition hover:text-[var(--fg)] whitespace-nowrap no-underline">
            Roadmap
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate">
            Stage {stage.order}: {stage.title}
          </span>
        </div>

        <label className="flex items-center gap-2 text-[13px] text-[var(--muted)] cursor-pointer select-none whitespace-nowrap">
          <input
            type="checkbox"
            checked={isCompleted}
            onChange={() => toggleModule(mod.id)}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={`w-4 h-4 rounded-[4px] flex items-center justify-center border ui-transition ${
              isCompleted
                ? 'bg-[var(--plot-3)] border-[var(--plot-3)] text-[var(--accent-fg)]'
                : 'border-[var(--border-strong)] bg-transparent'
            }`}
          >
            {isCompleted && <Check className="w-3 h-3 stroke-[2.5]" />}
          </span>
          <span className={isCompleted ? 'text-[var(--fg)] font-medium' : 'hover:text-[var(--fg)] ui-transition'}>
            {isCompleted ? 'Module complete' : 'Mark module complete'}
          </span>
        </label>
      </div>

      {/* Main Two-Column Reading + Companion Rail Layout */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Main Content Column */}
        <article className="lg:col-span-8 space-y-10 min-w-0">
          {/* Title Block */}
          <header className="space-y-3.5">
            <h1 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-[1.15] text-[var(--fg)] m-0">
              <span className="font-mono font-medium tabular-nums text-[var(--accent)] mr-2.5">
                {mod.order}
              </span>
              {mod.title}
            </h1>
            <p className="text-[15.5px] leading-[1.65] text-[var(--muted)] m-0 max-w-[65ch]">
              <MathText text={mod.subtitle} />
            </p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] text-[var(--muted)] tabular-nums">
              {mod.status !== 'live' && (
                <>
                  <span>Syllabus skeleton</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{mod.estimatedTime}</span>
              <span aria-hidden="true">·</span>
              <span>
                {mod.keyConcepts.length} {mod.keyConcepts.length === 1 ? 'concept' : 'concepts'}
              </span>
              {mod.codeExercise && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link
                    to={`/module/${mod.slug}/lab`}
                    className="ui-transition inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline no-underline"
                  >
                    Open Code Lab
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}
            </div>
          </header>

          {/* LIVE MDX MODULE vs SKELETON SYLLABUS */}
          {mod.status === 'live' && LiveMdx ? (
            <div className="atlas-prose">
              <React.Suspense
                fallback={
                  <div className="py-10 text-[13px] text-[var(--muted)]">
                    Loading interactive module…
                  </div>
                }
              >
                <LiveMdx />
              </React.Suspense>
            </div>
          ) : (
            <div className="space-y-8">
              <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                <h2 className="text-[16px] font-semibold text-[var(--fg)] m-0 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[var(--accent)]" />
                  Evolution Question Chain
                </h2>
                <p className="text-[13px] text-[var(--muted)] m-0">
                  Answer these three prompts in your research log as you work through the primary sources on the right:
                </p>
                <ol className="list-decimal m-0 pl-5 space-y-2 text-[14px] text-[var(--fg)] leading-relaxed">
                  {mod.keyQuestions.map((q, i) => (
                    <li key={i}>
                      <MathText text={q} />
                    </li>
                  ))}
                </ol>
              </section>

              <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
                <h2 className="text-[16px] font-semibold text-[var(--fg)] m-0">
                  Just-in-Time Math Pointers
                </h2>
                <ul className="list-disc m-0 pl-5 space-y-1.5 text-[14px] text-[var(--muted)]">
                  {mod.justInTimeMath.map((item, i) => (
                    <li key={i}>
                      <MathText text={item} />
                    </li>
                  ))}
                </ul>
              </section>

              {mod.plannedLab && (
                <section className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg)] p-5 space-y-1.5">
                  <h2 className="text-[15px] font-semibold text-[var(--fg)] m-0">
                    Planned Interactive Lab (Next Build Phase)
                  </h2>
                  <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed max-w-[65ch]">
                    <MathText text={mod.plannedLab} />
                  </p>
                </section>
              )}
            </div>
          )}

          {/* Collapsible English Key Concepts — ON EVERY MODULE ACROSS STAGES 1–4 */}
          <ConceptAccordion concepts={mod.keyConcepts} />

          {/* Compact Code Lab Entry Card (opens dedicated /module/:slug/lab page) */}
          {mod.codeExercise && (
            <CodeLabCard
              moduleSlug={mod.slug}
              moduleOrder={mod.order}
              exercise={mod.codeExercise}
            />
          )}

          {/* Prev / Next Navigation */}
          <nav
            aria-label="Module sequence"
            className="pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4"
          >
            {prev ? (
              <Link
                to={`/module/${prev.slug}`}
                className="ui-transition inline-flex items-center gap-2 text-[14px] text-[var(--muted)] hover:text-[var(--fg)] no-underline"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>
                  {prev.order} {prev.title}
                </span>
              </Link>
            ) : (
              <span />
            )}

            {next ? (
              <Link
                to={`/module/${next.slug}`}
                className="ui-transition inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent)] hover:underline no-underline ml-auto"
              >
                <span>
                  {next.order} {next.title}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            ) : (
              <Link
                to="/log"
                className="ui-transition inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent)] hover:underline no-underline ml-auto"
              >
                Open Research Log
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            )}
          </nav>
        </article>

        {/* Unified Calm Secondary Companion Rail */}
        <aside
          aria-label="Module companion rail"
          className="lg:col-span-4 min-w-0 pt-8 border-t border-[var(--border)] lg:pt-0 lg:border-t-0 lg:sticky lg:top-20 lg:border-l lg:border-[var(--border)] lg:pl-7 space-y-5"
        >
          <div
            role="tablist"
            aria-label="Companion panels"
            onKeyDown={handleTabKeyDown}
            className="border-b border-[var(--border)] flex items-center gap-5"
          >
            <button
              id="companion-tab-resources"
              type="button"
              role="tab"
              aria-selected={activeTab === 'resources'}
              aria-controls="companion-panel-resources"
              tabIndex={activeTab === 'resources' ? 0 : -1}
              onClick={() => setActiveTab('resources')}
              className={`ui-transition inline-flex items-center gap-1.5 text-[13.5px] whitespace-nowrap bg-transparent border-0 border-b-2 -mb-px pb-2.5 px-0 pt-0 cursor-pointer ${
                activeTab === 'resources'
                  ? 'border-[var(--accent)] text-[var(--fg)] font-medium'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              <span>Resources</span>
              <span className="font-mono text-[12px] text-[var(--muted)] tabular-nums">
                ({mod.resources.length})
              </span>
            </button>

            <button
              id="companion-tab-questions"
              type="button"
              role="tab"
              aria-selected={activeTab === 'questions'}
              aria-controls="companion-panel-questions"
              tabIndex={activeTab === 'questions' ? 0 : -1}
              onClick={() => setActiveTab('questions')}
              className={`ui-transition inline-flex items-center gap-1.5 text-[13.5px] whitespace-nowrap bg-transparent border-0 border-b-2 -mb-px pb-2.5 px-0 pt-0 cursor-pointer ${
                activeTab === 'questions'
                  ? 'border-[var(--accent)] text-[var(--fg)] font-medium'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              <span>Questions</span>
            </button>

            <button
              id="companion-tab-notes"
              type="button"
              role="tab"
              aria-selected={activeTab === 'notes'}
              aria-controls="companion-panel-notes"
              tabIndex={activeTab === 'notes' ? 0 : -1}
              onClick={() => setActiveTab('notes')}
              className={`ui-transition inline-flex items-center gap-1.5 text-[13.5px] whitespace-nowrap bg-transparent border-0 border-b-2 -mb-px pb-2.5 px-0 pt-0 cursor-pointer ${
                activeTab === 'notes'
                  ? 'border-[var(--accent)] text-[var(--fg)] font-medium'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              <span>Notes</span>
              {noteSaved ? (
                <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" aria-label="Note saved" />
              ) : moduleNoteCount > 0 ? (
                <span className="font-mono text-[12px] text-[var(--muted)] tabular-nums">
                  ({moduleNoteCount})
                </span>
              ) : null}
            </button>
          </div>

          {activeTab === 'resources' && (
            <div
              id="companion-panel-resources"
              role="tabpanel"
              aria-labelledby="companion-tab-resources"
            >
              <ResourceCompanion key={mod.slug} resources={mod.resources} />
            </div>
          )}

          {activeTab === 'questions' && (
            <div
              id="companion-panel-questions"
              role="tabpanel"
              aria-labelledby="companion-tab-questions"
              className="space-y-3"
            >
              <p className="text-[12px] text-[var(--muted)] m-0 leading-relaxed">
                Core questions resolved in this module:
              </p>
              <ol className="list-decimal m-0 pl-5 space-y-3 text-[13.5px] leading-relaxed text-[var(--fg)] marker:font-mono marker:text-[12px] marker:text-[var(--muted)]">
                {mod.keyQuestions.map((q, i) => (
                  <li key={i} className="pl-1">
                    <MathText text={q} />
                  </li>
                ))}
              </ol>
            </div>
          )}

          {activeTab === 'notes' && (
            <div
              id="companion-panel-notes"
              role="tabpanel"
              aria-labelledby="companion-tab-notes"
              className="space-y-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[13px] font-medium text-[var(--fg)] m-0">
                  Quick Research Note
                </h2>
                <Link
                  to="/log"
                  className="ui-transition inline-flex items-center gap-1 text-[12.5px] text-[var(--muted)] hover:text-[var(--accent)] no-underline"
                >
                  View all
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <form onSubmit={handleSaveQuickNote} className="space-y-2.5">
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={4}
                  placeholder="Write a sharp observation, failure mode, or open question in English..."
                  aria-label="Quick research note"
                  className="ui-transition w-full px-3 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/65 text-[var(--fg)] text-[13.5px] leading-relaxed resize-y placeholder:text-[var(--muted)]/75 focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="submit"
                    disabled={!noteText.trim()}
                    className="ui-transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[12.5px] font-medium cursor-pointer border-0 hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save to log
                  </button>
                  {noteSaved ? (
                    <span className="inline-flex items-center gap-1 text-[12px] text-[var(--plot-3)]">
                      <Check className="w-3.5 h-3.5" />
                      Saved locally
                    </span>
                  ) : moduleNoteCount > 0 ? (
                    <span className="text-[12px] text-[var(--muted)] tabular-nums">
                      {moduleNoteCount} saved
                    </span>
                  ) : null}
                </div>
              </form>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
