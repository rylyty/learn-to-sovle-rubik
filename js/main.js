import { createApp } from './ui/app.js';
import { createVoice } from './voice/voice.js';
import { openStore } from './voice/store.js';

let localStore = null;
try { localStore = window.localStorage; } catch { /* storage is switched off; lessons still work */ }

const opening = openStore();
opening.catch(() => {});
// Ready to use at once; each call waits for the database by itself.
const store = Object.fromEntries(['get', 'put', 'all', 'replaceAll'].map(name =>
  [name, async (...values) => (await opening)[name](...values)]));
const voice = createVoice({ store, audio: new Audio(), synth: window.speechSynthesis });
createApp(document.getElementById('app'), { voice, store, storage: localStore }).show('start');

navigator.serviceWorker?.register('sw.js').catch(() => { /* the page still works online */ });
