import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { StudyProvider, useStudyStore } from './store/useStudyStore';
import { useLocale } from './hooks/useLocalizedCurriculum';
import { tr } from './lib/i18n';
import { WorkbenchHeader } from './components/layout/WorkbenchHeader';
import { CommandPalette } from './components/navigation/CommandPalette';
import { GistSyncModal } from './components/sync/GistSyncModal';
import { RoadmapPage } from './pages/RoadmapPage';
import { ModulePage } from './pages/ModulePage';

// Keep bookmarked hash URLs working without loading the retired editor.
function LegacyLessonLink() {
  const { slug } = useParams();
  return <Navigate to={slug ? `/module/${encodeURIComponent(slug)}` : '/'} replace />;
}
import { ResearchLogPage } from './pages/ResearchLogPage';
import './lessons/lessons.css';
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
};

const AppShell: React.FC = () => {
  const { state, setTheme } = useStudyStore();
  const { locale } = useLocale();
  const [syncOpen, setSyncOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => {
          const next = !prev;
          if (next) setSyncOpen(false);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <ScrollToTop />
      <WorkbenchHeader
        onOpenSync={() => setSyncOpen(true)}
        onOpenCommand={() => setCommandOpen(true)}
      />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<RoadmapPage />} />
          <Route path="/module/:slug" element={<ModulePage />} />
          <Route path="/module/:slug/lab" element={<LegacyLessonLink />} />
          <Route path="/log" element={<ResearchLogPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="border-t border-[var(--border)] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--muted)]">
          <span>
            {tr(
              locale,
              'Foundations Atlas · Interactive AI Research Workbench',
              'Foundations Atlas · 交互式 AI 科研工作台'
            )}
          </span>
          <span>
            {tr(
              locale,
              'LocalStorage cached · Optional GitHub Secret Gist sync · Press Ctrl+K to jump',
              '本地缓存 · 可选 GitHub Secret Gist 同步 · 按 Ctrl+K 快速跳转'
            )}
          </span>
        </div>
      </footer>
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onToggleTheme={toggleTheme}
        onOpenSync={() => {
          setCommandOpen(false);
          setSyncOpen(true);
        }}
      />
      <GistSyncModal open={syncOpen} onClose={() => setSyncOpen(false)} />
    </div>
  );
};

export const App: React.FC = () => (
  <StudyProvider>
    <HashRouter>
      <AppShell />
    </HashRouter>
  </StudyProvider>
);

export default App;
