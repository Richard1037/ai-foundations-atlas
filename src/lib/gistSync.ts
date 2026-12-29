import type { GistConfig, StudyState } from '../types/curriculum';

export const GIST_FILENAME = 'ai-foundations-atlas-state.json';
const GITHUB_API = 'https://api.github.com/gists';

export interface GistSyncResult {
  gistId: string;
  updatedAt: string;
  state: StudyState;
}

export function sanitizeStateForExport(state: StudyState): StudyState {
  // Never allow credentials or unknown keys into exported backups or Gist payloads
  return {
    version: 1,
    updatedAt: state.updatedAt,
    theme: state.theme === 'light' ? 'light' : 'dark',
    completedModules: Array.from(new Set(state.completedModules)),
    completedResources: Array.from(new Set(state.completedResources)),
    completedLabs: Array.from(new Set(state.completedLabs)),
    researchLogs: state.researchLogs.map((entry) => ({
      id: entry.id,
      moduleId: entry.moduleId,
      title: entry.title,
      updatedAt: entry.updatedAt,
      type: entry.type === 'paper' ? 'paper' : 'note',
      body: entry.body,
      ...(entry.paperMeta ? { paperMeta: { ...entry.paperMeta } } : {}),
    })),
  };
}

export function compareTimestamps(
  localIso: string,
  remoteIso: string
): 'local-newer' | 'remote-newer' | 'equal' {
  const l = Date.parse(localIso) || 0;
  const r = Date.parse(remoteIso) || 0;
  if (Math.abs(l - r) < 1000) return 'equal';
  return l > r ? 'local-newer' : 'remote-newer';
}

function authHeaders(token: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

export async function findExistingGist(token: string): Promise<string | null> {
  const res = await fetch(`${GITHUB_API}?per_page=30`, {
    method: 'GET',
    headers: authHeaders(token),
  });
  if (!res.ok) {
    throw new Error(`GitHub API error (${res.status}): check token scope (Gists: Read and write).`);
  }
  const list = (await res.json()) as Array<{
    id: string;
    files?: Record<string, { filename?: string }>;
  }>;
  const match = list.find((g) => g.files && Object.prototype.hasOwnProperty.call(g.files, GIST_FILENAME));
  return match ? match.id : null;
}

export async function pullFromGist(config: Pick<GistConfig, 'token' | 'gistId'>): Promise<GistSyncResult> {
  if (!config.token.trim()) {
    throw new Error('Missing GitHub Fine-Grained Personal Access Token.');
  }
  const gistId = config.gistId.trim() || (await findExistingGist(config.token));
  if (!gistId) {
    throw new Error(`No existing Gist containing ${GIST_FILENAME} found. Push first to create one.`);
  }
  const res = await fetch(`${GITHUB_API}/${encodeURIComponent(gistId)}`, {
    method: 'GET',
    headers: authHeaders(config.token),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Gist (${res.status}). Confirm the Gist ID and token permissions.`);
  }
  const payload = (await res.json()) as {
    id: string;
    updated_at: string;
    files?: Record<string, { content?: string }>;
  };
  const file = payload.files?.[GIST_FILENAME];
  if (!file || typeof file.content !== 'string') {
    throw new Error(`Gist ${gistId} does not contain ${GIST_FILENAME}.`);
  }
  const parsed = JSON.parse(file.content) as StudyState;
  const clean = sanitizeStateForExport(parsed);
  return {
    gistId: payload.id,
    updatedAt: clean.updatedAt || payload.updated_at,
    state: clean,
  };
}

export async function pushToGist(
  config: Pick<GistConfig, 'token' | 'gistId'>,
  state: StudyState
): Promise<{ gistId: string; updatedAt: string }> {
  if (!config.token.trim()) {
    throw new Error('Missing GitHub Fine-Grained Personal Access Token.');
  }
  const clean = sanitizeStateForExport(state);
  const body = {
    description: 'Foundations Atlas — Private study progress & English research log',
    files: {
      [GIST_FILENAME]: {
        content: JSON.stringify(clean, null, 2),
      },
    },
  };

  const targetId = config.gistId.trim();
  const res = await fetch(targetId ? `${GITHUB_API}/${encodeURIComponent(targetId)}` : GITHUB_API, {
    method: targetId ? 'PATCH' : 'POST',
    headers: authHeaders(config.token),
    body: JSON.stringify(targetId ? body : { ...body, public: false }),
  });

  if (!res.ok) {
    throw new Error(`Failed to save Gist (${res.status}). Verify token permission "Gists: Read and write".`);
  }
  const data = (await res.json()) as { id: string; updated_at: string };
  return {
    gistId: data.id,
    updatedAt: clean.updatedAt || data.updated_at,
  };
}
