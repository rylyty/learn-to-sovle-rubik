import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SPOKEN, LABELS } from '../../js/content/text.vi.js';
import { FACE_NAMES, moveSentenceIds } from '../../js/content/moves.js';
import { STAGES } from '../../js/cube/stages.js';
import { splitAlg } from '../../js/cube/cube.js';
import { sentenceTable } from '../../scripts/list-sentences.js';

const words = s => s.split(/\s+/).filter(w => /\p{L}/u.test(w)).length;
const say = move => moveSentenceIds(move).map(id => SPOKEN[id]);

test('spoken sentences number at most 80', () => assert.ok(Object.keys(SPOKEN).length <= 80, `${Object.keys(SPOKEN).length}`));
test('each spoken sentence has at most 15 words', () => {
  for (const [id, s] of Object.entries(SPOKEN)) assert.ok(words(s) > 0 && words(s) <= 15, `${id}: ${words(s)}`);
});
test('no text mentions a parent or a letter code', () => {
  for (const [id, s] of [...Object.entries(SPOKEN), ...Object.entries(LABELS)]) {
    assert.doesNotMatch(s, /(?<!\p{L})(bố|mẹ)(?!\p{L})/iu, id);
    assert.doesNotMatch(s, /(?<!\p{L})[RLUDFB][2']?(?!\p{L})/u, id);
  }
});
test('moves are spoken as side and direction', () => {
  assert.deepEqual(FACE_NAMES, { R: 'Phải', L: 'Trái', U: 'Trên', D: 'Dưới', F: 'Trước', B: 'Sau' });
  const want = {
    R: 'Phải lên', "R'": 'Phải xuống', "L'": 'Trái lên', L: 'Trái xuống',
    U: 'Trên sang trái', "U'": 'Trên sang phải', D: 'Dưới sang phải', "D'": 'Dưới sang trái',
    F: 'Trước nghiêng sang phải', "F'": 'Trước nghiêng sang trái',
    y: 'Xoay cả khối sang trái', "y'": 'Xoay cả khối sang phải', z2: 'Lật ngược cả khối, mặt trước vẫn nhìn con',
  };
  for (const [move, sentence] of Object.entries(want)) assert.deepEqual(say(move), [sentence]);
  assert.deepEqual(say('F2'), ['Trước nghiêng sang phải', 'hai lần']);
});
test('fixed sentences are worded as agreed', () => {
  assert.equal(SPOKEN['oops.direction'], 'Ồ, ngược chiều rồi! Con thử lại nhé.');
  assert.equal(SPOKEN['oops.side'], 'Ồ, chưa đúng mặt rồi!');
  assert.equal(SPOKEN['myCube.ask'], 'Khối của con giống hình nào?');
  assert.equal(SPOKEN['stuck.start'], 'Không sao đâu! Mình quay lại một chút nhé.');
  assert.equal(SPOKEN.star, 'Giỏi quá! Con được một ngôi sao!');
  assert.equal(SPOKEN['twist.warning'], 'Khối sẽ trông lộn xộn, đừng lo, con cứ làm tiếp nhé!');
});
test('every taught move has sentences', () => {
  for (const s of STAGES) for (const k of s.cases) for (const m of splitAlg(k.moves)) {
    for (const text of say(m)) assert.ok(text, m);
  }
});
test('the list for the parent is up to date', async () => {
  const file = await readFile(new URL('../../docs/cau-tieng-viet.md', import.meta.url), 'utf8');
  assert.equal(file, sentenceTable());
});
