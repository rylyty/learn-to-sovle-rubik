import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, swipe, traceArrow } from './helper.js';

const at = (partId, stage, done = []) => ({
  fn: raw => { if (!localStorage.getItem('rubik-progress')) localStorage.setItem('rubik-progress', raw); },
  arg: JSON.stringify({ version: 1, done, current: { partId, stage }, stuck: {} }),
});
const APP = 'tests/e2e/pages/app.html';
const act = name => `[data-action="${name}"]`;
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('rubik-progress')));

// Where to put the finger on the screen for each arrow.
const SWIPES = {
  R: [[1, 0, 1], [0, 0, 1], [0, -80]], "R'": [[1, 0, 1], [0, 0, 1], [0, 80]],
  U: [[0, 1, 1], [0, 0, 1], [-80, 0]], "U'": [[0, 1, 1], [0, 0, 1], [80, 0]],
  F: [[0, 1, 1], [0, 1, 0], [80, 25]], "F'": [[0, 1, 1], [0, 1, 0], [-80, -25]],
  L: [[-1, 0, 1], [0, 0, 1], [0, 80]], "L'": [[-1, 0, 1], [0, 0, 1], [0, -80]],
};
async function followArrow(page) {
  const arrow = page.locator('[data-move]');
  await page.waitForTimeout(480); // the cube swings to show the side
  if (!(await arrow.isVisible())) return; // the exercise ended meanwhile
  const move = await arrow.getAttribute('data-move');
  if ('yz'.includes(move[0])) { await arrow.click(); return; }
  await traceArrow(page);
}
async function followUntil(page, selector) {
  for (let i = 0; i < 40; i++) {
    if (await page.locator(selector).first().isVisible()) return;
    if (await page.locator('.cube-view.interactive:not(.turning) [data-move]').isVisible()) await followArrow(page);
    await page.waitForTimeout(60);
  }
  throw new Error(`never reached ${selector}`);
}

describe('screens', { concurrency: 3 }, () => {
test('the real page starts, opens lesson 1 and shows Vietnamese only', async () => {
  const s = await openPage('');
  try {
    assert.equal(await s.page.locator('html').getAttribute('lang'), 'vi');
    await s.page.locator(act('start')).click();
    await s.page.locator('.lesson').waitFor();
    assert.match(await s.page.locator('h1').textContent(), /Bài 1: Làm quen/);
    const text = await s.page.locator('body').innerText();
    assert.doesNotMatch(text, /(?<!\p{L})([RLUDFB][2']?|Next|Start|Stuck|undefined|null)(?!\p{L})/u);
  } finally { await s.close(); }
});
test('part 4 can be completed from Watch to star by swiping and picking pictures', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('4', 'watch', ['1', '2', '3a', '3b']) });
  const { page } = s;
  try {
    await page.locator(`${act('next')}.ready`).click();
    await followUntil(page, '[data-case]');
    assert.deepEqual(await page.locator('[data-case]').evaluateAll(n => n.map(x => x.dataset.case)), ['goal', 'match', 'none']);
    await page.locator('[data-case="match"]').click();
    await page.locator('[data-move="F2"]').waitFor();
    await page.locator(act('next')).click();
    await page.locator('[data-case="goal"]').click();
    await page.locator('.celebrate').waitFor();
    assert.ok((await page.evaluate(() => said)).includes('star'));
    const p = await saved(page);
    assert.ok(p.done.includes('4'));
    assert.deepEqual(p.current, { partId: '5a', stage: 'watch' });
    await page.locator(`.celebrate ${act('next')}`).click();
    await page.locator('.home').waitFor();
    assert.equal(await page.locator('.lesson-card.starred').count(), 4);
  } finally { await s.close(); }
});
test('a wrong swipe shows the oops sentence and the cube returns', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('5a', 'try') });
  const { page } = s;
  const colors = () => page.locator('.cube-view.interactive .sticker').evaluateAll(n => n.map(x => x.dataset.color).join());
  try {
    await page.locator('[data-move="R"]').waitFor();
    await page.waitForTimeout(480);
    const before = await colors();
    await swipe(page, ...SWIPES["R'"]);
    await page.getByText('Ồ, ngược chiều rồi! Con thử lại nhé.').waitFor();
    await page.locator('.cube-view.interactive:not(.turning)').waitFor();
    await page.waitForTimeout(150);
    assert.equal(await colors(), before);
    assert.equal(await page.locator('[data-move="R"]').count(), 1);
  } finally { await s.close(); }
});
test('lesson 1 is played by tapping', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('1', 'try') });
  const { page } = s;
  const tap = async pos => {
    await page.waitForTimeout(600);
    await page.locator(`.cube-view.interactive .sticker[data-pos="${pos}"]`).first().click();
  };
  try {
    for (const pos of ['0,0,1', '0,1,0', '1,0,0', '-1,0,0', '0,-1,0', '0,0,1']) await tap(pos);
    await page.waitForTimeout(600);
    await page.locator('.sticker[data-pos="0,1,1"][data-normal="0,0,1"]').click();
    await page.waitForTimeout(600);
    await page.locator('.sticker[data-pos="1,1,1"][data-normal="0,0,1"]').click();
    await page.locator('[data-case="goal"]').waitFor();
  } finally { await s.close(); }
});
test('white corners ask whether the corner is home', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('5b', 'myCube') });
  const { page } = s;
  const copyMagic = async () => {
    for (const m of ['R', 'U', "R'", "U'"]) {
      await page.locator(`[data-move="${m}"]`).waitFor();
      await page.locator(act('next')).click();
    }
  };
  try {
    await page.locator('[data-case="whiteU"]').click();
    await copyMagic();
    await page.locator('[data-case="no"]').click();
    await copyMagic();
    await page.locator('[data-case="yes"]').click();
    await page.locator('[data-case="whiteU"]').waitFor();
  } finally { await s.close(); }
});
test('reload resumes the same part and stage', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('7', 'watch') });
  const { page } = s;
  try {
    await page.locator(`${act('next')}.ready`).click();
    await page.locator('.tab.active[data-stage="try"]').waitFor();
    await page.reload();
    await page.locator('.tab.active[data-stage="try"]').waitFor();
    assert.match(await page.locator('h1').textContent(), /Bài 7/);
  } finally { await s.close(); }
});
test('a locked lesson does not open', async () => {
  const s = await openPage(`${APP}?screen=home`, { init: at('3a', 'watch', ['1', '2']) });
  const { page } = s;
  try {
    assert.equal(await page.locator('.lesson-card').count(), 9);
    await page.locator('.lesson-card').nth(6).click({ force: true });
    assert.equal(await page.locator('.lesson').count(), 0);
    await page.locator('.lesson-card').nth(0).click();
    assert.match(await page.locator('h1').textContent(), /Bài 1/);
    assert.equal((await saved(page)).current.partId, '3a', 'looking back keeps his place');
  } finally { await s.close(); }
});
test('skipping practice needs a three-second hold', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('4', 'try') });
  const { page } = s;
  try {
    const box = await page.locator(act('skip-try')).boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
    assert.equal(await page.locator('[data-case]').count(), 0);
    await page.mouse.down(); await page.waitForTimeout(3200); await page.mouse.up();
    await page.locator('[data-case="goal"]').waitFor();
  } finally { await s.close(); }
});
for (const [width, height] of [[1180, 820], [820, 1180]]) {
  test(`everything fits and is big enough to touch at ${width}x${height}`, async () => {
    const views = [['start'], ['home'], ['lesson', '4', 'watch'], ['lesson', '5a', 'try'], ['lesson', '3b', 'myCube']];
    for (const [screen, part = '3a', stage = 'watch'] of views) {
      const s = await openPage(`${APP}?screen=${screen}`, { width, height, init: at(part, stage, ['1', '2']) });
      try {
        await s.page.waitForTimeout(300);
        const bad = await s.page.evaluate(() => {
          const out = [];
          const root = document.documentElement;
          if (root.scrollWidth > innerWidth) out.push('scrolls sideways');
          for (const b of document.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (r.width === 0) continue;
            if (r.width < 60 || r.height < 60) out.push(`${b.dataset.action ?? b.className} ${r.width}x${r.height}`);
            if (r.left < 0 || r.right > innerWidth + 1) out.push(`${b.dataset.action ?? b.className} off screen`);
            if (document.querySelector('.lesson') && r.bottom > innerHeight + 1) out.push(`${b.dataset.action ?? b.dataset.case} below screen`);
          }
          return out;
        });
        assert.deepEqual(bad, [], `${screen} ${part} ${stage}`);
      } finally { await s.close(); }
    }
  });
}
test('repeating the sentence in Watch waits for it instead of skipping ahead', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('2', 'watch') });
  const { page } = s;
  try {
    await page.waitForFunction(() => window.app?.voice);
    await page.evaluate(() => {
      // A slow voice whose old sentence ends as soon as a new one begins, like the real one.
      let end = () => {};
      app.voice.say = () => { end(); return new Promise(r => { end = r; setTimeout(r, 1500); }); };
      app.show('lesson', { partId: '2', stage: 'watch' });
    });
    await page.locator('[data-move="R"]').waitFor();
    await page.waitForTimeout(1000);
    await page.locator(act('speak')).click();
    await page.waitForTimeout(900);
    assert.equal(await page.locator('[data-move="R"]').count(), 1);
    await page.locator('[data-move="R\'"]').waitFor();
  } finally { await s.close(); }
});
test('from his real cube he can go back to Watch and return', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('7', 'myCube') });
  const { page } = s;
  try {
    await page.locator('[data-case="line"]').waitFor();
    await page.locator('.tab[data-stage="watch"]').click();
    await page.locator('.tab.active[data-stage="watch"]').waitFor();
    await page.locator('.tab[data-stage="myCube"]').click();
    await page.locator('[data-case="line"]').waitFor();
  } finally { await s.close(); }
});
test('he cannot jump ahead with the tabs', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('7', 'watch') });
  try {
    assert.equal(await s.page.locator('.tab[data-stage="myCube"]').isDisabled(), true);
  } finally { await s.close(); }
});
test('all of lesson 2 can be practiced by following the arrows', async () => {
  const s = await openPage(`${APP}?screen=lesson`, { init: at('2', 'try') });
  try {
    await followUntil(s.page, '[data-case="goal"]');
    const oops = await s.page.evaluate(() => said.filter(id => id.startsWith('oops')));
    assert.deepEqual(oops, []);
  } finally { await s.close(); }
});
});
