// A cube is a frozen array of 54 colors, one per sticker slot.
// Axes: x right, y up, z front.
export const FACES = {
  R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1],
};
const SOLVED_COLORS = { U: 'white', D: 'yellow', F: 'green', B: 'blue', R: 'red', L: 'orange' };
const WHOLE = { x: 'R', y: 'U', z: 'F' };

const slots = [];
for (const [face, normal] of Object.entries(FACES)) {
  const axis = normal.findIndex(v => v !== 0);
  for (let a = -1; a <= 1; a++) {
    for (let b = -1; b <= 1; b++) {
      const pos = [a, b];
      pos.splice(axis, 0, normal[axis]);
      slots.push({ pos, normal, face });
    }
  }
}
const keyOf = (pos, normal) => `${pos}|${normal}`;
const slotIndex = new Map(slots.map((s, i) => [keyOf(s.pos, s.normal), i]));

/** Rotate a vector a quarter turn clockwise, seen from outside the given face. */
export function turnVector([x, y, z], face) {
  switch (face) {
    case 'R': return [x, z, -y];
    case 'L': return [x, -z, y];
    case 'U': return [-z, y, x];
    case 'D': return [z, y, -x];
    case 'F': return [y, -x, z];
    case 'B': return [-y, x, z];
  }
}

export function parseMove(move) {
  const match = /^([RLUDFBxyz])(['2]?)$/.exec(move);
  if (!match) throw new Error(`Unknown move: ${move}`);
  const whole = match[1] in WHOLE;
  return {
    face: whole ? WHOLE[match[1]] : match[1],
    whole,
    quarters: match[2] === '2' ? 2 : match[2] === "'" ? 3 : 1,
  };
}

/** Is this position carried along by the move? */
export function movesPosition({ face, whole }, pos) {
  return whole || FACES[face].reduce((sum, n, i) => sum + n * pos[i], 0) === 1;
}

const permutations = new Map();
function permutation(move) {
  if (!permutations.has(move)) {
    const parsed = parseMove(move);
    const from = slots.map((_, i) => i);
    slots.forEach((slot, i) => {
      if (!movesPosition(parsed, slot.pos)) return;
      let { pos, normal } = slot;
      for (let q = 0; q < parsed.quarters; q++) {
        pos = turnVector(pos, parsed.face);
        normal = turnVector(normal, parsed.face);
      }
      from[slotIndex.get(keyOf(pos, normal))] = i;
    });
    permutations.set(move, from);
  }
  return permutations.get(move);
}

export const splitAlg = alg => alg.split(/\s+/).filter(Boolean);
export const solved = () => Object.freeze(slots.map(s => SOLVED_COLORS[s.face]));
export const applyMove = (cube, move) => Object.freeze(permutation(move).map(i => cube[i]));
export const applyAlg = (cube, alg) => splitAlg(alg).reduce(applyMove, cube);
export const inverseMove = m => (m.endsWith('2') ? m : m.endsWith("'") ? m[0] : `${m}'`);
export const inverse = alg => splitAlg(alg).reverse().map(inverseMove).join(' ');
export const equals = (a, b) => a.every((color, i) => color === b[i]);

/** Position of a piece named by its faces, e.g. 'UFR'. */
export const pieceAt = piece => [0, 1, 2].map(i => [...piece].reduce((sum, f) => sum + FACES[f][i], 0));
export const colorAt = (cube, piece, face) => cube[slotIndex.get(keyOf(pieceAt(piece), FACES[face]))];
/** Paint every sticker grey except the named ones, e.g. ['UF.U']. Grey travels with the pieces. */
export function mask(cube, names) {
  const keep = new Set(names.map(name => {
    const [piece, face] = name.split('.');
    return slotIndex.get(keyOf(pieceAt(piece), FACES[face]));
  }));
  return Object.freeze(cube.map((color, i) => (keep.has(i) ? color : 'grey')));
}
export const stickers = cube => slots.map(({ pos, normal }, i) => ({ pos, normal, color: cube[i] }));

export function scramble(length = 25, rng = Math.random) {
  const moves = [];
  let last = '';
  while (moves.length < length) {
    const face = 'RLUDFB'[Math.floor(rng() * 6)];
    if (face === last) continue;
    last = face;
    moves.push(face + ['', "'", '2'][Math.floor(rng() * 3)]);
  }
  return moves.join(' ');
}

export const YELLOW_UP = applyAlg(solved(), 'z2');
