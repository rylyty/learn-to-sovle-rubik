import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STUCK_OPTIONS, optionsFor, resolveStuck } from '../../js/lesson/stuck.js';
import { finishPart, lessonStars } from '../../js/lesson/progress.js';
import { PARTS } from '../../js/content/lessons.js';
import { stageById } from '../../js/cube/stages.js';
import { applyAlg, YELLOW_UP } from '../../js/cube/cube.js';

const progress = (partId, done = []) => ({ version: 1, done, current: { partId, stage: 'myCube' }, stuck: {} });
const upTo = id => PARTS.map(p => p.id).slice(0, PARTS.findIndex(p => p.id === id));

test('each picture leads to the lesson that comes next', () => {
  assert.deepEqual(STUCK_OPTIONS.map(o => [o.id, o.partId]),
    [['twoLayers', '7'], ['whiteLayer', '6b'], ['whiteCross', '5b'], ['flower', '4'], ['none', '3b']]);
  for (const o of STUCK_OPTIONS) {
    const r = resolveStuck(progress('9b', upTo('9b')), o.id);
    assert.equal(r.partId, o.partId);
    assert.deepEqual(r.progress.current, { partId: o.partId, stage: 'myCube' });
  }
});
test('the pictures show what they say', () => {
  const goals = { twoLayers: 'middle', whiteLayer: 'corners', whiteCross: 'cross', flower: 'flower' };
  for (const o of STUCK_OPTIONS.filter(x => x.picture)) {
    assert.ok(stageById(goals[o.id]).goal(applyAlg(YELLOW_UP, o.picture.setup)), o.id);
  }
});
test('only what he has already learned is offered', () => {
  assert.deepEqual(optionsFor('4').map(o => o.id), ['flower', 'none']);
  assert.deepEqual(optionsFor('6a').map(o => o.id), ['whiteCross', 'flower', 'none']);
  assert.deepEqual(optionsFor('9b').length, 5);
  assert.deepEqual(optionsFor('3a'), []);
  assert.deepEqual(optionsFor('1'), []);
});
test('stars are kept', () => {
  const before = progress('8a', upTo('8a'));
  assert.deepEqual(lessonStars(resolveStuck(before, 'none').progress), lessonStars(before));
});
test('the third time in a yellow lesson shows the grown-up card, then starts counting again', () => {
  let p = progress('7', upTo('7'));
  const seen = [];
  for (let i = 0; i < 4; i++) {
    const r = resolveStuck({ ...p, current: { partId: '7', stage: 'myCube' } }, 'twoLayers');
    seen.push(r.showGrownupCard); p = r.progress;
  }
  assert.deepEqual(seen, [false, false, true, false]);
});
test('early lessons never show the card', () => {
  let p = progress('5b', upTo('5b'));
  for (let i = 0; i < 4; i++) {
    const r = resolveStuck({ ...p, current: { partId: '5b', stage: 'myCube' } }, 'whiteCross');
    assert.equal(r.showGrownupCard, false); p = r.progress;
  }
});
test('after going back he repeats each step on his real cube, in order, before the new lesson', () => {
  let p = resolveStuck(progress('8a', upTo('8a')), 'flower').progress;
  const path = [];
  while (p.current.partId !== '8a') { path.push(`${p.current.partId}/${p.current.stage}`); p = finishPart(p, p.current.partId); }
  assert.deepEqual(path, ['4/myCube', '5b/myCube', '6b/myCube', '7/myCube']);
  assert.equal(p.current.stage, 'watch');
});
