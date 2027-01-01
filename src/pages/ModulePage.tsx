import React, { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import mathStyles from 'katex/dist/katex.min.css?inline';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bookmark, Check, BookOpen, Plus } from 'lucide-react';
import { useLocalizedCurriculum } from '../hooks/useLocalizedCurriculum';
import { tr } from '../lib/i18n';
import { useStudyStore } from '../store/useStudyStore';
import { ConceptAccordion } from '../components/concepts/ConceptAccordion';
import { LearningLoopPanel } from '../components/learning/LearningLoopPanel';
import { ResourceCompanion } from '../components/resources/ResourceCompanion';
import { MathText } from '../components/math/MathText';
import type { StageId } from '../types/curriculum';

const STAGE_COLOR: Record<StageId, string> = {
  'stage-0': 'var(--stage-0)',
  'stage-1': 'var(--stage-1)',
  'stage-2': 'var(--stage-2)',
  'stage-3': 'var(--stage-3)',
  'stage-4': 'var(--stage-4)',
};

const LIVE_MDX_MAP: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  // Stage 0
  'data-objectives-linear-models': React.lazy(() => import('../content/stage0/m1-data-objectives-linear.mdx')),
  'classical-models-unsupervised': React.lazy(() => import('../content/stage0/m2-classical-unsupervised.mdx')),
  'numpy-vectorization-pytorch-loop': React.lazy(() => import('../content/stage0/m3-numpy-pytorch-loop.mdx')),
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

const LIVE_MDX_ZH_MAP: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  // Problem-led chapters. Keep each lesson in its own lazy chunk.
  'data-objectives-linear-models': React.lazy(() => import('../lessons/S01')),
  'classical-models-unsupervised': React.lazy(() => import('../lessons/S02')),
  'numpy-vectorization-pytorch-loop': React.lazy(() => import('../lessons/S03')),
  // Stage 1
  // 1.1 and 1.2 use the embedded guide below.
  'inductive-bias': React.lazy(() => import('../content/zh/stage1/m3-inductive-bias.mdx')),
  'evaluation-rigor': React.lazy(() => import('../content/zh/stage1/m4-evaluation-rigor.mdx')),
  // Stage 2
  'autodiff-computational-graphs': React.lazy(() => import('../content/zh/stage2/m1-autodiff.mdx')),
  'signal-propagation-normalization': React.lazy(() => import('../content/zh/stage2/m2-signal-prop.mdx')),
  'optimization-dynamics': React.lazy(() => import('../content/zh/stage2/m3-optimization-dynamics.mdx')),
  'architectural-inductive-biases': React.lazy(() => import('../content/zh/stage2/m4-architectural-biases.mdx')),
  // Stage 3
  'transformer-internals': React.lazy(() => import('../content/zh/stage3/m1-transformer-internals.mdx')),
  'pretraining-scaling-laws': React.lazy(() => import('../content/zh/stage3/m2-pretraining-scaling-laws.mdx')),
  'post-training-reasoning': React.lazy(() => import('../content/zh/stage3/m3-post-training-reasoning.mdx')),
  'generative-ssl': React.lazy(() => import('../content/zh/stage3/m4-generative-ssl.mdx')),
  // Stage 4
  'mdps-value-methods': React.lazy(() => import('../content/zh/stage4/m1-mdps-value-methods.mdx')),
  'policy-gradients-ppo': React.lazy(() => import('../content/zh/stage4/m2-policy-gradients-ppo.mdx')),
  'systems-aware-research': React.lazy(() => import('../content/zh/stage4/m3-systems-aware-research.mdx')),
  'research-methodology': React.lazy(() => import('../content/zh/stage4/m4-research-methodology.mdx')),
};

// Optional reading. Only expose sources with a direct connection to the lesson.
const READING_IDS = new Set([
  'r-0-1-cs229', 'r-0-1-statquest', 'r-0-2-cs229-un', 'r-0-2-statquest-pca', 'r-0-3-numpy-bc', 'r-0-3-pytorch',
  'r-1-1-3b1b', 'r-1-1-distill', 'r-1-2-statquest', 'r-1-2-udl', 'r-1-3-grin', 'r-1-4-saito',
  'r-2-1-3b1b', 'r-2-1-baydin', 'r-2-2-he', 'r-2-2-rmsnorm', 'r-2-3-landscape', 'r-2-3-adamw', 'r-2-4-gdl',
  'r-3-1-3b1b', 'r-3-1-rope', 'r-3-2-chinchilla', 'r-3-3-dpo', 'r-3-3-grpo', 'r-3-4-fm', 'r-3-4-clip',
  'r-4-1-dqn', 'r-4-2-ppo', 'r-4-2-gae', 'r-4-3-flash', 'r-4-3-brrr', 'r-4-4-rliable', 'r-4-4-karpathy',
]);

type CompanionTab = 'resources' | 'questions' | 'notes';
const COMPANION_TABS: CompanionTab[] = ['resources', 'questions', 'notes'];
const MAX_OUTLINE_ITEMS = 14;

interface OutlineItem {
  id: string;
  label: string;
}

function slugifyHeading(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return base || 'section';
}

function extractHeadingLabel(heading: HTMLElement): string {
  const override = heading.dataset.outlineLabel?.trim();
  if (override) return override;
  const clone = heading.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.katex-mathml').forEach((node) => node.remove());
  return (clone.textContent || '')
    .replace(/\s+/g, ' ')
    .replace(/^Interactive Lab:\s*/i, '')
    .replace(/^交互实验[：:]\s*/, '')
    .trim();
}

/** Keep the native MathML fallback until KaTeX has rendered successfully. */
function typesetGuide(doc: Document) {
  if (doc.getElementById('atlas-katex-css')) return;
  const style = doc.createElement('style');
  style.id = 'atlas-katex-css';
  style.textContent = mathStyles;
  doc.head.prepend(style);
  for (const formula of doc.querySelectorAll<MathMLElement>('math[data-tex]')) {
    const node = doc.createElement('span');
    const displayMode = formula.getAttribute('display') === 'block';
    node.className = displayMode ? 'atlas-display' : 'atlas-inline';
    try {
      katex.render(formula.dataset.tex!, node, { displayMode, throwOnError: true });
      formula.replaceWith(node);
    } catch {
      // Retain the accessible native equation if a future edit has invalid TeX.
    }
  }
}

export const ModulePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { state, toggleModule, toggleReviewModule, markModuleVisited, upsertLog } = useStudyStore();
  const { modules, locale, getAdjacentModules, getModuleBySlug, getStageById } =
    useLocalizedCurriculum();
  const [activeTab, setActiveTab] = useState<CompanionTab>('resources');
  const [noteText, setNoteText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');
  const savedTimerRef = useRef<number | null>(null);
  const articleRef = useRef<HTMLElement>(null);
  const guideRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const root = guideRef.current?.contentDocument?.documentElement;
    if (root) root.dataset.theme = state.theme;
  }, [state.theme]);

  useEffect(() => {
    setActiveTab('resources');
    setNoteText('');
    setNoteSaved(false);
    setOutline([]);
    setActiveHeadingId('');
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
      savedTimerRef.current = null;
    }
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    const visited = getModuleBySlug(slug);
    if (visited) {
      markModuleVisited(visited.slug);
    }
  }, [slug, getModuleBySlug, markModuleVisited]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  // Observe article DOM for lazy-loaded MDX headings + Key Concepts
  useEffect(() => {
    const articleEl = articleRef.current;
    if (!articleEl) return;

    setOutline([]);
    setActiveHeadingId('');

    const collectHeadings = () => {
      const nodes = Array.from(
        articleEl.querySelectorAll<HTMLElement>(
          '.atlas-lesson h2, .atlas-prose > section h3, .atlas-prose h2, section[data-outline-section="true"] h2'
        )
      );
      const usedIds = new Set<string>();
      const items: OutlineItem[] = [];

      for (const heading of nodes) {
        if (items.length >= MAX_OUTLINE_ITEMS) break;
        const label = extractHeadingLabel(heading);
        if (!label) continue;

        const outlineSection = heading.closest<HTMLElement>('section[data-outline-section="true"]');
        const targetEl = outlineSection?.id ? outlineSection : heading;
        let id = targetEl.id;
        if (!id) {
          const base = slugifyHeading(label);
          id = base;
          let counter = 2;
          while (usedIds.has(id) || document.getElementById(id)) {
            id = `${base}-${counter++}`;
          }
          targetEl.id = id;
        }
        usedIds.add(id);
        targetEl.style.scrollMarginTop = '110px';
        items.push({ id, label });
      }

      setOutline((prev) => {
        if (
          prev.length === items.length &&
          prev.every((p, i) => p.id === items[i].id && p.label === items[i].label)
        ) {
          return prev;
        }
        return items;
      });
    };

    collectHeadings();

    const observer = new MutationObserver(() => {
      collectHeadings();
    });
    observer.observe(articleEl, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
    };
  }, [slug, locale]);

  // Track active section heading while scrolling
  useEffect(() => {
    if (outline.length === 0) return;

    const elements = outline
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const pickActive = () => {
      const threshold = 132;
      let current = elements[0].id;
      for (const el of elements) {
        if (el.getBoundingClientRect().top <= threshold) {
          current = el.id;
        } else {
          break;
        }
      }
      setActiveHeadingId((prev) => (prev === current ? prev : current));
    };

    pickActive();

    const io = new IntersectionObserver(
      () => {
        pickActive();
      },
      {
        rootMargin: '-72px 0px -60% 0px',
        threshold: [0, 1],
      }
    );

    for (const el of elements) io.observe(el);
    window.addEventListener('scroll', pickActive, { passive: true });

    return () => {
      io.disconnect();
      window.removeEventListener('scroll', pickActive);
    };
  }, [outline]);

  const mod = slug ? getModuleBySlug(slug) : undefined;
  if (!mod) return <Navigate to="/" replace />;

  const stage = getStageById(mod.stageId);
  const stageColor = STAGE_COLOR[stage.id];
  const { prev, next } = getAdjacentModules(mod.slug);
  const prerequisiteModules = (mod.prerequisites ?? [])
    .map((id) => modules.find((m) => m.id === id))
    .filter((m): m is (typeof modules)[number] => Boolean(m));
  const isCompleted = state.completedModules.includes(mod.id);
  const isFlaggedForReview = Boolean(state.reviewQueue?.includes(mod.id));
  const moduleNoteCount = state.researchLogs.filter((entry) => entry.moduleId === mod.id).length;
  const LiveMdx = locale === 'zh' ? LIVE_MDX_ZH_MAP[mod.slug] : LIVE_MDX_MAP[mod.slug];
  const walkthrough = locale === 'zh' && mod.stageId === 'stage-0';
  const readings = mod.resources.filter(item => READING_IDS.has(item.id));
  const handleOutlineClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const target = document.getElementById(targetId);
    if (!target) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    setActiveHeadingId(targetId);
  };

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
    <div className="lesson-page max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Compact Breadcrumb + Completion Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 text-[13px] text-[var(--muted)] min-w-0">
          <Link to="/" className="ui-transition hover:text-[var(--fg)] whitespace-nowrap no-underline">
            {tr(locale, 'Roadmap', '路线图')}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="inline-flex items-center gap-2 min-w-0">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: stageColor }}
              aria-hidden="true"
            />
            <span className="truncate">
              {tr(locale, `Stage ${stage.order}: ${stage.title}`, `阶段 ${stage.order}：${stage.title}`)}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" className="lg:hidden text-sm text-[var(--accent)] min-h-11" onClick={() => {
            setActiveTab('notes');
            document.getElementById('companion-tab-notes')?.focus({ preventScroll: true });
            document.getElementById('lesson-companion')?.scrollIntoView({ block: 'start' });
          }}>{tr(locale, 'Notes', '记笔记')}</button>
          <button
            type="button"
            onClick={() => toggleReviewModule(mod.id)}
            aria-pressed={isFlaggedForReview}
            className={`ui-transition inline-flex items-center gap-1.5 text-[13px] cursor-pointer select-none whitespace-nowrap bg-transparent border-0 p-0 ${
              isFlaggedForReview
                ? 'text-[var(--fg)] font-medium'
                : 'text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            <Bookmark
              className="w-3.5 h-3.5 shrink-0"
              style={
                isFlaggedForReview
                  ? { color: stageColor, fill: stageColor }
                  : undefined
              }
              aria-hidden="true"
            />
            <span>
              {isFlaggedForReview
                ? tr(locale, 'Flagged for review', '已标记待复习')
                : tr(locale, 'Flag for review', '标记待复习')}
            </span>
          </button>

          <span aria-hidden="true" className="hidden sm:inline h-3.5 w-px bg-[var(--border)]" />

          <label className="group flex items-center gap-2 text-[13px] text-[var(--muted)] cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={isCompleted}
              onChange={() => toggleModule(mod.id)}
              className="sr-only peer"
            />
            <span
              aria-hidden="true"
              className={`w-4 h-4 rounded-[4px] flex items-center justify-center border ui-transition peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--accent)] peer-focus-visible:outline-offset-2 ${
                isCompleted
                  ? 'bg-[var(--plot-3)] border-[var(--plot-3)] text-[var(--accent-fg)] atlas-check-pop'
                  : 'border-[var(--border-strong)] bg-transparent group-hover:border-[var(--fg)]/60'
              }`}
            >
              {isCompleted && <Check className="w-3 h-3 stroke-[2.5]" />}
            </span>
            <span
              className={`ui-transition ${
                isCompleted ? 'text-[var(--fg)] font-medium' : 'group-hover:text-[var(--fg)]'
              }`}
            >
              {isCompleted
                ? tr(locale, 'Module complete', '已完成')
                : tr(locale, 'Mark module complete', '标记完成')}
            </span>
          </label>
        </div>
      </div>

      {/* Main Two-Column Reading + Companion Rail Layout */}
      <div className="pt-8 sm:pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Main Content Column */}
        <article ref={articleRef} className="lg:col-span-8 min-w-0">
          <div key={mod.slug} className="atlas-reveal space-y-10">
            {locale === 'zh' && (mod.slug === 'gradient-descent' || mod.slug === 'overfitting-weight-decay') ? (
              <iframe
                title={mod.title}
                ref={guideRef}
                onLoad={(event) => {
                  const doc = event.currentTarget.contentDocument;
                  if (!doc) return;
                  doc.documentElement.dataset.theme = state.theme;
                  typesetGuide(doc);
                }}
                data-atlas-guide=""
                className="block w-full border-0 rounded-xl"
                style={{ height: '85vh' }}
                src={`./stage1.html?v=summary-4#${mod.order}`}
              />
            ) : walkthrough && LiveMdx ? (
              <div className="atlas-lesson">
                <div className="lesson-id">STAGE {stage.order}　/　{mod.order}</div>
                <h1>{mod.title}</h1>
                <React.Suspense fallback={<p role="status">正在准备本章图示…</p>}>
                  <LiveMdx />
                </React.Suspense>
              </div>
            ) : <>
            {/* Title Block: starts directly with h1 */}
            <header className="space-y-4">
              <h1
                className="font-display font-medium tracking-[-0.025em] leading-[1.12] text-[var(--fg)] m-0"
                style={{ fontSize: 'clamp(2rem, 3.2vw, 2.75rem)' }}
              >
                <span
                  className="font-mono font-medium tabular-nums mr-3 text-[0.72em] align-[0.06em]"
                  style={{ color: stageColor }}
                >
                  {mod.order}
                </span>
                {mod.title}
              </h1>
              <p className="text-[15.5px] leading-[1.68] text-[var(--muted)] m-0 max-w-[65ch]">
                <MathText text={mod.subtitle} />
              </p>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] text-[var(--muted)] tabular-nums">
                {mod.status !== 'live' && (
                  <>
                    <span>{tr(locale, 'Syllabus skeleton', '大纲骨架')}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{mod.estimatedTime}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {mod.keyConcepts.length}{' '}
                  {tr(locale, mod.keyConcepts.length === 1 ? 'concept' : 'concepts', '个概念')}
                </span>
                {mod.optionalFrontier && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{tr(locale, 'Optional frontier', '可选前沿')}</span>
                  </>
                )}
              </div>
              {prerequisiteModules.length > 0 && (
                <div
                  aria-label={tr(locale, 'Prerequisites', '前置基础')}
                  className="pt-3 border-t border-[var(--border)]/75 space-y-1.5 text-[13px]"
                >
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[var(--muted)]">
                    <span className="font-medium text-[var(--fg)]">
                      {tr(locale, 'Prerequisites', '前置基础')}
                    </span>
                    <span>
                      {tr(
                        locale,
                        'Recommended background (optional, skip if already familiar).',
                        '（可选，已熟悉可直接跳过）'
                      )}
                    </span>
                  </div>
                  <ul className="list-none m-0 p-0 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    {prerequisiteModules.map((prereq) => {
                      const prereqDone = state.completedModules.includes(prereq.id);
                      return (
                        <li key={prereq.id} className="m-0">
                          <Link
                            to={`/module/${prereq.slug}`}
                            className="ui-transition inline-flex items-center gap-1.5 text-[var(--fg)] hover:text-[var(--accent)] no-underline hover:underline underline-offset-4"
                          >
                            {prereqDone && (
                              <Check
                                className="w-3.5 h-3.5 shrink-0 text-[var(--plot-3)]"
                                aria-label={tr(locale, 'Completed', '已完成')}
                              />
                            )}
                            <span
                              className="font-mono text-[13px] font-medium tabular-nums"
                              style={{ color: STAGE_COLOR[prereq.stageId] }}
                            >
                              {prereq.order}
                            </span>
                            <span>{prereq.title}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </header>

            {/* Live MDX module or skeleton syllabus */}
            {mod.status === 'live' && LiveMdx ? (
              <div className="atlas-prose">
                <React.Suspense
                  fallback={
                    <div className="py-12 text-[13.5px] text-[var(--muted)]">
                      {tr(locale, 'Loading interactive module...', '正在加载交互模块...')}
                    </div>
                  }
                >
                  <LiveMdx />
                </React.Suspense>
              </div>
            ) : (
              <div className="space-y-8">
                <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                  <h2 className="font-display text-[21px] font-medium text-[var(--fg)] m-0 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[var(--accent)]" />
                    {tr(locale, 'Evolution question chain', '演化问题链')}
                  </h2>
                  <p className="text-[13.5px] text-[var(--muted)] m-0">
                    {tr(
                      locale,
                      'Answer these three prompts in your research log as you work through the primary sources on the right:',
                      '研读右侧原始资料时，在研究日志中回答以下三个问题：'
                    )}
                  </p>
                  <ol className="list-decimal m-0 pl-5 space-y-2 text-[14.5px] text-[var(--fg)] leading-relaxed">
                    {mod.keyQuestions.map((q, i) => (
                      <li key={i}>
                        <MathText text={q} />
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
                  <h2 className="font-display text-[21px] font-medium text-[var(--fg)] m-0">
                    {tr(locale, 'Just-in-time math pointers', '按需数学指引')}
                  </h2>
                  <ul className="list-disc m-0 pl-5 space-y-1.5 text-[14.5px] text-[var(--muted)]">
                    {mod.justInTimeMath.map((item, i) => (
                      <li key={i}>
                        <MathText text={item} />
                      </li>
                    ))}
                  </ul>
                </section>

                {mod.plannedLab && (
                  <section className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg)] p-5 space-y-1.5">
                    <h2 className="font-display text-[19px] font-medium text-[var(--fg)] m-0">
                      {tr(locale, 'Planned interactive lab', '规划中的交互实验')}
                    </h2>
                    <p className="text-[13.5px] text-[var(--muted)] m-0 leading-relaxed max-w-[65ch]">
                      <MathText text={mod.plannedLab} />
                    </p>
                  </section>
                )}
              </div>
            )}

            {/* Collapsible English Key Concepts across all modules */}
            <ConceptAccordion concepts={mod.keyConcepts} accentColor={stageColor} />
            </>}
            <LearningLoopPanel mod={mod} />
          </div>

          {/* Prev / Next Chapter Navigation */}
          <nav
            aria-label={tr(locale, 'Module sequence', '课程导航')}
            className="mt-12 pt-8 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-6"
          >
            <div className="min-w-0">
              {prev && (
                <Link
                  to={`/module/${prev.slug}`}
                  className="group ui-transition flex flex-col items-start gap-1.5 no-underline py-1"
                >
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] group-hover:text-[var(--fg)] ui-transition">
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:-translate-x-0.5 motion-reduce:transition-none" />
                    {tr(locale, 'Previous', '上一章')}
                  </span>
                  <span className="font-display text-[17px] sm:text-[18px] font-medium leading-snug text-[var(--fg)] group-hover:text-[var(--accent)] ui-transition">
                    <span className="font-mono text-[13px] tabular-nums text-[var(--muted)] mr-2">
                      {prev.order}
                    </span>
                    {prev.title}
                  </span>
                </Link>
              )}
            </div>

            <div className="min-w-0 sm:text-right flex sm:justify-end">
              {next ? (
                <Link
                  to={`/module/${next.slug}`}
                  className="group ui-transition flex flex-col sm:items-end gap-1.5 no-underline py-1"
                >
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] group-hover:text-[var(--fg)] ui-transition">
                    {tr(locale, 'Next', '下一章')}
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                  <span className="font-display text-[17px] sm:text-[18px] font-medium leading-snug text-[var(--fg)] group-hover:text-[var(--accent)] ui-transition">
                    <span className="font-mono text-[13px] tabular-nums text-[var(--muted)] mr-2">
                      {next.order}
                    </span>
                    {next.title}
                  </span>
                </Link>
              ) : (
                <Link
                  to="/log"
                  className="group ui-transition flex flex-col sm:items-end gap-1.5 no-underline py-1"
                >
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] group-hover:text-[var(--fg)] ui-transition">
                    {tr(locale, 'Next', '下一章')}
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                  <span className="font-display text-[17px] sm:text-[18px] font-medium leading-snug text-[var(--accent)] group-hover:underline">
                    {tr(locale, 'Open Research Log', '打开研究日志')}
                  </span>
                </Link>
              )}
            </div>
          </nav>
        </article>

        {/* Unified Calm Secondary Companion Rail */}
        <aside id="lesson-companion"
          aria-label={tr(locale, 'Module companion rail', '模块伴学栏')}
          className="lg:col-span-4 min-w-0 pt-8 border-t border-[var(--border)] lg:pt-0 lg:border-t-0 lg:sticky lg:top-20 lg:border-l lg:border-[var(--border)] lg:pl-7 space-y-6"
        >
          {/* Live On-Page Section Outline (desktop lg+) */}
          {outline.length >= 2 && (
            <nav
              aria-label={tr(locale, 'On this page', '本页目录')}
              className="hidden lg:block pb-6 border-b border-[var(--border)]/75"
            >
              <div className="text-[13px] font-medium text-[var(--fg)] mb-2.5">
                {tr(locale, 'On this page', '本页目录')}
              </div>
              <ul className="list-none m-0 p-0 border-l border-[var(--border)] space-y-0.5">
                {outline.map((item) => {
                  const isActive = activeHeadingId === item.id;
                  return (
                    <li key={item.id} className="m-0">
                      <a
                        href={`#${item.id}`}
                        onClick={(e) => handleOutlineClick(e, item.id)}
                        aria-current={isActive ? 'location' : undefined}
                        className={`ui-transition block pl-3.5 py-1 -ml-px border-l-2 text-[13px] leading-snug no-underline ${
                          isActive
                            ? 'text-[var(--fg)] font-medium'
                            : 'border-l-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                        }`}
                        style={isActive ? { borderLeftColor: stageColor } : undefined}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}

          {/* Companion Rail Tabs */}
          <div className="space-y-5">
            <div
              role="tablist"
              aria-label={tr(locale, 'Companion panels', '伴学面板')}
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
                className={`ui-transition inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap bg-transparent border-0 border-b-2 -mb-px pb-2.5 px-0 pt-0 cursor-pointer ${
                  activeTab === 'resources'
                    ? 'text-[var(--fg)] font-medium'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
                style={activeTab === 'resources' ? { borderBottomColor: stageColor } : undefined}
              >
                <span>{tr(locale, 'Reading', '选读')}</span>
                <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
                  ({readings.length})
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
                className={`ui-transition inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap bg-transparent border-0 border-b-2 -mb-px pb-2.5 px-0 pt-0 cursor-pointer ${
                  activeTab === 'questions'
                    ? 'text-[var(--fg)] font-medium'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
                style={activeTab === 'questions' ? { borderBottomColor: stageColor } : undefined}
              >
                <span>{tr(locale, 'Questions', '核心问题')}</span>
              </button>

              <button
                id="companion-tab-notes"
                type="button"
                role="tab"
                aria-selected={activeTab === 'notes'}
                aria-controls="companion-panel-notes"
                tabIndex={activeTab === 'notes' ? 0 : -1}
                onClick={() => setActiveTab('notes')}
                className={`ui-transition inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap bg-transparent border-0 border-b-2 -mb-px pb-2.5 px-0 pt-0 cursor-pointer ${
                  activeTab === 'notes'
                    ? 'text-[var(--fg)] font-medium'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
                style={activeTab === 'notes' ? { borderBottomColor: stageColor } : undefined}
              >
                <span>{tr(locale, 'Notes', '笔记')}</span>
                {noteSaved ? (
                  <Check
                    className="w-3.5 h-3.5 text-[var(--plot-3)] atlas-check-pop"
                    aria-label={tr(locale, 'Note saved', '笔记已保存')}
                  />
                ) : moduleNoteCount > 0 ? (
                  <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
                    ({moduleNoteCount})
                  </span>
                ) : null}
              </button>
            </div>

            {activeTab === 'resources' && (
              <div
                key="resources"
                id="companion-panel-resources"
                role="tabpanel"
                aria-labelledby="companion-tab-resources"
                className="atlas-reveal"
              >
                <details key={mod.slug} className="optional-reading">
                  <summary>{tr(locale, 'Further reading and videos', '展开本章选读')}</summary>
                  <ResourceCompanion resources={readings} />
                </details>
              </div>
            )}

            {activeTab === 'questions' && (
              <div
                key="questions"
                id="companion-panel-questions"
                role="tabpanel"
                aria-labelledby="companion-tab-questions"
                className="atlas-reveal space-y-3"
              >
                <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed">
                  {tr(locale, 'Core questions resolved in this module:', '本模块要解答的核心问题：')}
                </p>
                <ol className="list-decimal m-0 pl-5 space-y-3 text-[13.5px] leading-relaxed text-[var(--fg)] marker:font-mono marker:text-[13px] marker:text-[var(--muted)]">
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
                key="notes"
                id="companion-panel-notes"
                role="tabpanel"
                aria-labelledby="companion-tab-notes"
                className="atlas-reveal space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-[13px] font-medium text-[var(--fg)] m-0">
                    {tr(locale, 'Quick research note', '快速研究笔记')}
                  </h2>
                  <Link
                    to="/log"
                    className="group ui-transition inline-flex items-center gap-1 text-[13px] text-[var(--muted)] hover:text-[var(--accent)] no-underline"
                  >
                    {tr(locale, 'View all', '查看全部')}
                    <ArrowRight className="w-3 h-3 transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </Link>
                </div>
                <form onSubmit={handleSaveQuickNote} className="space-y-2.5">
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={4}
                    placeholder={tr(
                      locale,
                      'Write a sharp observation, failure mode, or open question...',
                      '记录一条关键观察、失效模式或待解问题...'
                    )}
                    aria-label={tr(locale, 'Quick research note', '快速研究笔记')}
                    className="ui-transition w-full px-3 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/75 text-[var(--fg)] text-[13.5px] leading-relaxed resize-y placeholder:text-[var(--muted)]/75 focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="submit"
                      disabled={!noteText.trim()}
                      className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0 hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {tr(locale, 'Save to log', '保存到日志')}
                    </button>
                    {noteSaved ? (
                      <span className="inline-flex items-center gap-1 text-[13px] text-[var(--plot-3)]">
                        <Check className="w-3.5 h-3.5 atlas-check-pop" />
                        {tr(locale, 'Saved locally', '已保存到本地')}
                      </span>
                    ) : moduleNoteCount > 0 ? (
                      <span className="text-[13px] text-[var(--muted)] tabular-nums">
                        {tr(locale, `${moduleNoteCount} saved`, `已存 ${moduleNoteCount} 条`)}
                      </span>
                    ) : null}
                  </div>
                </form>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
