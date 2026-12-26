// The nine lessons. Each part is Watch, then Try on the screen, then his real cube.
import { inverse, splitAlg } from '../cube/cube.js';
import { FLOWER, isPetal, isRight, stageById } from '../cube/stages.js';
import { MAGIC, TWIST } from '../cube/sequences.js';
import { moveSentenceIds } from './moves.js';

/** Steps for a list of moves. Repeats of the magic move are counted aloud. */
export function movesToSteps(alg, start) {
  const moves = splitAlg(alg);
  const steps = moves.map(move => ({ move, sayIds: moveSentenceIds(move) }));
  const magic = splitAlg(MAGIC);
  let run = []; // index of the last move of each magic move in a row
  const count = () => {
    if (run.length > 1) run.forEach((at, n) => steps[at].sayIds.push(`count.${n + 1}`));
    run = [];
  };
  for (let i = 0; i < moves.length;) {
    if (magic.every((m, k) => moves[i + k] === m)) { i += magic.length; run.push(i - 1); } else { count(); i++; }
  }
  count();
  if (start !== undefined) steps[0] = { ...steps[0], start };
  return steps;
}
const exercise = (start, alg) => movesToSteps(alg, start);
const picture = (stageId, caseId, times = 1) => {
  const { moves, picture: { setup } } = stageById(stageId).cases.find(k => k.id === caseId);
  return exercise(setup, Array(times).fill(moves).join(' '));
};
const find = (target, ...sayIds) => ({ find: target, sayIds });
const SIDE_IDS = { F: 'front', U: 'top', R: 'right', L: 'left', D: 'bottom', B: 'back' };
const nameSide = f => find(f, `name.${SIDE_IDS[f]}`);
const findSide = f => find(f, 'find.touch', `name.${SIDE_IDS[f]}`);
const bothWays = m => exercise('', `${m} ${inverse(m)}`);

// How to hold the cube before picking a picture: prepIds every time, firstIds only when he arrives.
const PREPARE = {
  flower: { prepIds: ['prep.flower'], firstIds: [] },
  cross: { prepIds: ['prep.cross', 'prep.turnWhole'], firstIds: [] },
  corners: { prepIds: ['prep.corners', 'prep.trapped'], firstIds: ['prep.cornerHome', 'prep.turnWhole'] },
  middle: { prepIds: ['prep.middle', 'prep.trapped'], firstIds: ['prep.turnWhole'] },
  yellowCross: { prepIds: ['prep.yellowCross'], firstIds: [] },
  yellowEdges: { prepIds: ['prep.yellowEdges', 'prep.turnWhole'], firstIds: ['prep.marks'] },
  yellowCorners: { prepIds: ['prep.yellowCorners'], firstIds: ['prep.cornerHome', 'prep.marks', 'prep.turnWhole'] },
  twist: { prepIds: ['prep.twist', 'prep.twistNext'], firstIds: [] },
};
export const onRealCube = (stageId, more = {}) => {
  const stage = stageById(stageId);
  return { stageId, goalId: `goal.${stageId}`, ...PREPARE[stageId], goal: stage.goal, goalPicture: stage.goalPicture, ...more };
};
const CROSS = ['DF', 'DR', 'DB', 'DL'].flatMap(p => [`${p}.${p[0]}`, `${p}.${p[1]}`]);
const petals = c => ['UF', 'UR', 'UB', 'UL'].filter(p => isPetal(c, p)).length;
const homeCorners = c => ['DFR', 'DBR', 'DBL', 'DFL'].filter(p => isRight(c, p)).length;

// Two twisted corners: one needs the double magic move once, the other twice.
const TWO_CORNERS = `${TWIST} D ${TWIST} ${TWIST} D'`;

// A white corner that first has to be brought above its home.
const FIND_CORNER = `${inverse(MAGIC)} U' y'`;

export const LESSONS = [
  { number: 1, titleId: 'lesson.1', parts: [{
    id: '1', hold: 'yellowUp', introId: 'intro.1',
    watch: [...['F', 'U', 'R', 'L', 'D', 'B'].map(nameSide),
      find('center', 'find.center'), find('edge', 'find.edge'), find('corner', 'find.corner')],
    tries: [['F', 'U', 'R', 'L', 'D'].map(findSide), [find('center', 'find.center'), find('edge', 'find.edge'), find('corner', 'find.corner')]],
    myCube: { goalId: 'goal.1', goalPicture: { setup: '', focus: ['U.U'] } },
  }] },
  { number: 2, titleId: 'lesson.2', parts: [{
    id: '2', hold: 'yellowUp', introId: 'intro.2',
    watch: ['R', "L'", 'U', 'D', 'F', 'y'].flatMap(bothWays),
    tries: ['R', "L'", 'U', 'D', 'F', 'y'].map(bothWays),
    myCube: { goalId: 'goal.2', goalPicture: { setup: "R U F' L2 D B R' U2 F L' D2 R" } },
  }] },
  { number: 3, titleId: 'lesson.3', parts: [
    { id: '3a', hold: 'yellowUp', stageId: 'flower', introId: 'intro.3a',
      watch: [...picture('flower', 'midRight'), ...picture('flower', 'bottomDown'), ...exercise(`${FLOWER} R' F'`, 'F R')],
      tries: [picture('flower', 'midRight'), picture('flower', 'midLeft'), picture('flower', 'bottomDown'),
        exercise(`${FLOWER} R' F'`, 'F R'), exercise(`${FLOWER} R' F`, "F' R")],
      myCube: onRealCube('flower', { goalId: 'goal.3a', goal: c => petals(c) >= 2,
        goalPicture: { setup: FLOWER, focus: ['U.U', 'UF.U', 'UR.U'] } }) },
    { id: '3b', hold: 'yellowUp', stageId: 'flower', introId: 'intro.3b',
      watch: exercise(`${FLOWER} R' U'`, 'U R'),
      tries: [exercise(`${FLOWER} R' U'`, 'U R'), exercise(`${FLOWER} F2 U`, "U' F2")],
      myCube: onRealCube('flower') },
  ] },
  { number: 4, titleId: 'lesson.4', parts: [{
    id: '4', hold: 'yellowUp', stageId: 'cross', introId: 'intro.4',
    watch: [...exercise("F2 U'", 'U F2'), ...exercise('R2', 'y F2')],
    tries: [picture('cross', 'match'), exercise("F2 U'", 'U F2'), exercise('R2', 'y F2')],
    myCube: onRealCube('cross'),
  }] },
  { number: 5, titleId: 'lesson.5', parts: [
    { id: '5a', hold: 'yellowUp', stageId: 'corners', introId: 'intro.5a',
      watch: [...picture('corners', 'whiteR'), ...exercise(FIND_CORNER, `y U ${MAGIC}`)],
      tries: [picture('corners', 'whiteR'), exercise(FIND_CORNER, `y U ${MAGIC}`)],
      myCube: onRealCube('corners', { goalId: 'goal.5a',
        goal: c => stageById('cross').goal(c) && homeCorners(c) >= 1,
        goalPicture: { setup: '', focus: ['F.F', 'R.R', 'D.D', ...CROSS, 'DFR.D', 'DFR.F', 'DFR.R'], aim: 'D' } }) },
    { id: '5b', hold: 'yellowUp', stageId: 'corners', introId: 'intro.5b',
      watch: picture('corners', 'whiteU', 3),
      tries: [picture('corners', 'trappedF'), picture('corners', 'whiteU', 3)],
      myCube: onRealCube('corners') },
  ] },
  { number: 6, titleId: 'lesson.6', parts: [
    { id: '6a', hold: 'yellowUp', stageId: 'middle', introId: 'intro.6a',
      watch: picture('middle', 'goRight'), tries: [picture('middle', 'goRight'), picture('middle', 'goRight')],
      myCube: null }, // on a real cube, practicing without a matching edge would break his white layer
    { id: '6b', hold: 'yellowUp', stageId: 'middle', introId: 'intro.6b',
      watch: picture('middle', 'goLeft'), tries: [picture('middle', 'goLeft'), picture('middle', 'trapped'), picture('middle', 'goLeft')],
      myCube: onRealCube('middle') },
  ] },
  { number: 7, titleId: 'lesson.7', parts: [{
    id: '7', hold: 'yellowUp', stageId: 'yellowCross', introId: 'intro.7',
    watch: picture('yellowCross', 'line'),
    tries: [picture('yellowCross', 'corner'), picture('yellowCross', 'line')],
    myCube: onRealCube('yellowCross'),
  }] },
  { number: 8, titleId: 'lesson.8', parts: [
    { id: '8a', hold: 'yellowUp', stageId: 'yellowEdges', introId: 'intro.8a',
      watch: picture('yellowEdges', 'adjacent'),
      tries: [picture('yellowEdges', 'adjacent'), picture('yellowEdges', 'opposite')],
      myCube: onRealCube('yellowEdges') },
    { id: '8b', hold: 'yellowUp', stageId: 'yellowCorners', introId: 'intro.8b',
      watch: picture('yellowCorners', 'one'),
      tries: [picture('yellowCorners', 'one'), picture('yellowCorners', 'one')],
      myCube: onRealCube('yellowCorners') },
  ] },
  { number: 9, titleId: 'lesson.9', parts: [
    { id: '9a', hold: 'whiteUp', stageId: 'twist', introId: 'intro.9', warnId: 'twist.warning',
      watch: exercise(inverse(TWO_CORNERS), TWO_CORNERS),
      tries: [exercise(`${inverse(TWIST)} z2`, `z2 ${TWIST}`), exercise(inverse(TWO_CORNERS), TWO_CORNERS)],
      myCube: null }, // the cube falls apart in the middle, so he first goes through it here
    { id: '9b', hold: 'whiteUp', stageId: 'twist', introId: 'goal.twist', warnId: 'twist.warning',
      watch: exercise(`${inverse(TWIST)} z2`, `z2 ${TWIST}`),
      tries: [exercise(`${inverse(TWIST)} z2`, `z2 ${TWIST}`)],
      myCube: onRealCube('twist') },
  ] },
];
export const PARTS = LESSONS.flatMap(l => l.parts);
export const partById = id => PARTS.find(p => p.id === id);
export const lessonOf = partId => LESSONS.find(l => l.parts.some(p => p.id === partId));
