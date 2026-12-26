// One lesson part on screen: Watch, Try, My cube.
import { LABELS, SPOKEN } from '../content/text.vi.js';
import { FACE_NAMES } from '../content/moves.js';
import { lessonOf, partById, LESSONS } from '../content/lessons.js';
import { inverse, FACES } from '../cube/cube.js';
import { createView } from '../cube/view.js';
import { createPlayer } from '../lesson/player.js';
import { finishPart, lessonStars } from '../lesson/progress.js';
import { celebrate } from './celebrate.js';
import { button, h, onHold } from './dom.js';
import { showPicture } from './picture.js';

const TABS = [['watch', '👀'], ['try', '👆'], ['myCube', '🎲']];
const TURN_MS = 1000, UNDO_MS = 350;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const PIECES = {
  center: Object.keys(FACES).map(f => `${f}.${f}`),
  edge: ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'],
  corner: ['UFR', 'UFL', 'UBR', 'UBL', 'DFR', 'DFL', 'DBR', 'DBL'],
};
const stickersOf = kind => (kind === 'center' ? PIECES.center
  : PIECES[kind].flatMap(p => [...p].map(f => `${p}.${f}`)));

export function mount(root, app, params) {
  // The challenge borrows this screen: { part, title, top, onFinished, onStuck }.
  const { custom } = params;
  const partId = custom?.part.id ?? params.partId ?? app.progress.current.partId;
  const part = custom?.part ?? partById(partId);
  const isCurrent = partId === app.progress.current.partId;
  const lesson = custom ? null : lessonOf(partId);
  const stage = custom ? 'myCube' : params.stage ?? (isCurrent ? app.progress.current.stage : 'watch');
  const ms = n => n * app.speed;

  // --- the page ---
  const stars = lessonStars(app.progress);
  const caption = h('p', { class: 'caption', 'aria-live': 'polite' });
  const stageBox = h('div', { class: 'stage-box' });
  const cubeBox = h('div', { class: 'cube-box' });
  const choices = h('div', { class: 'choices' });
  const tabs = h('nav', { class: 'tabs' }, ...TABS.filter(([id]) => id !== 'myCube' || part.myCube).map(([id, icon]) =>
    h('button', { class: 'tab', 'data-stage': id, onclick: () => perform(() => player.goTo(id)) }, h('span', { 'aria-hidden': 'true' }, `${icon} `), LABELS[`stage.${id}`])));
  const next = button('next', '▶️', 'action.next', onNext, 'primary');
  const skip = onHold(button('skip-try', '⏭️', 'action.next', null, 'quiet'), () => perform(() => player.skipTry()));
  skip.lastChild.remove();
  const screen = h('main', { class: 'screen lesson' },
    h('header', { class: 'top' },
      button('home', '🏠', 'action.home', () => app.show('home'), 'quiet'),
      h('div', { class: 'heading' },
        h('h1', {}, custom?.title ?? `${LABELS['lesson.word']} ${lesson.number}: ${LABELS[lesson.titleId]}`),
        custom ? null : h('div', { class: 'stars', 'aria-hidden': 'true' }, ...LESSONS.map(l =>
          h('span', { class: stars.includes(l.number) ? 'got' : '' }, '★')))),
      h('button', { class: 'button quiet', 'data-action': 'speak', 'aria-label': LABELS['action.speak'], onclick: () => speak() }, '🔊')),
    custom?.top ?? tabs, stageBox, caption,
    h('footer', { class: 'bottom' },
      button('again', '◀️', 'action.again', () => perform(() => player.replay())),
      button('stuck', '🆘', 'action.stuck', goStuck, 'help'),
      skip, next));
  stageBox.append(cubeBox, choices);
  root.append(screen);

  const view = createView(cubeBox, {
    interactive: true,
    onSwipe: move => { if (!locked && player.state().stage === 'try') perform(() => player.swipe(move)); },
    onTap: (pos, normal) => {
      if (locked || player.state().stage !== 'try') return;
      perform(() => player.tap({
        face: Object.keys(FACES).find(f => FACES[f].every((v, i) => v === normal[i])),
        kind: ['center', 'edge', 'corner'][pos.filter(Boolean).length - 1],
      }));
    },
  });
  view.setLabels(FACE_NAMES);

  // --- running the lesson ---
  let events = [], lastSaid = [], locked = false, run = 0, pictures = [];
  let speaking = Promise.resolve(); // the newest sentence
  let reached = 0;                  // the furthest stage; he may go back and return, not skip ahead
  const player = createPlayer(part, { stage: part.myCube || stage !== 'myCube' ? stage : 'watch', onEvent: e => events.push(e) });

  /** Do something to the lesson, then show and say what came of it. A newer call takes over. */
  async function perform(action) {
    const mine = ++run;
    locked = true;
    events = [];
    action();
    const seen = events;
    for (const event of seen) {
      if (event.type === 'turn') {
        await view.play(event.move, { ms: ms(TURN_MS) });
      } else if (event.type === 'undo') {
        view.flash('wrong');
        await view.play(event.move, { ms: ms(UNDO_MS) });
        if (mine !== run) return;
        await view.play(inverse(event.move), { ms: ms(UNDO_MS) });
      } else if (event.type === 'stuck') {
        goStuck(); return;
      } else if (event.type === 'finished') {
        finished(); return;
      }
      if (mine !== run) return;
      if (event.type === 'say') {
        lastSaid = event.ids;
        speak();
      }
    }
    if (player.state().index === 0 && seen.some(e => e.type === 'turn')) await wait(ms(600)); // let the finished exercise be seen
    if (mine !== run) return;
    render();
    locked = false;
    const { stage: now, waiting, step } = player.state();
    if (now === 'watch' && !waiting) {
      await wait(ms(step.move ? 900 : 1200));
      // He may have asked to hear it again meanwhile: wait for the newest one.
      for (let heard = null; heard !== speaking && mine === run;) { heard = speaking; await heard; }
      if (mine === run) perform(() => player.next());
    }
  }
  /** Say the latest sentences. Short ones are written together, long ones one after the other. */
  function speak() {
    const whole = sentence(lastSaid);
    const together = whole.split(' ').length <= 15;
    caption.textContent = together ? whole : '';
    speaking = app.voice.say(lastSaid, id => { if (!together) caption.textContent = SPOKEN[id]; });
  }
  const sentence = ids => ids.map(id => SPOKEN[id]).join(' ').replace(/([\p{L}]) (hai lần|Một|Hai|Ba|Bốn|Năm)$/u, '$1, $2');

  function render() {
    const s = player.state();
    if (isCurrent && s.stage !== 'done' && app.progress.current.stage !== s.stage) {
      app.save({ ...app.progress, current: { partId, stage: s.stage } });
    }
    const place = stageName => TABS.findIndex(([id]) => id === stageName);
    reached = Math.max(reached, place(s.stage));
    for (const tab of tabs.children) {
      tab.classList.toggle('active', tab.dataset.stage === s.stage);
      tab.disabled = place(tab.dataset.stage) > reached;
    }
    const picking = s.phase === 'ask' || s.phase === 'confirm';
    cubeBox.hidden = picking;
    choices.hidden = s.choices.length === 0;
    choices.className = `choices ${s.phase ?? ''}`;
    pictures.forEach(p => p.destroy());
    pictures = [];
    choices.replaceChildren(...s.choices.map(choiceCard));
    if (!picking) {
      const target = s.step?.find;
      const showTarget = target && (s.stage === 'watch' || s.ghost);
      view.setCube(s.cube, { focus: showTarget && target in PIECES ? stickersOf(target) : null });
      view.showArrow(s.arrow);
      view.highlight(s.arrow && !'yz'.includes(s.arrow[0]) ? s.arrow[0] : showTarget && target in FACES ? target : null);
      if (target in FACES) view.aim(target);
      view.ghostHand(s.ghost ? s.arrow : null);
    }
    next.hidden = !(s.stage === 'watch' || s.phase === 'copy');
    next.classList.toggle('ready', s.waiting || s.phase === 'copy');
    skip.hidden = s.stage !== 'try';
  }
  function choiceCard({ id, picture }) {
    const label = { goal: 'case.goal', none: 'case.none', yes: 'repeat.yes', no: 'repeat.no' }[id];
    const box = h('span', { class: 'choice-picture' });
    if (picture) queueMicrotask(() => { if (box.isConnected) pictures.push(showPicture(box, picture, part.hold)); });
    else box.textContent = { none: '🤔', yes: '✅', no: '🔁' }[id];
    return h('button', { class: `choice ${id}`, 'data-case': id, onclick: () => perform(() => player.choose(id)) },
      box, label && h('span', { class: 'label' }, LABELS[label]));
  }
  function onNext() {
    const s = player.state();
    if (s.phase === 'copy') { if (!locked) perform(() => player.next()); return; }
    if (s.stage !== 'watch') return;
    perform(() => {
      while (!player.state().waiting) player.next();
      events = []; // only the last step is told
      player.next();
    });
  }
  function goStuck() {
    if (custom) custom.onStuck();
    else app.show('stuck', { partId });
  }

  function finished() {
    if (custom) { custom.onFinished(); return; }
    const before = lessonStars(app.progress).length;
    app.save(finishPart(app.progress, partId));
    const star = lessonStars(app.progress).length > before || part === lesson.parts.at(-1);
    const id = star ? 'star' : 'right';
    app.voice.say([id]);
    celebrate(screen, { icon: star ? '⭐' : '👍', text: SPOKEN[id], size: star ? 'big' : 'small', onNext: () => {
      if (star) app.show('home');
      else if (isCurrent) app.show('lesson');
      else app.show('lesson', { partId: lesson.parts[lesson.parts.indexOf(part) + 1].id, stage: 'watch' });
    } });
  }

  render();
  perform(() => {
    player.start();
    if (params.before) events[0] = { ...events[0], ids: [...params.before, ...events[0].ids] };
  });
  return () => { run++; pictures.forEach(p => p.destroy()); view.destroy(); };
}
