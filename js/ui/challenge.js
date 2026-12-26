// Solving the whole cube with fewer and fewer hints.
import { LABELS, SPOKEN } from '../content/text.vi.js';
import { onRealCube } from '../content/lessons.js';
import { STAGES, stageById } from '../cube/stages.js';
import { finishLevel } from '../lesson/progress.js';
import { STUCK_OPTIONS } from '../lesson/stuck.js';
import { celebrate, levelTitle } from './celebrate.js';
import { button, h } from './dom.js';
import * as lesson from './lesson.js';
import { showPicture } from './picture.js';
import * as stuck from './stuck.js';

const STAGE_PARTS = STAGES.map(({ id, hold }) =>
  ({ id: `challenge-${id}`, hold, stageId: id, watch: [], tries: [], myCube: onRealCube(id) }));

export function mount(root, app) {
  let leave = null, level = 0, at = 0;

  /** Replace what is on screen; build returns its own cleanup. */
  function open(build) {
    leave?.();
    app.voice.stop();
    root.replaceChildren();
    leave = build() ?? null;
  }
  const header = (title, sentence) => h('header', { class: 'top' },
    button('home', '🏠', 'action.home', () => app.show('home'), 'quiet'), h('h1', {}, title),
    sentence ? button('speak', '🔊', 'action.speak', () => app.voice.say([sentence]), 'quiet') : h('span', { class: 'spacer' }));
  const dots = () => h('div', { class: 'progress-dots', 'aria-hidden': 'true' },
    ...STAGES.map((_, i) => h('span', { class: i === at ? 'now' : i < at ? 'past' : '' })));

  function chooseLevel() {
    root.append(h('main', { class: 'screen challenge' }, header(LABELS['challenge.title']),
      h('div', { class: 'levels' }, ...[1, 2, 3].map(n =>
        h('button', { class: 'lesson-card', 'data-level': n, onclick: () => { level = n; at = 0; open(scrambleFirst); } },
          h('span', { class: 'level-icon', 'aria-hidden': 'true' }, ['➡️', '👂', '🧠'][n - 1]),
          h('span', { class: 'title' }, levelTitle(n)),
          h('span', {}, LABELS[`challenge.${n}`]),
          h('span', { class: 'badge', 'aria-hidden': 'true' }, app.progress.challenge >= n ? '🏆' : ''))))));
  }
  function scrambleFirst() {
    root.append(h('main', { class: 'screen start' }, h('div', { class: 'big-star', 'aria-hidden': 'true' }, '🌀'),
      h('p', { class: 'caption' }, SPOKEN['goal.2']),
      button('next', '▶️', 'action.next', () => open(level === 3 ? alone : stage), 'primary huge')));
    app.voice.say(['goal.2']);
  }
  function stage() {
    if (at >= STAGES.length) return finish();
    return level === 1 ? guided() : hinted();
  }
  const nextStage = () => { at++; open(stage); };

  function guided() {
    return lesson.mount(root, app, { custom: { part: STAGE_PARTS[at], title: levelTitle(1), top: dots(), onFinished: nextStage, onStuck: () => open(help) } });
  }
  function goalScreen({ title, picture, hold, top, onDone, sentence }) {
    const box = h('div', { class: 'goal-picture' });
    const caption = h('p', { class: 'caption' });
    root.append(h('main', { class: 'screen lesson' }, header(title, sentence), top, h('div', { class: 'stage-box' }, box), caption,
      h('footer', { class: 'bottom' }, button('stuck', '🆘', 'action.stuck', () => open(help), 'help'),
        button('done', '✅', 'action.done', onDone, 'primary'))));
    const view = showPicture(box, picture, hold);
    return { caption, leave: () => view.destroy() };
  }
  function hinted() {
    const { id, hold, goalPicture } = STAGES[at];
    const screen = goalScreen({ title: levelTitle(2), picture: goalPicture, hold, top: dots(), onDone: nextStage, sentence: `goal.${id}` });
    screen.caption.textContent = SPOKEN[`goal.${id}`];
    app.voice.say([`goal.${id}`]);
    return screen.leave;
  }
  function alone() {
    const { goalPicture, hold } = stageById('twist');
    const screen = goalScreen({ title: levelTitle(3), picture: goalPicture, hold, top: h('span'), onDone: () => open(finish) });
    screen.caption.hidden = true;
    return screen.leave;
  }
  function help() {
    return stuck.mount(root, app, { partId: '9b', flip: level === 3 || STAGES[at].id === 'twist', onPick: id => {
      at = STAGES.findIndex(s => s.id === STUCK_OPTIONS.find(o => o.id === id).stageId);
      if (level === 3) level = 2; // from here on he gets the spoken hints
      open(stage);
    } });
  }
  function finish() {
    app.save(finishLevel(app.progress, level));
    app.voice.say(['star']);
    celebrate(root, { icon: '🏆', text: LABELS[`challenge.won.${level}`], size: 'huge', onNext: () => app.show('home') });
  }

  open(chooseLevel);
  return () => leave?.();
}
