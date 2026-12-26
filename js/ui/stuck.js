// "Con bị kẹt": he picks the picture that still matches and carries on from there.
// The challenge passes onPick to stay in charge of where he goes next.
import { LABELS, SPOKEN } from '../content/text.vi.js';
import { lessonOf } from '../content/lessons.js';
import { optionsFor, resolveStuck } from '../lesson/stuck.js';
import { button, h } from './dom.js';
import { showPicture } from './picture.js';

export function mount(root, app, { partId, flip = lessonOf(partId).number === 9, onPick }) {
  const options = optionsFor(partId);
  if (options.length === 0) {
    // Leave this screen first, then start the lesson again.
    queueMicrotask(() => app.show('lesson', { partId, stage: 'watch', before: ['stuck.start'] }));
    return null;
  }
  const views = [];
  const caption = h('p', { class: 'caption' }, SPOKEN['stuck.start']);
  const cards = options.map(({ id, picture }) => {
    const box = h('span', { class: 'choice-picture' });
    if (!picture) box.textContent = '🤔';
    return { box, picture, node: h('button', { class: `choice ${id}`, 'data-stuck': id, onclick: () => pick(id) },
      box, h('span', { class: 'label' }, LABELS[`stuck.${id}`])) };
  });
  const screen = h('main', { class: 'screen lesson stuck' },
    h('header', { class: 'top' }, button('home', '🏠', 'action.home', () => app.show('home'), 'quiet'),
      h('h1', {}, LABELS['action.stuck']), button('speak', '🔊', 'action.speak', speak, 'quiet')),
    caption,
    h('div', { class: 'stage-box' }, h('div', { class: 'choices' }, ...cards.map(c => c.node))));
  root.append(screen);
  for (const { box, picture } of cards) if (picture) views.push(showPicture(box, picture));
  function speak() {
    app.voice.say(['stuck.start', flip && 'stuck.flip', 'myCube.ask'].filter(Boolean),
      id => { caption.textContent = SPOKEN[id]; });
  }
  speak();

  function pick(id) {
    if (onPick) { onPick(id); return; }
    const result = resolveStuck(app.progress, id, partId);
    app.save(result.progress);
    if (!result.showGrownupCard) { app.show('lesson'); return; }
    app.voice.stop();
    screen.append(h('div', { class: 'grownup-card' }, h('div', { class: 'card-body' },
      h('h2', {}, LABELS['card.title']),
      h('p', {}, LABELS['card.why']),
      h('ol', {}, ...[1, 2, 3, 4].map(n => h('li', {}, LABELS[`card.step${n}`]))),
      h('div', { class: 'card-buttons' },
        button('card-close', '↩️', 'card.close', () => app.show('lesson')),
        button('next', '🌼', 'card.restart', () => {
          app.save(resolveStuck(app.progress, 'none', '3b').progress);
          app.show('lesson');
        }, 'primary')))));
  }
  return () => views.forEach(v => v.destroy());
}
