import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer } from '../../js/lesson/player.js';
import { PARTS, partById, onRealCube } from '../../js/content/lessons.js';
import { equals, applyAlg, YELLOW_UP } from '../../js/cube/cube.js';
import { moveSentenceIds } from '../../js/content/moves.js';

const steps = moves => moves.map((move, i) => ({ move, sayIds: moveSentenceIds(move), ...(i === 0 && { start: '' }) }));
function playerAtTry(moves, more = {}) {
  const events = [];
  const part = { id: 't', hold: 'yellowUp', introId: 'intro.1', watch: [], tries: [steps(moves)],
    myCube: onRealCube('cross'), ...more };
  const p = createPlayer(part, { stage: 'try', onEvent: e => events.push(e) });
  return Object.assign(p, { events });
}
const said = p => p.events.filter(e => e.type === 'say').flatMap(e => e.ids);

test('wrong direction is undone and explained', () => {
  const p = playerAtTry(['R']);
  const before = p.state().cube;
  assert.equal(p.state().arrow, 'R');
  assert.equal(p.swipe("R'"), 'wrongDirection');
  assert.ok(said(p).includes('oops.direction'));
  assert.equal(p.state().ghost, false);
  assert.equal(p.swipe('U'), 'wrongSide');
  assert.ok(said(p).includes('oops.side'));
  assert.deepEqual(p.events.filter(e => e.type === 'undo').map(e => e.move), ["R'", 'U']);
  assert.ok(equals(p.state().cube, before));
  assert.equal(p.state().ghost, true);
  assert.equal(p.swipe('R'), 'right');
  assert.equal(p.state().ghost, false);
  assert.equal(p.state().stage, 'myCube');
});
test('a half turn accepts two quarter turns either way', () => {
  for (const m of ['F', "F'"]) {
    const p = playerAtTry(['F2']);
    assert.equal(p.swipe(m), 'right');
    assert.equal(p.state().arrow, m);
    assert.equal(p.state().stage, 'try');
    assert.equal(p.swipe(m), 'right');
    assert.equal(p.state().stage, 'myCube');
  }
});
test('going back after half of a half turn is a wrong direction', () => {
  const p = playerAtTry(['F2']);
  p.swipe('F');
  assert.equal(p.swipe("F'"), 'wrongDirection');
});
test('whole-cube turns are asked for and accepted', () => {
  const p = playerAtTry(['y']);
  assert.equal(p.swipe('U'), 'wrongSide');
  assert.equal(p.swipe('y'), 'right');
});
test('watch runs step by step and then waits for the child', () => {
  const p = createPlayer(partById('4'), { onEvent() {} });
  let n = 0;
  while (!p.state().waiting) { p.next(); assert.ok(++n < 50); }
  assert.equal(p.state().stage, 'watch');
  p.next();
  assert.equal(p.state().stage, 'try');
});
test('following every instruction finishes every part', () => {
  for (const part of PARTS) {
    const events = [];
    const p = createPlayer(part, { onEvent: e => events.push(e.type) });
    let n = 0;
    while (p.state().stage === 'watch') { p.next(); assert.ok(++n < 200); }
    while (p.state().stage === 'try') {
      const { step } = p.state();
      if (step.find) assert.equal(p.tap({ face: step.find, kind: step.find }), 'right');
      else { const m = p.state().arrow; assert.equal(p.swipe(m.endsWith('2') && m !== 'z2' ? m[0] : m), 'right'); }
      assert.ok(++n < 400);
    }
    if (part.myCube) { assert.equal(p.state().stage, 'myCube'); p.choose('goal'); }
    assert.equal(p.state().stage, 'done', part.id);
    assert.equal(events.filter(e => e === 'finished').length, 1);
  }
});
test('picking a picture walks through its moves and asks again', () => {
  const p = playerAtTry(['R']); p.swipe('R');
  assert.equal(p.state().phase, 'ask');
  assert.deepEqual(p.state().choices.map(c => c.id), ['goal', 'match', 'none']);
  p.choose('match');
  assert.equal(p.state().phase, 'copy');
  assert.equal(p.state().arrow, 'F2');
  p.next();
  assert.equal(p.state().phase, 'ask');
});
test('white corners repeat until home', () => {
  const p = createPlayer(partById('5b'), { stage: 'myCube', onEvent() {} });
  p.choose('whiteU');
  for (let i = 0; i < 4; i++) p.next();
  assert.equal(p.state().phase, 'repeat');
  p.choose('no');
  assert.equal(p.state().phase, 'copy');
  for (let i = 0; i < 4; i++) p.next();
  p.choose('yes');
  assert.equal(p.state().phase, 'ask');
});
test('a corner that never gets home ends in stuck, not an endless loop', () => {
  const events = [];
  const p = createPlayer(partById('5b'), { stage: 'myCube', onEvent: e => events.push(e.type) });
  p.choose('whiteF');
  for (let r = 0; r < 5; r++) { for (let i = 0; i < 4; i++) p.next(); p.choose('no'); }
  assert.ok(events.includes('stuck'));
});
test("'none' asks for stuck and 'goal' finishes", () => {
  const p = playerAtTry(['R']); p.swipe('R');
  p.choose('none');
  assert.ok(p.events.some(e => e.type === 'stuck'));
  assert.equal(p.state().stage, 'myCube');
  p.choose('goal');
  assert.equal(p.state().stage, 'done');
});
test('replay starts the current exercise again', () => {
  const p = playerAtTry(['R', 'U']);
  p.swipe('R'); p.replay();
  assert.equal(p.state().arrow, 'R');
  assert.ok(equals(p.state().cube, YELLOW_UP));
});
test('skipping practice goes to the real cube', () => {
  const p = playerAtTry(['R', 'U']); p.skipTry();
  assert.equal(p.state().stage, 'myCube');
});
test('wrong tap in a find step is explained', () => {
  const p = createPlayer(partById('1'), { stage: 'try', onEvent() {} });
  assert.equal(p.tap({ face: 'zz', kind: 'zz' }), 'wrongSide');
  assert.equal(p.swipe('R'), 'ignored');
});
test('start() speaks the introduction once', () => {
  const events = [];
  const p = createPlayer(partById('9a'), { onEvent: e => events.push(e) });
  assert.equal(events.length, 0);
  p.start();
  assert.deepEqual(events[0].ids, ['intro.9', 'twist.warning']);
});
test('every picture of every lesson can be chosen and leads to its moves', () => {
  for (const part of PARTS.filter(p => p.myCube?.stageId)) {
    const fresh = () => createPlayer(part, { stage: 'myCube' });
    const ids = fresh().state().choices.map(c => c.id);
    assert.equal(new Set(ids).size, ids.length, `${part.id}: ${ids}`);
    for (const id of ids.slice(1, -1)) {
      const p = fresh();
      p.choose(id);
      assert.equal(p.state().phase, 'copy', `${part.id}/${id}`);
    }
  }
});
test('replay while copying repeats only the step he is on', () => {
  const events = [];
  const p = createPlayer(partById('8b'), { stage: 'myCube', onEvent: e => events.push(e) });
  p.choose('one'); p.next(); p.next(); p.next();
  const { index, arrow } = p.state();
  events.length = 0;
  p.replay();
  assert.equal(p.state().index, index);
  assert.equal(p.state().arrow, arrow);
  assert.deepEqual(events, [{ type: 'say', ids: moveSentenceIds(arrow) }]);
});
test('last corners ask whether yellow is down, at most twice', () => {
  const events = [];
  const p = createPlayer(partById('9b'), { stage: 'myCube', onEvent: e => events.push(e) });
  p.choose('yellowF');
  for (let i = 0; i < 8; i++) p.next();
  assert.equal(p.state().phase, 'repeat');
  assert.ok(events.at(-1).ids.includes('repeat.twist'));
  p.choose('no');
  for (let i = 0; i < 8; i++) p.next();
  p.choose('yes');
  assert.equal(p.state().phase, 'ask');
  p.choose('yellowF');
  for (let r = 0; r < 2; r++) { for (let i = 0; i < 8; i++) p.next(); p.choose('no'); }
  assert.equal(events.at(-1).type, 'stuck');
});
test('he can go back to watch or practice again', () => {
  const p = createPlayer(partById('4'), { stage: 'myCube' });
  p.goTo('watch');
  assert.equal(p.state().stage, 'watch');
  p.goTo('try');
  assert.equal(p.state().stage, 'try');
  p.goTo('myCube');
  assert.equal(p.state().phase, 'ask');
});
