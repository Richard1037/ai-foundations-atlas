import React, { useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, BookOpen, Plus, Code2 } from 'lucide-react';
import { getAdjacentModules, getModuleBySlug, getStageById } from '../data/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import { ConceptAccordion } from '../components/concepts/ConceptAccordion';
import { ResourceCompanion } from '../components/resources/ResourceCompanion';
import { CodeLabCard } from '../components/code/CodeLab';
import { MathText } from '../components/math/MathText';

import M1Content from '../content/stage1/m1-gradient-descent.mdx';
import M2Content from '../content/stage1/m2-overfitting-weight-decay.mdx';
import M3Content from '../content/stage1/m3-inductive-bias.mdx';
import M4Content from '../content/stage1/m4-evaluation-rigor.mdx';

const LIVE_MDX_MAP: Record<string, React.ComponentType> = {
  'gradient-descent': M1Content,
  'overfitting-weight-decay': M2Content,
  'inductive-bias': M3Content,
  'evaluation-rigor': M4Content,
};

export const ModulePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { state, toggleModule, upsertLog } = useStudyStore();
  const [noteText, setNoteText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  const mod = slug ? getModuleBySlug(slug) : undefined;
  if (!mod) return <Navigate to="/" replace />;

  const stage = getStageById(mod.stageId);
  const { prev, next } = getAdjacentModules(mod.slug);
  const isCompleted = state.completedModules.includes(mod.id);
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
    setNoteSaved(true);
    window.setTimeout(() => setNoteSaved(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Compact Breadcrumb + Completion Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 text-[13px] text-[var(--muted)] min-w-0">
          <Link to="/" className="ui-transition hover:text-[var(--fg)] whitespace-nowrap">
            Roadmap
          </Link>
          <span>/</span>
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
            className={`w-4 h-4 rounded flex items-center justify-center border ui-transition ${
              isCompleted
                ? 'bg-[var(--plot-3)] border-[var(--plot-3)] text-[var(--accent-fg)]'
                : 'border-[var(--border-strong)] bg-[var(--surface)]'
            }`}
          >
            {isCompleted && <Check className="w-3 h-3 stroke-[2.5]" />}
          </span>
          <span className={isCompleted ? 'text-[var(--fg)] font-medium' : ''}>
            {isCompleted ? 'Module complete' : 'Mark module complete'}
          </span>
        </label>
      </div>

      {/* Main Two-Column Workbench Layout */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Main Content Column */}
        <article className="lg:col-span-8 space-y-10 min-w-0">
          {/* Title Block */}
          <header className="space-y-3">
            <h1 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-tight text-[var(--fg)] m-0">
              {mod.order} {mod.title}
            </h1>
            <p className="text-[15px] leading-relaxed text-[var(--muted)] m-0 max-w-[65ch]">
              <MathText text={mod.subtitle} />
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-[var(--muted)] tabular-nums">
              <span>
                {mod.status === 'live' ? 'Live interactive module' : 'Structured syllabus skeleton'} · {mod.estimatedTime} · {mod.keyConcepts.length} key concepts
              </span>
              {mod.codeExercise && (
                <>
                  <span>·</span>
                  <Link
                    to={`/module/${mod.slug}/lab`}
                    className="ui-transition inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline no-underline"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    Open Code Lab ({mod.codeExercise.estimatedMinutes} min)
                  </Link>
                </>
              )}
            </div>
          </header>

          {/* LIVE MDX MODULE vs SKELETON SYLLABUS */}
          {mod.status === 'live' && LiveMdx ? (
            <div className="atlas-prose">
              <LiveMdx />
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
                <ol className="m-0 pl-5 space-y-2 text-[14px] text-[var(--fg)] leading-relaxed">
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
                <ul className="m-0 pl-5 space-y-1.5 text-[14px] text-[var(--muted)]">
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

        {/* Right Sticky Companion Sidebar */}
        <aside className="lg:col-span-4 space-y-6 min-w-0 lg:sticky lg:top-20">
          <ResourceCompanion resources={mod.resources} />

          {/* Evolution Chain Summary on Live Modules */}
          {mod.status === 'live' && (
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-2.5">
              <h2 className="text-[14px] font-semibold text-[var(--fg)] m-0">
                Core Question Chain
              </h2>
              <ol className="m-0 pl-4 space-y-1.5 text-[13px] text-[var(--muted)] leading-relaxed">
                {mod.keyQuestions.map((q, i) => (
                  <li key={i}>
                    <MathText text={q} />
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Quick Add Note to Research Log */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[14px] font-semibold text-[var(--fg)] m-0">
                Quick Research Note
              </h2>
              <Link to="/log" className="text-[12px] text-[var(--accent)] hover:underline">
                View all
              </Link>
            </div>
            <form onSubmit={handleSaveQuickNote} className="space-y-2.5">
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={3}
                placeholder="Write a sharp observation, failure mode, or open question in English..."
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] text-[13px] leading-relaxed resize-y"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="submit"
                  className="ui-transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[12px] font-medium cursor-pointer border-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Save to log
                </button>
                {noteSaved && (
                  <span className="text-[12px] text-[var(--plot-3)]">Saved locally</span>
                )}
              </div>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
};
