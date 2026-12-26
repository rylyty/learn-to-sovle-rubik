// The eight solving stages. In each one he looks at his cube, picks the
// matching picture, does its moves, and looks again until the goal is reached.
import { applyAlg, colorAt, FACES, inverse, mask, solved, YELLOW_UP } from './cube.js';
import {
  MAGIC, MIDDLE_LEFT, MIDDLE_RIGHT, TWIST, YELLOW_CORNERS, YELLOW_CROSS, YELLOW_EDGES,
} from './sequences.js';

const TOP_EDGES = ['UF', 'UR', 'UB', 'UL'];
const BOTTOM_EDGES = ['DF', 'DR', 'DB', 'DL'];
const MIDDLE_EDGES = ['FR', 'BR', 'BL', 'FL'];
const TOP_CORNERS = ['UFR', 'UBR', 'UBL', 'UFL'];
const BOTTOM_CORNERS = ['DFR', 'DBR', 'DBL', 'DFL'];

const center = (cube, face) => colorAt(cube, face, face);
const colorsOf = (cube, piece) => [...piece].map(f => colorAt(cube, piece, f));
const has = (cube, piece, color) => colorsOf(cube, piece).includes(color);

/** Every sticker of the piece matches the center it touches. */
export const isRight = (cube, piece) => [...piece].every(f => colorAt(cube, piece, f) === center(cube, f));
/** The piece belongs in this place, perhaps still twisted. */
const belongsAt = (cube, piece, place) => [...place].every(f => has(cube, piece, center(cube, f)));
const allRight = (cube, pieces) => pieces.every(p => isRight(cube, p));
const only = (test, places) => cube =>
  TOP_EDGES.every(p => test(cube, p) === places.includes(p));

export const isPetal = (cube, piece) => colorAt(cube, piece, 'U') === 'white';
const yellowUp = (cube, piece) => colorAt(cube, piece, 'U') === 'yellow';
const isHome = (cube, piece) => belongsAt(cube, piece, piece);

const cross = cube => allRight(cube, BOTTOM_EDGES);
const whiteLayer = cube => cross(cube) && allRight(cube, BOTTOM_CORNERS);
const twoLayers = cube => whiteLayer(cube) && allRight(cube, MIDDLE_EDGES);

const names = (pieces, faces) => pieces.flatMap(p => [...(faces ?? p)].filter(f => p.includes(f)).map(f => `${p}.${f}`));
const CENTERS = Object.keys(FACES).map(f => `${f}.${f}`);
const BOTTOM = names([...BOTTOM_EDGES, ...BOTTOM_CORNERS]);
const CORNER_TOPS = names(TOP_CORNERS, 'U');
const TOP_CROSS = ['U.U', ...names(TOP_EDGES, 'U')];
const SEEN_EDGES = ['U.U', 'F.F', 'R.R', 'UF.F', 'UF.U', 'UR.R', 'UR.U', 'UB.U', 'UL.U'];
export const FLOWER = 'F2 R2 B2 L2';

const whiteCorner = (face, repeats) => ({
  id: `white${face}`,
  match: c => belongsAt(c, 'UFR', 'DFR') && colorAt(c, 'UFR', face) === 'white',
  moves: MAGIC,
  repeat: 'untilHome',
  picture: { setup: Array(repeats).fill(inverse(MAGIC)).join(' '), focus: ['UFR.U', 'UFR.F', 'UFR.R', 'F.F', 'R.R'] },
});

/** A white corner sitting in the bottom layer where it does not belong, or twisted. */
const trappedCorner = (face, setup, aim) => ({
  id: `trapped${face}`,
  match: c => colorAt(c, 'DFR', face) === 'white' && !isRight(c, 'DFR'),
  moves: MAGIC,
  picture: { setup, focus: ['F.F', 'R.R', 'DFR.F', 'DFR.R', ...(aim ? ['DFR.D'] : [])], aim },
});
/** A last corner whose yellow is not at the bottom yet. */
const twistedCorner = (face, setup) => ({
  id: `yellow${face}`,
  match: c => colorAt(c, 'DFR', face) === 'yellow',
  moves: TWIST,
  repeat: 'untilDown',
  picture: { setup, focus: ['D.D', 'DFR.F', 'DFR.R', 'DFR.D'], aim: 'D' },
});

// A picture: setup is applied to a finished cube in the stage's hold; stickers outside focus are grey;
// aim turns the picture so the left (L) or bottom (D) can be seen; marks get a tick
// and crosses a cross.
export const STAGES = [
  {
    id: 'flower', hold: 'yellowUp', prepare: ['U', 'y'],
    goal: c => TOP_EDGES.every(p => isPetal(c, p)),
    goalPicture: { setup: FLOWER, focus: TOP_CROSS },
    cases: [
      { id: 'midRight', match: c => colorAt(c, 'FR', 'F') === 'white' && !isPetal(c, 'UR'), moves: 'R',
        picture: { setup: `${FLOWER} R'`, focus: ['U.U', 'FR.F'] } },
      { id: 'midLeft', match: c => colorAt(c, 'FL', 'F') === 'white' && !isPetal(c, 'UL'), moves: "L'",
        picture: { setup: `${FLOWER} L`, focus: ['U.U', 'FL.F'] } },
      { id: 'bottomDown', match: c => colorAt(c, 'DF', 'D') === 'white' && !isPetal(c, 'UF'), moves: 'F2',
        picture: { setup: `${FLOWER} F2`, focus: ['DF.D'], aim: 'D' } },
      { id: 'topSide', match: c => colorAt(c, 'UF', 'F') === 'white', moves: 'F',
        picture: { setup: `${FLOWER} R' F'`, focus: ['U.U', 'UF.F'] } },
      { id: 'bottomSide', match: c => colorAt(c, 'DF', 'F') === 'white' && !isPetal(c, 'UF'), moves: "F'",
        picture: { setup: `${FLOWER} R' F`, focus: ['U.U', 'DF.F'] } },
    ],
  },
  {
    id: 'cross', hold: 'yellowUp', prepare: ['U', 'y'],
    goal: cross,
    goalPicture: { setup: '', focus: [...CENTERS, ...names(BOTTOM_EDGES)], aim: 'D' },
    cases: [
      { id: 'match', match: c => isPetal(c, 'UF') && colorAt(c, 'UF', 'F') === center(c, 'F'), moves: 'F2',
        picture: { setup: 'F2', focus: ['U.U', 'F.F', 'UF.U', 'UF.F'] } },
    ],
  },
  {
    id: 'corners', hold: 'yellowUp', prepare: ['U', 'y'],
    goal: whiteLayer,
    goalPicture: { setup: '', focus: [...CENTERS, ...BOTTOM], aim: 'D' },
    cases: [
      whiteCorner('R', 1), whiteCorner('U', 3), whiteCorner('F', 5),
      trappedCorner('F', TWIST), trappedCorner('R', `${TWIST} ${TWIST}`),
      trappedCorner('D', "R U R' U' U' y U R U' R' U", 'D'),
    ],
  },
  {
    id: 'middle', hold: 'yellowUp', prepare: ['U', 'y'],
    goal: twoLayers,
    goalPicture: { setup: '', focus: [...CENTERS, ...BOTTOM, ...names(MIDDLE_EDGES)] },
    cases: [
      { id: 'goRight', moves: MIDDLE_RIGHT,
        match: c => colorAt(c, 'UF', 'F') === center(c, 'F') && colorAt(c, 'UF', 'U') === center(c, 'R'),
        picture: { setup: inverse(MIDDLE_RIGHT), focus: ['F.F', 'R.R', 'UF.F', 'UF.U'] } },
      { id: 'goLeft', moves: MIDDLE_LEFT,
        match: c => colorAt(c, 'UF', 'F') === center(c, 'F') && colorAt(c, 'UF', 'U') === center(c, 'L'),
        picture: { setup: inverse(MIDDLE_LEFT), focus: ['F.F', 'L.L', 'UF.F', 'UF.U'], aim: 'L' } },
      { id: 'trapped', moves: MIDDLE_RIGHT,
        match: c => !has(c, 'FR', 'yellow') && !isRight(c, 'FR'),
        picture: { setup: `${MIDDLE_RIGHT} ${MIDDLE_RIGHT} y'`, focus: ['F.F', 'R.R', 'FR.F', 'FR.R'] } },
    ],
  },
  {
    id: 'yellowCross', hold: 'yellowUp', prepare: ['U'],
    goal: c => TOP_EDGES.every(p => yellowUp(c, p)),
    goalPicture: { setup: '', focus: TOP_CROSS },
    cases: [
      { id: 'dot', match: only(yellowUp, []), moves: YELLOW_CROSS, picture: { setup: `${YELLOW_CROSS} ${YELLOW_CROSS} U ${YELLOW_CROSS}`, focus: ['U.U'] } },
      { id: 'corner', match: only(yellowUp, ['UB', 'UL']), moves: YELLOW_CROSS,
        picture: { setup: YELLOW_CROSS, focus: ['U.U', 'UB.U', 'UL.U'] } },
      { id: 'line', match: only(yellowUp, ['UR', 'UL']), moves: YELLOW_CROSS,
        picture: { setup: `${YELLOW_CROSS} ${YELLOW_CROSS}`, focus: ['U.U', 'UR.U', 'UL.U'] } },
    ],
  },
  {
    id: 'yellowEdges', hold: 'yellowUp', prepare: ['U', 'y'],
    goal: c => allRight(c, TOP_EDGES),
    goalPicture: { setup: '', focus: [...CENTERS, ...names(TOP_EDGES)] },
    cases: [
      { id: 'adjacent', match: only(isRight, ['UR', 'UB']), moves: YELLOW_EDGES,
        picture: { setup: `${YELLOW_EDGES} U`, focus: SEEN_EDGES, marks: ['UR.U', 'UB.U'], crosses: ['UF.U', 'UL.U'] } },
      { id: 'opposite', match: only(isRight, ['UF', 'UB']), moves: YELLOW_EDGES,
        picture: { setup: `${YELLOW_EDGES} U' ${YELLOW_EDGES} y`, focus: SEEN_EDGES, marks: ['UF.U', 'UB.U'], crosses: ['UR.U', 'UL.U'] } },
    ],
  },
  {
    id: 'yellowCorners', hold: 'yellowUp', prepare: ['y'],
    goal: c => TOP_CORNERS.every(p => isHome(c, p)),
    // Corners may be home and still twisted, so their colors are not shown: ticks and crosses are.
    goalPicture: { setup: '', focus: [...CENTERS, ...names(TOP_EDGES)], marks: CORNER_TOPS },
    cases: [
      { id: 'one', moves: YELLOW_CORNERS,
        match: c => TOP_CORNERS.every(p => isHome(c, p) === (p === 'UFR')),
        picture: { setup: YELLOW_CORNERS, focus: SEEN_EDGES,
          marks: ['UFR.U'], crosses: CORNER_TOPS.filter(n => n !== 'UFR.U') } },
      { id: 'noCorner', moves: YELLOW_CORNERS,
        match: c => TOP_CORNERS.every(p => !isHome(c, p)),
        picture: { setup: `${YELLOW_CORNERS} y ${YELLOW_CORNERS}`, focus: SEEN_EDGES, crosses: CORNER_TOPS } },
    ],
  },
  {
    id: 'twist', hold: 'whiteUp', prepare: ['D'],
    goal: c => [...TOP_EDGES, ...BOTTOM_EDGES, ...MIDDLE_EDGES, ...TOP_CORNERS, ...BOTTOM_CORNERS].every(p => isRight(c, p)),
    goalPicture: { setup: '', focus: [...CENTERS, ...names([...TOP_EDGES, ...BOTTOM_EDGES, ...MIDDLE_EDGES, ...TOP_CORNERS, ...BOTTOM_CORNERS])] },
    cases: [
      twistedCorner('R', inverse(TWIST)), twistedCorner('F', inverse(`${TWIST} ${TWIST}`)),
    ],
  },
];

// What stays colored while a stage is being taught, named on the finished cube.
const KEEP_STEPS = [
  ['flower', names(BOTTOM_EDGES, 'D')], ['cross', names(BOTTOM_EDGES)], ['corners', names(BOTTOM_CORNERS)],
  ['middle', names(MIDDLE_EDGES)], ['yellowCross', names(TOP_EDGES, 'U')], ['yellowEdges', names(TOP_EDGES)],
  ['yellowCorners', names(TOP_CORNERS)],
];
/** The finished cube in a stage's hold, with stickers that do not matter yet in grey. */
export function teachingCube(stageId) {
  if (stageId === 'twist') return solved();
  const kept = KEEP_STEPS.slice(0, KEEP_STEPS.findIndex(([id]) => id === stageId) + 1).flatMap(([, n]) => n);
  return mask(YELLOW_UP, [...(stageId === 'flower' ? ['U.U'] : CENTERS), ...kept]);
}

export const stageById = id => STAGES.find(s => s.id === id);

/** Every way to turn the freely movable parts, starting with "do nothing". */
export function preparations(stage) {
  let list = [''];
  for (const face of stage.prepare) {
    list = list.flatMap(p => ['', face, `${face}'`, `${face}2`].map(m => `${p} ${m}`.trim()));
  }
  return list.sort((a, b) => a.split(' ').filter(Boolean).length - b.split(' ').filter(Boolean).length);
}

/** What a careful child would pick: the goal if it is there, else the first case that can be found. */
export function chooseCase(stage, cube, goal = stage.goal) {
  const views = preparations(stage).map(prep => ({ prep, cube: applyAlg(cube, prep) }));
  const finished = views.find(v => goal(v.cube));
  if (finished) return { prep: finished.prep, done: true };
  for (const kase of stage.cases) {
    const view = views.find(v => kase.match(v.cube));
    if (view) return { prep: view.prep, case: kase };
  }
  throw new Error(`No picture fits stage ${stage.id}`);
}
