// All recordings in one file, so they are not lost with the iPad's browser data.
const APP = 'rubik-voice', VERSION = 1;
export class BackupError extends Error {}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}
export async function exportBackup(recordings) {
  const items = await Promise.all(Object.entries(recordings).map(async ([id, { blob, text }]) =>
    ({ id, text, type: blob.type, data: toBase64(await blob.arrayBuffer()) })));
  return new Blob([JSON.stringify({ app: APP, version: VERSION, items })], { type: 'application/json' });
}
/** Checks the whole file before returning anything. */
export async function importBackup(file) {
  try {
    const { app, version, items } = JSON.parse(await file.text());
    if (app !== APP || version !== VERSION || !Array.isArray(items) || items.length === 0) throw new Error('not ours');
    return Object.fromEntries(items.map(({ id, text, type, data }) => {
      if (![id, text, type, data].every(v => typeof v === 'string') || !type.startsWith('audio/') || !data) throw new Error('bad item');
      return [id, { text, blob: new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type }) }];
    }));
  } catch (cause) { throw new BackupError('not a backup', { cause }); }
}
