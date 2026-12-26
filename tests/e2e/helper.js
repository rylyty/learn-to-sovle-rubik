import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json',
};

export function serve(prefix = '/') {
  const server = http.createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/favicon.ico') { res.writeHead(204).end(); return; }
    try {
      if (!path.startsWith(prefix)) throw new Error('outside');
      const file = normalize(path.slice(prefix.length) || 'index.html');
      const body = await readFile(join(ROOT, file.endsWith('/') ? `${file}index.html` : file));
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => {
    resolve({
      origin: `http://127.0.0.1:${server.address().port}`,
      stop: () => { server.closeAllConnections(); server.close(); },
    });
  }));
}

/** Opens a page of this site. close() fails if the page logged an error or asked for anything outside. */
export async function openPage(path, {
  width = 1180, height = 820, prefix = '/', args = [], init, context: extra = {},
} = {}) {
  const site = await serve(prefix);
  const browser = await chromium.launch({ args });
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, reducedMotion: 'reduce', ...extra });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const problems = [];
  page.on('console', m => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', e => problems.push(String(e)));
  page.on('request', r => {
    const url = r.url();
    if (!url.startsWith(site.origin) && !/^(blob|data):/.test(url)) problems.push(`outside request: ${url}`);
  });
  if (init) await page.addInitScript(init.fn, init.arg);
  await page.goto(site.origin + prefix + path);
  return {
    page, context, site, problems,
    async close() {
      await browser.close();
      site.stop();
      if (problems.length) throw new Error(`Page problems:\n${problems.join('\n')}`);
    },
  };
}

/** Swipe a sticker with a real pointer. direction is on screen. */
export async function swipe(page, pos, normal, [dx, dy], scope = '') {
  const box = await page.locator(`${scope} [data-pos="${pos}"][data-normal="${normal}"]`).boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2);
  await page.mouse.move(x + dx, y + dy);
  await page.mouse.up();
}
