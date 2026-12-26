import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
async function filesUnder(dir) {
  const entries = await readdir(new URL(`${dir}/`, root), { withFileTypes: true, recursive: true });
  return entries.filter(e => e.isFile()).map(e => `${e.parentPath}/${e.name}`.split('/learn-to-sovle-rubik/').at(-1).replace(root.pathname, '').replace(/\/+/g, '/'));
}
const siteFiles = async () => [...(await Promise.all(['js', 'css', 'icons'].map(filesUnder))).flat(), 'index.html', 'manifest.webmanifest'];

test('the offline list holds every file of the site and nothing else', async () => {
  const list = JSON.parse((await read('sw.js')).match(/const ASSETS = (\[[^\]]*\])/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));
  assert.deepEqual([...list].sort(), ['./', ...await siteFiles()].sort());
});
test('no file asks for anything outside, or from the top of the address', async () => {
  for (const path of [...(await siteFiles()).filter(f => !f.endsWith('.png')), 'sw.js']) {
    const text = await read(path);
    assert.doesNotMatch(text, /https?:\/\/(?!www\.w3\.org)|['"(]\/\//, path);
    assert.doesNotMatch(text, /(?:src|href|from|import|url)\s*[=(:]?\s*['"(]\/(?!\/)/, path);
  }
});
test('the manifest is ready for the Home Screen', async () => {
  const m = JSON.parse(await read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.lang, 'vi');
  assert.equal(m.start_url, './');
  for (const { src, sizes } of m.icons) {
    const png = await readFile(new URL(src, root));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes);
  }
  const html = await read('index.html');
  for (const need of ['apple-touch-icon', 'manifest.webmanifest', 'apple-mobile-web-app-title']) assert.ok(html.includes(need), need);
});
