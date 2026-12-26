// The path of nine lessons with their stars.
import { LABELS } from '../content/text.vi.js';
import { LESSONS, lessonOf } from '../content/lessons.js';
import { isLessonOpen, lessonStars } from '../lesson/progress.js';
import { button, h, onHold } from './dom.js';
import { showPicture } from './picture.js';

export function mount(root, app) {
  const { progress } = app;
  const stars = lessonStars(progress);
  const currentLesson = lessonOf(progress.current.partId).number;
  const views = [];
  const cards = LESSONS.map(({ number, titleId, parts }) => {
    const open = isLessonOpen(progress, number), starred = stars.includes(number);
    const here = number === currentLesson;
    const box = h('span', { class: 'card-picture' });
    const last = parts.at(-1);
    return { box, last, node: h('button', {
      class: `lesson-card${starred ? ' starred' : ''}${here ? ' here' : ''}`,
      disabled: !open,
      onclick: () => app.show('lesson', here ? {} : { partId: parts[0].id, stage: 'watch' }),
    }, h('span', { class: 'number' }, `${number}`), box,
    h('span', { class: 'title' }, LABELS[titleId]),
    h('span', { class: 'badge', 'aria-hidden': 'true' }, starred ? '⭐' : open ? '' : '🔒')) };
  });
  root.append(h('main', { class: 'screen home' },
    h('header', { class: 'home-top' }, h('h1', {}, LABELS['action.home']),
      onHold(button('grownup', '🎙️', 'grownup.open', null, 'quiet'), () => app.show('grownup'))),
    h('div', { class: 'path' }, ...cards.map(c => c.node)),
    h('button', { class: 'button primary challenge-button', 'data-action': 'challenge', disabled: !stars.includes(9), onclick: () => app.show('challenge') },
      h('span', { 'aria-hidden': 'true' }, stars.includes(9) ? '🏆' : '🔒'), LABELS['challenge.title'],
      h('span', { 'aria-hidden': 'true' }, '⭐'.repeat(progress.challenge)))));
  for (const { box, last } of cards) {
    const picture = last.myCube.goalPicture;
    views.push(showPicture(box, picture, last.myCube.stageId ? last.hold : 'yellowUp'));
  }
  return () => views.forEach(v => v.destroy());
}
