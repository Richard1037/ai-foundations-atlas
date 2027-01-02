import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, Cloud, CloudOff, AlertTriangle, Loader2, Search } from 'lucide-react';
import { useStudyStore } from '../../store/useStudyStore';
import { useLocale, useLocalizedCurriculum } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import type { StageId } from '../../types/curriculum';
import { LessonOutline } from '../navigation/LessonOutline';

const STAGE_COLOR: Record<StageId, string> = {
  'stage-0': 'var(--stage-0)',
  'stage-1': 'var(--stage-1)',
  'stage-2': 'var(--stage-2)',
  'stage-3': 'var(--stage-3)',
  'stage-4': 'var(--stage-4)',
};

export interface WorkbenchHeaderProps {
  onOpenSync: () => void;
  onOpenCommand: () => void;
}

const isApplePlatform = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
};

export const WorkbenchHeader: React.FC<WorkbenchHeaderProps> = ({ onOpenSync, onOpenCommand }) => {
  const { state, gistConfig, syncStatus, setTheme } = useStudyStore();
  const { locale, setLocale } = useLocale();
  const { getModuleBySlug } = useLocalizedCurriculum();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);

  const shortcutLabel = useMemo(() => (isApplePlatform() ? '⌘K' : 'Ctrl K'), []);

  const isRoadmap = pathname === '/';
  const moduleMatch = pathname.match(/^\/module\/([^/]+)\/?$/);
  const isModule = Boolean(moduleMatch);
  const isLog = pathname === '/log';

  const activeSlug = moduleMatch?.[1];
  const activeModule = activeSlug ? getModuleBySlug(activeSlug) : undefined;
  const stageColor = activeModule ? STAGE_COLOR[activeModule.stageId] : 'var(--accent)';
  const showProgress = Boolean(activeModule);

  useEffect(() => {
    let rafId: number | null = null;

    const measure = () => {
      rafId = null;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      setScrolled(scrollTop >= 16);

      if (showProgress) {
        const scrollable = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = scrollable > 0 ? Math.min(1, Math.max(0, scrollTop / scrollable)) : 0;
        setProgress(ratio);
      } else {
        setProgress(0);
      }
    };

    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [pathname, showProgress]);

  const toggleTheme = () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  };

  const toggleLocale = () => {
    setLocale(locale === 'zh' ? 'en' : 'zh');
  };

  const themeSwitchLabel =
    state.theme === 'dark'
      ? tr(locale, 'Switch to light theme', '切换到浅色主题')
      : tr(locale, 'Switch to dark theme', '切换到深色主题');

  const localeSwitchLabel = locale === 'zh' ? '切换到英文' : 'Switch to Chinese';

  const syncLabel = (() => {
    if (syncStatus === 'syncing') return tr(locale, 'Syncing', '同步中');
    if (syncStatus === 'conflict') return tr(locale, 'Conflict', '有冲突');
    if (syncStatus === 'error') return tr(locale, 'Sync error', '同步出错');
    if (gistConfig.token.trim()) return tr(locale, 'Connected', '已连接');
    return tr(locale, 'Local only', '仅本地');
  })();

  const syncIcon = (() => {
    if (syncStatus === 'syncing') return <Loader2 className="w-3.5 h-3.5 animate-spin" />;
    if (syncStatus === 'conflict' || syncStatus === 'error') {
      return <AlertTriangle className="w-3.5 h-3.5 text-[var(--plot-4)]" />;
    }
    if (gistConfig.token.trim()) {
      return <Cloud className="w-3.5 h-3.5 text-[var(--plot-3)]" />;
    }
    return <CloudOff className="w-3.5 h-3.5 text-[var(--muted)]" />;
  })();

  const transparentTop = isRoadmap && !scrolled;

  const navItems = [
    { label: tr(locale, 'Roadmap', '路线图'), to: '/', active: isRoadmap, indicatorColor: 'var(--accent)' },
    {
      label: tr(locale, 'Modules', '课程'),
      to: '/module/' + (getModuleBySlug(state.lastVisitedModule?.slug ?? '')?.slug ?? 'data-objectives-linear-models'),
      active: isModule,
      indicatorColor: stageColor,
    },
    { label: tr(locale, 'Research Log', '研究日志'), to: '/log', active: isLog, indicatorColor: 'var(--accent)' },
  ];

  const renderLinks = (isMobile: boolean) =>
    navItems.map((item) => (
      <Link
        key={item.to}
        to={item.to}
        aria-current={item.active ? 'page' : undefined}
        className={`ui-transition relative h-full inline-flex items-center whitespace-nowrap shrink-0 no-underline ${
          isMobile ? 'text-[13px]' : 'text-[13.5px]'
        } ${
          item.active
            ? 'text-[var(--fg)] font-semibold'
            : 'text-[var(--muted)] font-medium hover:text-[var(--fg)]'
        }`}
      >
        {item.label}
        <span
          aria-hidden="true"
          className="ui-transition absolute inset-x-0 bottom-0 h-[2px] origin-center pointer-events-none"
          style={{
            backgroundColor: item.indicatorColor,
            opacity: item.active ? 1 : 0,
            transform: item.active ? 'scaleX(1)' : 'scaleX(0.4)',
          }}
        />
      </Link>
    ));

  const topbar = (
    <header
      className={`atlas-topbar sticky top-0 z-30 ui-transition border-b ${
        transparentTop
          ? 'bg-transparent border-transparent'
          : 'bg-[var(--bg)]/85 backdrop-blur-md border-[var(--border)]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-12 md:h-14 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-8 h-full min-w-0">
          <Link
            to="/"
            className="ui-transition inline-flex items-center gap-2 sm:gap-2.5 text-[var(--fg)] hover:opacity-85 whitespace-nowrap shrink-0 no-underline"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="1"
                y="1"
                width="62"
                height="62"
                rx="13"
                fill="var(--surface)"
                stroke="var(--border-strong)"
                strokeWidth="2.5"
              />
              <ellipse
                cx="32"
                cy="32"
                rx="21"
                ry="12.5"
                stroke="var(--accent)"
                strokeOpacity="0.3"
                strokeWidth="2"
                transform="rotate(-18 32 32)"
              />
              <ellipse
                cx="32"
                cy="32"
                rx="13.5"
                ry="7.5"
                stroke="var(--accent)"
                strokeOpacity="0.56"
                strokeWidth="2"
                transform="rotate(-18 32 32)"
              />
              <path
                d="M14 42 C22 38, 25 22, 34 27 C39 30, 38 33, 33 32"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="14" cy="42" r="3.2" fill="var(--fg)" />
              <circle cx="33" cy="32" r="3.8" fill="var(--plot-3)" />
            </svg>
            <span className="font-display text-[17px] sm:text-[20px] font-semibold tracking-[-0.02em] leading-none">
              <span className="atlas-brand-prefix hidden min-[450px]:inline">Foundations </span>Atlas
            </span>
          </Link>
          <nav
            className="hidden lg:flex items-center gap-6 h-full"
            aria-label={tr(locale, 'Primary', '主导航')}
          >
            {renderLinks(false)}
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCommand}
            aria-label={tr(locale, 'Open search and command palette', '打开搜索与命令面板')}
            className={`ui-transition h-8 inline-flex items-center gap-2 px-2 sm:px-2.5 rounded-md border text-[13px] font-medium text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer whitespace-nowrap ${
              transparentTop
                ? 'border-[var(--border-strong)]/80 bg-[var(--surface)]/65 backdrop-blur-xs'
                : 'border-[var(--border)] bg-[var(--surface)]/85'
            }`}
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">{tr(locale, 'Search', '搜索')}</span>
            <kbd className="hidden sm:inline-flex items-center font-mono text-[13px] leading-none text-[var(--muted)]/80 pl-0.5">
              {shortcutLabel}
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenSync}
            className={`ui-transition h-8 inline-flex items-center gap-1.5 px-2 sm:px-2.5 rounded-md border text-[13px] font-medium text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer whitespace-nowrap ${
              transparentTop
                ? 'border-[var(--border-strong)]/80 bg-[var(--surface)]/65 backdrop-blur-xs'
                : 'border-[var(--border)] bg-[var(--surface)]/85'
            }`}
            aria-label={tr(
              locale,
              'Open local backup and GitHub Secret Gist Sync settings',
              '打开本地备份与 GitHub Secret Gist 同步设置'
            )}
          >
            {syncIcon}
            <span className="hidden sm:inline">{syncLabel}</span>
          </button>

          <button
            type="button"
            onClick={toggleLocale}
            aria-label={localeSwitchLabel}
            title={localeSwitchLabel}
            className={`ui-transition h-8 inline-flex items-center px-1.5 sm:px-2 rounded-md border text-[13px] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer whitespace-nowrap ${
              transparentTop
                ? 'border-[var(--border-strong)]/80 bg-[var(--surface)]/65 backdrop-blur-xs'
                : 'border-[var(--border)] bg-[var(--surface)]/85'
            }`}
          >
            <span className={locale === 'en' ? 'text-[var(--fg)] font-semibold' : 'text-[var(--muted)]'}>
              EN
            </span>
            <span className="text-[var(--border-strong)] mx-0.5" aria-hidden="true">
              /
            </span>
            <span className={locale === 'zh' ? 'text-[var(--fg)] font-semibold' : 'text-[var(--muted)]'}>
              中
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className={`ui-transition relative h-8 w-8 inline-flex items-center justify-center rounded-md border text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer ${
              transparentTop
                ? 'border-[var(--border-strong)]/80 bg-[var(--surface)]/65 backdrop-blur-xs'
                : 'border-[var(--border)] bg-[var(--surface)]/85'
            }`}
            aria-label={themeSwitchLabel}
            title={themeSwitchLabel}
          >
            <Sun
              className="w-4 h-4 text-[var(--muted)] ui-transition absolute"
              style={{
                opacity: state.theme === 'dark' ? 1 : 0,
                transform: state.theme === 'dark' ? 'rotate(0deg) scale(1)' : 'rotate(-60deg) scale(0.65)',
              }}
            />
            <Moon
              className="w-4 h-4 text-[var(--muted)] ui-transition absolute"
              style={{
                opacity: state.theme === 'light' ? 1 : 0,
                transform: state.theme === 'light' ? 'rotate(0deg) scale(1)' : 'rotate(60deg) scale(0.65)',
              }}
            />
          </button>
        </div>
      </div>

      <nav
        className={`no-scrollbar flex lg:hidden items-center gap-5 flex-nowrap overflow-x-auto h-11 px-4 sm:px-6 border-t ui-transition ${
          transparentTop ? 'border-transparent' : 'border-[var(--border)]/70'
        }`}
        aria-label={tr(locale, 'Primary mobile', '移动端主导航')}
      >
        {renderLinks(true)}
      </nav>

      {showProgress && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] pointer-events-none overflow-hidden"
        >
          <div
            className="h-full w-full origin-left will-change-transform"
            style={{
              backgroundColor: stageColor,
              transform: `scaleX(${progress})`,
            }}
          />
        </div>
      )}
    </header>
  );

  // Keep the fixed column outside the sticky header's backdrop-filter containing block.
  return (
    <>
      {activeModule && <LessonOutline key={activeSlug + ':' + locale} locale={locale} />}
      {topbar}
    </>
  );
};
