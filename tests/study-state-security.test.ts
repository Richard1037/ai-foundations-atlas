import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  isLikelySecretKey,
  migrateStudyState,
  sanitizeStateForExport,
  scrubSensitiveError,
} from '../src/lib/studyState';
import type { StudyState } from '../src/types/curriculum';

test('migrateStudyState losslessly preserves legacy v1 StudyState records', () => {
  const legacyV1 = {
    version: 1,
    updatedAt: '2026-06-15T12:00:00.000Z',
    theme: 'light',
    completedModules: ['m1-1', 'm1-2', 'm3-1'],
    completedResources: ['res-1-1a', 'res-3-1b'],
    completedLabs: ['lab-1-1', 'lab-3-1'],
    researchLogs: [
      {
        id: 'log-1',
        title: 'Gradient notes',
        moduleId: 'm1-1',
        updatedAt: '2026-06-14T10:00:00.000Z',
        type: 'note',
        body: 'Critical step size is 2 / kappa.',
      },
      {
        id: 'log-2',
        title: 'RoFormer 5-Q',
        moduleId: 'm3-1',
        updatedAt: '2026-06-15T11:00:00.000Z',
        type: 'paper',
        body: 'Complex rotation keeps inner products relative.',
        paperMeta: {
          bottleneck: 'Absolute PE extrapolation',
          assumption: 'Relative offsets matter',
          decisiveAblation: 'RoPE vs sinusoidal at long ctx',
          failureModes: 'Base frequency limits',
          takeaway: 'Scale theta base for long context.',
        },
      },
    ],
  };

  const migrated = migrateStudyState(legacyV1);
  assert.equal(migrated.version, 1);
  assert.equal(migrated.theme, 'light');
  assert.equal(migrated.updatedAt, legacyV1.updatedAt);
  assert.deepEqual(migrated.completedModules, legacyV1.completedModules);
  assert.deepEqual(migrated.completedResources, legacyV1.completedResources);
  assert.deepEqual(migrated.completedLabs, legacyV1.completedLabs);
  assert.equal(migrated.researchLogs.length, 2);
  assert.deepEqual(migrated.researchLogs[0], legacyV1.researchLogs[0]);
  assert.deepEqual(migrated.researchLogs[1], legacyV1.researchLogs[1]);
});

test('sanitizeStateForExport strips secrets while preserving benign ML params like max_tokens', () => {
  const dirty = {
    version: 2,
    updatedAt: '2026-12-30T10:00:00.000Z',
    theme: 'dark',
    token: 'ghp_shouldBeRemoved12345',
    pat: 'github_pat_shouldBeRemoved',
    authorization: 'Bearer secretValue',
    gistConfig: { token: 'nested-secret', gistId: 'abc123' },
    completedModules: ['m0-1'],
    completedResources: [],
    completedLabs: ['lab-0-1'],
    researchLogs: [
      {
        id: 'note-1',
        title: 'Inference test',
        updatedAt: '2026-12-30T10:00:00.000Z',
        type: 'note',
        body: 'Tested max_tokens=2048.',
        experimentConfig: 'max_tokens=2048, temp=0.0',
      },
    ],
    labWorkspaces: {
      'lab-3-1': {
        prediction: 'KV cache scales linearly',
        seed: 42,
        savedConfigs: [
          {
            id: 'cfg-1',
            label: 'baseline',
            createdAt: '2026-12-30T10:00:00.000Z',
            values: {
              max_tokens: 2048,
              prompt_tokens: 512,
              api_key: 'sk-never-export',
              authToken: 'never-export',
            },
            metrics: {
              total_tokens: 2560,
              secret: 99,
            },
          },
        ],
      },
    },
  } as unknown as StudyState;

  const clean = sanitizeStateForExport(dirty);
  const json = JSON.stringify(clean);
  assert.equal(json.includes('ghp_shouldBeRemoved12345'), false);
  assert.equal(json.includes('github_pat_shouldBeRemoved'), false);
  assert.equal(json.includes('Bearer secretValue'), false);
  assert.equal(json.includes('nested-secret'), false);
  assert.equal(json.includes('sk-never-export'), false);
  assert.equal(json.includes('never-export'), false);
  assert.equal('token' in (clean as unknown as Record<string, unknown>), false);
  assert.equal('pat' in (clean as unknown as Record<string, unknown>), false);
  assert.equal('authorization' in (clean as unknown as Record<string, unknown>), false);
  assert.equal('gistConfig' in (clean as unknown as Record<string, unknown>), false);

  const savedCfg = clean.labWorkspaces?.['lab-3-1']?.savedConfigs?.[0];
  assert.equal(savedCfg?.values.max_tokens, 2048);
  assert.equal(savedCfg?.values.prompt_tokens, 512);
  assert.equal(savedCfg?.metrics?.total_tokens, 2560);
  assert.equal('api_key' in (savedCfg?.values ?? {}), false);
  assert.equal('authToken' in (savedCfg?.values ?? {}), false);
  assert.equal('secret' in (savedCfg?.metrics ?? {}), false);
  assert.equal(clean.researchLogs[0].experimentConfig, 'max_tokens=2048, temp=0.0');

  assert.equal(isLikelySecretKey('max_tokens'), false);
  assert.equal(isLikelySecretKey('prompt_tokens'), false);
  assert.equal(isLikelySecretKey('github_token'), true);
  assert.equal(isLikelySecretKey('gistConfig'), true);
});

test('scrubSensitiveError redacts exact token values, GitHub PATs, and Bearer headers', () => {
  const customToken = 'my_custom_secret_token_9876';
  const msg = [
    `Failed using ${customToken}`,
    'pat=github_pat_11AABBCCDDEE_0123456789xyz',
    'classic=ghp_abcDEF1234567890',
    'Authorization: Bearer some.opaque.jwtvalue',
  ].join(' | ');

  const scrubbed = scrubSensitiveError(msg, customToken);
  assert.equal(scrubbed.includes(customToken), false);
  assert.equal(scrubbed.includes('github_pat_11AABBCCDDEE_0123456789xyz'), false);
  assert.equal(scrubbed.includes('ghp_abcDEF1234567890'), false);
  assert.equal(scrubbed.includes('some.opaque.jwtvalue'), false);
  assert.equal((scrubbed.match(/\[REDACTED\]/g) ?? []).length, 4);
});

test('useStudyStore never writes token into localStorage', () => {
  const storePath = path.resolve(process.cwd(), 'src/store/useStudyStore.tsx');
  const source = fs.readFileSync(storePath, 'utf8');

  // Every localStorage.setItem call must store only STATE_KEY or toPersistedMeta(cfg)
  const setItemCalls = source.match(/localStorage\.setItem\([^)]*\)/g) ?? [];
  assert.ok(setItemCalls.length >= 2, `unexpected setItem count: ${setItemCalls.length}`);
  for (const call of setItemCalls) {
    assert.equal(
      /\btoken\b/i.test(call),
      false,
      `localStorage.setItem call references token: ${call}`
    );
    assert.equal(
      call.includes('gistConfig'),
      false,
      `localStorage.setItem must not serialize raw gistConfig: ${call}`
    );
  }

  // toPersistedMeta helper must explicitly omit token
  const metaMatch = source.match(/function toPersistedMeta[\s\S]*?\n\}/);
  assert.ok(metaMatch, 'toPersistedMeta helper not found');
  assert.equal(/\btoken\b/.test(metaMatch[0]), false, 'toPersistedMeta must not include token');
  assert.equal(metaMatch[0].includes('gistId'), true);
  assert.equal(metaMatch[0].includes('persistSessionToken'), true);

  // Token persistence uses sessionStorage only when opted in
  assert.equal(source.includes('SESSION_TOKEN_KEY'), true);
  assert.equal(source.includes('sessionStorage.setItem(SESSION_TOKEN_KEY, token)'), true);
});
