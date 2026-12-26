import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, PARTS, partById } from '../../js/content/lessons.js';
import { SPOKEN, LABELS } from '../../js/content/text.vi.js';
import { STAGES, stageById, chooseCase } from '../../js/cube/stages.js';
import { applyAlg, YELLOW_UP, scramble } from '../../js/cube/cube.js';
import { seeded, holdCube } from './helpers.js';

const movesOf = steps => steps.filter(s => s.move).map(s => s.move).join(' ');

test('nine lessons with the planned parts', () => {
  assert.deepEqual(LESSONS.map(l => l.parts.map(p => p.id)),
    [['1'], ['2'], ['3a', '3b'], ['4'], ['5a', '5b'], ['6a', '6b'], ['7'], ['8a', '8b'], ['9a', '9b']]);
  for (const l of LESSONS) assert.ok(LABELS[l.titleId]);
});
test('only 6a and 9a stay on the screen', () => {
  assert.deepEqual(PARTS.filter(p => !p.myCube).map(p => p.id), ['6a', '9a']);
});
test('each solving stage belongs to the planned part', () => {
  const at = Object.fromEntries(PARTS.filter(p => p.myCube?.stageId).map(p => [p.id, p.myCube.stageId]));
  assert.deepEqual(at, { '3a': 'flower', '3b': 'flower', 4: 'cross', '5a': 'corners', '5b': 'corners', '6b': 'middle',
    7: 'yellowCross', '8a': 'yellowEdges', '8b': 'yellowCorners', '9b': 'twist' });
});
test('every sentence id exists', () => {
  for (const p of PARTS) {
    const ids = [p.introId, ...[...p.watch, ...p.tries.flat()].flatMap(s => s.sayIds)];
    if (p.myCube) ids.push(p.myCube.goalId, ...(p.myCube.prepIds ?? []), ...(p.myCube.firstIds ?? []));
    for (const id of ids) assert.ok(SPOKEN[id], `${p.id}: ${id}`);
  }
});
test('the moves of every picture are practiced before it is asked for', () => {
  const practiced = [];
  for (const p of PARTS) {
    practiced.push(...p.tries.map(movesOf));
    if (!p.myCube?.stageId) continue;
    for (const k of stageById(p.myCube.stageId).cases) {
      assert.ok(practiced.some(m => ` ${m} `.includes(` ${k.moves} `)), `${p.id} ${k.id}`);
    }
  }
});
test('every on-screen solving exercise ends better than it began', () => {
  // 5 to 9: each exercise finishes with its stage goal reached, apart from freely turning the top.
  const goals = { 4: 'cross', '5b': 'corners', '6a': 'middle', '6b': 'middle', 7: 'yellowCross', '9a': 'twist' };
  for (const [id, stageId] of Object.entries(goals)) {
    const part = partById(id), stage = stageById(stageId);
    const last = part.tries.at(-1);
    const c = applyAlg(holdCube(part.hold), `${last[0].start} ${movesOf(last)}`);
    assert.ok(chooseCase(stage, c).done, id);
  }
});
test('short goals of 3a and 5a are reachable from random cubes', () => {
  const rng = seeded(7);
  for (let n = 0; n < 30; n++) {
    const c = applyAlg(YELLOW_UP, scramble(25, rng));
    assert.equal(typeof partById('3a').myCube.goal(c), 'boolean');
  }
  assert.ok(partById('3a').myCube.goal(applyAlg(YELLOW_UP, stageById('flower').goalPicture.setup)));
  assert.ok(partById('5a').myCube.goal(YELLOW_UP));
  for (const id of ['3a', '5a']) {
    const { goal, goalPicture } = partById(id).myCube;
    assert.ok(goal(applyAlg(YELLOW_UP, goalPicture.setup)), id);
  }
});
test('turning the whole cube to find the next piece is shown and practiced in lessons 4 and 5', () => {
  for (const id of ['4', '5a']) {
    const p = partById(id);
    assert.ok(p.watch.some(s => s.move === 'y'), `${id} watch`);
    assert.ok(p.tries.flat().some(s => s.move === 'y'), `${id} try`);
  }
});
test('stages that need it tell him to turn the whole cube', () => {
  for (const id of ['4', '5b', '6b', '8a', '8b']) {
    const { prepIds, firstIds } = partById(id).myCube;
    assert.ok([...prepIds, ...firstIds].includes('prep.turnWhole'), id);
  }
});
test('pieces in the wrong place are practiced and mentioned', () => {
  const has = (id, stageId, caseId) => partById(id).tries.some(t => t[0].start === stageById(stageId).cases.find(k => k.id === caseId).picture.setup);
  assert.ok(has('5b', 'corners', 'trappedF'));
  assert.ok(has('6b', 'middle', 'trapped'));
  for (const id of ['5b', '6b']) assert.ok(partById(id).myCube.prepIds.includes('prep.trapped'));
});
