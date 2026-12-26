// Shows one screen at a time and keeps his progress.
import { loadProgress, saveProgress } from '../lesson/progress.js';
import * as start from './start.js';
import * as home from './home.js';
import * as lesson from './lesson.js';
import * as stuck from './stuck.js';
import * as challenge from './challenge.js';
import * as grownup from './grownup.js';

const SCREENS = { start, home, lesson, stuck, challenge, grownup };

/** speed: multiplies the length of every turn; tests use a small number. */
export function createApp(root, { voice, store, storage, speed = 1 }) {
  let leave = null;
  const app = {
    voice, store, speed,
    progress: loadProgress(storage),
    save(progress) { app.progress = progress; saveProgress(storage, progress); },
    show(screen, params = {}) {
      leave?.();
      voice.stop();
      root.replaceChildren();
      leave = SCREENS[screen].mount(root, app, params) ?? null;
    },
  };
  return app;
}
