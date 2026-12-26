import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVoice } from '../../js/voice/voice.js';
import { SPOKEN } from '../../js/content/text.vi.js';

// Fakes stand in for the iPad's audio element and speech engine, which Node does not have.
function setup({ recorded = {}, vietnamese = true, broken = false, hangs = false } = {}) {
  const log = [];
  const audio = {
    pause() { log.push('pause'); },
    play() {
      log.push(`play:${this.src}`);
      if (broken) return Promise.reject(new Error('cannot play'));
      if (!hangs) setTimeout(() => this.onended?.(), 5);
      return Promise.resolve();
    },
  };
  const synth = {
    getVoices: () => (vietnamese ? [{ lang: 'en-US' }, { lang: 'vi-VN', name: 'Linh' }] : [{ lang: 'en-US' }]),
    speak(u) { log.push(`speak:${u.text}`); u.onstart?.(); setTimeout(() => u.onend?.(), 5); },
    cancel() { log.push('cancel'); },
  };
  const store = { get: async id => recorded[id] };
  const voice = createVoice({ store, audio, synth, silenceMs: 5, urlFor: blob => blob,
    utterance: text => ({ text }) });
  return { voice, log };
}
const rec = (id, blob = `rec-${id}`) => ({ blob, text: SPOKEN[id] });
const heard = log => log.filter(l => /^(play|speak):/.test(l));

test('plays recordings in order', async () => {
  const { voice, log } = setup({ recorded: { star: rec('star'), right: rec('right') } });
  await voice.say(['right', 'star']);
  assert.deepEqual(heard(log), ['play:rec-right', 'play:rec-star']);
});
test('a second say() stops the first and its remaining sentences never play', async () => {
  const { voice, log } = setup({ recorded: { star: rec('star'), right: rec('right'), 'count.1': rec('count.1') }, hangs: true });
  const first = voice.say(['right', 'star']);
  await new Promise(r => setTimeout(r, 10));
  voice.say(['count.1']);
  await first;
  await new Promise(r => setTimeout(r, 10));
  assert.deepEqual(heard(log), ['play:rec-right', 'play:rec-count.1']);
});
test('stop() ends a sentence that is playing', async () => {
  const { voice } = setup({ recorded: { right: rec('right') }, hangs: true });
  const done = voice.say(['right']);
  await new Promise(r => setTimeout(r, 10));
  voice.stop();
  await done;
});
test('a recording whose text changed is not played', async () => {
  const { voice, log } = setup({ recorded: { star: { blob: 'old', text: 'Câu cũ' } } });
  await voice.say(['star']);
  assert.deepEqual(heard(log), [`speak:${SPOKEN.star}`]);
});
test('no recording and no Vietnamese voice still resolves in silence', async () => {
  const { voice, log } = setup({ vietnamese: false });
  await voice.say(['star']);
  assert.deepEqual(heard(log), []);
});
test('a playback error falls through to the synth', async () => {
  const { voice, log } = setup({ recorded: { star: rec('star') }, broken: true });
  await voice.say(['star']);
  assert.deepEqual(heard(log), ['play:rec-star', `speak:${SPOKEN.star}`]);
});
test('a store that fails does not break the lesson', async () => {
  const voice = createVoice({ store: { get: async () => { throw new Error('gone'); } }, audio: {}, synth: null, silenceMs: 1 });
  await voice.say(['star']);
});
test('tells which sentence is being said', async () => {
  const { voice } = setup({ vietnamese: false });
  const told = [];
  await voice.say(['right', 'star'], id => told.push(id));
  assert.deepEqual(told, ['right', 'star']);
});
test('the first tap speaks and plays silently, and leaving the screen does not cancel it', () => {
  const { voice, log } = setup();
  voice.unlock();
  voice.stop();
  assert.equal(log.filter(l => l.startsWith('play:data:audio/wav')).length, 1);
  assert.equal(log.filter(l => l.startsWith('speak:')).length, 1);
  assert.ok(!log.includes('cancel') && !log.includes('pause'), log.join());
});
test('a speech engine that never starts gives way to silence', async () => {
  const synth = { getVoices: () => [{ lang: 'vi-VN' }], speak() {}, cancel() {} };
  const voice = createVoice({ store: null, audio: {}, synth, silenceMs: 1, startMs: 10, utterance: text => ({ text }) });
  const began = Date.now();
  await voice.say(['star']);
  assert.ok(Date.now() - began < 500);
});
