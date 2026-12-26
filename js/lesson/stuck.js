// Finding the way back: which finished picture does his cube still match?
import { PARTS } from '../content/lessons.js';
import { stageById } from '../cube/stages.js';

const goalOf = id => stageById(id).goalPicture;
export const STUCK_OPTIONS = [
  { id: 'twoLayers', partId: '7', stageId: 'yellowCross', picture: goalOf('middle') },
  { id: 'whiteLayer', partId: '6b', stageId: 'middle', picture: goalOf('corners') },
  { id: 'whiteCross', partId: '5b', stageId: 'corners', picture: goalOf('cross') },
  { id: 'flower', partId: '4', stageId: 'cross', picture: goalOf('flower') },
  { id: 'none', partId: '3b', stageId: 'flower', picture: null },
];
const CARD_PARTS = ['7', '8a', '8b', '9a', '9b'];
const TIMES_BEFORE_CARD = 3;
const order = id => PARTS.findIndex(p => p.id === id);

/** Pictures he can already know. Empty in the first lessons, where the lesson just starts again. */
export const optionsFor = partId => STUCK_OPTIONS.filter(o => order(o.partId) <= order(partId));

export function resolveStuck(progress, optionId, fromPartId = progress.current.partId) {
  const { partId } = STUCK_OPTIONS.find(o => o.id === optionId);
  const counts = CARD_PARTS.includes(fromPartId);
  const times = counts ? (Number(progress.stuck[fromPartId]) || 0) + 1 : 0;
  const showGrownupCard = times >= TIMES_BEFORE_CARD;
  return {
    partId, showGrownupCard,
    progress: {
      ...progress,
      current: { partId, stage: 'myCube' },
      stuck: counts ? { ...progress.stuck, [fromPartId]: showGrownupCard ? 0 : times } : progress.stuck,
    },
  };
}
