import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Sun, Moon, Cloud, CloudOff, AlertTriangle, Loader2 } from 'lucide-react';
import { useStudyStore } from '../../store/useStudyStore';

interface WorkbenchHeaderProps {
  onOpenSync: () => void;
}

export const WorkbenchHeader: React.FC<WorkbenchHeaderProps> = ({ onOpenSync }) => {
  const { state, gistConfig, syncStatus, setTheme } = useStudyStore();

  const toggleTheme = () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  };

  const syncLabel = (() => {
    if (syncStatus === 'syncing') return 'Syncing';
    if (syncStatus === 'conflict') return 'Conflict';
    if (syncStatus === 'error') return 'Sync error';
    if (gistConfig.token.trim()) return 'Synced';
    return 'GitHub Sync';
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

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `ui-transition whitespace-nowrap px-2.5 py-1.5 rounded-md text-[13px] font-medium ${
      isActive
        ? 'bg-[var(--surface-elevated)] text-[var(--fg)]'
        : 'text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface)]'
    }`;

  return (
    <header
      className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-14 py-2 md:py-0 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-7 min-w-0">
          <Link
            to="/"
            className="font-semibold text-[17px] tracking-tight text-[var(--fg)] whitespace-nowrap shrink-0"
          >
            Foundations Atlas
          </Link>
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
            <NavLink to="/" end className={linkClass}>
              Roadmap
            </NavLink>
            <NavLink to="/module/gradient-descent" className={linkClass}>
              Stage 1
            </NavLink>
            <NavLink to="/log" className={linkClass}>
              Research Log
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSync}
            className="ui-transition flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] text-[13px] font-medium text-[var(--fg)] cursor-pointer whitespace-nowrap"
            aria-label="Open GitHub Gist Sync settings"
          >
            {syncIcon}
            <span className="hidden sm:inline">{syncLabel}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] text-[var(--fg)] cursor-pointer"
            aria-label={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {state.theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[var(--muted)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--muted)]" />
            )}
          </button>
        </div>

        <nav className="flex md:hidden w-full items-center gap-1 pt-1 border-t border-[var(--border)]/70" aria-label="Primary mobile">
          <NavLink to="/" end className={linkClass}>
            Roadmap
          </NavLink>
          <NavLink to="/module/gradient-descent" className={linkClass}>
            Stage 1
          </NavLink>
          <NavLink to="/log" className={linkClass}>
            Research Log
          </NavLink>
        </nav>
      </div>
    </header>
  );
};
