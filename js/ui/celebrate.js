import { LABELS } from '../content/text.vi.js';
import { button, h } from './dom.js';

/** Fills the screen with a prize until he taps Next. size: 'small' | 'big' | 'huge' */
export function celebrate(screen, { icon, text, size, onNext }) {
  const count = { small: 14, big: 36, huge: 80 }[size];
  const pieces = Array.from({ length: count }, (_, i) =>
    h('i', { style: `--x:${(i * 37) % 100}; --d:${(i * 13) % 10}; --c:${(i * 67) % 360}` }));
  screen.append(h('div', { class: `celebrate ${size}` },
    h('div', { class: 'confetti', 'aria-hidden': 'true' }, ...pieces),
    h('div', { class: 'big-star', 'aria-hidden': 'true' }, icon),
    h('p', {}, text),
    button('next', '▶️', 'action.next', onNext, 'primary huge')));
}
export const levelTitle = n => `${LABELS['challenge.level']} ${n}`;
