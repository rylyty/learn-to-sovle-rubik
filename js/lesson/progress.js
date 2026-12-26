// What he has finished and where he is, kept on this iPad only.
import { LESSONS, PARTS, partById } from '../content/lessons.js';

const KEY = 'rubik-progress';
const STAGES = ['watch', 'try', 'myCube'];
const fresh = () => ({ version: 1, done: [], current: { partId: PARTS[0].id, stage: 'watch' }, stuck: {} });

export function loadProgress(storage) {
  try {
    const p = JSON.parse(storage.getItem(KEY));
    if (p?.version !== 1 || !Array.isArray(p.done) || !partById(p.current?.partId)) return fresh();
    return {
      version: 1,
      done: p.done.filter(id => partById(id)),
      current: { partId: p.current.partId, stage: STAGES.includes(p.current.stage) ? p.current.stage : 'watch' },
      stuck: p.stuck && typeof p.stuck === 'object' ? p.stuck : {},
    };
  } catch { return fresh(); }
}
export function saveProgress(storage, progress) {
  try { storage.setItem(KEY, JSON.stringify(progress)); } catch { /* the lesson still works without saving */ }
}
export function finishPart(progress, partId) {
  const done = progress.done.includes(partId) ? progress.done : [...progress.done, partId];
  if (partId !== progress.current.partId) return { ...progress, done };
  const next = PARTS.find(p => !done.includes(p.id)) ?? PARTS.at(-1);
  return { ...progress, done, current: { partId: next.id, stage: 'watch' } };
}
export const lessonStars = progress =>
  LESSONS.filter(l => l.parts.every(p => progress.done.includes(p.id))).map(l => l.number);
export const isLessonOpen = (progress, number) =>
  number === 1 || lessonStars(progress).includes(number - 1) || lessonStars(progress).includes(number);
