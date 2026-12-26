// What he has finished and where he is, kept on this iPad only.
import { LESSONS, PARTS, partById } from '../content/lessons.js';
import { stageById } from '../cube/stages.js';

const KEY = 'rubik-progress';
const STAGES = ['watch', 'try', 'myCube'];
const fresh = () => ({ version: 1, done: [], current: { partId: PARTS[0].id, stage: 'watch' }, stuck: {}, challenge: 0 });

export function loadProgress(storage) {
  try {
    const p = JSON.parse(storage.getItem(KEY));
    if (p?.version !== 1 || !Array.isArray(p.done) || !partById(p.current?.partId)) return fresh();
    return {
      version: 1,
      done: p.done.filter(id => partById(id)),
      current: { partId: p.current.partId, stage: STAGES.includes(p.current.stage) ? p.current.stage : 'watch' },
      stuck: p.stuck && typeof p.stuck === 'object' ? p.stuck : {},
      challenge: [1, 2, 3].includes(p.challenge) ? p.challenge : 0, // highest level solved
    };
  } catch { return fresh(); }
}
export function saveProgress(storage, progress) {
  try { storage.setItem(KEY, JSON.stringify(progress)); } catch { /* the lesson still works without saving */ }
}
/** Steps that bring his real cube from one stage to the next; the short first tries do not count. */
const bringsCubeOn = part => part.myCube?.stageId && part.myCube.goal === stageById(part.myCube.stageId).goal;

/**
 * Normally the next part is new. After getting stuck and going back, parts he already knows come
 * again, but only their real-cube step, so that his cube catches up with the lessons.
 */
export function finishPart(progress, partId) {
  const done = progress.done.includes(partId) ? progress.done : [...progress.done, partId];
  if (partId !== progress.current.partId) return { ...progress, done };
  const later = PARTS.slice(PARTS.findIndex(p => p.id === partId) + 1);
  const next = later.find(p => !done.includes(p.id) || bringsCubeOn(p));
  const current = next
    ? { partId: next.id, stage: done.includes(next.id) ? 'myCube' : 'watch' }
    : { partId, stage: 'watch' };
  return { ...progress, done, current };
}
export const lessonStars = progress =>
  LESSONS.filter(l => l.parts.every(p => progress.done.includes(p.id))).map(l => l.number);
export const isLessonOpen = (progress, number) =>
  number === 1 || lessonStars(progress).includes(number - 1) || lessonStars(progress).includes(number);
export const finishLevel = (progress, level) => ({ ...progress, challenge: Math.max(progress.challenge, level) });
