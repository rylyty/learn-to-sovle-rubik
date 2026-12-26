import { applyAlg, applyMove, colorAt, YELLOW_UP, solved } from '../../js/cube/cube.js';
import { isRight } from '../../js/cube/stages.js';

/** Small repeatable random generator (mulberry32). */
export function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const holdCube = hold => (hold === 'whiteUp' ? solved() : YELLOW_UP);

const REPEAT_DONE = {
  untilHome: { done: c => isRight(c, 'DFR'), max: 5 },
  untilDown: { done: c => colorAt(c, 'DFR', 'D') === 'yellow', max: 2 },
};
export function runCase(cube, kase) {
  let c = applyAlg(cube, kase.moves);
  if (kase.repeat) {
    const { done, max } = REPEAT_DONE[kase.repeat];
    for (let n = 1; !done(c); n++) {
      if (n >= max) throw new Error(`${kase.id} never finished`);
      c = applyAlg(c, kase.moves);
    }
  }
  return c;
}
export function flipForTwist(cube) {
  let c = cube;
  while (colorAt(c, 'F', 'F') !== 'green') c = applyMove(c, 'y');
  return applyMove(c, 'z2');
}
