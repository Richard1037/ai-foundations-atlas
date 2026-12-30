import React, { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, Copy, Terminal } from 'lucide-react';
import { STAGES, getCodeLabModules, getModuleBySlug, getStageById } from '../data/curriculum';
import type { StageMeta } from '../types/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import { BlockMath, MathText } from '../components/math/MathText';

export const CodeLabPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { state, toggleLab } = useStudyStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const mod = slug ? getModuleBySlug(slug) : undefined;
  const [activeStage, setActiveStage] = useState<StageMeta['id']>(mod?.stageId ?? 'stage-1');

  useEffect(() => {
    if (mod) {
      setActiveStage(mod.stageId);
    }
  }, [mod?.stageId]);

  if (!mod) return <Navigate to="/" replace />;
  if (!mod.codeExercise) return <Navigate to={`/module/${mod.slug}`} replace />;

  const stage = getStageById(mod.stageId);
  const exercise = mod.codeExercise;
  const done = state.completedLabs.includes(exercise.id);
  const filename = `lab_${mod.order.replace('.', '_')}.py`;

  const allLabs = getCodeLabModules();
  const stageLabs = allLabs.filter((item) => item.stageId === activeStage);
  const currentIdx = allLabs.findIndex((m) => m.id === mod.id);
  const nextLab = currentIdx !== -1 && currentIdx < allLabs.length - 1 ? allLabs[currentIdx + 1] : undefined;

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {/* Top Breadcrumb + Completion Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)] min-w-0">
          <Link to="/" className="ui-transition hover:text-[var(--fg)] whitespace-nowrap">
            Roadmap
          </Link>
          <span>/</span>
          <span className="truncate">Stage {stage.order}</span>
          <span>/</span>
          <Link
            to={`/module/${mod.slug}`}
            className="ui-transition hover:text-[var(--fg)] truncate max-w-[260px]"
          >
            {mod.order} {mod.title}
          </Link>
          <span>/</span>
          <span className="text-[var(--fg)] font-medium whitespace-nowrap">Code Lab</span>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to={`/module/${mod.slug}`}
            className="ui-transition inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] whitespace-nowrap no-underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to module
          </Link>

          <label className="flex items-center gap-2 text-[13px] text-[var(--muted)] cursor-pointer select-none whitespace-nowrap">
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
                  : 'border-[var(--border-strong)] bg-[var(--surface)]'
              }`}
            >
              {done && <Check className="w-3 h-3 stroke-[2.5]" />}
            </span>
            <span className={done ? 'text-[var(--fg)] font-medium' : ''}>
              {done ? 'Lab complete' : 'Mark lab complete'}
            </span>
          </label>
        </div>
      </div>

      {/* Clean Switcher: Underline Stage Tabs + Connected Segmented Lab Control */}
      <nav aria-label="Available code labs" className="space-y-3.5">
        <div
          role="tablist"
          aria-label="Filter code labs by stage"
          className="shadow-[inset_0_-1px_0_var(--border)] flex flex-nowrap items-center gap-x-3.5 sm:gap-x-6 overflow-x-auto"
        >
          {STAGES.map((s) => {
            const selected = s.id === activeStage;
            const sLabs = allLabs.filter((item) => item.stageId === s.id);
            const sDone = sLabs.filter(
              (item) => item.codeExercise && state.completedLabs.includes(item.codeExercise.id)
            ).length;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveStage(s.id)}
                className={`ui-transition inline-flex items-baseline gap-1.5 pb-2 bg-transparent border-0 border-b-2 text-[13px] sm:text-[13.5px] cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  selected
                    ? 'border-[var(--accent)] text-[var(--fg)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)] font-medium'
                }`}
              >
                <span>Stage {s.order}</span>
                <span className="font-mono text-[11.5px] text-[var(--muted)] font-normal">
                  {sDone}/{sLabs.length}
                </span>
              </button>
            );
          })}
        </div>

        <div
          aria-label={`Labs in stage ${STAGES.find((s) => s.id === activeStage)?.order ?? ''}`}
          className={`${
            stageLabs.length === 4 ? 'grid grid-cols-4' : 'flex flex-wrap'
          } sm:inline-flex sm:flex-nowrap w-full sm:w-auto max-w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden divide-x divide-[var(--border)]`}
        >
          {stageLabs.map((item) => {
            const active = item.id === mod.id;
            const itemDone = item.codeExercise ? state.completedLabs.includes(item.codeExercise.id) : false;
            return (
              <Link
                key={item.id}
                to={`/module/${item.slug}/lab`}
                aria-current={active ? 'page' : undefined}
                className={`ui-transition inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[12.5px] no-underline whitespace-nowrap min-w-0 ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--fg)] font-semibold'
                    : 'bg-transparent text-[var(--muted)] font-medium hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)]/60'
                }`}
              >
                <span className={`font-mono ${active ? 'text-[var(--accent)]' : ''}`}>{item.order}</span>
                <span className="hidden lg:inline truncate max-w-[145px] xl:max-w-[185px]">
                  {item.title.split(':')[0]}
                </span>
                {itemDone && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--plot-3)] shrink-0" />}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Main Page Header */}
      <header className="space-y-2.5 pt-1">
        <div className="text-[12.5px] font-mono text-[var(--muted)] tabular-nums">
          Lab {mod.order} · {exercise.difficulty} · {exercise.estimatedMinutes} min · Python / NumPy
        </div>
        <h1 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.025em] leading-[1.15] text-[var(--fg)] m-0">
          <MathText text={exercise.title} />
        </h1>
        <p className="text-[15px] leading-[1.65] text-[var(--muted)] m-0 max-w-[68ch]">
          <MathText text={exercise.goal} />
        </p>
      </header>

      {/* Two-Column Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start pt-2">
        {/* Left Column: Continuous Borderless Specification Sheet */}
        <section
          aria-label="Problem specification"
          className="lg:col-span-5 min-w-0 divide-y divide-[var(--border)]"
        >
          {/* Problem Statement */}
          <div className="pb-6 space-y-3">
            <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
              Problem Statement
            </h2>
            <div className="space-y-2.5 text-[14.5px] leading-[1.7] text-[var(--fg)]/90">
              {exercise.problemStatement.map((para, i) => (
                <p key={i} className="m-0">
                  <MathText text={para} />
                </p>
              ))}
            </div>
          </div>

          {/* Mathematical Specification */}
          <div className="py-6 space-y-3">
            <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
              Mathematical Specification
            </h2>
            <div className="border-l-2 border-[var(--accent)] bg-[var(--surface)]/65 px-4 py-2.5 rounded-r-lg space-y-2 text-[14px] text-[var(--fg)]">
              {exercise.mathSpec.map((tex, i) => (
                <BlockMath key={i} tex={tex} />
              ))}
            </div>
          </div>

          {/* Function Contract */}
          <div className="py-6 space-y-4">
            <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
              Function Contract
            </h2>
            <pre className="m-0 px-3.5 py-2.5 rounded-lg bg-[var(--surface)]/75 overflow-x-auto text-[12px] leading-relaxed text-[var(--accent)] font-mono">
              <code>{exercise.functionSpec.signature}</code>
            </pre>

            <div className="space-y-2">
              <div className="text-[12.5px] font-semibold text-[var(--muted)] uppercase tracking-[0.04em]">
                Parameters
              </div>
              <dl className="m-0 divide-y divide-[var(--border)]/65">
                {exercise.functionSpec.parameters.map((param) => (
                  <div key={param.name} className="py-2.5 first:pt-0.5 last:pb-0 space-y-0.5">
                    <dt className="flex flex-wrap items-baseline gap-2 text-[13px]">
                      <code className="font-mono font-semibold text-[var(--fg)]">{param.name}</code>
                      <span className="font-mono text-[11.5px] text-[var(--muted)]">{param.type}</span>
                    </dt>
                    <dd className="m-0 text-[13.5px] leading-relaxed text-[var(--muted)]">
                      <MathText text={param.description} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="space-y-1 pt-3 border-t border-[var(--border)]/65">
              <div className="text-[12.5px] font-semibold text-[var(--muted)] uppercase tracking-[0.04em]">
                Returns
              </div>
              <p className="m-0 text-[13.5px] leading-relaxed text-[var(--fg)]/90">
                <MathText text={exercise.functionSpec.returns} />
              </p>
            </div>
          </div>

          {/* Implementation Checklist */}
          <div className="py-6 space-y-3">
            <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
              Implementation Checklist
            </h2>
            <ol className="list-decimal m-0 pl-5 space-y-2 text-[14px] leading-[1.65] text-[var(--fg)]/90 marker:text-[var(--muted)] marker:font-mono marker:text-[12.5px]">
              {exercise.requirements.map((req, i) => (
                <li key={i}>
                  <MathText text={req} />
                </li>
              ))}
            </ol>
          </div>

          {/* Constraints & Pitfalls */}
          <div className="py-6 space-y-3">
            <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
              Constraints &amp; Pitfalls
            </h2>
            <ul className="list-disc m-0 pl-5 space-y-2 text-[14px] leading-[1.65] text-[var(--fg)]/85 marker:text-[var(--muted)]">
              {exercise.edgeCases.map((note, i) => (
                <li key={i}>
                  <MathText text={note} />
                </li>
              ))}
            </ul>
          </div>

          {/* Research Extension */}
          <div className="pt-6">
            <div className="border-l-2 border-[var(--border-strong)] pl-4 space-y-1.5">
              <h2 className="text-[12px] font-semibold text-[var(--muted)] uppercase tracking-[0.05em] m-0">
                Research Extension
              </h2>
              <p className="m-0 text-[13.5px] leading-[1.65] text-[var(--muted)]">
                <MathText text={exercise.researchExtension} />
              </p>
            </div>
          </div>
        </section>

        {/* Right Column: Unified Elevated Code Workbench (2 cohesive surfaces) */}
        <section
          aria-label="Code workspace and verification"
          className="lg:col-span-7 lg:sticky lg:top-20 space-y-6 min-w-0"
        >
          {/* Surface 1: Primary Code Stage + Sample I/O */}
          <div
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden"
            style={{ boxShadow: 'var(--shadow-lab)' }}
          >
            <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] bg-[var(--surface-elevated)]/40 flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2 min-w-0">
                <h2 className="text-[13px] font-mono font-medium text-[var(--fg)] m-0 truncate">
                  {filename}
                </h2>
                <span className="hidden sm:inline text-[12px] text-[var(--muted)] whitespace-nowrap">
                  · Python / NumPy
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyText(exercise.starterCode, 'starter')}
                className="ui-transition inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer shrink-0"
              >
                {copiedId === 'starter' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === 'starter' ? 'Copied' : 'Copy starter'}
              </button>
            </div>

            <pre className="m-0 p-4 sm:p-5 bg-[var(--bg)] overflow-x-auto text-[13px] leading-relaxed text-[var(--fg)] font-mono">
              <code>{exercise.starterCode}</code>
            </pre>

            <div className="border-t border-[var(--border)] p-4 sm:p-5 bg-[var(--surface)] space-y-3">
              <h3 className="text-[13px] font-semibold text-[var(--fg)] m-0">
                Deterministic Sample I/O
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="space-y-1.5 min-w-0">
                  <div className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                    Input
                  </div>
                  <pre className="m-0 px-3.5 py-2.5 rounded-lg bg-[var(--bg)]/85 border border-[var(--border)]/70 overflow-x-auto whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-[var(--fg)] font-mono">
                    <code>{exercise.sampleIO.input}</code>
                  </pre>
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                    Expected Output (Verified)
                  </div>
                  <pre className="m-0 px-3.5 py-2.5 rounded-lg bg-[var(--bg)]/85 border border-[var(--border)]/70 overflow-x-auto whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-[var(--plot-3)] font-mono">
                    <code>{exercise.sampleIO.expectedOutput}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>

          {/* Surface 2: Self-Check Verification Script + Reference Solution */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface-elevated)]/30 flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <h2 className="text-[13.5px] font-semibold text-[var(--fg)] m-0 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  Self-Check Verification Script
                </h2>
                <p className="m-0 text-[12px] text-[var(--muted)]">
                  Paste directly below your implementation and run{' '}
                  <code className="font-mono text-[var(--fg)]">python {filename}</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText(exercise.assertions, 'assert')}
                className="ui-transition inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer shrink-0"
              >
                {copiedId === 'assert' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === 'assert' ? 'Copied' : 'Copy checks'}
              </button>
            </div>

            <pre className="m-0 p-4 sm:p-5 bg-[var(--bg)] overflow-x-auto text-[12.5px] leading-relaxed text-[var(--fg)] font-mono">
              <code>{exercise.assertions}</code>
            </pre>

            <details className="border-t border-[var(--border)]">
              <summary className="ui-transition px-4 sm:px-5 py-3.5 cursor-pointer flex items-center justify-between gap-2 text-[13.5px] font-semibold text-[var(--fg)] hover:bg-[var(--surface-elevated)]/60 select-none">
                <span>Reference Solution (Try it yourself first)</span>
                <ChevronRight className="chevron-icon w-4 h-4 text-[var(--muted)] shrink-0" />
              </summary>
              <div className="border-t border-[var(--border)]">
                <div className="px-4 sm:px-5 py-2 bg-[var(--surface-elevated)]/30 border-b border-[var(--border)]/70 flex justify-end">
                  <button
                    type="button"
                    onClick={() => copyText(exercise.referenceSolution, 'ref')}
                    className="ui-transition inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer"
                  >
                    {copiedId === 'ref' ? (
                      <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === 'ref' ? 'Copied' : 'Copy solution'}
                  </button>
                </div>
                <pre className="m-0 p-4 sm:p-5 bg-[var(--bg)] overflow-x-auto text-[13px] leading-relaxed text-[var(--fg)] font-mono">
                  <code>{exercise.referenceSolution}</code>
                </pre>
              </div>
            </details>
          </div>
        </section>
      </div>

      {/* Bottom Navigation */}
      <nav
        aria-label="Lab navigation"
        className="pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4"
      >
        <Link
          to={`/module/${mod.slug}`}
          className="ui-transition inline-flex items-center gap-2 text-[14px] text-[var(--muted)] hover:text-[var(--fg)] no-underline"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>
            Back to {mod.order} {mod.title}
          </span>
        </Link>

        {nextLab ? (
          <Link
            to={`/module/${nextLab.slug}/lab`}
            className="ui-transition inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent)] hover:underline no-underline ml-auto"
          >
            <span>
              Next Lab: {nextLab.order} {nextLab.title}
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
    </div>
  );
};
