import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solved, YELLOW_UP, applyMove, applyAlg, inverse, equals, colorAt, stickers, scramble } from '../../js/cube/cube.js';
import { MAGIC } from '../../js/cube/sequences.js';

test('every move four times returns to start', () => {
  for (const m of 'RLUDFBxyz') assert.ok(equals(applyAlg(solved(), `${m} ${m} ${m} ${m}`), solved()));
});
test('one move changes the cube', () => {
  for (const m of 'RLUDFBxyz') assert.ok(!equals(applyMove(solved(), m), solved()), m);
});
test('directions are standard', () => {
  assert.equal(colorAt(applyMove(solved(), 'R'), 'UR', 'U'), 'green');
  assert.equal(colorAt(applyMove(solved(), 'U'), 'UL', 'L'), 'green');
  assert.equal(colorAt(applyMove(solved(), 'F'), 'FR', 'R'), 'white');
  assert.equal(colorAt(applyMove(solved(), 'D'), 'DR', 'R'), 'green');
  assert.equal(colorAt(applyMove(solved(), 'L'), 'DL', 'D'), 'green');
});
test('prime and double follow from the plain move', () => {
  for (const m of 'RLUDFB') {
    assert.ok(equals(applyMove(solved(), `${m}'`), applyAlg(solved(), `${m} ${m} ${m}`)));
    assert.ok(equals(applyMove(solved(), `${m}2`), applyAlg(solved(), `${m} ${m}`)));
  }
});
test('yellow up, green front, orange right', () => {
  assert.deepEqual(['U', 'F', 'R'].map(f => colorAt(YELLOW_UP, f, f)), ['yellow', 'green', 'orange']);
});
test('magic move six times returns to start, not sooner', () => {
  let c = solved();
  for (let i = 1; i <= 6; i++) { c = applyAlg(c, MAGIC); assert.equal(equals(c, solved()), i === 6); }
});
test('inverse undoes a scramble', () => {
  const s = scramble();
  assert.equal(s.split(' ').length, 25);
  assert.ok(equals(applyAlg(applyAlg(solved(), s), inverse(s)), solved()));
});
test('stickers lists 54 stickers, nine of each color', () => {
  const list = stickers(applyAlg(solved(), scramble()));
  assert.equal(list.length, 54);
  const n = {};
  for (const s of list) n[s.color] = (n[s.color] ?? 0) + 1;
  assert.deepEqual(Object.values(n), [9, 9, 9, 9, 9, 9]);
});
test('unknown moves are refused', () => assert.throws(() => applyMove(solved(), 'Q')));
