import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadProgress, saveProgress, finishPart, lessonStars, isLessonOpen, finishLevel } from '../../js/lesson/progress.js';

const fakeStorage = raw => {
  let value = raw;
  return { getItem: () => value, setItem: (_, v) => { value = v; } };
};
test('damaged or missing progress starts at lesson 1', () => {
  for (const raw of [null, '{', 'null', '[]', '{"version":9}', '{"version":1,"current":{"partId":"zz"}}', '{"version":1,"done":5}']) {
    const p = loadProgress(fakeStorage(raw));
    assert.equal(p.current.partId, '1', raw);
    assert.equal(p.current.stage, 'watch');
    assert.deepEqual(p.done, []);
    assert.deepEqual(p.stuck, {});
  }
});
test('progress resumes at the saved part and stage', () => {
  const s = fakeStorage(null);
  saveProgress(s, { version: 1, done: ['1', '2'], current: { partId: '3a', stage: 'myCube' }, stuck: { '3a': 1 } });
  assert.deepEqual(loadProgress(s).current, { partId: '3a', stage: 'myCube' });
  assert.deepEqual(loadProgress(s).done, ['1', '2']);
});
test('a storage that throws never breaks the page', () => {
  const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('full'); } };
  const p = loadProgress(broken);
  assert.equal(p.current.partId, '1');
  assert.doesNotThrow(() => saveProgress(broken, p));
});
test('finishing parts moves on, gives stars per lesson and opens the next one', () => {
  let p = loadProgress(fakeStorage(null));
  assert.equal(isLessonOpen(p, 1), true);
  assert.equal(isLessonOpen(p, 2), false);
  for (const id of ['1', '2', '3a']) p = finishPart(p, id);
  assert.deepEqual(p.current, { partId: '3b', stage: 'watch' });
  assert.deepEqual(lessonStars(p), [1, 2]);
  assert.equal(isLessonOpen(p, 3), true);
  assert.equal(isLessonOpen(p, 4), false);
  p = finishPart(p, '1'); // repeating an old lesson does not lose his place
  assert.deepEqual(p.current, { partId: '3b', stage: 'watch' });
  assert.deepEqual(p.done, ['1', '2', '3a']);
});
test('progress saved before the challenge existed still loads', () => {
  const old = { version: 1, done: ['1'], current: { partId: '2', stage: 'try' }, stuck: {} };
  assert.equal(loadProgress(fakeStorage(JSON.stringify(old))).challenge, 0);
  assert.equal(loadProgress(fakeStorage(JSON.stringify({ ...old, challenge: 2 }))).challenge, 2);
  assert.equal(loadProgress(fakeStorage(JSON.stringify({ ...old, challenge: 'x' }))).challenge, 0);
});
test('finishing a level never lowers the best one', () => {
  const p = { ...loadProgress(fakeStorage(null)), challenge: 2 };
  assert.equal(finishLevel(p, 1).challenge, 2);
  assert.equal(finishLevel(p, 3).challenge, 3);
});
