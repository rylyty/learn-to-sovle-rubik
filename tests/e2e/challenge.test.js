import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './helper.js';

const ALL = ['1', '2', '3a', '3b', '4', '5a', '5b', '6a', '6b', '7', '8a', '8b', '9a', '9b'];
const open = (screen, done = ALL, challenge = 0) => openPage(`tests/e2e/pages/app.html?screen=${screen}`, { init: {
  fn: raw => localStorage.setItem('rubik-progress', raw),
  arg: JSON.stringify({ version: 1, done, current: { partId: done.at(-1), stage: 'watch' }, stuck: {}, challenge }),
} });
const act = name => `[data-action="${name}"]`;
const level = n => `[data-level="${n}"]`;
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('rubik-progress')));
const GOALS = ['flower', 'cross', 'corners', 'middle', 'yellowCross', 'yellowEdges', 'yellowCorners', 'twist'].map(s => `goal.${s}`);

describe('challenge', { concurrency: 3 }, () => {
  test('is locked before lesson 9 and open after', async () => {
    const a = await open('home', ALL.slice(0, -1)), b = await open('home');
    try {
      assert.equal(await a.page.locator(act('challenge')).isDisabled(), true);
      await b.page.locator(act('challenge')).click();
      assert.equal(await b.page.locator('[data-level]').count(), 3);
    } finally { await a.close(); await b.close(); }
  });
  test('level 1 shows pictures and arrows through all eight stages', async () => {
    const { page, close } = await open('challenge');
    try {
      await page.locator(level(1)).click();
      await page.locator(act('next')).click(); // after scrambling
      await page.locator('[data-case="midRight"]').click();
      await page.locator('[data-move="R"]').waitFor();
      await page.locator(act('next')).click();
      for (let i = 0; i < 8; i++) {
        await page.locator(`.progress-dots .now:nth-child(${i + 1})`).waitFor();
        await page.locator('[data-case="goal"]').click();
      }
      await page.locator('.celebrate').waitFor();
      assert.equal((await saved(page)).challenge, 1);
    } finally { await close(); }
  });
  test('level 2 shows no arrows and speaks one hint per stage', async () => {
    const { page, close } = await open('challenge');
    try {
      await page.locator(level(2)).click();
      await page.locator(act('next')).click();
      for (let i = 0; i < 8; i++) {
        await page.locator(`.progress-dots .now:nth-child(${i + 1})`).waitFor();
        assert.equal(await page.locator('[data-move], [data-case]').count(), 0);
        assert.equal(await page.locator('.goal-picture .cube-view').count(), 1);
        if (i === 0) {
          await page.locator(act('speak')).click();
          assert.equal((await page.evaluate(() => said)).filter(id => id === 'goal.flower').length, 2);
          await page.evaluate(() => said.pop());
        }
        await page.locator(act('done')).click();
      }
      await page.locator('.celebrate').waitFor();
      assert.deepEqual((await page.evaluate(() => said)).filter(id => id.startsWith('goal.')), ['goal.2', ...GOALS]);
      assert.equal((await saved(page)).challenge, 2);
    } finally { await close(); }
  });
  test('level 3 shows only the solved cube', async () => {
    const { page, close } = await open('challenge');
    try {
      await page.locator(level(3)).click();
      await page.locator(act('next')).click();
      await page.evaluate(() => { said.length = 0; });
      await page.locator('.goal-picture .cube-view').waitFor();
      assert.equal(await page.locator('[data-move], [data-case], .progress-dots').count(), 0);
      assert.deepEqual(await page.evaluate(() => said), []);
      await page.locator(act('done')).click();
      await page.locator('.celebrate').waitFor();
      assert.equal((await saved(page)).challenge, 3);
    } finally { await close(); }
  });
  test('stuck comes back to the matching stage of the challenge, not to a lesson', async () => {
    const { page, close } = await open('challenge');
    try {
      await page.locator(level(1)).click();
      await page.locator(act('next')).click();
      await page.locator(act('stuck')).click();
      await page.locator('[data-stuck="whiteCross"]').click();
      await page.locator('.progress-dots .now:nth-child(3)').waitFor();
      await page.locator('[data-case="whiteR"]').waitFor();
      assert.equal((await saved(page)).current.partId, '9b');
    } finally { await close(); }
  });
  test('stuck at level 3 goes on with the hints of level 2', async () => {
    const { page, close } = await open('challenge');
    try {
      await page.locator(level(3)).click();
      await page.locator(act('next')).click();
      await page.locator(act('stuck')).click();
      await page.locator('[data-stuck="twoLayers"]').click();
      await page.locator('.progress-dots .now:nth-child(5)').waitFor();
      assert.equal(await page.locator('[data-case]').count(), 0);
    } finally { await close(); }
  });
});
