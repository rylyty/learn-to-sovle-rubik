// Small helpers for building screens.
import { LABELS } from '../content/text.vi.js';

export function h(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === false) continue;
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.filter(c => c !== null && c !== undefined));
  return node;
}
/** A big button: an icon with its name under or beside it. */
export const button = (action, icon, label, onclick, className = '') =>
  h('button', { class: `button ${className}`, 'data-action': action, onclick, 'aria-label': LABELS[label] },
    h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('span', { class: 'label' }, LABELS[label]));

/** For grown-ups: nothing happens unless the finger stays for a while. */
export function onHold(node, action, ms = 3000) {
  let timer;
  const stop = () => { clearTimeout(timer); node.classList.remove('holding'); };
  node.style.setProperty('--hold', `${ms}ms`);
  node.addEventListener('contextmenu', e => e.preventDefault());
  node.addEventListener('pointerdown', () => {
    stop();
    node.classList.add('holding');
    timer = setTimeout(() => { stop(); action(); }, ms);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) node.addEventListener(type, stop);
  return node;
}
