import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { GistConfig, ResearchLogEntry, StudyState } from '../types/curriculum';
import { compareTimestamps, pullFromGist, pushToGist, sanitizeStateForExport } from '../lib/gistSync';

const STATE_KEY = 'foundations-atlas:state:v1';
const GIST_KEY = 'foundations-atlas:gist-config:v1';

const DEFAULT_STATE: StudyState = {
  version: 1,
  updatedAt: new Date(0).toISOString(),
  theme: 'dark',
  completedModules: [],
  completedResources: [],
  completedLabs: [],
  researchLogs: [],
};

const DEFAULT_GIST_CONFIG: GistConfig = {
  token: '',
  gistId: '',
  autoSync: false,
};

function loadState(): StudyState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as StudyState;
    return sanitizeStateForExport({ ...DEFAULT_STATE, ...parsed });
  } catch {
    return DEFAULT_STATE;
  }
}

function loadGistConfig(): GistConfig {
  try {
    const raw = localStorage.getItem(GIST_KEY);
    if (!raw) return DEFAULT_GIST_CONFIG;
    return { ...DEFAULT_GIST_CONFIG, ...(JSON.parse(raw) as Partial<GistConfig>) };
  } catch {
    return DEFAULT_GIST_CONFIG;
  }
}

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error' | 'conflict';

interface StudyContextValue {
  state: StudyState;
  gistConfig: GistConfig;
  syncStatus: SyncStatus;
  syncMessage: string;
  conflictRemoteState: StudyState | null;
  toggleModule: (id: string) => void;
  toggleResource: (id: string) => void;
  toggleLab: (id: string) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  upsertLog: (entry: Omit<ResearchLogEntry, 'updatedAt'>) => void;
  deleteLog: (id: string) => void;
  exportJson: () => void;
  importJson: (raw: string) => void;
  updateGistConfig: (patch: Partial<GistConfig>) => void;
  syncPush: (force?: boolean) => Promise<void>;
  syncPull: () => Promise<void>;
  resolveConflict: (choice: 'local' | 'remote') => Promise<void>;
  clearGistToken: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function toggleInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StudyState>(loadState);
  const [gistConfig, setGistConfig] = useState<GistConfig>(loadGistConfig);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncMessage, setSyncMessage] = useState('');
  const [conflictRemoteState, setConflictRemoteState] = useState<StudyState | null>(null);

  const stateRef = useRef(state);
  const configRef = useRef(gistConfig);
  const syncTimerRef = useRef<number | null>(null);

  stateRef.current = state;
  configRef.current = gistConfig;

  // Apply theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  // Persist StudyState to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  // Persist Gist config separately (never bundled into StudyState exports)
  useEffect(() => {
    try {
      localStorage.setItem(GIST_KEY, JSON.stringify(gistConfig));
    } catch {
      // Ignore storage errors gracefully
    }
  }, [gistConfig]);

  const mutateState = useCallback((updater: (prev: StudyState) => StudyState) => {
    setState((prev) => {
      const next = updater(prev);
      return {
        ...next,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const syncPush = useCallback(async (force = false) => {
    const cfg = configRef.current;
    if (!cfg.token.trim()) {
      setSyncStatus('error');
      setSyncMessage('Enter a GitHub Fine-Grained PAT first.');
      return;
    }
    setSyncStatus('syncing');
    setSyncMessage('Syncing to private Gist...');
    try {
      // Soft conflict check before overwriting an existing remote gist
      if (!force && cfg.gistId.trim()) {
        try {
          const remote = await pullFromGist(cfg);
          const cmp = compareTimestamps(stateRef.current.updatedAt, remote.state.updatedAt);
          if (cmp === 'remote-newer') {
            setConflictRemoteState(remote.state);
            setSyncStatus('conflict');
            setSyncMessage('Remote Gist has newer changes. Choose which copy to keep.');
            return;
          }
        } catch {
          // If pull fails because file was missing, proceed with push
        }
      }
      const result = await pushToGist(cfg, stateRef.current);
      setConflictRemoteState(null);
      setGistConfig((prev) => ({
        ...prev,
        gistId: result.gistId,
        lastSyncedAt: new Date().toISOString(),
      }));
      setSyncStatus('ok');
      setSyncMessage('Saved to private Gist.');
    } catch (err) {
      setSyncStatus('error');
      setSyncMessage(err instanceof Error ? err.message : 'GitHub Gist push failed.');
    }
  }, []);

  const syncPull = useCallback(async () => {
    const cfg = configRef.current;
    if (!cfg.token.trim()) {
      setSyncStatus('error');
      setSyncMessage('Enter a GitHub Fine-Grained PAT first.');
      return;
    }
    setSyncStatus('syncing');
    setSyncMessage('Fetching from private Gist...');
    try {
      const remote = await pullFromGist(cfg);
      setState(remote.state);
      setConflictRemoteState(null);
      setGistConfig((prev) => ({
        ...prev,
        gistId: remote.gistId,
        lastSyncedAt: new Date().toISOString(),
      }));
      setSyncStatus('ok');
      setSyncMessage('Loaded latest state from private Gist.');
    } catch (err) {
      setSyncStatus('error');
      setSyncMessage(err instanceof Error ? err.message : 'GitHub Gist pull failed.');
    }
  }, []);

  const resolveConflict = useCallback(
    async (choice: 'local' | 'remote') => {
      if (choice === 'remote' && conflictRemoteState) {
        setState(conflictRemoteState);
        setConflictRemoteState(null);
        setSyncStatus('ok');
        setSyncMessage('Adopted remote Gist copy.');
      } else {
        await syncPush(true);
      }
    },
    [conflictRemoteState, syncPush]
  );

  // Debounced auto-sync when enabled
  useEffect(() => {
    if (!gistConfig.autoSync || !gistConfig.token.trim() || state.updatedAt === DEFAULT_STATE.updatedAt) {
      return;
    }
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      void syncPush(false);
    }, 2200);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [state.updatedAt, gistConfig.autoSync, gistConfig.token, syncPush]);

  const toggleModule = useCallback(
    (id: string) => mutateState((prev) => ({ ...prev, completedModules: toggleInList(prev.completedModules, id) })),
    [mutateState]
  );

  const toggleResource = useCallback(
    (id: string) => mutateState((prev) => ({ ...prev, completedResources: toggleInList(prev.completedResources, id) })),
    [mutateState]
  );

  const toggleLab = useCallback(
    (id: string) => mutateState((prev) => ({ ...prev, completedLabs: toggleInList(prev.completedLabs, id) })),
    [mutateState]
  );

  const setTheme = useCallback(
    (theme: 'dark' | 'light') => mutateState((prev) => ({ ...prev, theme })),
    [mutateState]
  );

  const upsertLog = useCallback(
    (entry: Omit<ResearchLogEntry, 'updatedAt'>) =>
      mutateState((prev) => {
        const nextEntry: ResearchLogEntry = {
          ...entry,
          updatedAt: new Date().toISOString(),
        };
        const exists = prev.researchLogs.some((item) => item.id === entry.id);
        return {
          ...prev,
          researchLogs: exists
            ? prev.researchLogs.map((item) => (item.id === entry.id ? nextEntry : item))
            : [nextEntry, ...prev.researchLogs],
        };
      }),
    [mutateState]
  );

  const deleteLog = useCallback(
    (id: string) =>
      mutateState((prev) => ({
        ...prev,
        researchLogs: prev.researchLogs.filter((item) => item.id !== id),
      })),
    [mutateState]
  );

  const exportJson = useCallback(() => {
    const clean = sanitizeStateForExport(stateRef.current);
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foundations-atlas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const importJson = useCallback((raw: string) => {
    const parsed = JSON.parse(raw) as StudyState;
    const clean = sanitizeStateForExport(parsed);
    setState({ ...clean, updatedAt: new Date().toISOString() });
  }, []);

  const updateGistConfig = useCallback((patch: Partial<GistConfig>) => {
    setGistConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const clearGistToken = useCallback(() => {
    setGistConfig(DEFAULT_GIST_CONFIG);
    setSyncStatus('idle');
    setSyncMessage('Local token cleared.');
    setConflictRemoteState(null);
  }, []);

  return (
    <StudyContext.Provider
      value={{
        state,
        gistConfig,
        syncStatus,
        syncMessage,
        conflictRemoteState,
        toggleModule,
        toggleResource,
        toggleLab,
        setTheme,
        upsertLog,
        deleteLog,
        exportJson,
        importJson,
        updateGistConfig,
        syncPush,
        syncPull,
        resolveConflict,
        clearGistToken,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
};

export function useStudyStore(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudyStore must be used inside StudyProvider');
  return ctx;
}
