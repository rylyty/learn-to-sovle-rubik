// Speaks sentences: the parent's recording first, then the iPad's Vietnamese voice, then a silent pause.
import { SPOKEN } from '../content/text.vi.js';

// A moment of silence, played inside the first tap so later sounds are allowed on an iPad.
const SILENCE = `data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACA${'gICA'.repeat(266)}gA==`;

export function createVoice({
  store, audio, synth, silenceMs = 1500, startMs = 2000,
  urlFor = blob => URL.createObjectURL(blob),
  utterance = text => new SpeechSynthesisUtterance(text),
}) {
  let turn = 0;          // rises with every say() and stop(); older ones notice and give up
  let interrupt = null;  // ends the sentence that is playing now

  /** Resolves true when finished or interrupted, false when it could not be done. */
  const until = begin => new Promise(resolve => {
    interrupt = () => resolve(true);
    begin(() => resolve(true), () => resolve(false));
  });
  function playRecording(blob) {
    const url = urlFor(blob);
    return until((done, fail) => {
      audio.onended = done;
      audio.onerror = fail;
      audio.src = url;
      audio.play().catch(fail);
    }).finally(() => { if (url.startsWith?.('blob:')) URL.revokeObjectURL(url); });
  }
  function speak(text) {
    const voice = synth?.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith('vi'));
    if (!voice) return Promise.resolve(false);
    let timer, waiting;
    // Forget a sentence that never started, so it does not speak up later.
    return until((done, fail) => {
      const u = utterance(text);
      Object.assign(u, { voice, lang: voice.lang, rate: 0.9, onend: done, onerror: fail, onstart: () => clearTimeout(waiting) });
      synth.speak(u);
      waiting = setTimeout(() => { synth.cancel(); fail(); }, startMs);
      timer = setTimeout(done, 3000 + text.length * 150); // some engines never report the end
    }).finally(() => { clearTimeout(timer); clearTimeout(waiting); });
  }
  async function sayOne(id, mine) {
    const text = SPOKEN[id];
    let recording;
    try { recording = await store?.get(id); } catch { /* use the other voices */ }
    if (mine !== turn) return;
    if (recording?.text === text && await playRecording(recording.blob)) return;
    if (mine !== turn) return;
    if (await speak(text)) return;
    if (mine !== turn) return;
    await until(done => setTimeout(done, silenceMs));
  }
  function stop() {
    turn++;
    if (!interrupt) return; // nothing of ours is playing; leave the silent unlocking alone
    audio?.pause?.();
    synth?.cancel();
    interrupt();
    interrupt = null;
  }
  return {
    stop,
    /** Must be called from a tap: an iPad allows later sounds and speech only after this. */
    unlock() {
      audio.src = SILENCE;
      audio.play().catch(() => {});
      if (!synth) return;
      synth.getVoices();
      synth.speak(Object.assign(utterance(' '), { volume: 0 }));
    },
    async say(ids, onSentence) {
      stop();
      const mine = turn;
      for (const id of ids) {
        if (mine !== turn) return;
        onSentence?.(id);
        await sayOne(id, mine);
      }
    },
  };
}
