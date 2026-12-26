# learn-to-sovle-rubik

**Bé học rubik**: an iPad web page that teaches a young child to solve a 3x3 Rubik's cube, step by step, in Vietnamese. He watches a move, tries it on the screen, then does it on his real cube.

- Plain HTML, CSS and JavaScript modules. No build step and nothing to install.
- Recordings and progress stay on the iPad. Never add recordings or a backup file to this repository: it is public.

## Changing things

- All Vietnamese text is in `js/content/text.vi.js`. After changing a spoken sentence, run `npm run sentences`; the recording area then asks for that sentence again.
- A new file must also be added to the list in `sw.js`, or it will be missing offline. A test checks this.
- Look at it locally: `npx http-server` and open the address it prints.
- Tests: `npm run test:unit` and `npm run test:e2e` (the second needs Playwright with Chromium).

## Publishing

GitHub: Settings, Pages, "Deploy from a branch", branch `main`, folder `/ (root)`.

## Checklist on the real iPad

1. Open the page in Safari, then Share, "Add to Home Screen" ("Thêm vào Màn hình chính"). Open it from the new icon.
2. Tap "Bắt đầu", go to "Các bài học", and hold the microphone button for 3 seconds.
3. Record one sentence. Close the app, open it again, and play it.
4. Play it once more in silent mode. Then check that a sentence you have not recorded is spoken by the iPad's own Vietnamese voice.
5. In a lesson, swipe the cube in "Thử". Try both ways of holding the iPad.
6. Turn on airplane mode, close the app, and open it again.
7. Save a backup, then restore it.
8. Record the remaining sentences and save a final backup outside the iPad.
