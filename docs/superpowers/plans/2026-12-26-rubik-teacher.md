# Vietnamese Rubik's Cube Teacher Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An iPad web page that teaches a 7-year-old, mostly alone, to solve a real 3x3 cube, in Vietnamese and in his parent's voice.

**Architecture:** A static page of plain JavaScript modules, no build step. A pure cube model and pure lesson data drive everything; screens only display them. Recordings live in IndexedDB, progress in localStorage, and a service worker makes it work offline.

**Tech Stack:** HTML, CSS 3D transforms, ES modules, Node 22 built-in test runner, the pre-installed Playwright (Chromium). No npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-26-rubik-teacher-design.md`

## Global Constraints

- Target: iPad 11th gen, Safari. Landscape 1180x820 first; portrait 820x1180 must also work. Touch targets at least 60px.
- All on-screen and spoken text is Vietnamese and comes only from `js/content/text.vi.js`. He is "con". Never "bố" or "mẹ". Letter codes (R U R') never appear on screen.
- Every move is shown as side name + direction + arrow. Names belong to positions, not colors. "Trước" always faces him.
- No timers, scores or ways to lose.
- No outside requests of any kind; no accounts or analytics. Recordings and progress never leave the iPad. No personal names in the repository.
- Colors: white opposite yellow, green opposite blue, red opposite orange. Yellow up + green front means orange right.
- Commands: unit `node --test "tests/unit/*.test.js"`; browser `node --test "tests/e2e/*.test.js"`. Browser tests load Playwright with `createRequire(import.meta.url)('playwright')`, use `hasTouch: true`, and start their own static server on a free port through `tests/e2e/helper.js`.

## Review Focus

- He swipes again while a turn is still animating: the extra swipe is ignored and the cube never goes out of step. (Task 3)
- He taps Next or replay while a sentence is playing: the old one stops; two voices never overlap. (Task 6)
- Saved progress is missing or damaged: the page opens at lesson 1 instead of a blank screen. (Task 5)
- The microphone is refused, or a wrong file is chosen as a backup: a clear Vietnamese message appears and existing recordings are untouched. (Task 9)
- A sentence is reworded after it was recorded: it is listed as needing a new recording, and the old audio is not played with the new text. (Tasks 6 and 9)

## File Structure

| File | Responsibility |
|---|---|
| `index.html`, `css/style.css` | Page shell and look |
| `js/cube/cube.js` | Cube state and turning (pure) |
| `js/cube/sequences.js` | The taught sequences |
| `js/cube/stages.js` | Picture cases and goals for each solving stage |
| `js/cube/view.js`, `js/cube/drag.js` | 3D cube, arrows, labels; swipe to move |
| `js/content/text.vi.js`, `js/content/moves.js` | Every sentence; move to sentence and arrow |
| `js/content/lessons.js` | Lessons and parts |
| `js/lesson/player.js`, `js/lesson/progress.js` | Lesson state machine; saved progress |
| `js/voice/store.js`, `js/voice/voice.js`, `js/voice/recorder.js`, `js/voice/backup.js` | Recordings, playback, recording, backup |
| `js/ui/*.js` | `app`, `home`, `lesson`, `stuck`, `challenge`, `grownup` screens |
| `manifest.webmanifest`, `sw.js`, `.nojekyll`, `icons/` | Install and offline |

---

### Task 1: Cube model and taught sequences

**Files:** Create `package.json` (`"type":"module"`, `private`, scripts `test:unit`, `test:e2e`, `sentences`), `js/cube/cube.js`, `js/cube/sequences.js`. Test: `tests/unit/cube.test.js`.

**Interfaces (produces):**
- Positions and normals are `[x,y,z]`: x right, y up, z front, each -1, 0 or 1. Colors: `'white' 'yellow' 'green' 'blue' 'red' 'orange'`.
- `solved(): Cube` (white up, green front, red right); `YELLOW_UP: Cube` = `applyAlg(solved(),'z2')`. Cubes are immutable.
- `applyMove(cube, move: string): Cube`, `applyAlg(cube, alg: string): Cube`, `inverse(alg): string`, `equals(a,b): boolean`. Moves: `R L U D F B x y z` with optional `'` or `2`; standard directions.
- `colorAt(cube, piece: string, face: string): Color`; piece is its faces, e.g. `colorAt(c,'UFR','F')`, `colorAt(c,'F','F')` for a center.
- `stickers(cube): {pos, normal, color}[]` (54); `scramble(length = 25, rng = Math.random): string`.
- `sequences.js`: `MAGIC="R U R' U'"`, `MIRROR="L' U' L U"`, `MIDDLE_RIGHT="U R U R' U' y L' U' L U"`, `MIDDLE_LEFT="U' L' U' L U y' R U R' U'"`, `YELLOW_CROSS="F R U R' U' F'"`, `YELLOW_EDGES="R U R' U R U2 R'"`, `YELLOW_CORNERS="U R U' L' U R' U' L"`, `TWIST="R U R' U' R U R' U'"`.

- [ ] **Step 1: Write the failing tests**

```js
test('every move four times returns to start', () => {
  for (const m of 'RLUDFBxyz') assert.ok(equals(applyAlg(solved(), `${m} ${m} ${m} ${m}`), solved()));
});
test('directions are standard', () => {
  assert.equal(colorAt(applyMove(solved(),'R'),'UR','U'), 'green');  // front goes up
  assert.equal(colorAt(applyMove(solved(),'U'),'UL','L'), 'green');  // front goes left
  assert.equal(colorAt(applyMove(solved(),'F'),'FR','R'), 'white');  // top tilts right
});
test('yellow up, green front, orange right', () => {
  assert.deepEqual(['U','F','R'].map(f => colorAt(YELLOW_UP,f,f)), ['yellow','green','orange']);
});
test('magic move six times returns to start, not sooner', () => {
  let c = solved();
  for (let i = 1; i <= 6; i++) { c = applyAlg(c, MAGIC); assert.equal(equals(c, solved()), i === 6); }
});
test('inverse undoes a scramble', () => {
  const s = scramble();
  assert.ok(equals(applyAlg(applyAlg(solved(), s), inverse(s)), solved()));
});
```

- [ ] **Step 2:** Run the unit command. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement both files. A clockwise turn of a face is seen from outside that face; `x y z` follow `R U F`.
- [ ] **Step 4:** Run the unit command. Expected: PASS.
- [ ] **Step 5:** Commit `add cube model and taught sequences`.

---

### Task 2: Picture cases that solve any cube

**Files:** Create `js/cube/stages.js`. Test: `tests/unit/stages.test.js`.

**Interfaces:**
- Consumes: Task 1.
- Produces: `STAGES: Stage[]` in the order below, `stageById(id)`, and `chooseCase(stage, cube): {prep: string, case: Case} | {prep: string, done: true}`.
- `Stage = {id, hold: 'yellowUp'|'whiteUp', prepare: string[], goal(cube): boolean, goalPicture: Picture, cases: Case[]}`
- `Case = {id, match(cube): boolean, moves: string, repeat?: 'untilHome', picture: Picture}`
- `Picture = {setup: string, focus: string[]}`: `setup` is applied to a solved cube in the stage's hold; `focus` lists stickers as `'UFR.F'`. All others are drawn grey.

`prepare` is what he may turn freely while looking for a match (whole cube `y`, top `U`, bottom `D`). `chooseCase` tries the goal first, then cases in table order, each over all combinations of `prepare` moves, doing nothing first.

A petal is a white sticker facing up on a top edge. "Home" means its colors are those of the centers it touches, in any rotation. "Right" means each sticker matches its center.

| Stage (prepare) | Goal | Cases in order: condition -> moves |
|---|---|---|
| `flower` (U y) | 4 petals | `midRight`: FR white on F, UR no petal -> `R`; `midLeft`: FL white on F, UL no petal -> `L'`; `bottomDown`: DF white on D, UF no petal -> `F2`; `topSide`: UF white on F -> `F`; `bottomSide`: DF white on F, UF no petal -> `F'` |
| `cross` (U y) | 4 bottom edges right | `match`: UF petal and its F sticker equals the front center -> `F2` |
| `corners` (U y) | bottom layer right | UFR is the corner whose home is DFR: `whiteR` white on R (1 repeat), `whiteU` white on U (3), `whiteF` white on F (5) -> `MAGIC`, `untilHome`; then `trapped`: DFR contains white and is not right -> `MAGIC` once |
| `middle` (U y) | two layers right | `goRight`: UF front matches F center, top matches R center -> `MIDDLE_RIGHT`; `goLeft`: top matches L center -> `MIDDLE_LEFT`; `trapped`: FR has no yellow and is not right -> `MIDDLE_RIGHT` |
| `yellowCross` (U) | 4 top edges yellow up | `dot`: none up; `corner`: only UB and UL up; `line`: only UR and UL up -> all `YELLOW_CROSS` |
| `yellowEdges` (U y) | 4 top edges right | `adjacent`: only UR and UB right; `opposite`: only UF and UB right -> both `YELLOW_EDGES` |
| `yellowCorners` (y) | 4 top corners home | `one`: only UFR home; `none`: none home -> both `YELLOW_CORNERS` |
| `twist`, hold `whiteUp` (D) | solved | `notYet`: DFR yellow sticker not on D -> `TWIST` |

Between `yellowCorners` and `twist` he turns the cube so green is in front, then `z2`. This exact table solved 1,600 of 1,600 random cubes in a prototype.

- [ ] **Step 1: Write the failing tests**

```js
test('picking pictures solves 300 random cubes', () => {
  const rng = seeded(1);                         // small seeded generator in the test file
  for (let n = 0; n < 300; n++) {
    let c = applyAlg(YELLOW_UP, scramble(25, rng));
    for (const stage of STAGES) {
      if (stage.id === 'twist') { while (colorAt(c,'F','F') !== 'green') c = applyMove(c,'y'); c = applyMove(c,'z2'); }
      let steps = 0;
      for (;;) {
        const pick = chooseCase(stage, c);
        c = applyAlg(c, pick.prep);
        if (pick.done) break;
        assert.ok(++steps <= 10, stage.id);
        c = runCase(c, pick.case);               // test helper: honours repeat 'untilHome', max 5
      }
    }
    assert.ok(equals(c, solved()));
  }
});
test('each picture shows its own case and no other in that stage', () => {
  for (const s of STAGES) for (const k of s.cases) {
    const base = s.hold === 'whiteUp' ? solved() : YELLOW_UP;
    const c = applyAlg(base, k.picture.setup);
    assert.deepEqual(s.cases.filter(o => o.match(c)).map(o => o.id), [k.id], `${s.id}/${k.id}`);
    assert.ok(!s.goal(c));
  }
});
test('white corner repeats are 1, 3 and 5', () => { /* apply MAGIC to each picture's cube until DFR is right */
  assert.deepEqual(repeatsFor('whiteR','whiteU','whiteF'), [1, 3, 5]);
});
```

- [ ] **Step 2:** Run the unit command. Expected: FAIL, `stages.js` not found.
- [ ] **Step 3:** Implement. Start each `setup` from the inverse of the case's moves and adjust until the picture test passes. `focus` contains only the stickers named in the condition plus the centers they are compared with.
- [ ] **Step 4:** Run the unit command. Expected: PASS in under 60 seconds.
- [ ] **Step 5:** Commit `add picture cases for every stage`.

---

### Task 3: 3D cube he can swipe

**Files:** Create `js/cube/view.js`, `js/cube/drag.js`, `css/style.css`, `tests/e2e/helper.js`, `tests/e2e/pages/cube.html` (test-only page exposing `window.view`). Tests: `tests/unit/drag.test.js`, `tests/e2e/view.test.js`.

**Interfaces:**
- Consumes: `stickers`, `applyMove`.
- Produces: `dragToMove(pos, normal, direction): string | null`; `direction` is the 3D unit vector of the swipe along that sticker's face. Middle slices return `null`.
- `createView(container, {interactive = false, onSwipe}): View` with `setCube(cube, {focus?: string[]})`, `play(move, {ms = 900}): Promise<void>`, `showArrow(move | null)`, `setLabels({[face]: string})`, `highlight(face | null)`, `ghostHand(move | null)`, `flash(kind: 'right'|'wrong')`, `isBusy(): boolean`, `destroy()`. `onSwipe(move)` reports the attempt; the view never turns by itself.
- `helper.js`: `openPage(path, {width = 1180, height = 820}): {page, close}`, which fails the test on any console error or outside request.

Rules: 54 sticker elements carry `data-pos` and `data-normal`. All arrows are drawn over the front face, matching the spec's naming table: `R` up on the right column, `U` left along the top row, `D` right along the bottom row, `F` curved to the right. `2` adds "x2". Whole-cube moves (`y`, `y'`, `z2`) use a larger arrow around the cube, and tapping that arrow reports the move. The resting angle shows Front, Top and Right; for `L` moves it swings to show Left; for `D` moves it tilts to show Bottom; Front stays visible always. Dragging beside the cube looks around and springs back on release.

- [ ] **Step 1: Write the failing tests**

```js
// unit
assert.equal(dragToMove([1,0,1],[0,0,1],[0,1,0]), 'R');
assert.equal(dragToMove([1,0,1],[0,0,1],[0,-1,0]), "R'");
assert.equal(dragToMove([-1,0,1],[0,0,1],[0,-1,0]), 'L');
assert.equal(dragToMove([0,1,1],[0,0,1],[-1,0,0]), 'U');
assert.equal(dragToMove([0,-1,1],[0,0,1],[1,0,0]), 'D');
assert.equal(dragToMove([0,1,1],[0,1,0],[1,0,0]), 'F');
assert.equal(dragToMove([0,0,1],[0,0,1],[0,1,0]), null);
```

Browser tests: `swiping up on the front-right sticker reports R`; `swiping during play() reports nothing and the final stickers equal applyMove once`; `focus greys all other stickers`; `labels show Phải, Trên, Trước`; `tapping the big arrow for y reports y`.

- [ ] **Step 2:** Run both commands. Expected: FAIL, modules not found.
- [ ] **Step 3:** Implement `dragToMove` using the axis `normal x direction`; its layer is `pos` along that axis. Implement the view with CSS 3D transforms. Convert a screen swipe to the closer of the face's two directions as projected on screen; ignore swipes shorter than 24px.
- [ ] **Step 4:** Run both commands. Expected: PASS. Take a screenshot of each arrow and check by eye that it points the way the layer turns.
- [ ] **Step 5:** Commit `add swipeable 3D cube with arrows and side names`.

---

### Task 4: Vietnamese sentences

**Files:** Create `js/content/text.vi.js`, `js/content/moves.js`, `scripts/list-sentences.js`, `docs/cau-tieng-viet.md` (generated). Test: `tests/unit/text.test.js`.

**Interfaces (produces):** `SPOKEN: {[id]: string}` (recorded), `LABELS: {[id]: string}` (screen only), `FACE_NAMES = {R:'Phải',L:'Trái',U:'Trên',D:'Dưới',F:'Trước',B:'Sau'}`, `moveSentenceIds(move): string[]`.

Fixed wording:

| Moves | Sentence |
|---|---|
| `R` / `R'` | Phải lên / Phải xuống |
| `L'` / `L` | Trái lên / Trái xuống |
| `U` / `U'` | Trên sang trái / Trên sang phải |
| `D` / `D'` | Dưới sang phải / Dưới sang trái |
| `F` / `F'` | Trước nghiêng sang phải / Trước nghiêng sang trái |
| any `2` | the clockwise sentence, then "hai lần" |
| `y` / `y'` / `z2` | Xoay cả khối sang trái / Xoay cả khối sang phải / Lật ngược cả khối, mặt trước vẫn nhìn con |

| Id | Sentence |
|---|---|
| `oops.direction` | Ồ, ngược chiều rồi! Con thử lại nhé. |
| `oops.side` | Ồ, chưa đúng mặt rồi! |
| `myCube.ask` | Khối của con giống hình nào? |
| `stuck.start` | Không sao đâu! Mình quay lại một chút nhé. |
| `star` | Giỏi quá! Con được một ngôi sao! |
| `twist.warning` | Khối sẽ trông lộn xộn, đừng lo, con cứ làm tiếp nhé! |

The other ids: an intro and a goal sentence per lesson part, one sentence per picture case where the picture is not enough, one "prepare" sentence per stage, one hint per challenge stage, and counting `count.1` to `count.5`. At most 15 words each.

- [ ] **Step 1: Write failing tests:** `spoken sentences number at most 80`; `each has at most 15 words`; `no text contains bố, mẹ or a letter code` (`/\b[RLUDFB](2|')?\b/`); `every move used in sequences and stages has sentence ids that exist`; `docs/cau-tieng-viet.md is up to date with SPOKEN`.
- [ ] **Step 2:** Run the unit command. Expected: FAIL.
- [ ] **Step 3:** Write the sentences and the script (`npm run sentences`), which writes a table grouped by lesson for the parent to read.
- [ ] **Step 4:** Run `npm run sentences`, then the unit command. Expected: PASS.
- [ ] **Step 5:** Commit `add Vietnamese sentences`. **Send `docs/cau-tieng-viet.md` to the parent for review.** Work continues meanwhile, but nothing is recorded until they agree.

---

### Task 5: Lessons, lesson engine and progress

**Files:** Create `js/content/lessons.js`, `js/lesson/player.js`, `js/lesson/progress.js`. Tests: `tests/unit/lessons.test.js`, `tests/unit/player.test.js`, `tests/unit/progress.test.js`.

**Interfaces:**
- Consumes: Tasks 1, 2, 4.
- Produces: `LESSONS: {number, titleId, parts: Part[]}[]`; `Part = {id, introId, goalId, watch: Step[], tries: Step[][], myCube: {stageId, goal?(cube)} | {confirm: Picture} | null}`; `Step = {start?: string, move: string, sayIds: string[]} | {find: string, sayIds: string[]}` (`find` = tap a named face, center, edge or corner).
- `createPlayer(part, {onEvent}): Player` with `state(): {stage: 'watch'|'try'|'myCube'|'done', step, cube, arrow: string|null, ghost: boolean}`, `next()`, `swipe(move): 'right'|'wrongDirection'|'wrongSide'`, `tap(target): 'right'|'wrongSide'`, `replay()`, `skipTry()`, `choose(id | 'goal' | 'none')`. Events: `say`, `turn`, `undo`, `stuck`, `finished`.
- `loadProgress(storage): Progress`, `saveProgress(storage, p)`, `Progress = {version: 1, done: string[], current: {partId, stage}, stuck: {[partId]: number}}`.

| Lesson | Parts | Real-cube step |
|---|---|---|
| 1 Làm quen | `1` | Confirm: yellow center found |
| 2 Xoay | `2` | Confirm: turned each side; ends by asking him to scramble it |
| 3 Bông hoa trắng | `3a` first petals, `3b` all four | `flower`; `3a` stops at 2 petals |
| 4 Dấu cộng trắng | `4` | `cross` |
| 5 Góc trắng | `5a` magic move, `5b` all corners | `corners`; `5a` stops at 1 corner |
| 6 Tầng giữa | `6a` right, `6b` left | `6a` none, because practicing without a matching edge would break his white layer; `6b` `middle` |
| 7 Dấu cộng vàng | `7` | `yellowCross` |
| 8 Về đúng nhà | `8a` edges, `8b` corners | `yellowEdges`, `yellowCorners` |
| 9 Hoàn thành! | `9a` screen practice, `9b` finish | `9a` none; `9b` `twist` |

Every case of a part's stage appears in one of its own or an earlier part's `tries`. `9a` counts repeats aloud and plays `twist.warning` first.

- [ ] **Step 1: Write the failing tests**

```js
test('wrong direction is undone and explained', () => {
  const p = playerAtTry(['R']); const before = p.state().cube;
  assert.equal(p.swipe("R'"), 'wrongDirection');
  assert.equal(p.swipe('U'), 'wrongSide');
  assert.ok(equals(p.state().cube, before));
  assert.equal(p.state().ghost, true);            // after two misses
  assert.equal(p.swipe('R'), 'right');
});
test('a half turn accepts two quarter turns either way', () => {
  for (const m of ['F', "F'"]) { const p = playerAtTry(['F2']); p.swipe(m); p.swipe(m); assert.equal(p.state().stage, 'myCube'); }
});
test('damaged or missing progress starts at lesson 1', () => {
  for (const raw of [null, '{', '{"version":9}', '{"version":1,"current":{"partId":"zz"}}'])
    assert.equal(loadProgress(fakeStorage(raw)).current.partId, '1');
});
```

Also: `replaying every part's tries with the expected moves reaches myCube or done`; `every sentence id exists`; `every case is practiced before it is asked for`; `choose('none') emits stuck`; `choose('goal') finishes`; `progress resumes at the saved part and stage`; `loadProgress and saveProgress survive a storage that throws`.

- [ ] **Step 2:** Run the unit command. Expected: FAIL.
- [ ] **Step 3:** Implement. The player has no page or voice code.
- [ ] **Step 4:** Run the unit command. Expected: PASS.
- [ ] **Step 5:** Commit `add lessons, lesson engine and saved progress`.

---

### Task 6: Voice playback

**Files:** Create `js/voice/store.js`, `js/voice/voice.js`. Tests: `tests/unit/voice.test.js`, `tests/e2e/store.test.js`.

**Interfaces (produces):**
- `openStore(): Promise<Store>` (IndexedDB `rubik-voice`) with `get(id)`, `put(id, {blob, text})`, `all(): Promise<{[id]: {blob, text}}>`, `replaceAll(map)` in one transaction.
- `createVoice({store, audio, synth}): Voice` with `unlock()`, `say(ids: string[]): Promise<void>`, `stop()`. Resolves even when nothing can be played.

Use one shared `<audio>` element, unlocked in the "Bắt đầu" tap. Use a recording only when its saved `text` equals the current sentence; otherwise use a `vi` voice at rate 0.9; otherwise wait 1.5 seconds so pictures keep their pace.

- [ ] **Step 1: Write failing tests** with fake audio and synth: `plays recordings in order`; `a second say() stops the first and its remaining sentences never play`; `a recording whose text changed is not played`; `no recording and no Vietnamese voice still resolves`; `a playback error falls through to the synth`. Browser: `a blob survives a page reload`.
- [ ] **Step 2:** Run both commands. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run both commands. Expected: PASS.
- [ ] **Step 5:** Commit `add voice playback with fallback`.

---

### Task 7: Start, home and lesson screens

**Files:** Create `index.html`, `js/ui/app.js`, `js/ui/home.js`, `js/ui/lesson.js`; extend `css/style.css`. Test: `tests/e2e/lesson.test.js`.

**Interfaces:**
- Consumes: `createView`, `createPlayer`, `createVoice`, progress functions.
- Produces: `createApp(root, deps)`; `app.show(screen: 'start'|'home'|'lesson'|'stuck'|'challenge'|'grownup', params)`; each screen module exports `mount(root, app, params): () => void` (returns its cleanup). Controls carry `data-action`: `start`, `again`, `stuck`, `next`, `speak`, `skip-try`; pictures carry `data-case`.

Layout is the spec's sketch. Home shows the 9 lessons as a path with stars; finished and current lessons open, later ones are locked. A lesson earns its star when all its parts are done. In My cube, the prepare sentence is shown first, then up to 6 pictures (the goal, the cases, "Không giống hình nào"); after a pick, its moves play as Watch steps he copies, then it asks again. `untilHome` cases ask "Góc trắng về nhà chưa?" with two pictures after each repeat. `skip-try` needs a 3-second hold.

- [ ] **Step 1: Write failing browser tests:** `start opens lesson 1 and shows Vietnamese only`; `part 4 can be completed from Watch to star by swiping and picking pictures`; `a wrong swipe shows the oops sentence and the cube returns`; `reload resumes the same part and stage`; `a locked lesson does not open`; `at 1180x820 and 820x1180 nothing scrolls sideways and all controls are at least 60px`.
- [ ] **Step 2:** Run the browser command. Expected: FAIL.
- [ ] **Step 3:** Implement. Bright, friendly style; reduced motion turns off the celebration's movement.
- [ ] **Step 4:** Run the browser command. Expected: PASS. View screenshots of start, home and all three lesson stages in both orientations.
- [ ] **Step 5:** Commit `add start, home and lesson screens`.

---

### Task 8: "Con bị kẹt"

**Files:** Create `js/lesson/stuck.js`, `js/ui/stuck.js`. Tests: `tests/unit/stuck.test.js`, `tests/e2e/stuck.test.js`.

**Interfaces (produces):** `STUCK_OPTIONS: {id, picture: Picture, partId}[]`, `resolveStuck(progress, optionId): {progress, partId, showGrownupCard: boolean}`.

Options in order: two layers done -> `7`; white layer -> `6b`; white cross -> `5b`; white flower -> `4`; none -> `3b`. He continues at My cube of that part. Stars are never removed. If he was in lesson 9, he is first told to turn white back to the bottom. The third Stuck from the same part of lessons 7 to 9 shows the grown-up card and resets that count.

The card, in Vietnamese: some cubes cannot be solved by turning because a corner was twisted or a piece popped out; take the cube apart gently, starting from an edge of a layer turned 45 degrees, rebuild it solved, scramble by turning, and start again from the white flower.

- [ ] **Step 1: Write failing tests:** each option's part; `stars are kept`; `third time in part 7 shows the card, second does not`; `three times in part 5b never does`; browser: `opening Stuck in 9b and choosing two layers lands in part 7, My cube`.
- [ ] **Step 2:** Run both commands. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run both commands. Expected: PASS.
- [ ] **Step 5:** Commit `add stuck recovery`.

---

### Task 9: Grown-up area, recording and backup

**Files:** Create `js/voice/recorder.js`, `js/voice/backup.js`, `js/ui/grownup.js`. Tests: `tests/unit/backup.test.js`, `tests/e2e/grownup.test.js`.

**Interfaces (produces):** `createRecorder(): {start(): Promise<void>, stop(): Promise<Blob>}`, throwing `RecorderError` with `code: 'denied'|'unsupported'`; `exportBackup(recordings): Promise<Blob>`; `importBackup(file): Promise<recordings>`, throwing `BackupError`. The backup is JSON: `{app: 'rubik-voice', version: 1, items: [{id, text, type, data}]}` with base64 audio.

Behavior: opens after holding a corner button for 3 seconds. Lists every sentence with record, listen, redo, and "Còn N câu". Sentences whose text changed show "Cần thu lại". Each recording is saved at once. The microphone is released after every sentence. Prefer `audio/mp4`, then `audio/webm`. If the page is not opened from the Home Screen, first show how to install it and why; "Vẫn tiếp tục" goes on anyway. Request persistent storage on the first recording. Backup uses the share sheet when it accepts files, otherwise a download. Restore validates the whole file before replacing anything and asks for confirmation when recordings exist.

- [ ] **Step 1: Write failing tests:** `backup round trip keeps every id, text and byte`; `text files, damaged JSON and other apps' JSON throw BackupError`; browser with Chromium's fake microphone: `a 1-second hold does not open the area, a 3-second hold does`; `record, reload, and the count is one lower`; `refused microphone shows a Vietnamese message`; `a bad backup leaves recordings untouched`; `changed text shows Cần thu lại`.
- [ ] **Step 2:** Run both commands. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run both commands. Expected: PASS.
- [ ] **Step 5:** Commit `add parent recording area and backup`.

---

### Task 10: Final challenge

**Files:** Create `js/ui/challenge.js`; modify `js/ui/home.js`, `js/lesson/progress.js` (add `challenge: 0|1|2|3`, default 0, highest level completed). Test: `tests/e2e/challenge.test.js`.

Unlocks after lesson 9. He scrambles his own cube, then goes through all 8 stages in order. Level 1: pictures, arrows and voice. Level 2: one spoken hint per stage plus the goal picture; no arrows or move steps. Level 3: only the final solved picture and a "Con làm được rồi!" button. Stuck is available at every level and returns to the challenge's matching stage, not the lessons. Each level completed gives a larger celebration.

- [ ] **Step 1: Write failing tests:** `locked before lesson 9, open after`; `level 1 shows arrows`; `level 2 shows none and speaks one hint per stage`; `level 3 shows neither`; `progress saved before this field existed still loads`; `Stuck returns to the challenge`.
- [ ] **Step 2:** Run both commands. Expected: FAIL.
- [ ] **Step 3:** Implement, reusing the lesson screen's My cube part for level 1.
- [ ] **Step 4:** Run both commands. Expected: PASS.
- [ ] **Step 5:** Commit `add final challenge`.

---

### Task 11: Install, offline and publishing

**Files:** Create `manifest.webmanifest`, `sw.js`, `.nojekyll`, `icons/` (180, 192, 512px PNG); modify `index.html`, `README.md`. Tests: `tests/unit/offline.test.js`, `tests/e2e/offline.test.js`.

`sw.js` holds an `ASSETS` list, stores all of it on install, and serves network first with a 3-second limit, then the saved copy, so updates arrive without a version ritual. All paths are relative, because the page lives at `/learn-to-sovle-rubik/`.

- [ ] **Step 1: Write failing tests:** `ASSETS lists every file under js, css and icons plus index.html and the manifest`; `no file refers to an outside address or a path starting with /`; browser: `served under /learn-to-sovle-rubik/, then offline, a reload still opens and lesson 3a runs`.
- [ ] **Step 2:** Run both commands. Expected: FAIL.
- [ ] **Step 3:** Implement. The README gets: what it is, how to run the tests, and the iPad checklist from Step 5.
- [ ] **Step 4:** Run both commands in full. Expected: PASS.
- [ ] **Step 5:** Commit `add install, offline use and iPad checklist`. The checklist for the parent, on the real iPad: add to Home Screen; record one sentence, close, reopen, play it; hear it with the silent switch on; swipe in Try; airplane mode; both orientations; save and restore a backup.
- [ ] **Step 6:** Ask the parent before merging to `main` and before turning on GitHub Pages (deploy from branch `main`, folder `/`). Afterwards, open the public address and confirm that it loads.
