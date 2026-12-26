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

export function runCase(cube, kase) {
  let c = applyAlg(cube, kase.moves);
  if (kase.repeat === 'untilHome') {
    for (let n = 1; !isRight(c, 'DFR'); n++) {
      if (n >= 5) throw new Error('corner never got home');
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
