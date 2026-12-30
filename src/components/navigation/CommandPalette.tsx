import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  BookOpen,
  Code2,
  Lightbulb,
  Compass,
  NotebookPen,
  Cloud,
  Sun,
  Moon,
  Check,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { MODULES, STAGES } from '../../data/curriculum';
import { useStudyStore } from '../../store/useStudyStore';
import { MathText } from '../math/MathText';
import type { StageId } from '../../types/curriculum';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onToggleTheme: () => void;
  onOpenSync: () => void;
}

type PaletteGroup = 'Actions' | 'Modules' | 'Code labs' | 'Key concepts';

interface PaletteItem {
  id: string;
  group: PaletteGroup;
  title: string;
  subtitle: string;
  indexLabel?: string;
  stageId?: StageId;
  completed?: boolean;
  searchPrimary: string;
  searchSecondary: string;
  action: () => void;
}

const GROUP_ORDER: PaletteGroup[] = ['Actions', 'Modules', 'Code labs', 'Key concepts'];

const STAGE_COLOR: Record<StageId, string> = {
  'stage-0': 'var(--stage-0)',
  'stage-1': 'var(--stage-1)',
  'stage-2': 'var(--stage-2)',
  'stage-3': 'var(--stage-3)',
  'stage-4': 'var(--stage-4)',
};

function normalizeZhGloss(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/[（）()，,、；;：:·/]/g, ' ');
}

function normalizeForSearch(raw: string): string {
  return raw
    .replace(/\\([a-zA-Z]+)/g, ' $1 ')
    .replace(/[$`{}^_\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function buildAcronym(text: string): string {
  return text
    .split(/[\s\-/]+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .toLowerCase();
}

function scoreField(query: string, text: string, words: string[], acronym: string): number {
  if (!query || !text) return 0;
  if (text === query) return 160;
  if (words.includes(query)) return 135;

  const prefixIdx = words.findIndex((w) => w.startsWith(query));
  if (prefixIdx !== -1) return 110 - Math.min(18, prefixIdx * 2);

  if (query.length >= 2 && acronym === query) return 105;

  // Reject single-char non-prefix hits and scattered subsequences
  if (query.length < 2) return 0;

  const subIdx = text.indexOf(query);
  if (subIdx === -1) return 0;

  // Word-boundary start check already handled above; this is a mid-word substring (e.g. "grad" in "autograd")
  return Math.max(36, 52 - Math.min(16, subIdx * 0.25));
}

function scoreItem(rawQuery: string, item: PaletteItem): number {
  const query = normalizeForSearch(rawQuery);
  if (!query) return 1;

  const tokens = query.split(' ').filter(Boolean);
  const pWords = item.searchPrimary.split(' ').filter(Boolean);
  const sWords = item.searchSecondary.split(' ').filter(Boolean);
  const pAcronym = buildAcronym(item.searchPrimary);
  const sAcronym = buildAcronym(item.searchSecondary);
  const combined = `${item.searchPrimary} ${item.searchSecondary}`;

  let total = 0;
  for (const token of tokens) {
    const pScore = scoreField(token, item.searchPrimary, pWords, pAcronym);
    const sScore = scoreField(token, item.searchSecondary, sWords, sAcronym) * 0.52;
    const best = Math.max(pScore, sScore);
    if (best <= 0) return 0;
    total += best;
  }

  // Boost contiguous multi-word matches
  if (tokens.length > 1) {
    if (item.searchPrimary.includes(query)) total += 36;
    else if (combined.includes(query)) total += 18;
  }

  return total;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onToggleTheme,
  onOpenSync,
}) => {
  const navigate = useNavigate();
  const { state } = useStudyStore();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const shouldRestoreFocusRef = useRef(true);

  const stageMap = useMemo(() => new Map(STAGES.map((s) => [s.id, s])), []);

  const allItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = [
      {
        id: 'action-roadmap',
        group: 'Actions',
        title: 'Roadmap',
        subtitle: 'Overview of all four stages and module progress',
        searchPrimary: 'roadmap home stages curriculum overview',
        searchSecondary: 'all modules progress',
        action: () => navigate('/'),
      },
      {
        id: 'action-log',
        group: 'Actions',
        title: 'Research Log',
        subtitle: 'Notes, ablations, and paper reflections',
        searchPrimary: 'research log notes papers journal',
        searchSecondary: 'ablations experiments',
        action: () => navigate('/log'),
      },
      {
        id: 'action-sync',
        group: 'Actions',
        title: 'GitHub Sync',
        subtitle: 'Configure private Gist backup or export JSON',
        searchPrimary: 'github sync gist backup export import json',
        searchSecondary: 'token settings cloud',
        action: () => onOpenSync(),
      },
      {
        id: 'action-theme',
        group: 'Actions',
        title: state.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        subtitle:
          state.theme === 'dark'
            ? 'Preview Archival Monograph light mode'
            : 'Return to Obsidian Observatory dark mode',
        searchPrimary: 'toggle theme dark light mode appearance color',
        searchSecondary: 'obsidian archival monograph switch',
        action: () => onToggleTheme(),
      },
    ];

    for (const mod of MODULES) {
      const stage = stageMap.get(mod.stageId);
      const stageText = stage ? `stage ${stage.order} ${stage.title}` : '';

      items.push({
        id: `mod-${mod.id}`,
        group: 'Modules',
        title: mod.title,
        subtitle: mod.subtitle,
        indexLabel: mod.order,
        stageId: mod.stageId,
        completed: state.completedModules.includes(mod.id),
        searchPrimary: normalizeForSearch(`${mod.order} ${mod.title}`),
        searchSecondary: normalizeForSearch(`${mod.subtitle} ${mod.slug.replace(/-/g, ' ')} ${stageText}`),
        action: () => navigate(`/module/${mod.slug}`),
      });

      if (mod.codeExercise) {
        const lab = mod.codeExercise;
        items.push({
          id: `lab-${lab.id}`,
          group: 'Code labs',
          title: lab.title,
          subtitle: `Module ${mod.order}: ${mod.title}`,
          indexLabel: mod.order,
          stageId: mod.stageId,
          completed: state.completedLabs.includes(lab.id),
          searchPrimary: normalizeForSearch(`${mod.order} ${lab.title} code lab`),
          searchSecondary: normalizeForSearch(
            `${mod.title} ${lab.functionSpec.signature} ${lab.goal} ${stageText}`
          ),
          action: () => navigate(`/module/${mod.slug}/lab`),
        });
      }

      for (const concept of mod.keyConcepts) {
        items.push({
          id: `concept-${concept.id}`,
          group: 'Key concepts',
          title: concept.term,
          subtitle: `${mod.order} ${mod.title}`,
          indexLabel: mod.order,
          stageId: mod.stageId,
          searchPrimary: normalizeForSearch(concept.term),
          searchSecondary: normalizeForSearch(
            `${concept.oneLiner} ${normalizeZhGloss(concept.zhTerm)} ${mod.order} ${mod.title} ${stageText}`
          ),
          action: () => navigate(`/module/${mod.slug}`),
        });
      }
    }

    return items;
  }, [
    navigate,
    onOpenSync,
    onToggleTheme,
    stageMap,
    state.completedLabs,
    state.completedModules,
    state.theme,
  ]);

  const { flatResults, groupedResults } = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      // Clean initial view: all actions + all 16 modules (concepts/labs appear on typing)
      const initial = allItems.filter(
        (item) => item.group === 'Actions' || item.group === 'Modules'
      );
      const groups: Array<{ group: PaletteGroup; items: PaletteItem[] }> = [];
      for (const group of GROUP_ORDER) {
        const slice = initial.filter((item) => item.group === group);
        if (slice.length > 0) groups.push({ group, items: slice });
      }
      return { flatResults: initial, groupedResults: groups };
    }

    const rawScored = allItems
      .map((item) => ({ item, score: scoreItem(trimmed, item) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);

    const topScore = rawScored[0]?.score ?? 0;
    // Prune weak incidental mid-word hits in secondary copy when strong title/word hits exist
    const minScore = topScore >= 100 ? 36 : 1;
    const scored = rawScored.filter((entry) => entry.score >= minScore);

    const candidateGroups: Array<{
      group: PaletteGroup;
      items: PaletteItem[];
      top: number;
      orderIdx: number;
    }> = [];

    for (let gi = 0; gi < GROUP_ORDER.length; gi++) {
      const group = GROUP_ORDER[gi];
      const matches = scored.filter((entry) => entry.item.group === group).slice(0, 12);
      if (matches.length > 0) {
        candidateGroups.push({
          group,
          items: matches.map((entry) => entry.item),
          top: matches[0].score,
          orderIdx: gi,
        });
      }
    }

    // Dynamically sort groups by highest match score so exact matches always lead
    candidateGroups.sort((a, b) => b.top - a.top || a.orderIdx - b.orderIdx);

    const groups = candidateGroups.map(({ group, items }) => ({ group, items }));
    const orderedFlat = groups.flatMap((g) => g.items);

    return { flatResults: orderedFlat, groupedResults: groups };
  }, [allItems, query]);

  const counts = useMemo(() => {
    const modulesCount = MODULES.length;
    const labsCount = MODULES.filter((m) => Boolean(m.codeExercise)).length;
    const conceptsCount = MODULES.reduce((sum, m) => sum + m.keyConcepts.length, 0);
    return { modulesCount, labsCount, conceptsCount };
  }, []);

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    shouldRestoreFocusRef.current = true;
    setQuery('');
    setActiveIndex(0);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
      if (shouldRestoreFocusRef.current && restoreFocusRef.current?.isConnected) {
        restoreFocusRef.current.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const current = flatResults[activeIndex];
    if (!current) return;
    const node = optionRefs.current[current.id];
    node?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, flatResults, open]);

  const runItem = useCallback(
    (item: PaletteItem) => {
      shouldRestoreFocusRef.current = false;
      onClose();
      item.action();
    },
    [onClose]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatResults.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatResults.length === 0) return;
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
      return;
    }

    if (e.key === 'Enter') {
      const target = flatResults[activeIndex];
      if (!target) return;
      e.preventDefault();
      runItem(target);
    }
  };

  if (!open) return null;

  const activeItem = flatResults[activeIndex];
  const indexLookup = new Map<string, number>();
  flatResults.forEach((item, idx) => indexLookup.set(item.id, idx));

  const renderIcon = (item: PaletteItem) => {
    if (item.id === 'action-roadmap') return <Compass className="w-4 h-4 text-[var(--muted)]" />;
    if (item.id === 'action-log') return <NotebookPen className="w-4 h-4 text-[var(--muted)]" />;
    if (item.id === 'action-sync') return <Cloud className="w-4 h-4 text-[var(--muted)]" />;
    if (item.id === 'action-theme') {
      return state.theme === 'dark' ? (
        <Sun className="w-4 h-4 text-[var(--muted)]" />
      ) : (
        <Moon className="w-4 h-4 text-[var(--muted)]" />
      );
    }
    if (item.group === 'Modules') return <BookOpen className="w-3.5 h-3.5 opacity-80" />;
    if (item.group === 'Code labs') return <Code2 className="w-3.5 h-3.5 opacity-80" />;
    return <Lightbulb className="w-3.5 h-3.5 opacity-80" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[13vh] px-4 pb-6 bg-black/55 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="atlas-modal-in w-full max-w-[640px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--shadow-lab)] overflow-hidden flex flex-col max-h-[76vh]">
        {/* Search bar */}
        <div className="ui-transition flex items-center gap-3 px-4 h-13 border-b border-[var(--border)] focus-within:border-[var(--accent)]/60">
          <Search className="w-4 h-4 text-[var(--muted)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="command-palette-list"
            aria-activedescendant={activeItem ? `cp-opt-${activeItem.id}` : undefined}
            aria-label="Search modules, code labs, key concepts, and actions"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${counts.modulesCount} modules, ${counts.labsCount} labs, ${counts.conceptsCount} concepts...`}
            className="flex-1 bg-transparent border-0 outline-none focus-visible:outline-none text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)] min-w-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="ui-transition p-1 rounded text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)] bg-transparent border-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center font-mono text-[13px] leading-none px-1.5 py-0.5 rounded border border-[var(--border)] bg-[var(--surface-elevated)]/80 text-[var(--muted)]">
            Esc
          </kbd>
        </div>

        {/* Results */}
        <div
          id="command-palette-list"
          role="listbox"
          aria-label="Command palette results"
          className="atlas-thin-scroll overflow-y-auto overscroll-contain p-2 space-y-3"
        >
          {flatResults.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-1.5">
              <div className="text-[14px] font-medium text-[var(--fg)]">
                No matches for &ldquo;{query.trim()}&rdquo;
              </div>
              <div className="text-[13px] text-[var(--muted)]">
                Try searching for momentum, RoPE, PPO, weight decay, or Research Log.
              </div>
            </div>
          ) : (
            groupedResults.map(({ group, items }) => (
              <div key={group} role="group" aria-label={group}>
                <div className="px-2.5 pt-1 pb-1.5 text-[13px] font-medium text-[var(--muted)]">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const flatIdx = indexLookup.get(item.id) ?? 0;
                    const isActive = flatIdx === activeIndex;
                    const accentVar = item.stageId ? STAGE_COLOR[item.stageId] : 'var(--accent)';

                    return (
                      <button
                        key={item.id}
                        id={`cp-opt-${item.id}`}
                        ref={(el) => {
                          optionRefs.current[item.id] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(flatIdx)}
                        onClick={() => runItem(item)}
                        className={`ui-transition w-full text-left flex items-center gap-3 px-2.5 py-2 rounded-lg border-0 cursor-pointer ${
                          isActive
                            ? 'bg-[var(--surface-elevated)] text-[var(--fg)]'
                            : 'bg-transparent text-[var(--fg)]'
                        }`}
                      >
                        <div className="w-9 shrink-0 flex items-center justify-center">
                          {item.indexLabel ? (
                            <span
                              className="font-mono text-[13px] font-semibold tabular-nums"
                              style={{ color: accentVar }}
                            >
                              {item.indexLabel}
                            </span>
                          ) : (
                            renderIcon(item)
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[14px] font-medium text-[var(--fg)] truncate">
                              <MathText text={item.title} />
                            </span>
                            {item.completed && (
                              <Check
                                className="w-3.5 h-3.5 shrink-0 text-[var(--plot-3)]"
                                aria-label="Completed"
                              />
                            )}
                          </div>
                          <div className="text-[13px] text-[var(--muted)] truncate">
                            <MathText text={item.subtitle} />
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-2 text-[var(--muted)]">
                          {item.indexLabel && (
                            <span className="hidden sm:inline-flex" aria-hidden="true">
                              {renderIcon(item)}
                            </span>
                          )}
                          {isActive && (
                            <CornerDownLeft
                              className="w-3.5 h-3.5 text-[var(--accent)]"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer hints */}
        <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--code-bg)] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--muted)]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="font-mono text-[13px] px-1 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] leading-none">
                ↑↓
              </kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="font-mono text-[13px] px-1 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] leading-none">
                ↵
              </kbd>
              Open
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="font-mono text-[13px] px-1 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] leading-none">
                Esc
              </kbd>
              Close
            </span>
          </div>
          {!query.trim() && (
            <span className="tabular-nums">
              Type to filter {counts.labsCount} labs and {counts.conceptsCount} concepts
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
