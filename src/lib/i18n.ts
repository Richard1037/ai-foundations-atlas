import type { Locale, ReproStatus, ResourceKind } from '../types/curriculum';

export type { Locale };

function normalizeLocale(value: string | null | undefined): Locale | null {
  if (!value) return null;
  const lower = value.trim().toLowerCase();
  if (lower === 'zh' || lower === 'zh-cn' || lower === 'zh-hans') return 'zh';
  if (lower === 'en' || lower === 'en-us' || lower === 'en-gb') return 'en';
  return null;
}

/**
 * Reads an explicit `?lang=zh` or `?lang=en` override from either
 * `window.location.search` or the query portion of `window.location.hash`
 * (e.g. `#/?lang=zh`). Returns `null` when no explicit parameter is present.
 */
export function detectUrlLocale(): Locale | null {
  if (typeof window === 'undefined') return null;

  try {
    const searchParams = new URLSearchParams(window.location.search);
    const fromSearch = normalizeLocale(searchParams.get('lang'));
    if (fromSearch) return fromSearch;

    const hash = window.location.hash;
    const queryIdx = hash.indexOf('?');
    if (queryIdx !== -1) {
      const hashParams = new URLSearchParams(hash.slice(queryIdx + 1));
      const fromHash = normalizeLocale(hashParams.get('lang'));
      if (fromHash) return fromHash;
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Determines the initial locale from URL override (`?lang=zh` / `?lang=en`),
 * falling back to saved `state.locale` or `'en'`.
 */
export function detectInitialLocale(savedLocale?: Locale): Locale {
  const fromUrl = detectUrlLocale();
  if (fromUrl) return fromUrl;
  if (savedLocale === 'zh' || savedLocale === 'en') return savedLocale;
  return 'en';
}

export function tr<T>(locale: Locale, en: T, zh: T): T {
  return locale === 'zh' ? zh : en;
}

export function localizeDifficulty(locale: Locale, d: 'Foundational' | 'Intermediate'): string {
  if (locale === 'zh') {
    return d === 'Foundational' ? '基础' : '进阶';
  }
  return d;
}

export function localizeResourceKind(locale: Locale, k: ResourceKind): string {
  if (locale === 'zh') {
    switch (k) {
      case 'video':
        return '视频';
      case 'book':
        return '书籍';
      case 'paper':
        return '论文';
      case 'interactive':
        return '交互';
    }
  }
  switch (k) {
    case 'video':
      return 'Video';
    case 'book':
      return 'Book';
    case 'paper':
      return 'Paper';
    case 'interactive':
      return 'Interactive';
  }
}

export function localizeReproStatus(locale: Locale, s: ReproStatus): string {
  if (locale === 'zh') {
    switch (s) {
      case 'not-started':
        return '未开始';
      case 'in-progress':
        return '进行中';
      case 'reproduced':
        return '已复现';
      case 'partial':
        return '部分复现';
      case 'failed':
        return '未复现';
    }
  }
  switch (s) {
    case 'not-started':
      return 'Not started';
    case 'in-progress':
      return 'In progress';
    case 'reproduced':
      return 'Reproduced';
    case 'partial':
      return 'Partial';
    case 'failed':
      return 'Failed';
  }
}

export function localizeProvenanceKind(
  locale: Locale,
  k: 'computed' | 'parametric' | 'schematic' | 'paper'
): string {
  if (locale === 'zh') {
    switch (k) {
      case 'computed':
        return '实时计算';
      case 'parametric':
        return '参数模型';
      case 'schematic':
        return '示意图';
      case 'paper':
        return '论文摘录';
    }
  }
  switch (k) {
    case 'computed':
      return 'Computed';
    case 'parametric':
      return 'Parametric';
    case 'schematic':
      return 'Schematic';
    case 'paper':
      return 'Paper';
  }
}
