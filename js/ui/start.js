import { LABELS } from '../content/text.vi.js';
import { applyAlg, YELLOW_UP } from '../cube/cube.js';
import { createView } from '../cube/view.js';
import { button, h } from './dom.js';

export function mount(root, app) {
  const box = h('div', { class: 'start-cube' });
  root.append(h('main', { class: 'screen start' },
    h('h1', {}, LABELS['app.title']), box,
    button('start', '▶️', 'app.start', () => {
      app.voice.unlock();
      // The very first time he goes straight into lesson 1.
      if (app.progress.done.length === 0) app.show('lesson');
      else app.show('home');
    }, 'primary huge')));
  const view = createView(box, { interactive: true });
  view.setCube(applyAlg(YELLOW_UP, "R L' U D' F B' R L'"));
  return () => view.destroy();
}
