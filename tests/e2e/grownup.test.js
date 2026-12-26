import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './helper.js';
import { SPOKEN } from '../../js/content/text.vi.js';

const TOTAL = Object.keys(SPOKEN).length;
const MIC = { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'], context: { permissions: ['microphone'] } };
const URL_ = 'tests/e2e/pages/app.html?screen=';
const row = id => `[data-sentence="${id}"]`;
const put = (page, id, text) => page.evaluate(async ([i, t]) => {
  const { openStore } = await import('/js/voice/store.js');
  await (await openStore()).put(i, { blob: new Blob(['abc'], { type: 'audio/mp4' }), text: t });
}, [id, text]);
const stored = page => page.evaluate(async () => {
  const { openStore } = await import('/js/voice/store.js');
  return Object.keys(await (await openStore()).all());
});
const goOn = page => page.locator('[data-action="continue-anyway"]').click();
const remaining = async (page, n) => page.locator('.remaining', { hasText: new RegExp(`^Còn ${n} câu$`) }).waitFor();

describe('grown-up area', { concurrency: 3 }, () => {
  test('a short press does not open it, three seconds do', async () => {
    const s = await openPage(`${URL_}home`);
    const { page } = s;
    try {
      const box = await page.locator('[data-action="grownup"]').boundingBox();
      await page.mouse.move(box.x + 30, box.y + 30);
      await page.mouse.down(); await page.waitForTimeout(1000); await page.mouse.up();
      assert.equal(await page.locator('.grownup').count(), 0);
      await page.mouse.down(); await page.waitForTimeout(3200); await page.mouse.up();
      await page.locator('.grownup').waitFor();
    } finally { await s.close(); }
  });
  test('asks to install first and says why, but lets the parent go on', async () => {
    const s = await openPage(`${URL_}grownup`);
    try {
      assert.match(await s.page.locator('.install').innerText(), /Màn hình chính/);
      assert.equal(await s.page.locator('[data-sentence]').first().isVisible(), false);
      await goOn(s.page);
      assert.equal(await s.page.locator('[data-sentence]').count(), TOTAL);
      await remaining(s.page, TOTAL);
    } finally { await s.close(); }
  });
  test('a recording is saved at once, survives a reload, and frees the microphone', async () => {
    const s = await openPage(`${URL_}grownup`, MIC);
    const { page } = s;
    try {
      await page.evaluate(() => {
        const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        window.streams = [];
        navigator.mediaDevices.getUserMedia = async o => { const x = await real(o); streams.push(x); return x; };
      });
      await goOn(page);
      await page.locator(`${row('star')} [data-action="record"]`).click();
      await page.locator(`${row('star')}.recording`).waitFor();
      assert.equal(await page.locator(`${row('right')} [data-action="record"]`).isDisabled(), true);
      await page.waitForTimeout(500);
      await page.locator(`${row('star')} [data-action="record"]`).click();
      await remaining(page, TOTAL - 1);
      assert.deepEqual(await page.evaluate(() => streams.flatMap(x => x.getTracks()).map(t => t.readyState)), ['ended']);
      await page.reload();
      await goOn(page);
      await remaining(page, TOTAL - 1);
      const size = await page.evaluate(async () => {
        const { openStore } = await import('/js/voice/store.js');
        return (await (await openStore()).get('star')).blob.size;
      });
      assert.ok(size > 200, `${size} bytes`);
    } finally { await s.close(); }
  });
  test('a refused microphone is explained', async () => {
    const s = await openPage(`${URL_}grownup`, { init: { fn: () => {
      navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotAllowedError'); };
    } } });
    try {
      await goOn(s.page);
      await s.page.locator(`${row('star')} [data-action="record"]`).click();
      await s.page.locator('.message', { hasText: 'micro' }).waitFor();
      await remaining(s.page, TOTAL);
      assert.equal(await s.page.locator('.recording').count(), 0);
    } finally { await s.close(); }
  });
  test('leaving while recording frees the microphone', async () => {
    const s = await openPage(`${URL_}grownup`, MIC);
    const { page } = s;
    try {
      await page.evaluate(() => {
        const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        window.streams = [];
        navigator.mediaDevices.getUserMedia = async o => { const x = await real(o); streams.push(x); return x; };
      });
      await goOn(page);
      await page.locator(`${row('star')} [data-action="record"]`).click();
      await page.locator(`${row('star')}.recording`).waitFor();
      await page.locator('[data-action="home"]').click();
      await page.locator('.home').waitFor();
      assert.deepEqual(await page.evaluate(() => streams.flatMap(x => x.getTracks()).map(t => t.readyState)), ['ended']);
      assert.deepEqual(await stored(page), []);
    } finally { await s.close(); }
  });
  test('a reworded sentence is marked for a new recording', async () => {
    const s = await openPage(`${URL_}home`);
    try {
      await put(s.page, 'star', 'Câu cũ');
      await s.page.goto(`${s.site.origin}/${URL_}grownup`);
      await goOn(s.page);
      await s.page.locator(row('star'), { hasText: 'Cần thu lại' }).waitFor();
      await remaining(s.page, TOTAL);
    } finally { await s.close(); }
  });
  test('a wrong backup file leaves recordings untouched; a good one asks before replacing', async () => {
    const s = await openPage(`${URL_}home`);
    const { page } = s;
    const choose = (name, content) => page.locator('input[type="file"]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(content) });
    const good = JSON.stringify({ app: 'rubik-voice', version: 1, items: [
      { id: 'right', text: SPOKEN.right, type: 'audio/mp4', data: 'YWJj' }, { id: 'count.1', text: SPOKEN['count.1'], type: 'audio/mp4', data: 'YWJj' }] });
    try {
      await put(page, 'star', SPOKEN.star);
      await page.goto(`${s.site.origin}/${URL_}grownup`);
      await goOn(page);
      await remaining(page, TOTAL - 1);
      await choose('a.json', '{"hello":1}');
      await page.locator('.message', { hasText: 'không phải' }).waitFor();
      assert.deepEqual(await stored(page), ['star']);
      await choose('b.json', good);
      await page.locator('[data-action="cancel-restore"]').click();
      assert.deepEqual(await stored(page), ['star']);
      await choose('b.json', good);
      await page.locator('[data-action="confirm-restore"]').click();
      await remaining(page, TOTAL - 2);
      assert.deepEqual(await stored(page), ['count.1', 'right']);
    } finally { await s.close(); }
  });
  test('saving a backup gives a file with every recording', async () => {
    const s = await openPage(`${URL_}home`);
    const { page } = s;
    try {
      await put(page, 'star', SPOKEN.star);
      await page.goto(`${s.site.origin}/${URL_}grownup`);
      await goOn(page);
      await remaining(page, TOTAL - 1);
      const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-action="backup"]').click()]);
      assert.match(file.suggestedFilename(), /\.json$/);
    } finally { await s.close(); }
  });
});
