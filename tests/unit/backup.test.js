import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportBackup, importBackup, BackupError } from '../../js/voice/backup.js';

const bytes = n => Uint8Array.from({ length: n }, (_, i) => (i * 31) % 256);
test('a backup keeps every id, text and byte', async () => {
  const recordings = {
    star: { blob: new Blob([bytes(100000)], { type: 'audio/mp4' }), text: 'Giỏi quá!' },
    right: { blob: new Blob([bytes(3)], { type: 'audio/webm;codecs=opus' }), text: 'Đúng rồi!' },
  };
  const back = await importBackup(await exportBackup(recordings));
  assert.deepEqual(Object.keys(back), ['star', 'right']);
  for (const [id, r] of Object.entries(recordings)) {
    assert.equal(back[id].text, r.text);
    assert.equal(back[id].blob.type, r.blob.type);
    assert.deepEqual(new Uint8Array(await back[id].blob.arrayBuffer()), new Uint8Array(await r.blob.arrayBuffer()));
  }
});
test('wrong files are refused', async () => {
  const good = { id: 'star', text: 'x', type: 'audio/mp4', data: 'YWJj' };
  const file = o => new Blob([typeof o === 'string' ? o : JSON.stringify(o)]);
  const bad = [
    'xin chào', '{"app":"rubik-voice"', '', 'null', { app: 'other', version: 1, items: [good] },
    { app: 'rubik-voice', version: 2, items: [good] }, { app: 'rubik-voice', version: 1 },
    { app: 'rubik-voice', version: 1, items: [] },
    { app: 'rubik-voice', version: 1, items: [good, { ...good, data: '***' }] },
    { app: 'rubik-voice', version: 1, items: [{ ...good, text: 5 }] },
    { app: 'rubik-voice', version: 1, items: [null] },
    { app: 'rubik-voice', version: 1, items: [{ ...good, type: 'text/html' }] },
  ];
  for (const b of bad) await assert.rejects(importBackup(file(b)), BackupError, JSON.stringify(b));
});
