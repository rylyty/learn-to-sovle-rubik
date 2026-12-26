import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './helper.js';

const DONE = ['1', '2', '3a', '3b', '4', '5a', '5b', '6a', '6b', '7', '8a', '8b', '9a'];
const open = (partId, stage, more = {}) => openPage('tests/e2e/pages/app.html?screen=lesson', { init: {
  fn: raw => { if (!localStorage.getItem('rubik-progress')) localStorage.setItem('rubik-progress', raw); },
  arg: JSON.stringify({ version: 1, done: DONE.slice(0, DONE.indexOf(partId) < 0 ? 99 : DONE.indexOf(partId)), current: { partId, stage }, stuck: {}, ...more }),
} });

describe('stuck', { concurrency: 3 }, () => {
  test('from 9b, choosing two layers lands on the real cube of lesson 7', async () => {
    const s = await open('9b', 'myCube');
    try {
      await s.page.locator('[data-action="stuck"]').click();
      await s.page.locator('[data-stuck="twoLayers"]').waitFor();
      assert.ok((await s.page.evaluate(() => said)).includes('stuck.flip'));
      await s.page.locator('[data-action="speak"]').click();
      assert.equal((await s.page.evaluate(() => said)).filter(id => id === 'stuck.flip').length, 2);
      await s.page.locator('[data-stuck="twoLayers"]').click();
      await s.page.locator('.tab.active[data-stage="myCube"]').waitFor();
      assert.match(await s.page.locator('h1').textContent(), /Bài 7/);
    } finally { await s.close(); }
  });
  test("'none of these pictures' opens the same help", async () => {
    const s = await open('7', 'myCube');
    try {
      await s.page.locator('[data-case="none"]').click();
      await s.page.locator('[data-stuck="none"]').click();
      assert.match(await s.page.locator('h1').textContent(), /Bài 3/);
    } finally { await s.close(); }
  });
  test('the grown-up card appears the third time and then lets him go on', async () => {
    const s = await open('7', 'myCube', { stuck: { 7: 2 } });
    try {
      await s.page.locator('[data-action="stuck"]').click();
      await s.page.locator('[data-stuck="twoLayers"]').click();
      await s.page.locator('.grownup-card').waitFor();
      await s.page.locator('.grownup-card [data-action="next"]').click();
      assert.match(await s.page.locator('h1').textContent(), /Bài 3/);
    } finally { await s.close(); }
  });
  test('in the first lessons it simply starts the lesson again', async () => {
    const s = await open('2', 'try');
    try {
      await s.page.locator('[data-action="stuck"]').click();
      await s.page.locator('.tab.active[data-stage="watch"]').waitFor();
      assert.match(await s.page.locator('h1').textContent(), /Bài 2/);
      assert.ok((await s.page.evaluate(() => said)).includes('stuck.start'));
    } finally { await s.close(); }
  });
});
