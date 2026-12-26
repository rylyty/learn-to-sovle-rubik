import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dragToMove } from '../../js/cube/drag.js';
import { solved, applyMove, stickers } from '../../js/cube/cube.js';

test('swipes on the front become the named moves', () => {
  assert.equal(dragToMove([1, 0, 1], [0, 0, 1], [0, 1, 0]), 'R');
  assert.equal(dragToMove([1, 0, 1], [0, 0, 1], [0, -1, 0]), "R'");
  assert.equal(dragToMove([-1, 0, 1], [0, 0, 1], [0, -1, 0]), 'L');
  assert.equal(dragToMove([0, 1, 1], [0, 0, 1], [-1, 0, 0]), 'U');
  assert.equal(dragToMove([0, -1, 1], [0, 0, 1], [1, 0, 0]), 'D');
  assert.equal(dragToMove([0, 1, 1], [0, 1, 0], [1, 0, 0]), 'F');
});
test('middle slices are not moves', () => {
  assert.equal(dragToMove([0, 0, 1], [0, 0, 1], [0, 1, 0]), null);
});
test('the swiped sticker really travels the way it was swiped', () => {
  for (const { pos, normal } of stickers(solved())) {
    for (const axis of [0, 1, 2]) for (const sign of [1, -1]) {
      if (normal[axis] !== 0) continue;
      const dir = [0, 0, 0]; dir[axis] = sign;
      const move = dragToMove(pos, normal, dir);
      if (!move) continue;
      // After a quarter turn the sticker ends up on the face it was pushed toward.
      const marked = stickers(solved()).map(s => (`${s.pos}|${s.normal}` === `${pos}|${normal}` ? 'X' : ''));
      const after = applyMove(marked, move);
      const landed = stickers(after).find(s => s.color === 'X');
      assert.deepEqual(landed.normal.map(v => v + 0), dir.map(v => v + 0), `${pos} ${normal} ${dir} ${move}`);
    }
  }
});
