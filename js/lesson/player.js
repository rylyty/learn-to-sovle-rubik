// Runs one lesson part: Watch, Try, My cube. No page or voice code: it reports what to say and turn.
import { applyAlg, applyMove, inverseMove, solved, YELLOW_UP } from '../cube/cube.js';
import { stageById, teachingCube } from '../cube/stages.js';
import { movesToSteps } from '../content/lessons.js';

const MISSES_BEFORE_HELP = 2;
// Some pictures are done again until something is true; he is asked after each round.
const REPEATS = { untilHome: { askId: 'repeat.ask', max: 5, counted: true }, untilDown: { askId: 'repeat.twist', max: 2 } };
const isWhole = move => 'xyz'.includes(move[0]);

export function createPlayer(part, { stage = 'watch', onEvent = () => {} } = {}) {
  let quiet = true; // nothing is reported until the caller holds the player and starts it
  const home = part.stageId ? teachingCube(part.stageId) : part.hold === 'whiteUp' ? solved() : YELLOW_UP;
  const stageInfo = part.myCube?.stageId ? stageById(part.myCube.stageId) : null;
  let now; // where he is: { stage, steps, index, cube, half, misses, tryIndex, phase, kase, repeats, waiting }

  const emit = event => { if (!quiet) onEvent(event); };
  const say = (...ids) => emit({ type: 'say', ids: ids.filter(Boolean) });
  const step = () => now.steps?.[now.index] ?? null;
  const sayStep = () => { if (step()) say(...step().sayIds); };

  /** Load a list of steps and put the cube in their starting position. */
  function begin(steps, more = {}) {
    now = { ...now, steps, index: 0, half: null, misses: 0, waiting: steps.length === 0, ...more };
    enterStep();
  }
  function enterStep() {
    const start = step()?.start;
    if (start !== undefined) now.cube = applyAlg(home, start);
  }
  function turn(move) {
    now.cube = applyMove(now.cube, move);
    emit({ type: 'turn', move });
  }
  function advance() {
    now.index++; now.half = null; now.misses = 0;
    enterStep();
  }

  function startWatch() {
    now = { stage: 'watch', cube: home };
    begin(part.watch);
    say(part.introId, part.warnId);
    sayStep();
  }
  function startTry(index = 0) {
    if (index >= part.tries.length) { startMyCube(); return; }
    now = { stage: 'try', tryIndex: index, cube: home };
    begin(part.tries[index]);
    say(index === 0 ? 'try.now' : 'right', ...step().sayIds);
  }
  function startMyCube() {
    if (!part.myCube) { finish(); return; }
    ask(['myCube.now', part.myCube.goalId]);
  }
  function ask(before = null) {
    const { goalPicture, prepIds = [], firstIds = [] } = part.myCube;
    now = { stage: 'myCube', phase: stageInfo ? 'ask' : 'confirm', cube: applyAlg(home, goalPicture.setup) };
    const [main, ...others] = prepIds;
    say(...(before ?? []), main, ...(before ? firstIds : []), ...others, stageInfo && 'myCube.ask');
  }
  function copy(kase, repeats) {
    now = { stage: 'myCube', phase: 'copy', kase, repeats, cube: repeats > 1 ? now.cube : home };
    begin(movesToSteps(kase.moves, repeats > 1 ? undefined : kase.picture.setup));
    say(repeats === 1 ? 'myCube.copy' : REPEATS[kase.repeat].counted && `count.${repeats}`, ...step().sayIds);
  }
  function finish() {
    now = { stage: 'done', cube: now.cube };
    emit({ type: 'finished' });
  }
  function miss(kind, move) {
    now.misses++;
    if (move) emit({ type: 'undo', move });
    say(kind === 'wrongDirection' ? 'oops.direction' : 'oops.side', ...(step().find ? step().sayIds : []));
    return kind;
  }
  function nextTryStep() {
    advance();
    if (step()) sayStep();
    else startTry(now.tryIndex + 1);
  }

  const player = {
    state() {
      const s = step();
      return {
        stage: now.stage, phase: now.phase ?? null, step: s, cube: now.cube,
        index: now.index ?? 0, count: now.steps?.length ?? 0,
        tryIndex: now.tryIndex ?? 0,
        arrow: s?.move ? now.half ?? s.move : null,
        ghost: (now.misses ?? 0) >= MISSES_BEFORE_HELP,
        waiting: Boolean(now.waiting),
        choices: now.phase === 'ask'
          ? [{ id: 'goal', picture: part.myCube.goalPicture }, ...stageInfo.cases.map(({ id, picture }) => ({ id, picture })), { id: 'none' }]
          : now.phase === 'confirm' ? [{ id: 'goal', picture: part.myCube.goalPicture }]
          : now.phase === 'repeat' ? [{ id: 'yes' }, { id: 'no' }] : [],
      };
    },
    /** Watch: do the shown step and go to the next. My cube: he has copied the shown step. */
    next() {
      if (now.stage === 'watch') {
        if (now.waiting) { startTry(); return; }
        if (step().move) turn(step().move);
        advance();
        if (step()) sayStep();
        else now.waiting = true;
      } else if (now.phase === 'copy') {
        turn(step().move);
        advance();
        if (step()) { sayStep(); return; }
        if (now.kase.repeat) { now.phase = 'repeat'; now.steps = null; say(REPEATS[now.kase.repeat].askId); }
        else ask();
      }
    },
    swipe(move) {
      if (now.stage !== 'try' || !step()?.move) return 'ignored';
      const want = now.half ?? step().move;
      const halfTurn = !now.half && want.endsWith('2') && !isWhole(want);
      if (halfTurn ? move[0] === want[0] : move === want) {
        turn(move);
        if (halfTurn) { now.half = move; now.misses = 0; } else nextTryStep();
        return 'right';
      }
      return miss(move === inverseMove(want) ? 'wrongDirection' : 'wrongSide', move);
    },
    tap({ face, kind }) {
      if (now.stage !== 'try' || !step()?.find) return 'ignored';
      if (step().find !== face && step().find !== kind) return miss('wrongSide');
      nextTryStep();
      return 'right';
    },
    replay() {
      if (now.stage === 'watch') startWatch();
      else if (now.stage === 'try') { begin(part.tries[now.tryIndex]); sayStep(); }
      else if (now.phase === 'copy') sayStep(); // his real cube is already partway, so never start over
      else if (now.phase === 'repeat') say(REPEATS[now.kase.repeat].askId);
      else if (now.stage === 'myCube') ask([part.myCube.goalId]);
    },
    skipTry() { if (now.stage === 'try') startMyCube(); },
    choose(id) {
      if (now.phase === 'repeat') {
        if (id === 'yes') ask();
        else if (now.repeats >= REPEATS[now.kase.repeat].max) emit({ type: 'stuck' });
        else copy(now.kase, now.repeats + 1);
        return;
      }
      if (now.phase !== 'ask' && now.phase !== 'confirm') return;
      if (id === 'goal') finish();
      else if (id === 'none') emit({ type: 'stuck' });
      else copy(stageInfo.cases.find(k => k.id === id), 1);
    },
    /** Begin the chosen stage and say its first sentences. */
    start() { player.goTo(stage); },
    goTo(name) { ({ watch: startWatch, try: startTry, myCube: startMyCube })[name](); },
  };
  player.start();
  quiet = false;
  return player;
}
