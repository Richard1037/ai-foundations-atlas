import assert from 'node:assert/strict';
import test from 'node:test';
import { FIGURE_PROVENANCE } from '../src/components/resources/AnnotatedFigures';
import { MODULES, STAGES } from '../src/data/curriculum';

test('STAGES has 5 ordered stages (stage-0..stage-4) and MODULES has 19 unique IDs/slugs', () => {
  assert.deepEqual(
    STAGES.map((s) => s.id),
    ['stage-0', 'stage-1', 'stage-2', 'stage-3', 'stage-4']
  );
  assert.equal(MODULES.length, 19);

  const ids = new Set<string>();
  const slugs = new Set<string>();
  for (const mod of MODULES) {
    assert.equal(ids.has(mod.id), false, `duplicate module id: ${mod.id}`);
    assert.equal(slugs.has(mod.slug), false, `duplicate module slug: ${mod.slug}`);
    ids.add(mod.id);
    slugs.add(mod.slug);
  }
});

test('prerequisite DAG references valid IDs, has zero cycles, and m3-3 lists m4-1 and m4-2', () => {
  const byId = new Map(MODULES.map((m) => [m.id, m]));
  for (const mod of MODULES) {
    for (const prereq of mod.prerequisites ?? []) {
      assert.equal(byId.has(prereq), true, `module ${mod.id} references unknown prereq ${prereq}`);
    }
  }

  const m33 = byId.get('m3-3');
  assert.ok(m33, 'missing module m3-3');
  assert.equal(m33.prerequisites?.includes('m4-1'), true, 'm3-3 must list m4-1 in prerequisites');
  assert.equal(m33.prerequisites?.includes('m4-2'), true, 'm3-3 must list m4-2 in prerequisites');

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string) => {
    if (visited.has(id)) return;
    assert.equal(visiting.has(id), false, `cycle detected involving ${id}`);
    visiting.add(id);
    const mod = byId.get(id)!;
    for (const prereq of mod.prerequisites ?? []) {
      visit(prereq);
    }
    visiting.delete(id);
    visited.add(id);
  };

  for (const mod of MODULES) visit(mod.id);
  assert.equal(visited.size, 19);
});

test('19/19 modules have complete masteryCriteria and transferExercise', () => {
  for (const mod of MODULES) {
    assert.ok(mod.masteryCriteria?.explain?.trim(), `${mod.id} missing masteryCriteria.explain`);
    assert.ok(mod.masteryCriteria?.implement?.trim(), `${mod.id} missing masteryCriteria.implement`);
    assert.ok(mod.masteryCriteria?.verify?.trim(), `${mod.id} missing masteryCriteria.verify`);

    assert.ok(mod.transferExercise?.title?.trim(), `${mod.id} missing transferExercise.title`);
    assert.ok(mod.transferExercise?.prompt?.trim(), `${mod.id} missing transferExercise.prompt`);
    assert.ok(
      Array.isArray(mod.transferExercise?.hints) && mod.transferExercise.hints.length > 0,
      `${mod.id} missing transferExercise.hints`
    );
    assert.ok(
      Array.isArray(mod.transferExercise?.verificationChecklist) &&
        mod.transferExercise.verificationChecklist.length > 0,
      `${mod.id} missing transferExercise.verificationChecklist`
    );
    assert.ok(
      mod.transferExercise?.referenceOutline?.trim(),
      `${mod.id} missing transferExercise.referenceOutline`
    );
  }
});

test('100% of concepts across all 19 modules have non-empty zhTerm and zhNote', () => {
  let conceptCount = 0;
  for (const mod of MODULES) {
    for (const c of mod.keyConcepts) {
      conceptCount += 1;
      assert.ok(c.zhTerm?.trim(), `concept ${c.id} in ${mod.id} missing zhTerm`);
      assert.ok(c.zhNote?.trim(), `concept ${c.id} in ${mod.id} missing zhNote`);
    }
  }
  assert.ok(conceptCount >= 60, `expected >=60 concepts, got ${conceptCount}`);
});

test('20/20 excerpt.figureId entries have provenance set and exist in FIGURE_PROVENANCE', () => {
  let figureCount = 0;
  const seenFigureIds = new Set<string>();
  for (const mod of MODULES) {
    for (const res of mod.resources) {
      if (res.excerpt?.figureId) {
        figureCount += 1;
        const fid = res.excerpt.figureId;
        seenFigureIds.add(fid);
        assert.ok(res.excerpt.provenance, `resource ${res.id} (${fid}) missing excerpt.provenance`);
        assert.ok(
          Object.prototype.hasOwnProperty.call(FIGURE_PROVENANCE, fid),
          `figureId ${fid} missing from FIGURE_PROVENANCE`
        );
      }
    }
  }
  assert.equal(figureCount, 20, `expected 20 excerpt.figureId entries, got ${figureCount}`);
  assert.equal(seenFigureIds.size, 20, `expected 20 unique excerpt.figureId entries`);
  assert.equal(Object.keys(FIGURE_PROVENANCE).length, 20);
});
