import React, { useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StudyProvider } from './store/useStudyStore';
import { WorkbenchHeader } from './components/layout/WorkbenchHeader';
import { GistSyncModal } from './components/sync/GistSyncModal';
import { RoadmapPage } from './pages/RoadmapPage';
import { ModulePage } from './pages/ModulePage';
import { CodeLabPage } from './pages/CodeLabPage';
import { ResearchLogPage } from './pages/ResearchLogPage';

const AppShell: React.FC = () => {
  const [syncOpen, setSyncOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <WorkbenchHeader onOpenSync={() => setSyncOpen(true)} />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<RoadmapPage />} />
          <Route path="/module/:slug" element={<ModulePage />} />
          <Route path="/module/:slug/lab" element={<CodeLabPage />} />
          <Route path="/log" element={<ResearchLogPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="border-t border-[var(--border)] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--muted)]">
          <span>Foundations Atlas — Personal-first interactive AI research workbench</span>
          <span>LocalStorage cached · Optional GitHub Private Gist sync</span>
        </div>
      </footer>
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
