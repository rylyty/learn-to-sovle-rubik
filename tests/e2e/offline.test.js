import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './helper.js';

test('under the published address it opens and teaches without a network', { timeout: 20000 }, async () => {
  const s = await openPage('', { prefix: '/learn-to-sovle-rubik/', init: {
    fn: raw => localStorage.setItem('rubik-progress', raw),
    arg: JSON.stringify({ version: 1, done: ['1', '2'], current: { partId: '3a', stage: 'watch' }, stuck: {} }),
  } });
  const { page } = s;
  try {
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    s.site.stop(); // the server is gone for good
    await page.reload();
    await page.locator('[data-action="start"]').click();
    await page.locator('.lesson-card.here').click();
    assert.match(await page.locator('h1').textContent(), /Bài 3/);
    await page.locator('[data-move="R"]').waitFor();
    // The browser itself reports the missing network; that is what is being tested.
    s.problems.splice(0, Infinity, ...s.problems.filter(p => !/Failed to load resource|ERR_/.test(p)));
  } finally { await s.close(); }
});
