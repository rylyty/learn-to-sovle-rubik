// The 3D cube on screen. It shows what it is told and reports swipes; it never turns by itself.
import { FACES, applyMove, movesPosition, parseMove, stickers, solved } from './cube.js';
import { dragToMove, faceDirection } from './drag.js';

const REST = { tilt: -28, turn: -32 };
const SWIPE_PX = 24;
const CIRCLE_DEG = 25; // how far around the front the finger must go
const STICKER_FACING = {
  F: '', B: 'rotateY(180deg)', R: 'rotateY(90deg)', L: 'rotateY(-90deg)', U: 'rotateX(90deg)', D: 'rotateX(-90deg)',
};
const faceOf = normal => Object.keys(FACES).find(f => FACES[f].every((v, i) => v === normal[i]));
const el = (className, parent) => {
  const node = document.createElement('div');
  node.className = className;
  parent?.append(node);
  return node;
};

// All side arrows are drawn on the front, in a 300 x 300 square covering the 9 stickers.
const HEAD = (x, y, deg) => `<path class="head" transform="translate(${x} ${y}) rotate(${deg})" d="M0 -34 L30 12 L-30 12 Z"/>`;
const SIDE_ARROWS = {
  R: '<path d="M250 262 V70"/>' + HEAD(250, 48, 0),
  "R'": '<path d="M250 38 V230"/>' + HEAD(250, 252, 180),
  L: '<path d="M50 38 V230"/>' + HEAD(50, 252, 180),
  "L'": '<path d="M50 262 V70"/>' + HEAD(50, 48, 0),
  U: '<path d="M262 50 H70"/>' + HEAD(48, 50, -90),
  "U'": '<path d="M38 50 H230"/>' + HEAD(252, 50, 90),
  D: '<path d="M38 250 H230"/>' + HEAD(252, 250, 90),
  "D'": '<path d="M262 250 H70"/>' + HEAD(48, 250, -90),
  F: '<path d="M52 190 A105 105 0 1 1 246 194"/>' + HEAD(240, 212, 200),
  "F'": '<path d="M248 190 A105 105 0 1 0 54 194"/>' + HEAD(60, 212, 160),
};
const WHOLE_ARROWS = {
  y: { side: 'below', svg: '<path d="M560 40 Q300 150 84 62"/><path class="head" transform="translate(52 44) rotate(-62)" d="M0 -40 L36 16 L-36 16 Z"/>' },
  "y'": { side: 'below', svg: '<path d="M40 40 Q300 150 516 62"/><path class="head" transform="translate(548 44) rotate(62)" d="M0 -40 L36 16 L-36 16 Z"/>' },
  z2: { side: 'above', svg: '<path d="M50 130 Q300 -40 522 96"/><path class="head" transform="translate(548 118) rotate(130)" d="M0 -40 L36 16 L-36 16 Z"/>' },
};
// Around the front, the way its curved arrow is drawn.
const ARC = [[17, 63], [17, 40], [30, 22], [50, 15], [70, 22], [83, 40], [81, 66]];
const GHOST_PATHS = {
  R: [[83, 85], [83, 15]], "R'": [[83, 15], [83, 85]], L: [[17, 15], [17, 85]], "L'": [[17, 85], [17, 15]],
  U: [[85, 17], [15, 17]], "U'": [[15, 17], [85, 17]], D: [[15, 83], [85, 83]], "D'": [[85, 83], [15, 83]],
  F: ARC, "F'": ARC.map(([left, top]) => [100 - left, top]),
};
// Whole-cube turns: the hand moves across the picture, in percent of the whole view.
const WHOLE_GHOSTS = { y: [[72, 58], [28, 58]], "y'": [[28, 58], [72, 58]], z2: [[28, 30], [72, 30]] };
const plain = move => move.replace('2', '');

/**
 * still: a small picture that is only looked at (no inner faces, no pointer handling).
 * aim: faces that must be visible besides the front, e.g. 'L', 'D' or 'LD'.
 */
export function createView(container, { interactive = false, still = false, onSwipe, onTap } = {}) {
  const root = el(`cube-view${still ? ' still' : ''}`, container);
  const scene = el('scene', root);
  const front = el('front-layer', scene);
  const overlay = el('whole-layer', root);
  let cube = solved(), focus = null, marks = [], crosses = [], labels = {}, lit = null;
  let angle = { ...REST }, resting = { ...REST };
  let running = null; // the turn being shown

  const cubies = new Map();
  const slots = stickers(cube).map(({ pos, normal }) => {
    if (!cubies.has(`${pos}`)) {
      const node = el('cubie', scene);
      node.style.transform = placeOf(pos);
      cubies.set(`${pos}`, { pos, node });
      if (!still) for (const f of Object.keys(FACES)) {
        if (FACES[f].some((v, i) => v !== 0 && v === pos[i])) continue; // a sticker covers this side
        el('inside', node).style.transform = `${STICKER_FACING[f]} translateZ(calc(var(--s) * 0.485))`;
      }
    }
    const face = faceOf(normal);
    const node = el('sticker', cubies.get(`${pos}`).node);
    node.dataset.pos = pos; node.dataset.normal = normal;
    node.style.transform = `${STICKER_FACING[face]} translateZ(calc(var(--s) * 0.5))`;
    if (pos.filter(Boolean).length === 1) node.classList.add('center');
    return { pos, normal, face, node };
  });

  function placeOf([x, y, z]) {
    return `translate3d(calc(var(--s) * ${x}), calc(var(--s) * ${-y}), calc(var(--s) * ${z}))`;
  }
  function paint() {
    stickers(cube).forEach(({ color }, i) => {
      const { node, pos, normal, face } = slots[i];
      node.dataset.color = color;
      const piece = Object.keys(FACES).filter(f => FACES[f].some((v, k) => v !== 0 && v === pos[k]));
      const named = name => {
        const [p, f] = name.split('.');
        return f === face && p.length === piece.length && [...p].every(c => piece.includes(c));
      };
      const dim = focus && !focus.some(named);
      node.classList.toggle('dim', Boolean(dim));
      node.classList.toggle('lit', lit !== null && movesPosition({ face: lit }, pos));
      const label = document.createElement('span');
      label.textContent = marks.some(named) ? '✓' : crosses.some(named) ? '✗' : piece.length === 1 ? labels[face] ?? '' : '';
      label.classList.toggle('mark', label.textContent === '✓');
      label.classList.toggle('cross', label.textContent === '✗');
      node.replaceChildren(label);
    });
  }
  function look(to, instant) {
    angle = to;
    scene.classList.toggle('free', Boolean(instant));
    scene.style.transform = `rotateX(${to.tilt}deg) rotateY(${to.turn}deg)`;
  }
  function aim(faces = '') {
    resting = {
      tilt: faces.includes('D') ? 28 : REST.tilt,
      turn: faces.includes('B') ? 180 + REST.turn : faces.includes('L') ? 32 : REST.turn,
    };
    look({ ...resting });
  }
  function resize() {
    const { width, height } = root.getBoundingClientRect();
    root.style.setProperty('--s', `${Math.min(width, height) / (still ? 4.9 : 5.6)}px`);
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(root);
  resize();
  aim();
  paint();

  function cancelTurn() {
    running?.animations.forEach(a => a.cancel());
    running = null;
    root.classList.remove('turning');
  }

  async function play(move, { ms = 900 } = {}) {
    cancelTurn();
    const parsed = parseMove(move);
    const [x, y, z] = FACES[parsed.face];
    const degrees = parsed.quarters === 3 ? -90 : parsed.quarters * 90;
    const spin = d => `rotate3d(${x}, ${-y}, ${z}, ${d}deg)`;
    const duration = parsed.quarters === 2 ? ms * 1.5 : ms;
    const moving = [...cubies.values()].filter(c => movesPosition(parsed, c.pos));
    const turn = {
      animations: moving.map(({ node, pos }) => node.animate(
        [{ transform: `${spin(0)} ${placeOf(pos)}` }, { transform: `${spin(degrees)} ${placeOf(pos)}` }],
        { duration, easing: 'ease-in-out', fill: 'forwards' },
      )),
    };
    running = turn;
    root.classList.add('turning');
    await Promise.all(turn.animations.map(a => a.finished)).catch(() => {});
    if (running !== turn) return; // replaced by something newer
    cube = applyMove(cube, move);
    paint();
    cancelTurn();
  }

  function showArrow(move) {
    front.replaceChildren();
    overlay.replaceChildren();
    wholeWanted = move in WHOLE_ARROWS ? move : null;
    circleWanted = move?.[0] === 'F' ? move : null;
    if (!move) { aim(); return; }
    const twice = move.endsWith('2');
    const whole = WHOLE_ARROWS[move];
    if (whole) {
      const button = document.createElement('button');
      button.className = `whole-arrow ${whole.side}`;
      button.dataset.move = move;
      button.innerHTML = `<svg viewBox="0 0 600 150" aria-hidden="true">${whole.svg}</svg>`;
      button.addEventListener('click', () => { if (!running) onSwipe?.(move); });
      overlay.append(button);
      aim();
      return;
    }
    front.innerHTML = `<svg class="side-arrow" data-move="${move}" viewBox="0 0 300 300" aria-hidden="true">${SIDE_ARROWS[plain(move)]}${
      twice ? '<g class="twice"><circle cx="150" cy="150" r="42"/><text x="150" y="166">x2</text></g>' : ''}</svg>`;
    aim(move[0]);
  }

  function ghostHand(move) {
    root.querySelector('.ghost-hand')?.remove();
    if (!move) return;
    const whole = WHOLE_GHOSTS[move];
    const path = whole ?? GHOST_PATHS[plain(move)];
    const hand = el('ghost-hand', whole ? overlay : front);
    hand.textContent = '👆';
    hand.animate(path.map(([left, top]) => ({ left: `${left}%`, top: `${top}%` })),
      { duration: 1400, iterations: Infinity, easing: 'ease-in-out' });
  }

  function flash(kind) {
    root.classList.remove('flash-right', 'flash-wrong');
    void root.offsetWidth; // restart the animation
    root.classList.add(`flash-${kind}`);
  }

  // --- fingers ---
  let touch = null, wholeWanted = null; // the whole-cube turn the arrow asks for
  let circleWanted = null; // the turn of the front, when the arrow is the curved one
  function down(event) {
    if (touch || running || event.target.closest('.whole-arrow')) return;
    const sticker = event.target.closest('.sticker');
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY, slot: slots.find(s => s.node === sticker) };
    if (circleWanted && touch.slot?.face === 'F') touch.circle = { at: angleOnFront(event), turned: 0 };
  }
  /** Direction from the middle of the front to the finger, in degrees, growing clockwise. */
  function angleOnFront(event) {
    const r = slots.find(s => s.face === 'F' && !s.pos[0] && !s.pos[1]).node.getBoundingClientRect();
    const x = event.clientX - r.x - r.width / 2, y = event.clientY - r.y - r.height / 2;
    return Math.hypot(x, y) < r.width / 4 ? null : (Math.atan2(y, x) * 180) / Math.PI;
  }
  /** On the front, a swipe can mean a side or a circle. The curved arrow asks for a circle. */
  function followCircle(event) {
    const { circle } = touch, at = angleOnFront(event);
    if (at !== null && circle.at !== null) circle.turned += ((at - circle.at + 540) % 360) - 180;
    if (at !== null) circle.at = at;
    if (touch.done || Math.abs(circle.turned) < CIRCLE_DEG) return;
    touch.done = true;
    if (!running) onSwipe?.(circle.turned > 0 ? 'F' : "F'");
  }
  function moveFinger(event) {
    if (!touch || event.pointerId !== touch.id) return;
    const delta = [event.clientX - touch.x, event.clientY - touch.y];
    if (touch.circle) {
      if (Math.hypot(...delta) >= SWIPE_PX) touch.moved = true;
      followCircle(event);
      return;
    }
    if (wholeWanted && Math.abs(delta[0]) > Math.abs(delta[1])) {
      if (touch.done || Math.abs(delta[0]) < SWIPE_PX) return;
      touch.done = true;
      if (!running) onSwipe?.(wholeWanted === 'z2' ? 'z2' : delta[0] < 0 ? 'y' : "y'");
      return;
    }
    if (!touch.slot) {
      look({
        turn: resting.turn + Math.max(-60, Math.min(60, delta[0] / 4)),
        tilt: resting.tilt - Math.max(-50, Math.min(50, delta[1] / 4)),
      }, true);
      return;
    }
    if (touch.done || Math.hypot(...delta) < SWIPE_PX) return;
    touch.done = true;
    const { pos, normal } = touch.slot;
    const move = dragToMove(pos, normal, faceDirection(normal, delta, angle));
    if (move && !running) onSwipe?.(move);
  }
  function up(event) {
    if (!touch || event.pointerId !== touch.id) return;
    const { slot, done, moved } = touch;
    touch = null;
    if (!slot) look({ ...resting });
    else if (moved && !done) ghostHand(circleWanted); // not a circle: show how
    else if (!done && event.type === 'pointerup') onTap?.(slot.pos, slot.normal);
  }
  if (interactive) {
    root.classList.add('interactive');
    root.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', moveFinger);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  return {
    setCube(next, options = {}) { cancelTurn(); cube = next; focus = options.focus ?? null; marks = options.marks ?? []; crosses = options.crosses ?? []; paint(); },
    setLabels(next) { labels = next; paint(); },
    highlight(face) { lit = face; paint(); },
    isBusy: () => running !== null,
    play, showArrow, ghostHand, flash, aim,
    destroy() {
      cancelTurn();
      sizes.disconnect();
      window.removeEventListener('pointermove', moveFinger);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      root.remove();
    },
  };
}
