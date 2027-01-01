import type {
  LabConfigSnapshot,
  LabSelfTestResult,
  LabWorkspaceState,
  ModuleLearningProgress,
  ReproStatus,
  ResearchLogEntry,
  StudyState,
} from '../types/curriculum';

export const DEFAULT_STUDY_STATE: StudyState = {
  version: 1,
  updatedAt: new Date(0).toISOString(),
  theme: 'dark',
  completedModules: [],
  completedResources: [],
  completedLabs: [],
  researchLogs: [],
};

const VALID_REPRO_STATUSES = new Set<ReproStatus>([
  'not-started',
  'in-progress',
  'reproduced',
  'partial',
  'failed',
]);

const BENIGN_TOKEN_PREFIXES = new Set([
  'max',
  'min',
  'num',
  'n',
  'seq',
  'context',
  'ctx',
  'prompt',
  'output',
  'input',
  'vocab',
  'special',
  'total',
  'cached',
  'target',
  'source',
  'batch',
  'kv',
]);

const EXACT_SECRET_SEGMENTS = new Set([
  'pat',
  'secret',
  'secrets',
  'password',
  'passwords',
  'passwd',
  'pwd',
  'authorization',
  'credential',
  'credentials',
  'bearer',
  'cookie',
  'cookies',
  'oauth',
  'jwt',
  'passphrase',
  'sessionid',
  'gistconfig',
  'apikey',
  'accesskey',
  'privatekey',
  'clientsecret',
  'authtoken',
  'accesstoken',
  'refreshtoken',
  'sessiontoken',
  'githubtoken',
  'idtoken',
  'apitoken',
  'gisttoken',
  'authheader',
]);

const SECRET_PHRASE_PATTERNS: RegExp[] = [
  /(?:^|_)api_key(?:_|$)/,
  /(?:^|_)access_key(?:_|$)/,
  /(?:^|_)private_key(?:_|$)/,
  /(?:^|_)client_secret(?:_|$)/,
  /(?:^|_)gist_config(?:_|$)/,
  /(?:^|_)auth_header(?:_|$)/,
  /(?:^|_)personal_access_token(?:_|$)/,
  /(?:^|_)github_pat(?:_|$)/,
  /(?:^|_)session_id(?:_|$)/,
  /(?:^|_)session_key(?:_|$)/,
  /(?:^|_)bearer_token(?:_|$)/,
  /(?:^|_)access_token(?:_|$)/,
  /(?:^|_)refresh_token(?:_|$)/,
  /(?:^|_)auth_token(?:_|$)/,
  /(?:^|_)github_token(?:_|$)/,
  /(?:^|_)gist_token(?:_|$)/,
];

const TOKEN_PATTERNS: RegExp[] = [
  /github_pat_[A-Za-z0-9_]+/g,
  /ghp_[A-Za-z0-9]+/g,
  /gho_[A-Za-z0-9]+/g,
  /ghu_[A-Za-z0-9]+/g,
  /ghs_[A-Za-z0-9]+/g,
  /ghr_[A-Za-z0-9]+/g,
  /Bearer\s+\S+/gi,
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isLikelySecretKey(key: string): boolean {
  if (!key || typeof key !== 'string') return false;
  const snake = key
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();

  if (!snake) return false;
  const compressed = snake.replace(/_/g, '');
  if (EXACT_SECRET_SEGMENTS.has(compressed)) return true;

  for (const pattern of SECRET_PHRASE_PATTERNS) {
    if (pattern.test(snake)) return true;
  }

  const segments = snake.split('_').filter(Boolean);
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (EXACT_SECRET_SEGMENTS.has(seg)) return true;
    if (seg === 'token') {
      const prev = i > 0 ? segments[i - 1] : '';
      if (!BENIGN_TOKEN_PREFIXES.has(prev)) {
        return true;
      }
    }
  }
  return false;
}

export function scrubSensitiveError(message: string, token?: string): string {
  let text = typeof message === 'string' ? message : String(message ?? '');
  const trimmedToken = typeof token === 'string' ? token.trim() : '';
  if (trimmedToken.length >= 4) {
    const variants = [trimmedToken];
    try {
      const encoded = encodeURIComponent(trimmedToken);
      if (encoded !== trimmedToken) variants.push(encoded);
    } catch {
      // Ignore URI encoding edge cases
    }
    for (const variant of variants) {
      text = text.replace(new RegExp(escapeRegExp(variant), 'g'), '[REDACTED]');
    }
  }
  for (const pattern of TOKEN_PATTERNS) {
    text = text.replace(pattern, '[REDACTED]');
  }
  return text;
}

function stripSecretKeysRecursive(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (depth > 12 || value === null || typeof value !== 'object') {
    return value;
  }
  if (seen.has(value)) return undefined;
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => stripSecretKeysRecursive(item, depth + 1, seen));
  }

  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (isLikelySecretKey(k)) continue;
    clean[k] = stripSecretKeysRecursive(v, depth + 1, seen);
  }
  return clean;
}

function toUniqueStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function toIsoOrFallback(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? raw : fallback;
}

function sanitizeResearchLog(raw: unknown): ResearchLogEntry | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;

  const entry: ResearchLogEntry = {
    id: raw.id,
    title: typeof raw.title === 'string' ? raw.title : '',
    updatedAt: toIsoOrFallback(raw.updatedAt, DEFAULT_STUDY_STATE.updatedAt),
    type: raw.type === 'paper' ? 'paper' : 'note',
    body: typeof raw.body === 'string' ? raw.body : '',
  };

  if (typeof raw.moduleId === 'string' && raw.moduleId.trim()) {
    entry.moduleId = raw.moduleId;
  }
  if (typeof raw.citation === 'string') {
    entry.citation = raw.citation;
  }
  if (typeof raw.figureRef === 'string') {
    entry.figureRef = raw.figureRef;
  }
  if (typeof raw.experimentConfig === 'string') {
    entry.experimentConfig = raw.experimentConfig;
  }
  if (typeof raw.limitations === 'string') {
    entry.limitations = raw.limitations;
  }
  if (typeof raw.reproStatus === 'string' && VALID_REPRO_STATUSES.has(raw.reproStatus as ReproStatus)) {
    entry.reproStatus = raw.reproStatus as ReproStatus;
  }

  if (isPlainObject(raw.paperMeta)) {
    const pm = raw.paperMeta;
    entry.paperMeta = {
      bottleneck: typeof pm.bottleneck === 'string' ? pm.bottleneck : '',
      assumption: typeof pm.assumption === 'string' ? pm.assumption : '',
      decisiveAblation: typeof pm.decisiveAblation === 'string' ? pm.decisiveAblation : '',
      failureModes: typeof pm.failureModes === 'string' ? pm.failureModes : '',
      takeaway: typeof pm.takeaway === 'string' ? pm.takeaway : '',
      ...(typeof pm.alternativeExplanations === 'string'
        ? { alternativeExplanations: pm.alternativeExplanations }
        : {}),
    };
  }

  return entry;
}

function sanitizeModuleProgress(raw: unknown): Record<string, ModuleLearningProgress> | undefined {
  if (!isPlainObject(raw)) return undefined;
  const out: Record<string, ModuleLearningProgress> = {};
  for (const [moduleId, item] of Object.entries(raw)) {
    if (!moduleId.trim() || isLikelySecretKey(moduleId) || !isPlainObject(item)) continue;
    const next: ModuleLearningProgress = {
      read: Boolean(item.read),
      explain: Boolean(item.explain),
      implement: Boolean(item.implement),
      transfer: Boolean(item.transfer),
    };
    if (typeof item.explanationNote === 'string') next.explanationNote = item.explanationNote;
    if (typeof item.transferNote === 'string') next.transferNote = item.transferNote;
    if (typeof item.updatedAt === 'string' && Number.isFinite(Date.parse(item.updatedAt))) {
      next.updatedAt = item.updatedAt;
    }
    out[moduleId] = next;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeSelfTestResults(raw: unknown): Record<string, LabSelfTestResult> | undefined {
  if (!isPlainObject(raw)) return undefined;
  const out: Record<string, LabSelfTestResult> = {};
  for (const [labId, item] of Object.entries(raw)) {
    if (!labId.trim() || isLikelySecretKey(labId) || !isPlainObject(item)) continue;
    const runner = item.runner === 'pyodide' ? 'pyodide' : item.runner === 'local-check' ? 'local-check' : null;
    if (!runner) continue;
    const next: LabSelfTestResult = {
      passed: Boolean(item.passed),
      passedAt: toIsoOrFallback(item.passedAt, DEFAULT_STUDY_STATE.updatedAt),
      runner,
    };
    if (typeof item.outputSummary === 'string') next.outputSummary = item.outputSummary;
    out[labId] = next;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeConfigSnapshot(raw: unknown): LabConfigSnapshot | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (!isPlainObject(raw.values)) return null;

  const values: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(raw.values)) {
    if (!k || isLikelySecretKey(k)) continue;
    if (typeof v === 'string' || typeof v === 'boolean') {
      values[k] = v;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      values[k] = v;
    }
  }

  const snap: LabConfigSnapshot = {
    id: raw.id,
    label: typeof raw.label === 'string' ? raw.label : raw.id,
    createdAt: toIsoOrFallback(raw.createdAt, DEFAULT_STUDY_STATE.updatedAt),
    values,
  };

  if (isPlainObject(raw.metrics)) {
    const metrics: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(raw.metrics)) {
      if (!k || isLikelySecretKey(k)) continue;
      if (typeof v === 'string') {
        metrics[k] = v;
      } else if (typeof v === 'number' && Number.isFinite(v)) {
        metrics[k] = v;
      }
    }
    if (Object.keys(metrics).length > 0) {
      snap.metrics = metrics;
    }
  }

  return snap;
}

function sanitizeLabWorkspaces(raw: unknown): Record<string, LabWorkspaceState> | undefined {
  if (!isPlainObject(raw)) return undefined;
  const out: Record<string, LabWorkspaceState> = {};
  for (const [labId, item] of Object.entries(raw)) {
    if (!labId.trim() || isLikelySecretKey(labId) || !isPlainObject(item)) continue;
    const next: LabWorkspaceState = {};
    if (typeof item.prediction === 'string') next.prediction = item.prediction;
    if (typeof item.predictionChoice === 'string') next.predictionChoice = item.predictionChoice;
    if (typeof item.explanation === 'string') next.explanation = item.explanation;
    if (typeof item.seed === 'number' && Number.isFinite(item.seed)) next.seed = item.seed;
    if (item.baselineConfig === null) {
      next.baselineConfig = null;
    } else if (item.baselineConfig !== undefined) {
      const cleanBaseline = sanitizeConfigSnapshot(item.baselineConfig);
      if (cleanBaseline) next.baselineConfig = cleanBaseline;
    }
    if (Array.isArray(item.savedConfigs)) {
      const saved: LabConfigSnapshot[] = [];
      for (const cfg of item.savedConfigs) {
        const cleanCfg = sanitizeConfigSnapshot(cfg);
        if (cleanCfg) saved.push(cleanCfg);
      }
      if (saved.length > 0) next.savedConfigs = saved;
    }
    if (typeof item.updatedAt === 'string' && Number.isFinite(Date.parse(item.updatedAt))) {
      next.updatedAt = item.updatedAt;
    }
    if (Object.keys(next).length > 0) {
      out[labId] = next;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeLastVisitedModule(
  raw: unknown
): { slug: string; visitedAt: string } | undefined {
  if (!isPlainObject(raw)) return undefined;
  if (typeof raw.slug !== 'string' || !raw.slug.trim()) return undefined;
  return {
    slug: raw.slug.trim(),
    visitedAt: toIsoOrFallback(raw.visitedAt, DEFAULT_STUDY_STATE.updatedAt),
  };
}

export function migrateStudyState(raw: unknown): StudyState {
  const stripped = stripSecretKeysRecursive(raw);
  if (!isPlainObject(stripped)) {
    return {
      ...DEFAULT_STUDY_STATE,
      completedModules: [],
      completedResources: [],
      completedLabs: [],
      researchLogs: [],
    };
  }

  const version: 1 | 2 = stripped.version === 2 ? 2 : 1;
  const researchLogs: ResearchLogEntry[] = [];
  if (Array.isArray(stripped.researchLogs)) {
    for (const item of stripped.researchLogs) {
      const cleanEntry = sanitizeResearchLog(item);
      if (cleanEntry) researchLogs.push(cleanEntry);
    }
  }

  const next: StudyState = {
    version,
    updatedAt: toIsoOrFallback(stripped.updatedAt, DEFAULT_STUDY_STATE.updatedAt),
    theme: stripped.theme === 'light' ? 'light' : 'dark',
    completedModules: toUniqueStringList(stripped.completedModules),
    completedResources: toUniqueStringList(stripped.completedResources),
    completedLabs: toUniqueStringList(stripped.completedLabs),
    researchLogs,
  };

  if (stripped.locale === 'en' || stripped.locale === 'zh') {
    next.locale = stripped.locale;
  }

  const moduleProgress = sanitizeModuleProgress(stripped.moduleProgress);
  if (moduleProgress) next.moduleProgress = moduleProgress;

  const selfTestResults = sanitizeSelfTestResults(stripped.selfTestResults);
  if (selfTestResults) next.selfTestResults = selfTestResults;

  const lastVisitedModule = sanitizeLastVisitedModule(stripped.lastVisitedModule);
  if (lastVisitedModule) next.lastVisitedModule = lastVisitedModule;

  const reviewQueue = toUniqueStringList(stripped.reviewQueue);
  if (reviewQueue.length > 0) next.reviewQueue = reviewQueue;

  const labWorkspaces = sanitizeLabWorkspaces(stripped.labWorkspaces);
  if (labWorkspaces) next.labWorkspaces = labWorkspaces;

  return next;
}

export function sanitizeStateForExport(state: StudyState): StudyState {
  return migrateStudyState(state);
}
