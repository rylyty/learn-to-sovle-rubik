import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, swipe, traceArrow } from './helper.js';

let site, page;
before(async () => { site = await openPage('tests/e2e/pages/cube.html'); page = site.page; });
after(() => site.close());
beforeEach(() => page.evaluate(() => {
  view.showArrow(null); view.setLabels({}); view.setCube(cube.YELLOW_UP); swipes.length = 0; taps.length = 0;
}));

test('swiping up on the front-right sticker reports R and does not turn by itself', async () => {
  const before = await page.evaluate(() => shown());
  await swipe(page, [1, 0, 1], [0, 0, 1], [0, -90]);
  assert.deepEqual(await page.evaluate(() => swipes), ['R']);
  assert.deepEqual(await page.evaluate(() => shown()), before);
});
test('swiping the top row left reports U, and a tiny swipe reports nothing', async () => {
  await swipe(page, [0, 1, 1], [0, 0, 1], [-90, 0]);
  await swipe(page, [0, 1, 1], [0, 0, 1], [-10, 0]);
  assert.deepEqual(await page.evaluate(() => swipes), ['U']);
});
test('swiping during a turn reports nothing and the cube turns exactly once', async () => {
  await page.evaluate(() => { window.turning = view.play('R', { ms: 700 }); });
  assert.equal(await page.evaluate(() => view.isBusy()), true);
  await swipe(page, [0, 1, 1], [0, 0, 1], [-90, 0]);
  await page.evaluate(() => window.turning);
  const [seen, want] = await page.evaluate(() => [shown(), [...cube.applyMove(cube.YELLOW_UP, 'R')]]);
  assert.deepEqual(seen, want);
  assert.deepEqual(await page.evaluate(() => swipes), []);
  assert.equal(await page.evaluate(() => view.isBusy()), false);
});
test('replacing the cube in the middle of a turn wins', async () => {
  await page.evaluate(async () => { const t = view.play('R', { ms: 700 }); view.setCube(cube.YELLOW_UP); await t; });
  const [seen, want] = await page.evaluate(() => [shown(), [...cube.YELLOW_UP]]);
  assert.deepEqual(seen, want);
  assert.equal(await page.evaluate(() => view.isBusy()), false);
});
test('focus greys all other stickers', async () => {
  await page.evaluate(() => view.setCube(cube.YELLOW_UP, { focus: ['U.U', 'UF.F'] }));
  assert.equal(await page.locator('[data-color]:not(.dim)').count(), 2);
  assert.equal(await page.locator('[data-color].dim').count(), 52);
});
test('labels show the side names', async () => {
  await page.evaluate(() => view.setLabels({ R: 'Phải', U: 'Trên', F: 'Trước' }));
  assert.equal(await page.locator('[data-pos="1,0,0"]').textContent(), 'Phải');
  assert.equal(await page.locator('[data-pos="0,1,0"]').textContent(), 'Trên');
  assert.equal(await page.locator('[data-pos="0,0,1"]').textContent(), 'Trước');
});
test('tapping the big arrow for y reports y', async () => {
  await page.evaluate(() => view.showArrow('y'));
  await page.locator('.whole-arrow').click();
  assert.deepEqual(await page.evaluate(() => swipes), ['y']);
});
test('tapping a sticker reports it as a tap, not a swipe', async () => {
  await page.locator('[data-pos="0,1,0"]').click();
  assert.deepEqual(await page.evaluate(() => [swipes, taps]), [[], [[[0, 1, 0], [0, 1, 0]]]]);
});
test('a sideways swipe turns the whole cube when that is what the arrow asks', async () => {
  await page.evaluate(() => view.showArrow('y'));
  await swipe(page, [0, 0, 1], [0, 0, 1], [-90, 0]);
  await swipe(page, [0, 0, 1], [0, 0, 1], [90, 0]);
  await page.mouse.move(660, 500); await page.mouse.down(); await page.mouse.move(500, 505); await page.mouse.up();
  await page.evaluate(() => view.showArrow('z2'));
  await swipe(page, [0, 0, 1], [0, 0, 1], [90, 0]);
  assert.deepEqual(await page.evaluate(() => swipes), ['y', "y'", 'y', 'z2']);
});
test('the helping hand also appears for whole-cube turns', async () => {
  for (const move of ['y', "y'", 'z2', 'R']) {
    await page.evaluate(m => { view.showArrow(m); view.ghostHand(m); }, move);
    assert.equal(await page.locator('.ghost-hand').count(), 1, move);
  }
  await page.evaluate(() => view.ghostHand(null));
  assert.equal(await page.locator('.ghost-hand').count(), 0);
});
test('tracing any arrow as it is drawn makes exactly that move', async () => {
  for (const move of ['R', "R'", 'L', "L'", 'U', "U'", 'D', "D'", 'F', "F'"]) {
    for (const part of [1, 0.5]) {
      await page.evaluate(m => { swipes.length = 0; view.showArrow(m); }, move);
      await page.waitForTimeout(500); // the cube swings to show the side
      await traceArrow(page, { part });
      assert.deepEqual(await page.evaluate(() => swipes), [move], `${move} ${part}`);
    }
  }
});
test('drawing the circle the wrong way is noticed', async () => {
  await page.evaluate(() => view.showArrow('F'));
  await page.waitForTimeout(500);
  await swipe(page, [1, 1, 1], [0, 0, 1], [-150, 0]); // right to left over the top
  assert.deepEqual(await page.evaluate(() => swipes), ["F'"]);
});
test('a swipe from the middle is no circle, so the hand shows how', async () => {
  await page.evaluate(() => view.showArrow('F'));
  await page.waitForTimeout(500);
  const [x, y] = await page.evaluate(() => {
    const r = document.querySelector('[data-pos="0,0,1"]').getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  });
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y); await page.mouse.up();
  assert.deepEqual(await page.evaluate(() => swipes), []);
  assert.equal(await page.locator('.ghost-hand').count(), 1);
});
