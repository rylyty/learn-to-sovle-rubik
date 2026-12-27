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

/** Trace the arrow on the front exactly as it is drawn, with a real pointer. part: how much of it, 0 to 1. */
export async function traceArrow(page, { scope = '.cube-view.interactive', part = 1 } = {}) {
  const points = await page.evaluate(([where, share]) => {
    const middle = (x, y) => {
      const r = document.querySelector(`${where} [data-pos="${x},${y},1"][data-normal="0,0,1"]`).getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    };
    const [a, b, c, d] = [middle(-1, 1), middle(1, 1), middle(-1, -1), middle(1, -1)];
    const path = document.querySelector(`${where} .side-arrow path`);
    const length = path.getTotalLength() * share;
    return Array.from({ length: 25 }, (_, i) => {
      const p = path.getPointAtLength((length * i) / 24);
      const u = (p.x - 50) / 200, v = (p.y - 50) / 200; // sticker middles lie at 50 and 250
      return [0, 1].map(k => (1 - v) * ((1 - u) * a[k] + u * b[k]) + v * ((1 - u) * c[k] + u * d[k]));
    });
  }, [scope, part]);
  await page.mouse.move(...points[0]);
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...p);
  await page.mouse.up();
}
