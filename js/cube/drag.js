// Turning a swipe on a sticker into a move.
import { FACES } from './cube.js';

const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];

/** direction: unit vector of the swipe along the sticker's face. Middle slices give null. */
export function dragToMove(pos, normal, direction) {
  const axis = cross(normal, direction);
  const i = axis.findIndex(v => v !== 0);
  if (pos[i] === 0) return null;
  const face = Object.keys(FACES).find(f => FACES[f][i] === pos[i]);
  return axis[i] === pos[i] ? `${face}'` : face;
}

/** Screen direction (x right, y down) of a cube vector at the given viewing angle in degrees. */
export function project([x, y, z], { tilt, turn }) {
  const a = (turn * Math.PI) / 180, b = (tilt * Math.PI) / 180;
  const cssY = -y;
  const x1 = x * Math.cos(a) + z * Math.sin(a);
  const z1 = -x * Math.sin(a) + z * Math.cos(a);
  return [x1, cssY * Math.cos(b) - z1 * Math.sin(b)];
}

/** Which way along the face did the finger go? */
export function faceDirection(normal, [dx, dy], angle) {
  let best = null, bestScore = -Infinity;
  for (const dir of Object.values(FACES)) {
    if (dir.some((v, i) => v !== 0 && normal[i] !== 0)) continue;
    const [px, py] = project(dir, angle);
    const score = (px * dx + py * dy) / (Math.hypot(px, py) || 1);
    if (score > bestScore) { bestScore = score; best = dir; }
  }
  return best;
}
