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
  Languages,
  Check,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { MODULES as EN_MODULES, STAGES as EN_STAGES } from '../../data/curriculum';
import { useStudyStore } from '../../store/useStudyStore';
import { useLocale, useLocalizedCurriculum } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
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

  const hasCjk = /[\u4e00-\u9fff]/.test(query);
  // Reject single-char non-prefix Latin hits and scattered subsequences
  if (query.length < 2 && !hasCjk) return 0;

  const subIdx = text.indexOf(query);
  if (subIdx === -1) return 0;

  // Word-boundary start check already handled above; this is a mid-word substring (e.g. "grad" in "autograd") or CJK phrase hit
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
  const { locale, setLocale } = useLocale();
  const { modules, stages } = useLocalizedCurriculum();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const shouldRestoreFocusRef = useRef(true);

  const groupLabel = useCallback(
    (group: PaletteGroup): string => {
      switch (group) {
        case 'Actions':
          return tr(locale, 'Actions', '快捷操作');
        case 'Modules':
          return tr(locale, 'Modules', '课程模块');
        case 'Code labs':
          return tr(locale, 'Code labs', '代码实验');
        case 'Key concepts':
          return tr(locale, 'Key concepts', '核心概念');
      }
    },
    [locale]
  );

  const stageMap = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);
  const enStageMap = useMemo(() => new Map(EN_STAGES.map((s) => [s.id, s])), []);
  const enModuleMap = useMemo(() => new Map(EN_MODULES.map((m) => [m.id, m])), []);

  const allItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = [
      {
        id: 'action-roadmap',
        group: 'Actions',
        title: tr(locale, 'Roadmap', '路线图'),
        subtitle: tr(
          locale,
          'Overview of all four stages and module progress',
          '总览全部五个阶段与课程学习进度'
        ),
        searchPrimary: 'roadmap home stages curriculum overview 路线图 首页 阶段 课程',
        searchSecondary: 'all modules progress 进度 总览',
        action: () => navigate('/'),
      },
      {
        id: 'action-log',
        group: 'Actions',
        title: tr(locale, 'Research Log', '研究日志'),
        subtitle: tr(
          locale,
          'Notes, ablations, and paper reflections',
          '实验笔记、消融记录与五问论文笔记'
        ),
        searchPrimary: 'research log notes papers journal 研究日志 笔记 论文 记录',
        searchSecondary: 'ablations experiments 消融 实验',
        action: () => navigate('/log'),
      },
      {
        id: 'action-sync',
        group: 'Actions',
        title: tr(locale, 'GitHub Sync', 'GitHub 同步'),
        subtitle: tr(
          locale,
          'Configure secret Gist backup or export JSON',
          '配置 Secret Gist 同步或导出 JSON 备份'
        ),
        searchPrimary: 'github sync gist backup export import json 同步 备份 导出 导入',
        searchSecondary: 'token settings cloud secret gist 令牌 设置',
        action: () => onOpenSync(),
      },
      {
        id: 'action-locale',
        group: 'Actions',
        title: tr(locale, 'Switch to 中文', 'Switch to English'),
        subtitle: tr(
          locale,
          'Switch interface and curriculum content to Simplified Chinese',
          '将界面与课程内容切换回英文版'
        ),
        searchPrimary: 'language locale chinese english 中文 英文 切换语言 zh en',
        searchSecondary: 'switch translate i18n 语言',
        action: () => setLocale(locale === 'zh' ? 'en' : 'zh'),
      },
      {
        id: 'action-theme',
        group: 'Actions',
        title:
          state.theme === 'dark'
            ? tr(locale, 'Switch to light theme', '切换到浅色主题')
            : tr(locale, 'Switch to dark theme', '切换到深色主题'),
        subtitle:
          state.theme === 'dark'
            ? tr(
                locale,
                'Preview Archival Monograph light mode',
                '切换为纸感浅色阅读模式'
              )
            : tr(
                locale,
                'Return to Obsidian Observatory dark mode',
                '切换回深色天文台模式'
              ),
        searchPrimary: 'toggle theme dark light mode appearance color 主题 深色 浅色 外观',
        searchSecondary: 'obsidian archival monograph switch 切换',
        action: () => onToggleTheme(),
      },
    ];

    for (const mod of modules) {
      const enMod = enModuleMap.get(mod.id);
      const stage = stageMap.get(mod.stageId);
      const enStage = enStageMap.get(mod.stageId);
      const stageText = `${stage ? `stage ${stage.order} ${stage.title}` : ''} ${
        enStage ? enStage.title : ''
      }`;
      const enModText = enMod ? `${enMod.title} ${enMod.subtitle}` : '';

      items.push({
        id: `mod-${mod.id}`,
        group: 'Modules',
        title: mod.title,
        subtitle: mod.subtitle,
        indexLabel: mod.order,
        stageId: mod.stageId,
        completed: state.completedModules.includes(mod.id),
        searchPrimary: normalizeForSearch(`${mod.order} ${mod.title}`),
        searchSecondary: normalizeForSearch(
          `${mod.subtitle} ${enModText} ${mod.slug.replace(/-/g, ' ')} ${stageText}`
        ),
        action: () => navigate(`/module/${mod.slug}`),
      });

      if (mod.codeExercise) {
        const lab = mod.codeExercise;
        const enLab = enMod?.codeExercise;
        const enLabText = enLab ? `${enLab.title} ${enLab.goal}` : '';
        items.push({
          id: `lab-${lab.id}`,
          group: 'Code labs',
          title: lab.title,
          subtitle: tr(
            locale,
            `Module ${mod.order}: ${mod.title}`,
            `课程 ${mod.order}：${mod.title}`
          ),
          indexLabel: mod.order,
          stageId: mod.stageId,
          completed: state.completedLabs.includes(lab.id),
          searchPrimary: normalizeForSearch(`${mod.order} ${lab.title} code lab 代码实验`),
          searchSecondary: normalizeForSearch(
            `${mod.title} ${enLabText} ${enMod?.title ?? ''} ${lab.functionSpec.signature} ${lab.goal} ${stageText}`
          ),
          action: () => navigate(`/module/${mod.slug}/lab`),
        });
      }

      const enConceptMap = new Map((enMod?.keyConcepts ?? []).map((c) => [c.id, c]));
      for (const concept of mod.keyConcepts) {
        const enConcept = enConceptMap.get(concept.id);
        const enConceptText = enConcept ? `${enConcept.term} ${enConcept.oneLiner}` : '';
        items.push({
          id: `concept-${concept.id}`,
          group: 'Key concepts',
          title: concept.term,
          subtitle: `${mod.order} ${mod.title}`,
          indexLabel: mod.order,
          stageId: mod.stageId,
          searchPrimary: normalizeForSearch(
            `${concept.term} ${enConcept ? enConcept.term : ''}`
          ),
          searchSecondary: normalizeForSearch(
            `${concept.oneLiner} ${enConceptText} ${normalizeZhGloss(concept.zhTerm)} ${mod.order} ${mod.title} ${enMod?.title ?? ''} ${stageText}`
          ),
          action: () => navigate(`/module/${mod.slug}`),
        });
      }
    }

    return items;
  }, [
    enModuleMap,
    enStageMap,
    locale,
    modules,
    navigate,
    onOpenSync,
    onToggleTheme,
    setLocale,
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
    const modulesCount = modules.length;
    const labsCount = modules.filter((m) => Boolean(m.codeExercise)).length;
    const conceptsCount = modules.reduce((sum, m) => sum + m.keyConcepts.length, 0);
    return { modulesCount, labsCount, conceptsCount };
  }, [modules]);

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
    if (item.id === 'action-locale') return <Languages className="w-4 h-4 text-[var(--muted)]" />;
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
      aria-label={tr(locale, 'Command palette', '命令面板')}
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
            aria-label={tr(
              locale,
              'Search modules, code labs, key concepts, and actions',
              '搜索课程模块、代码实验、核心概念与快捷操作'
            )}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(
              locale,
              `Search ${counts.modulesCount} modules, ${counts.labsCount} labs, ${counts.conceptsCount} concepts...`,
              `搜索 ${counts.modulesCount} 门课程、${counts.labsCount} 个实验、${counts.conceptsCount} 个概念...`
            )}
            className="flex-1 bg-transparent border-0 outline-none focus-visible:outline-none text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)] min-w-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={tr(locale, 'Clear search query', '清空搜索词')}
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
          aria-label={tr(locale, 'Command palette results', '命令面板搜索结果')}
          className="atlas-thin-scroll overflow-y-auto overscroll-contain p-2 space-y-3"
        >
          {flatResults.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-1.5">
              <div className="text-[14px] font-medium text-[var(--fg)]">
                {tr(
                  locale,
                  `No matches for "${query.trim()}"`,
                  `未找到与「${query.trim()}」匹配的内容`
                )}
              </div>
              <div className="text-[13px] text-[var(--muted)]">
                {tr(
                  locale,
                  'Try searching for momentum, RoPE, PPO, weight decay, or Research Log.',
                  '试试搜索 动量、RoPE、GRPO、PCA、OLS 或 研究日志。'
                )}
              </div>
            </div>
          ) : (
            groupedResults.map(({ group, items }) => {
              const displayGroup = groupLabel(group);
              return (
                <div key={group} role="group" aria-label={displayGroup}>
                  <div className="px-2.5 pt-1 pb-1.5 text-[13px] font-medium text-[var(--muted)]">
                    {displayGroup}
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
                                  aria-label={tr(locale, 'Completed', '已完成')}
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
              );
            })
          )}
        </div>

        {/* Footer hints */}
        <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--code-bg)] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--muted)]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="font-mono text-[13px] px-1 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] leading-none">
                ↑↓
              </kbd>
              {tr(locale, 'Navigate', '选择')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="font-mono text-[13px] px-1 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] leading-none">
                ↵
              </kbd>
              {tr(locale, 'Open', '打开')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="font-mono text-[13px] px-1 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] leading-none">
                Esc
              </kbd>
              {tr(locale, 'Close', '关闭')}
            </span>
          </div>
          {!query.trim() && (
            <span className="tabular-nums">
              {tr(
                locale,
                `Type to filter ${counts.labsCount} labs and ${counts.conceptsCount} concepts`,
                `输入关键词筛选 ${counts.labsCount} 个实验与 ${counts.conceptsCount} 个概念`
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
