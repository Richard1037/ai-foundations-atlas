import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  GistConfig,
  LabConfigSnapshot,
  LabSelfTestResult,
  LabWorkspaceState,
  Locale,
  ModuleLearningProgress,
  ResearchLogEntry,
  StudyState,
} from '../types/curriculum';
import { compareTimestamps, pullFromGist, pushToGist } from '../lib/gistSync';
import { detectUrlLocale } from '../lib/i18n';
import {
  DEFAULT_STUDY_STATE,
  isLikelySecretKey,
  migrateStudyState,
  sanitizeStateForExport,
  scrubSensitiveError,
} from '../lib/studyState';

const STATE_KEY = 'foundations-atlas:state:v1';
const GIST_KEY = 'foundations-atlas:gist-config:v1';
const SESSION_TOKEN_KEY = 'foundations-atlas:gist-token:session';

interface PersistedGistMeta {
  gistId: string;
  autoSync: boolean;
  persistSessionToken: boolean;
  lastSyncedAt?: string;
}

const DEFAULT_GIST_CONFIG: GistConfig = {
  token: '',
  gistId: '',
  autoSync: false,
  persistSessionToken: false,
};

function toPersistedMeta(cfg: GistConfig): PersistedGistMeta {
  return {
    gistId: typeof cfg.gistId === 'string' ? cfg.gistId : '',
    autoSync: Boolean(cfg.autoSync),
    persistSessionToken: Boolean(cfg.persistSessionToken),
    ...(typeof cfg.lastSyncedAt === 'string' && cfg.lastSyncedAt ? { lastSyncedAt: cfg.lastSyncedAt } : {}),
  };
}

function writeGistMeta(cfg: GistConfig): void {
  try {
    localStorage.setItem(GIST_KEY, JSON.stringify(toPersistedMeta(cfg)));
  } catch {
    // Ignore storage errors gracefully
  }
}

function removeGistMeta(): void {
  try {
    localStorage.removeItem(GIST_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}

function syncSessionTokenStorage(persist: boolean, token: string): void {
  try {
    if (persist && token) {
      sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // Ignore sessionStorage errors gracefully
  }
}

function readSessionToken(): string {
  try {
    return sessionStorage.getItem(SESSION_TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

function loadState(): StudyState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return DEFAULT_STUDY_STATE;
    const parsed: unknown = JSON.parse(raw);
    return migrateStudyState(parsed);
  } catch {
    return DEFAULT_STUDY_STATE;
  }
}

interface InitialGistLoad {
  config: GistConfig;
  legacyTokenMigrated: boolean;
  needsLegacyRewrite: boolean;
}

function loadInitialGistState(): InitialGistLoad {
  try {
    const raw = localStorage.getItem(GIST_KEY);
    if (!raw) {
      return {
        config: { ...DEFAULT_GIST_CONFIG },
        legacyTokenMigrated: false,
        needsLegacyRewrite: false,
      };
    }
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {
        config: { ...DEFAULT_GIST_CONFIG },
        legacyTokenMigrated: false,
        needsLegacyRewrite: true,
      };
    }
    const obj = parsed as Record<string, unknown>;
    const hasLegacyTokenProp = Object.prototype.hasOwnProperty.call(obj, 'token');
    const legacyTokenNonEmpty =
      typeof obj.token === 'string' && obj.token.trim().length > 0;
    const persistSessionToken = obj.persistSessionToken === true;

    const config: GistConfig = {
      token: persistSessionToken ? readSessionToken() : '',
      gistId: typeof obj.gistId === 'string' ? obj.gistId : '',
      autoSync: Boolean(obj.autoSync),
      persistSessionToken,
      ...(typeof obj.lastSyncedAt === 'string' && obj.lastSyncedAt
        ? { lastSyncedAt: obj.lastSyncedAt }
        : {}),
    };

    return {
      config,
      legacyTokenMigrated: legacyTokenNonEmpty,
      needsLegacyRewrite: hasLegacyTokenProp,
    };
  } catch {
    return {
      config: { ...DEFAULT_GIST_CONFIG },
      legacyTokenMigrated: false,
      needsLegacyRewrite: false,
    };
  }
}

function sanitizeSnapshotForStore(snap: LabConfigSnapshot): LabConfigSnapshot {
  const values: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(snap.values)) {
    if (!k || isLikelySecretKey(k)) continue;
    if (typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) {
      values[k] = v;
    }
  }
  const clean: LabConfigSnapshot = {
    id: snap.id,
    label: snap.label,
    createdAt: snap.createdAt,
    values,
  };
  if (snap.metrics) {
    const metrics: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(snap.metrics)) {
      if (!k || isLikelySecretKey(k)) continue;
      if (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) {
        metrics[k] = v;
      }
    }
    if (Object.keys(metrics).length > 0) clean.metrics = metrics;
  }
  return clean;
}

function isStudyPayloadCandidate(parsed: unknown): boolean {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return false;
  const obj = parsed as Record<string, unknown>;
  return (
    obj.version === 1 ||
    obj.version === 2 ||
    'completedModules' in obj ||
    'completedResources' in obj ||
    'completedLabs' in obj ||
    'researchLogs' in obj
  );
}

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error' | 'conflict';

interface StudyContextValue {
  state: StudyState;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  gistConfig: GistConfig;
  syncStatus: SyncStatus;
  syncMessage: string;
  conflictRemoteState: StudyState | null;
  legacyTokenMigrated: boolean;
  dismissLegacyTokenNotice: () => void;
  toggleModule: (id: string) => void;
  toggleResource: (id: string) => void;
  toggleLab: (id: string) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  upsertLog: (entry: Omit<ResearchLogEntry, 'updatedAt'>) => void;
  deleteLog: (id: string) => void;
  updateModuleStep: (moduleId: string, patch: Partial<ModuleLearningProgress>) => void;
  recordSelfTestResult: (labId: string, result: LabSelfTestResult) => void;
  markModuleVisited: (slug: string) => void;
  toggleReviewModule: (moduleId: string) => void;
  updateLabWorkspace: (labId: string, patch: Partial<LabWorkspaceState>) => void;
  exportJson: () => void;
  importJson: (raw: string) => void;
  updateGistConfig: (patch: Partial<GistConfig>) => void;
  syncPush: (force?: boolean) => Promise<void>;
  syncPull: () => Promise<void>;
  resolveConflict: (choice: 'local' | 'remote') => Promise<void>;
  clearGistToken: () => void;
  disconnectSync: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function toggleInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialGist] = useState<InitialGistLoad>(loadInitialGistState);
  const [state, setState] = useState<StudyState>(loadState);
  const [urlLocaleOverride, setUrlLocaleOverride] = useState<Locale | null>(() => detectUrlLocale());
  const [gistConfig, setGistConfig] = useState<GistConfig>(initialGist.config);
  const locale: Locale = urlLocaleOverride ?? state.locale ?? 'zh';
  const [legacyTokenMigrated, setLegacyTokenMigrated] = useState<boolean>(initialGist.legacyTokenMigrated);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncMessage, setSyncMessage] = useState('');
  const [conflictRemoteState, setConflictRemoteState] = useState<StudyState | null>(null);

  const stateRef = useRef(state);
  const configRef = useRef(gistConfig);
  const syncTimerRef = useRef<number | null>(null);
  const syncGenerationRef = useRef(0);

  stateRef.current = state;
  configRef.current = gistConfig;

  // Strip any legacy token property from localStorage on boot (preserving gistId/autoSync/lastSyncedAt)
  useEffect(() => {
    if (initialGist.needsLegacyRewrite) {
      writeGistMeta(initialGist.config);
    }
    if (!initialGist.config.persistSessionToken) {
      syncSessionTokenStorage(false, '');
    }
  }, [initialGist]);

  // Apply theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  // Sync document language and title with active locale
  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    document.title =
      locale === 'zh'
        ? 'Foundations Atlas | 交互式 AI 科研工作台'
        : 'Foundations Atlas | Interactive AI Research Workbench';
  }, [locale]);

  // Persist StudyState to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  const mutateState = useCallback((updater: (prev: StudyState) => StudyState) => {
    setState((prev) => {
      const next = updater(prev);
      return {
        ...next,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateGistConfig = useCallback((patch: Partial<GistConfig>) => {
    const next: GistConfig = {
      ...configRef.current,
      ...patch,
    };
    if (typeof next.token !== 'string') next.token = '';
    if (typeof next.gistId !== 'string') next.gistId = '';
    next.autoSync = Boolean(next.autoSync);
    next.persistSessionToken = Boolean(next.persistSessionToken);

    configRef.current = next;
    setGistConfig(next);
    syncSessionTokenStorage(next.persistSessionToken, next.token);
    writeGistMeta(next);
  }, []);

  const syncPush = useCallback(
    async (force = false) => {
      const cfg = configRef.current;
      if (!cfg.token.trim()) {
        setSyncStatus('error');
        setSyncMessage('Enter a GitHub Fine-Grained PAT first.');
        return;
      }
      const generation = syncGenerationRef.current;
      setSyncStatus('syncing');
      setSyncMessage('Syncing to secret Gist...');
      try {
        // Soft conflict check before overwriting an existing remote gist
        if (!force && cfg.gistId.trim()) {
          try {
            const remote = await pullFromGist(cfg);
            if (generation !== syncGenerationRef.current) return;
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
        if (generation !== syncGenerationRef.current) return;
        setConflictRemoteState(null);
        updateGistConfig({
          gistId: result.gistId,
          lastSyncedAt: new Date().toISOString(),
        });
        setSyncStatus('ok');
        setSyncMessage('Saved to secret Gist.');
      } catch (err) {
        if (generation !== syncGenerationRef.current) return;
        setSyncStatus('error');
        const msg = err instanceof Error ? err.message : 'GitHub Gist push failed.';
        setSyncMessage(scrubSensitiveError(msg, cfg.token));
      }
    },
    [updateGistConfig]
  );

  const syncPull = useCallback(async () => {
    const cfg = configRef.current;
    if (!cfg.token.trim()) {
      setSyncStatus('error');
      setSyncMessage('Enter a GitHub Fine-Grained PAT first.');
      return;
    }
    const generation = syncGenerationRef.current;
    setSyncStatus('syncing');
    setSyncMessage('Fetching from secret Gist...');
    try {
      const remote = await pullFromGist(cfg);
      if (generation !== syncGenerationRef.current) return;
      setState(remote.state);
      setConflictRemoteState(null);
      updateGistConfig({
        gistId: remote.gistId,
        lastSyncedAt: new Date().toISOString(),
      });
      setSyncStatus('ok');
      setSyncMessage('Loaded latest state from secret Gist.');
    } catch (err) {
      if (generation !== syncGenerationRef.current) return;
      setSyncStatus('error');
      const msg = err instanceof Error ? err.message : 'GitHub Gist pull failed.';
      setSyncMessage(scrubSensitiveError(msg, cfg.token));
    }
  }, [updateGistConfig]);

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
    if (!gistConfig.autoSync || !gistConfig.token.trim() || state.updatedAt === DEFAULT_STUDY_STATE.updatedAt) {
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

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      setUrlLocaleOverride(null);
      try {
        const url = new URL(window.location.href);
        let changed = false;
        if (url.searchParams.has('lang')) {
          url.searchParams.set('lang', nextLocale);
          changed = true;
        }
        const hashQueryIdx = url.hash.indexOf('?');
        if (hashQueryIdx !== -1) {
          const hashPath = url.hash.slice(0, hashQueryIdx);
          const hashParams = new URLSearchParams(url.hash.slice(hashQueryIdx + 1));
          if (hashParams.has('lang')) {
            hashParams.set('lang', nextLocale);
            url.hash = `${hashPath}?${hashParams.toString()}`;
            changed = true;
          }
        }
        if (changed) {
          window.history.replaceState(null, '', url.toString());
        }
      } catch {
        // Ignore history API errors gracefully
      }
      mutateState((prev) => ({ ...prev, locale: nextLocale }));
    },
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

  const updateModuleStep = useCallback(
    (moduleId: string, patch: Partial<ModuleLearningProgress>) =>
      mutateState((prev) => {
        const current: ModuleLearningProgress = prev.moduleProgress?.[moduleId] ?? {
          read: false,
          explain: false,
          implement: false,
          transfer: false,
        };
        return {
          ...prev,
          moduleProgress: {
            ...(prev.moduleProgress ?? {}),
            [moduleId]: {
              ...current,
              ...patch,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      }),
    [mutateState]
  );

  const recordSelfTestResult = useCallback(
    (labId: string, result: LabSelfTestResult) =>
      mutateState((prev) => ({
        ...prev,
        selfTestResults: {
          ...(prev.selfTestResults ?? {}),
          [labId]: {
            passed: Boolean(result.passed),
            passedAt: result.passedAt || new Date().toISOString(),
            runner: result.runner,
            ...(result.outputSummary !== undefined ? { outputSummary: result.outputSummary } : {}),
          },
        },
      })),
    [mutateState]
  );

  const markModuleVisited = useCallback((slug: string) => {
    const clean = slug.trim();
    if (!clean) return;
    setState((prev) => {
      if (prev.lastVisitedModule?.slug === clean) return prev;
      const now = new Date().toISOString();
      return {
        ...prev,
        updatedAt: now,
        lastVisitedModule: {
          slug: clean,
          visitedAt: now,
        },
      };
    });
  }, []);

  const toggleReviewModule = useCallback(
    (moduleId: string) =>
      mutateState((prev) => {
        const current = prev.reviewQueue ?? [];
        const nextQueue = toggleInList(current, moduleId);
        return {
          ...prev,
          reviewQueue: nextQueue,
        };
      }),
    [mutateState]
  );

  const updateLabWorkspace = useCallback(
    (labId: string, patch: Partial<LabWorkspaceState>) =>
      mutateState((prev) => {
        const current = prev.labWorkspaces?.[labId] ?? {};
        const nextWorkspace: LabWorkspaceState = {
          ...current,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        if (patch.baselineConfig) {
          nextWorkspace.baselineConfig = sanitizeSnapshotForStore(patch.baselineConfig);
        }
        if (patch.savedConfigs) {
          nextWorkspace.savedConfigs = patch.savedConfigs.map(sanitizeSnapshotForStore);
        }
        return {
          ...prev,
          labWorkspaces: {
            ...(prev.labWorkspaces ?? {}),
            [labId]: nextWorkspace,
          },
        };
      }),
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
    const parsed: unknown = JSON.parse(raw);
    if (!isStudyPayloadCandidate(parsed)) {
      throw new Error('Selected JSON file is not a Foundations Atlas backup.');
    }
    const clean = migrateStudyState(parsed);
    setState({ ...clean, updatedAt: new Date().toISOString() });
  }, []);

  const dismissLegacyTokenNotice = useCallback(() => {
    setLegacyTokenMigrated(false);
  }, []);

  const clearGistToken = useCallback(() => {
    syncGenerationRef.current += 1;
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const next: GistConfig = {
      ...configRef.current,
      token: '',
    };
    configRef.current = next;
    setGistConfig(next);
    syncSessionTokenStorage(false, '');
    writeGistMeta(next);
    setSyncStatus('idle');
    setSyncMessage('Token cleared from this tab. Gist ID kept locally.');
    setConflictRemoteState(null);
  }, []);

  const disconnectSync = useCallback(() => {
    syncGenerationRef.current += 1;
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const next: GistConfig = { ...DEFAULT_GIST_CONFIG };
    configRef.current = next;
    setGistConfig(next);
    syncSessionTokenStorage(false, '');
    removeGistMeta();
    setSyncStatus('idle');
    setSyncMessage('Disconnected. All notes and progress remain stored locally.');
    setConflictRemoteState(null);
  }, []);

  return (
    <StudyContext.Provider
      value={{
        state,
        locale,
        setLocale,
        gistConfig,
        syncStatus,
        syncMessage,
        conflictRemoteState,
        legacyTokenMigrated,
        dismissLegacyTokenNotice,
        toggleModule,
        toggleResource,
        toggleLab,
        setTheme,
        upsertLog,
        deleteLog,
        updateModuleStep,
        recordSelfTestResult,
        markModuleVisited,
        toggleReviewModule,
        updateLabWorkspace,
        exportJson,
        importJson,
        updateGistConfig,
        syncPush,
        syncPull,
        resolveConflict,
        clearGistToken,
        disconnectSync,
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

export function useLocale(): { locale: Locale; setLocale: (l: Locale) => void; isZh: boolean } {
  const { locale, setLocale } = useStudyStore();
  return { locale, setLocale, isZh: locale === 'zh' };
}
