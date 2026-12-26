import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solved, YELLOW_UP, applyAlg, equals, scramble, colorAt } from '../../js/cube/cube.js';
import { MAGIC } from '../../js/cube/sequences.js';
import { STAGES, stageById, chooseCase, isRight } from '../../js/cube/stages.js';
import { seeded, runCase, flipForTwist, holdCube } from './helpers.js';

test('stages come in teaching order', () => {
  assert.deepEqual(STAGES.map(s => s.id),
    ['flower', 'cross', 'corners', 'middle', 'yellowCross', 'yellowEdges', 'yellowCorners', 'twist']);
});
test('picking pictures solves 300 random cubes', () => {
  const rng = seeded(1);
  const used = new Set();
  for (let n = 0; n < 300; n++) {
    let c = applyAlg(YELLOW_UP, scramble(25, rng));
    for (const stage of STAGES) {
      if (stage.id === 'twist') c = flipForTwist(c);
      let steps = 0;
      for (;;) {
        const pick = chooseCase(stage, c);
        c = applyAlg(c, pick.prep);
        if (pick.done) break;
        assert.ok(++steps <= 10, stage.id);
        used.add(`${stage.id}/${pick.case.id}`);
        c = runCase(c, pick.case);
      }
    }
    assert.ok(equals(c, solved()));
  }
  assert.equal(used.size, STAGES.flatMap(s => s.cases).length, 'every picture is needed');
});
test('each picture shows its own case and no other in that stage', () => {
  for (const s of STAGES) for (const k of s.cases) {
    const c = applyAlg(holdCube(s.hold), k.picture.setup);
    assert.deepEqual(s.cases.filter(o => o.match(c)).map(o => o.id), [k.id], `${s.id}/${k.id}`);
    assert.ok(!s.goal(c), `${s.id}/${k.id}`);
  }
});
test('goal pictures show the goal', () => {
  for (const s of STAGES) assert.ok(s.goal(applyAlg(holdCube(s.hold), s.goalPicture.setup)), s.id);
});
test('focus names real stickers', () => {
  for (const s of STAGES) for (const p of [s.goalPicture, ...s.cases.map(k => k.picture)]) {
    assert.ok(p.focus.length > 0);
    for (const f of p.focus) assert.ok(colorAt(solved(), ...f.split('.')), f);
  }
});
test('white corner repeats are 1, 3 and 5', () => {
  const repeats = ['whiteR', 'whiteU', 'whiteF'].map(id => {
    let c = applyAlg(YELLOW_UP, stageById('corners').cases.find(k => k.id === id).picture.setup);
    let n = 0;
    while (!isRight(c, 'DFR')) { c = applyAlg(c, MAGIC); n++; }
    return n;
  });
  assert.deepEqual(repeats, [1, 3, 5]);
});
test('each picture could really happen: earlier stages are already done', () => {
  STAGES.forEach((s, i) => {
    if (s.hold === 'whiteUp') return;
    for (const k of s.cases) {
      const c = applyAlg(YELLOW_UP, k.picture.setup);
      for (const earlier of STAGES.slice(1, i)) assert.ok(earlier.goal(c), `${s.id}/${k.id} breaks ${earlier.id}`);
    }
  });
});
test('everything a case picture points at can be seen from its angle', () => {
  for (const s of STAGES) for (const k of s.cases) {
    const aim = k.picture.aim ?? '';
    const visible = ['F', aim.includes('L') ? 'L' : 'R', aim.includes('D') ? 'D' : 'U'];
    for (const name of [...k.picture.focus, ...(k.picture.marks ?? [])]) {
      assert.ok(visible.includes(name.split('.')[1]), `${s.id}/${k.id}: ${name}`);
    }
  }
});
test('on random cubes the picked picture, and the goal picture, look like the cube in his hands', () => {
  // White and yellow are what he goes by; other colors differ from side to side.
  const tone = c => (c === 'white' || c === 'yellow' ? c : 'other');
  const looksLike = (picture, hold, cube, where) => {
    const shown = applyAlg(holdCube(hold), picture.setup);
    for (const f of picture.focus) {
      const [piece, face] = f.split('.');
      assert.equal(tone(colorAt(cube, piece, face)), tone(colorAt(shown, piece, face)), `${where} ${f}`);
    }
  };
  const rng = seeded(3);
  for (let n = 0; n < 150; n++) {
    let c = applyAlg(YELLOW_UP, scramble(25, rng));
    for (const stage of STAGES) {
      if (stage.id === 'twist') c = flipForTwist(c);
      for (;;) {
        const pick = chooseCase(stage, c);
        c = applyAlg(c, pick.prep);
        looksLike((pick.case ?? { picture: stage.goalPicture }).picture, stage.hold, c, `${stage.id}/${pick.case?.id ?? 'goal'}`);
        if (pick.done) break;
        c = runCase(c, pick.case);
      }
    }
  }
});
test('corners that may be twisted are shown by ticks and crosses, not by color', () => {
  const s = stageById('yellowCorners');
  for (const p of [s.goalPicture, ...s.cases.map(k => k.picture)]) {
    assert.ok(p.focus.every(f => f.split('.')[0].length < 3));
    assert.equal([...(p.marks ?? []), ...(p.crosses ?? [])].length, 4);
  }
  assert.equal(s.goalPicture.marks.length, 4);
});
test('white corner pictures show which sides the corner belongs to', () => {
  for (const k of stageById('corners').cases.filter(x => x.id.startsWith('white'))) {
    for (const f of ['UFR.U', 'UFR.F', 'UFR.R', 'F.F', 'R.R']) assert.ok(k.picture.focus.includes(f), k.id);
  }
});
