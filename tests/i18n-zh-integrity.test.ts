import assert from 'node:assert/strict';
import test from 'node:test';
import { FIGURE_PROVENANCE, FIGURE_PROVENANCE_ZH } from '../src/components/resources/AnnotatedFigures';
import { MODULES, STAGES } from '../src/data/curriculum';
import { LAB_PROMPTS } from '../src/data/labPrompts';
import { applyLabPromptOverlay, applyModuleOverlay, applyStageOverlay } from '../src/data/zh';
import { LAB_PROMPTS_ZH } from '../src/data/zh/labPromptsZh';
import { STAGE0_MODULES_ZH, STAGE0_ZH } from '../src/data/zh/stage0Overlay';
import { STAGE1_MODULES_ZH, STAGE1_ZH } from '../src/data/zh/stage1Overlay';
import { STAGE2_MODULES_ZH, STAGE2_ZH } from '../src/data/zh/stage2Overlay';
import { STAGE3_MODULES_ZH, STAGE3_ZH } from '../src/data/zh/stage3Overlay';
import { STAGE4_MODULES_ZH, STAGE4_ZH } from '../src/data/zh/stage4Overlay';
import { migrateStudyState, sanitizeStateForExport } from '../src/lib/studyState';
import type { StudyState } from '../src/types/curriculum';

const STAGE_OVERLAYS_ZH = {
  'stage-0': STAGE0_ZH,
  'stage-1': STAGE1_ZH,
  'stage-2': STAGE2_ZH,
  'stage-3': STAGE3_ZH,
  'stage-4': STAGE4_ZH,
};

const MODULE_OVERLAYS_ZH = {
  ...STAGE0_MODULES_ZH,
  ...STAGE1_MODULES_ZH,
  ...STAGE2_MODULES_ZH,
  ...STAGE3_MODULES_ZH,
  ...STAGE4_MODULES_ZH,
};

test('all 5 stage overlays (STAGE0_ZH..STAGE4_ZH) exist and are non-empty', () => {
  assert.deepEqual(Object.keys(STAGE_OVERLAYS_ZH).sort(), STAGES.map((s) => s.id).sort());
  for (const stage of STAGES) {
    const overlay = STAGE_OVERLAYS_ZH[stage.id];
    assert.ok(overlay, `missing Chinese stage overlay for ${stage.id}`);
    assert.ok(overlay.title.trim(), `${stage.id} overlay title must be non-empty`);
    assert.ok(overlay.duration.trim(), `${stage.id} overlay duration must be non-empty`);
    assert.ok(overlay.summary.trim(), `${stage.id} overlay summary must be non-empty`);

    const merged = applyStageOverlay(stage, overlay);
    assert.equal(merged.id, stage.id);
    assert.equal(merged.order, stage.order);
    assert.equal(merged.status, stage.status);
    assert.equal(merged.title, overlay.title);
    assert.equal(merged.duration, overlay.duration);
    assert.equal(merged.summary, overlay.summary);
  }
});

test('all 19 module overlays match concept.id, resource.id, and codeExercise parameter names exactly', () => {
  const expectedIds = MODULES.map((m) => m.id).sort();
  const actualIds = Object.keys(MODULE_OVERLAYS_ZH).sort();
  assert.equal(MODULES.length, 19);
  assert.deepEqual(actualIds, expectedIds);

  for (const mod of MODULES) {
    const overlay = MODULE_OVERLAYS_ZH[mod.id];
    assert.ok(overlay, `missing overlay for ${mod.id}`);
    assert.ok(overlay.title.trim(), `${mod.id} overlay title empty`);
    assert.ok(overlay.subtitle.trim(), `${mod.id} overlay subtitle empty`);
    assert.ok(overlay.estimatedTime.trim(), `${mod.id} overlay estimatedTime empty`);
    assert.equal(
      overlay.keyQuestions.length,
      mod.keyQuestions.length,
      `${mod.id} keyQuestions length mismatch`
    );
    assert.equal(
      overlay.justInTimeMath.length,
      mod.justInTimeMath.length,
      `${mod.id} justInTimeMath length mismatch`
    );

    const expectedConceptIds = mod.keyConcepts.map((c) => c.id).sort();
    const actualConceptIds = Object.keys(overlay.concepts).sort();
    assert.deepEqual(actualConceptIds, expectedConceptIds, `${mod.id} concept.id mismatch`);
    for (const cid of expectedConceptIds) {
      const c = overlay.concepts[cid];
      assert.ok(c.term.trim(), `${mod.id}.${cid} term empty`);
      assert.ok(c.oneLiner.trim(), `${mod.id}.${cid} oneLiner empty`);
      assert.ok(c.explanation.trim(), `${mod.id}.${cid} explanation empty`);
      assert.ok(c.whyItMatters.trim(), `${mod.id}.${cid} whyItMatters empty`);
    }

    const expectedResourceIds = mod.resources.map((r) => r.id).sort();
    const actualResourceIds = Object.keys(overlay.resources).sort();
    assert.deepEqual(actualResourceIds, expectedResourceIds, `${mod.id} resource.id mismatch`);
    for (const rid of expectedResourceIds) {
      const r = overlay.resources[rid];
      assert.ok(r.why.trim(), `${mod.id}.${rid} why empty`);
      assert.ok(r.exactLocation.trim(), `${mod.id}.${rid} exactLocation empty`);
    }

    if (mod.codeExercise) {
      assert.ok(overlay.codeExercise, `${mod.id} missing codeExercise overlay`);
      const expectedParamNames = mod.codeExercise.functionSpec.parameters.map((p) => p.name).sort();
      const actualParamNames = Object.keys(overlay.codeExercise.paramDescriptions).sort();
      assert.deepEqual(
        actualParamNames,
        expectedParamNames,
        `${mod.id} codeExercise param name mismatch`
      );
      for (const pname of expectedParamNames) {
        assert.ok(
          overlay.codeExercise.paramDescriptions[pname].trim(),
          `${mod.id} paramDescription for ${pname} empty`
        );
      }
      assert.ok(overlay.codeExercise.title.trim(), `${mod.id} codeExercise title empty`);
      assert.ok(overlay.codeExercise.goal.trim(), `${mod.id} codeExercise goal empty`);
      assert.ok(overlay.codeExercise.returns.trim(), `${mod.id} codeExercise returns empty`);
    }

    assert.ok(overlay.masteryCriteria.explain.trim(), `${mod.id} masteryCriteria.explain empty`);
    assert.ok(overlay.masteryCriteria.implement.trim(), `${mod.id} masteryCriteria.implement empty`);
    assert.ok(overlay.masteryCriteria.verify.trim(), `${mod.id} masteryCriteria.verify empty`);
    assert.ok(overlay.transferExercise.title.trim(), `${mod.id} transferExercise.title empty`);
    assert.ok(overlay.transferExercise.prompt.trim(), `${mod.id} transferExercise.prompt empty`);
    assert.ok(overlay.transferExercise.hints.length > 0, `${mod.id} transferExercise.hints empty`);
    assert.ok(
      overlay.transferExercise.verificationChecklist.length > 0,
      `${mod.id} transferExercise.verificationChecklist empty`
    );
    assert.ok(
      overlay.transferExercise.referenceOutline.trim(),
      `${mod.id} transferExercise.referenceOutline empty`
    );
  }
});

test('applyModuleOverlay preserves structural IDs, code contracts, and resource provenance verbatim', () => {
  for (const mod of MODULES) {
    const overlay = MODULE_OVERLAYS_ZH[mod.id];
    const merged = applyModuleOverlay(mod, overlay);

    assert.equal(merged.id, mod.id);
    assert.equal(merged.slug, mod.slug);
    assert.equal(merged.stageId, mod.stageId);
    assert.equal(merged.order, mod.order);
    assert.equal(merged.status, mod.status);
    assert.deepEqual(merged.prerequisites, mod.prerequisites);
    assert.equal(merged.optionalFrontier, mod.optionalFrontier);

    if (mod.codeExercise) {
      assert.ok(merged.codeExercise, `${mod.id} merged missing codeExercise`);
      assert.equal(merged.codeExercise.id, mod.codeExercise.id);
      assert.equal(merged.codeExercise.starterCode, mod.codeExercise.starterCode);
      assert.equal(merged.codeExercise.assertions, mod.codeExercise.assertions);
      assert.equal(merged.codeExercise.referenceSolution, mod.codeExercise.referenceSolution);
      assert.deepEqual(merged.codeExercise.sampleIO, mod.codeExercise.sampleIO);
      assert.equal(
        merged.codeExercise.functionSpec.signature,
        mod.codeExercise.functionSpec.signature
      );
      assert.deepEqual(
        merged.codeExercise.functionSpec.parameters.map((p) => ({ name: p.name, type: p.type })),
        mod.codeExercise.functionSpec.parameters.map((p) => ({ name: p.name, type: p.type }))
      );
      assert.deepEqual(merged.codeExercise.mathSpec, mod.codeExercise.mathSpec);
    }

    assert.equal(merged.resources.length, mod.resources.length);
    for (let i = 0; i < mod.resources.length; i += 1) {
      const origRes = mod.resources[i];
      const mergedRes = merged.resources[i];
      assert.equal(mergedRes.id, origRes.id);
      assert.equal(mergedRes.url, origRes.url);
      assert.deepEqual(mergedRes.videoEmbed, origRes.videoEmbed);
      assert.equal(mergedRes.excerpt?.figureId, origRes.excerpt?.figureId);
      assert.equal(mergedRes.excerpt?.provenance, origRes.excerpt?.provenance);
      assert.equal(mergedRes.excerpt?.screenshotPath, origRes.excerpt?.screenshotPath);
    }
  }
});

test('LAB_PROMPTS_ZH covers all 19 lab IDs with 3 options and non-empty fields', () => {
  const expectedLabIds = Object.keys(LAB_PROMPTS).sort();
  const actualLabIds = Object.keys(LAB_PROMPTS_ZH).sort();
  assert.equal(expectedLabIds.length, 19);
  assert.deepEqual(actualLabIds, expectedLabIds);

  for (const labId of expectedLabIds) {
    const enSpec = LAB_PROMPTS[labId];
    const zhOverlay = LAB_PROMPTS_ZH[labId];
    assert.ok(zhOverlay.labTitle.trim(), `${labId} labTitle empty`);
    assert.ok(zhOverlay.provenanceNote.trim(), `${labId} provenanceNote empty`);
    assert.ok(zhOverlay.predictQuestion.trim(), `${labId} predictQuestion empty`);
    assert.equal(zhOverlay.predictOptions.length, 3, `${labId} must have 3 predictOptions`);
    for (let i = 0; i < zhOverlay.predictOptions.length; i += 1) {
      assert.ok(zhOverlay.predictOptions[i].trim(), `${labId} predictOptions[${i}] empty`);
    }
    assert.ok(zhOverlay.canonicalCheck.trim(), `${labId} canonicalCheck empty`);

    const merged = applyLabPromptOverlay(enSpec, zhOverlay);
    assert.equal(merged.labId, enSpec.labId);
    assert.equal(merged.moduleId, enSpec.moduleId);
    assert.equal(merged.provenance, enSpec.provenance);
    assert.deepEqual(merged.predictOptions, zhOverlay.predictOptions);
  }
});

test('migrateStudyState and sanitizeStateForExport handle locale strictly', () => {
  const basePayload = {
    version: 1,
    updatedAt: '2026-08-01T10:00:00.000Z',
    theme: 'dark',
    completedModules: ['m0-1'],
    completedResources: [],
    completedLabs: [],
    researchLogs: [],
  };

  // Legacy v1 without locale omits locale property
  const legacy = migrateStudyState(basePayload);
  assert.equal('locale' in legacy, false);
  const legacyExport = sanitizeStateForExport(legacy);
  assert.equal('locale' in legacyExport, false);

  // Valid 'zh' and 'en' preserved across migrate & export
  const zhState = migrateStudyState({ ...basePayload, locale: 'zh' });
  assert.equal(zhState.locale, 'zh');
  assert.equal(sanitizeStateForExport(zhState).locale, 'zh');

  const enState = migrateStudyState({ ...basePayload, locale: 'en' });
  assert.equal(enState.locale, 'en');
  assert.equal(sanitizeStateForExport(enState).locale, 'en');

  // Invalid locale values dropped
  for (const invalid of ['fr', 'zh-CN', 'EN', '', null, 123, { lang: 'zh' }]) {
    const migrated = migrateStudyState({ ...basePayload, locale: invalid });
    assert.equal(
      'locale' in migrated,
      false,
      `invalid locale ${JSON.stringify(invalid)} should be omitted`
    );
    const exported = sanitizeStateForExport({ ...basePayload, locale: invalid } as unknown as StudyState);
    assert.equal(
      'locale' in exported,
      false,
      `invalid locale ${JSON.stringify(invalid)} should be omitted on export`
    );
  }
});

test('FIGURE_PROVENANCE_ZH covers all 20 figure IDs matching FIGURE_PROVENANCE', () => {
  const expectedIds = Object.keys(FIGURE_PROVENANCE).sort();
  const actualIds = Object.keys(FIGURE_PROVENANCE_ZH).sort();
  assert.equal(expectedIds.length, 20);
  assert.deepEqual(actualIds, expectedIds);

  for (const fid of expectedIds) {
    assert.ok(FIGURE_PROVENANCE_ZH[fid].trim(), `FIGURE_PROVENANCE_ZH[${fid}] must be non-empty`);
  }
});
