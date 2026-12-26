// The parent's area: record every sentence, listen back, save and restore.
import { LABELS, SPOKEN, SPOKEN_GROUPS } from '../content/text.vi.js';
import { exportBackup, importBackup } from '../voice/backup.js';
import { createRecorder } from '../voice/recorder.js';
import { button, h } from './dom.js';

const isInstalled = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

export function mount(root, app) {
  const recorder = createRecorder();
  let texts = {};      // id -> the text that was recorded
  let active = null;   // the sentence being recorded
  let gone = false;

  const message = h('p', { class: 'message', role: 'status' });
  const tell = (key, bad = true) => { message.textContent = key ? LABELS[key] : ''; message.classList.toggle('good', !bad); };
  const remaining = h('strong', { class: 'remaining' });
  const small = (action, icon, label, onclick) =>
    h('button', { class: 'button small', 'data-action': action, 'aria-label': LABELS[label], onclick }, icon);

  const rows = Object.fromEntries(Object.entries(SPOKEN).map(([id, text]) => {
    const state = h('span', { class: 'state' });
    const record = small('record', '⏺️', 'record.start', () => toggle(id));
    const listen = small('listen', '▶️', 'record.listen', () => app.voice.say([id]));
    return [id, { state, record, listen, node: h('li', { 'data-sentence': id }, h('span', { class: 'sentence' }, text), state, record, listen) }];
  }));
  const list = SPOKEN_GROUPS.map(({ title, sentences }) =>
    h('section', {}, h('h2', {}, title), h('ul', {}, ...Object.keys(sentences).map(id => rows[id].node))));

  const file = h('input', { type: 'file', accept: '.json,application/json', class: 'file', onchange: () => restore() });
  const backup = button('backup', '💾', 'backup.save', save);
  const work = h('div', { class: 'work' },
    h('div', { class: 'tools' }, backup, h('label', { class: 'button' }, h('span', { 'aria-hidden': 'true' }, '📂'), LABELS['backup.restore'], file)),
    ...list);
  const install = h('div', { class: 'install' },
    h('h2', {}, LABELS['install.title']), h('p', {}, LABELS['install.why']),
    h('ol', {}, ...[1, 2, 3].map(n => h('li', {}, LABELS[`install.step${n}`]))),
    button('continue-anyway', '➡️', 'install.anyway', () => { install.hidden = true; work.hidden = false; }));
  install.hidden = isInstalled();
  work.hidden = !install.hidden;
  const screen = h('main', { class: 'screen grownup' },
    h('header', { class: 'top sticky' }, button('home', '🏠', 'action.home', () => app.show('home'), 'quiet'),
      h('h1', {}, LABELS['grownup.title']), remaining, message),
    install, work);
  root.append(screen);

  const isCurrent = id => texts[id] === SPOKEN[id];
  function refresh() {
    const ids = Object.keys(SPOKEN);
    remaining.textContent = `Còn ${ids.filter(id => !isCurrent(id)).length} câu`;
    for (const id of ids) {
      const { state, record, listen, node } = rows[id];
      state.textContent = isCurrent(id) ? '✅' : id in texts ? LABELS['record.again'] : '';
      node.classList.toggle('recording', active === id);
      record.textContent = active === id ? '⏹️' : isCurrent(id) ? '🔄' : '⏺️';
      record.setAttribute('aria-label', LABELS[active === id ? 'record.stop' : isCurrent(id) ? 'record.redo' : 'record.start']);
      record.disabled = active !== null && active !== id;
      listen.disabled = active !== null || !isCurrent(id);
    }
    backup.disabled = active !== null || Object.keys(texts).length === 0;
    file.disabled = active !== null;
  }
  async function load() {
    try { texts = Object.fromEntries(Object.entries(await app.store.all()).map(([id, r]) => [id, r.text])); }
    catch { tell('error.store'); }
    if (!gone) refresh();
  }

  let busy = false; // waiting for the microphone or for the saved file
  async function toggle(id) {
    if (busy) return;
    busy = true;
    try {
      if (active === null) {
        tell(null);
        app.voice.stop();
        await recorder.start();
        active = id;
        navigator.storage?.persist?.().catch(() => {});
      } else {
        active = null;
        const blob = await recorder.stop();
        await app.store.put(id, { blob, text: SPOKEN[id] });
        texts[id] = SPOKEN[id];
      }
    } catch (e) {
      active = null;
      recorder.cancel();
      if (e.code !== 'cancelled') tell({ denied: 'error.denied', unsupported: 'error.unsupported', empty: 'error.empty' }[e.code] ?? 'error.store');
    }
    busy = false;
    if (!gone) refresh();
  }
  async function save() {
    try {
      const blob = await exportBackup(await app.store.all());
      const out = new File([blob], 'giong-noi-rubik.json', { type: blob.type });
      if (navigator.canShare?.({ files: [out] })) {
        try { await navigator.share({ files: [out] }); return; }
        catch (e) { if (e.name === 'AbortError') return; } // otherwise fall back to a download
      }
      const url = URL.createObjectURL(out);
      h('a', { href: url, download: out.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { tell('error.store'); }
  }
  async function restore() {
    const [chosen] = file.files;
    file.value = '';
    if (!chosen) return;
    let recordings;
    try { recordings = await importBackup(chosen); } catch { tell('error.backup'); return; }
    if (Object.keys(texts).length > 0 && !(await confirmRestore())) return;
    try { await app.store.replaceAll(recordings); tell('backup.done', false); } catch { tell('error.store'); }
    await load();
  }
  function confirmRestore() {
    return new Promise(resolve => {
      const close = answer => () => { box.remove(); resolve(answer); };
      const box = h('div', { class: 'grownup-card' }, h('div', { class: 'card-body' },
        h('p', {}, LABELS['backup.confirm']),
        h('div', { class: 'card-buttons' },
          button('cancel-restore', '↩️', 'backup.cancel', close(false)),
          button('confirm-restore', '📂', 'backup.replace', close(true), 'primary'))));
      screen.append(box);
    });
  }

  refresh();
  load();
  return () => { gone = true; recorder.cancel(); };
}
