import assert from 'node:assert/strict';
import test from 'node:test';
import { computeConfigDiff } from '../src/components/labs/LabWorkflow';
import { LAB_PROMPTS } from '../src/data/labPrompts';
import { countCompletedSteps, LEARNING_STEPS } from '../src/lessons/progress';
import {
  fitOls,
  generateGeometryDataset,
  generateLinearLogisticDataset,
  runNumpyMlpStepDemo,
} from '../src/lib/stage0Math';
import { migrateStudyState, sanitizeStateForExport } from '../src/lib/studyState';
import type { LabConfigSnapshot, StudyState } from '../src/types/curriculum';

const EXPECTED_LAB_IDS = [
  'lab-0-1',
  'lab-0-2',
  'lab-0-3',
  'lab-1-1',
  'lab-1-2',
  'lab-1-3',
  'lab-1-4',
  'lab-2-1',
  'lab-2-2',
  'lab-2-3',
  'lab-2-4',
  'lab-3-1',
  'lab-3-2',
  'lab-3-3',
  'lab-3-4',
  'lab-4-1',
  'lab-4-2',
  'lab-4-3',
  'lab-4-4',
];

const VALID_PROVENANCE = new Set(['computed', 'parametric', 'schematic']);

test('LAB_PROMPTS covers all 19 labs with valid prompts, options, canonical checks, and provenance', () => {
  for (const id of EXPECTED_LAB_IDS) {
    const spec = LAB_PROMPTS[id];
    assert.ok(spec, `missing LAB_PROMPTS entry for ${id}`);
    assert.equal(spec.labId, id);
    assert.ok(spec.moduleId.trim(), `${id} missing moduleId`);
    assert.ok(spec.predictQuestion.trim(), `${id} missing predictQuestion`);
    assert.ok(
      Array.isArray(spec.predictOptions) && spec.predictOptions.length >= 2,
      `${id} must have >=2 predictOptions`
    );
    for (const opt of spec.predictOptions) {
      assert.ok(opt.trim(), `${id} has blank predictOption`);
    }
    assert.ok(spec.canonicalCheck.trim(), `${id} missing canonicalCheck`);
    assert.equal(VALID_PROVENANCE.has(spec.provenance), true, `${id} invalid provenance: ${spec.provenance}`);
    assert.ok(spec.provenanceNote.trim(), `${id} missing provenanceNote`);
  }
  assert.equal(Object.keys(LAB_PROMPTS).length, 19);
});

test('computeConfigDiff formats numeric, unit, percent-point, and unset deltas accurately', () => {
  const unset = computeConfigDiff(null, [{ key: 'mse', label: 'Val MSE', value: 0.123 }]);
  assert.equal(unset.length, 1);
  assert.equal(unset[0].baselineValue, 'unset');
  assert.equal(unset[0].deltaLabel, 'n/a');
  assert.equal(unset[0].changed, false);

  const baseline: LabConfigSnapshot = {
    id: 'base-1',
    label: 'Baseline',
    createdAt: '2026-12-31T00:00:00.000Z',
    values: { lr: 0.06, kappa: 25 },
    metrics: {
      mse: 0.25,
      acc: '85.0%',
      mem: '12.5 GB',
      same: 42,
      mode: 'SGD',
    },
  };
  const rows = computeConfigDiff(baseline, [
    { key: 'mse', label: 'Val MSE', value: 0.125 },
    { key: 'acc', label: 'Val Acc', value: '91.5%' },
    { key: 'mem', label: 'KV VRAM', value: '10.0 GB' },
    { key: 'same', label: 'Steps', value: 42 },
    { key: 'mode', label: 'Optimizer', value: 'AdamW' },
  ]);

  assert.equal(rows[0].changed, true);
  assert.equal(rows[0].deltaLabel, '-0.125');
  assert.equal(rows[1].changed, true);
  assert.equal(rows[1].deltaLabel, '+6.50 pp');
  assert.equal(rows[2].changed, true);
  assert.equal(rows[2].deltaLabel, '-2.50 GB');
  assert.equal(rows[3].changed, false);
  assert.equal(rows[3].deltaLabel, '0');
  assert.equal(rows[4].changed, true);
  assert.equal(rows[4].deltaLabel, 'changed');
});

test('selfTestResults stay strictly separate from manual completedLabs across migration', () => {
  const state: StudyState = {
    version: 2,
    updatedAt: '2026-12-31T01:00:00.000Z',
    theme: 'dark',
    completedModules: [],
    completedResources: [],
    completedLabs: [],
    researchLogs: [],
    selfTestResults: {
      'lab-1-1': {
        passed: true,
        passedAt: '2026-12-31T01:00:00.000Z',
        runner: 'pyodide',
        outputSummary: 'PASS: Lab 1.1 verified',
      },
    },
    moduleProgress: {
      'm1-1': {
        read: true,
        explain: false,
        implement: false,
        transfer: false,
        explanationNote: 'Oscillates when eta = 2/kappa.',
      },
    },
    lastVisitedModule: {
      slug: 'gradient-descent-optimization',
      visitedAt: '2026-12-31T01:00:00.000Z',
    },
    reviewQueue: ['m1-1'],
  };

  const migrated = migrateStudyState(state);
  assert.equal(migrated.selfTestResults?.['lab-1-1']?.passed, true);
  assert.equal(migrated.completedLabs.includes('lab-1-1'), false);
  assert.equal(migrated.moduleProgress?.['m1-1']?.implement, false);
  assert.equal(migrated.moduleProgress?.['m1-1']?.explanationNote, 'Oscillates when eta = 2/kappa.');
  assert.equal(migrated.lastVisitedModule?.slug, 'gradient-descent-optimization');
  assert.deepEqual(migrated.reviewQueue, ['m1-1']);
});

test('stage0Math fixed-seed runs are bit-identical and vary across seeds', () => {
  const a1 = generateLinearLogisticDataset(42, 120, 0.35);
  const a2 = generateLinearLogisticDataset(42, 120, 0.35);
  const b = generateLinearLogisticDataset(99, 120, 0.35);
  assert.deepEqual(a1, a2);
  assert.notDeepEqual(a1.train, b.train);

  const olsA1 = fitOls(
    a1.train.map((s) => [s.x1, s.x2]),
    a1.train.map((s) => s.y)
  );
  const olsA2 = fitOls(
    a2.train.map((s) => [s.x1, s.x2]),
    a2.train.map((s) => s.y)
  );
  const olsB = fitOls(
    b.train.map((s) => [s.x1, s.x2]),
    b.train.map((s) => s.y)
  );
  assert.deepEqual(olsA1, olsA2);
  assert.notEqual(olsA1.trainMse, olsB.trainMse);

  const g1 = generateGeometryDataset(7, 'rings', 90, 0.2);
  const g2 = generateGeometryDataset(7, 'rings', 90, 0.2);
  const g3 = generateGeometryDataset(19, 'rings', 90, 0.2);
  assert.deepEqual(g1, g2);
  assert.notDeepEqual(g1.train, g3.train);

  const m1 = runNumpyMlpStepDemo(7, 0.25, 30, 16, 'tanh');
  const m2 = runNumpyMlpStepDemo(7, 0.25, 30, 16, 'tanh');
  const m3 = runNumpyMlpStepDemo(13, 0.25, 30, 16, 'tanh');
  assert.deepEqual(m1.lossHistory, m2.lossHistory);
  assert.notDeepEqual(m1.lossHistory, m3.lossHistory);
});

test('labWorkspaces snapshots round-trip losslessly and strip secret keys', () => {
  const input = {
    version: 2,
    updatedAt: '2026-12-31T01:05:00.000Z',
    theme: 'dark',
    completedModules: ['m0-1'],
    completedResources: [],
    completedLabs: [],
    researchLogs: [],
    labWorkspaces: {
      'lab-1-1': {
        prediction: 'Amplitude stays constant at 2/kappa',
        predictionChoice: 'Option A',
        explanation: 'Multiplier equals -1 along the steep axis.',
        seed: 42,
        baselineConfig: {
          id: 'b-1',
          label: 'Default',
          createdAt: '2026-12-31T01:04:00.000Z',
          values: { lr: 0.06, kappa: 25, token: 'ghp_leak' },
          metrics: { gdLoss: 0.0142, apiKey: 'secret' },
        },
        savedConfigs: [
          {
            id: 's-1',
            label: 'Critical 2/k',
            createdAt: '2026-12-31T01:05:00.000Z',
            values: { lr: 0.08, kappa: 25, max_tokens: 1024 },
            metrics: { gdLoss: 12.5 },
          },
        ],
        updatedAt: '2026-12-31T01:05:00.000Z',
      },
    },
  } as unknown as StudyState;

  const exported = sanitizeStateForExport(input);
  const reimported = migrateStudyState(JSON.parse(JSON.stringify(exported)));
  const ws = reimported.labWorkspaces?.['lab-1-1'];
  assert.ok(ws);
  assert.equal(ws.prediction, 'Amplitude stays constant at 2/kappa');
  assert.equal(ws.predictionChoice, 'Option A');
  assert.equal(ws.explanation, 'Multiplier equals -1 along the steep axis.');
  assert.equal(ws.seed, 42);
  assert.equal(ws.baselineConfig?.values.lr, 0.06);
  assert.equal('token' in (ws.baselineConfig?.values ?? {}), false);
  assert.equal('apiKey' in (ws.baselineConfig?.metrics ?? {}), false);
  assert.equal(ws.savedConfigs?.[0]?.values.max_tokens, 1024);
  assert.equal(ws.savedConfigs?.[0]?.metrics?.gdLoss, 12.5);
});

test('legacy progress survives export without increasing the current step count', () => {
  const progress = { read: true, implement: true, explain: false, transfer: true,
    explanationNote: 'my reasoning', transferNote: 'next time' };
  const input = { version: 1, moduleProgress: { 'm0-1': progress }, completedLabs: ['lab-0-1'] };
  const exported = sanitizeStateForExport(migrateStudyState(input));
  const saved = exported.moduleProgress?.['m0-1'];
  assert.equal(saved?.implement, true);
  assert.equal(saved?.transferNote, progress.transferNote);
  assert.equal(saved?.explanationNote, progress.explanationNote);
  assert.deepEqual(exported.completedLabs, input.completedLabs);
  assert.equal(countCompletedSteps(saved), 2);
  assert.equal(countCompletedSteps({ ...progress, explain: true }), 3);
  assert.equal(LEARNING_STEPS.length, 3);
});
