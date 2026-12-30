import type { GistConfig, StudyState } from '../types/curriculum';
import { migrateStudyState, sanitizeStateForExport, scrubSensitiveError } from './studyState';

export { sanitizeStateForExport, scrubSensitiveError } from './studyState';

export const GIST_FILENAME = 'ai-foundations-atlas-state.json';
const GITHUB_API = 'https://api.github.com/gists';
const GIST_DESCRIPTION = 'Foundations Atlas | Study progress & research log (unlisted secret Gist)';

export interface GistSyncResult {
  gistId: string;
  updatedAt: string;
  state: StudyState;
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

function throwScrubbed(message: string, token?: string): never {
  throw new Error(scrubSensitiveError(message, token));
}

export async function findExistingGist(token: string): Promise<string | null> {
  const trimmed = token.trim();
  let res: Response;
  try {
    res = await fetch(`${GITHUB_API}?per_page=30`, {
      method: 'GET',
      headers: authHeaders(trimmed),
    });
  } catch (err) {
    throwScrubbed(
      err instanceof Error ? `Network error reaching GitHub API: ${err.message}` : 'Network error reaching GitHub API.',
      trimmed
    );
  }
  if (!res.ok) {
    throwScrubbed(`GitHub API error (${res.status}): check token scope (Gists: Read and write).`, trimmed);
  }
  const list = (await res.json()) as Array<{
    id: string;
    files?: Record<string, { filename?: string }>;
  }>;
  const match = list.find((g) => g.files && Object.prototype.hasOwnProperty.call(g.files, GIST_FILENAME));
  return match ? match.id : null;
}

export async function pullFromGist(config: Pick<GistConfig, 'token' | 'gistId'>): Promise<GistSyncResult> {
  const token = config.token.trim();
  if (!token) {
    throw new Error('Missing GitHub Fine-Grained Personal Access Token.');
  }
  const gistId = config.gistId.trim() || (await findExistingGist(token));
  if (!gistId) {
    throwScrubbed(`No existing Gist containing ${GIST_FILENAME} found. Push first to create one.`, token);
  }
  let res: Response;
  try {
    res = await fetch(`${GITHUB_API}/${encodeURIComponent(gistId)}`, {
      method: 'GET',
      headers: authHeaders(token),
    });
  } catch (err) {
    throwScrubbed(
      err instanceof Error ? `Failed to fetch Gist: ${err.message}` : 'Failed to fetch Gist.',
      token
    );
  }
  if (!res.ok) {
    throwScrubbed(`Failed to fetch Gist (${res.status}). Confirm the Gist ID and token permissions.`, token);
  }
  const payload = (await res.json()) as {
    id: string;
    updated_at: string;
    files?: Record<string, { content?: string }>;
  };
  const file = payload.files?.[GIST_FILENAME];
  if (!file || typeof file.content !== 'string') {
    throwScrubbed(`Gist ${gistId} does not contain ${GIST_FILENAME}.`, token);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(file.content);
  } catch (err) {
    throwScrubbed(
      err instanceof Error ? `Remote Gist JSON is invalid: ${err.message}` : 'Remote Gist JSON is invalid.',
      token
    );
  }
  if (!isStudyPayloadCandidate(parsed)) {
    throwScrubbed(`Remote Gist file ${GIST_FILENAME} is not a valid Foundations Atlas backup.`, token);
  }

  const clean = migrateStudyState(parsed);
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
  const token = config.token.trim();
  if (!token) {
    throw new Error('Missing GitHub Fine-Grained Personal Access Token.');
  }
  const clean = sanitizeStateForExport(state);
  const body = {
    description: GIST_DESCRIPTION,
    files: {
      [GIST_FILENAME]: {
        content: JSON.stringify(clean, null, 2),
      },
    },
  };

  const targetId = config.gistId.trim();
  let res: Response;
  try {
    res = await fetch(targetId ? `${GITHUB_API}/${encodeURIComponent(targetId)}` : GITHUB_API, {
      method: targetId ? 'PATCH' : 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(targetId ? body : { ...body, public: false }),
    });
  } catch (err) {
    throwScrubbed(
      err instanceof Error ? `Failed to save Gist: ${err.message}` : 'Failed to save Gist.',
      token
    );
  }

  if (!res.ok) {
    throwScrubbed(`Failed to save Gist (${res.status}). Verify token permission "Gists: Read and write".`, token);
  }
  const data = (await res.json()) as { id: string; updated_at: string };
  return {
    gistId: data.id,
    updatedAt: clean.updatedAt || data.updated_at,
  };
}
