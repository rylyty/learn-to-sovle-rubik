import { createApp } from './ui/app.js';
import { createVoice } from './voice/voice.js';
import { openStore } from './voice/store.js';

let localStore = null;
try { localStore = window.localStorage; } catch { /* storage is switched off; lessons still work */ }

const opening = openStore();
opening.catch(() => {});
const store = {
  get: async id => (await opening).get(id),
};
const voice = createVoice({ store, audio: new Audio(), synth: window.speechSynthesis });
createApp(document.getElementById('app'), { voice, storage: localStore }).show('start');
