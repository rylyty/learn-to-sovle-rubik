import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './helper.js';

let site, page;
before(async () => { site = await openPage('tests/e2e/pages/cube.html'); page = site.page; });
after(() => site.close());

test('a recording survives a page reload', async () => {
  await page.evaluate(async () => {
    const { openStore } = await import('/js/voice/store.js');
    await (await openStore()).put('star', { blob: new Blob(['abc'], { type: 'audio/mp4' }), text: 'x' });
  });
  await page.reload();
  const got = await page.evaluate(async () => {
    const { openStore } = await import('/js/voice/store.js');
    const r = await (await openStore()).get('star');
    return [await r.blob.text(), r.blob.type, r.text];
  });
  assert.deepEqual(got, ['abc', 'audio/mp4', 'x']);
});
test('replaceAll swaps everything at once', async () => {
  const ids = await page.evaluate(async () => {
    const { openStore } = await import('/js/voice/store.js');
    const s = await openStore();
    await s.put('old', { blob: new Blob(['1']), text: '1' });
    await s.replaceAll({ a: { blob: new Blob(['2']), text: '2' }, b: { blob: new Blob(['3']), text: '3' } });
    return [Object.keys(await s.all()), await s.get('old')];
  });
  assert.deepEqual(ids[0], ['a', 'b']);
  assert.equal(ids[1], undefined);
});
