// Keeps a copy of the whole site on the iPad so it opens without internet.
// With internet the newest files win; the saved copy steps in when the network is slow or gone.
const CACHE = 'rubik-site';
const WAIT_MS = 3000;
const ASSETS = [
  './',
  'css/style.css',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'index.html',
  'js/content/lessons.js',
  'js/content/moves.js',
  'js/content/text.vi.js',
  'js/cube/cube.js',
  'js/cube/drag.js',
  'js/cube/sequences.js',
  'js/cube/stages.js',
  'js/cube/view.js',
  'js/lesson/player.js',
  'js/lesson/progress.js',
  'js/lesson/stuck.js',
  'js/main.js',
  'js/ui/app.js',
  'js/ui/celebrate.js',
  'js/ui/challenge.js',
  'js/ui/dom.js',
  'js/ui/grownup.js',
  'js/ui/home.js',
  'js/ui/lesson.js',
  'js/ui/picture.js',
  'js/ui/start.js',
  'js/ui/stuck.js',
  'js/voice/backup.js',
  'js/voice/recorder.js',
  'js/voice/store.js',
  'js/voice/voice.js',
  'manifest.webmanifest',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

async function newest(request, cache) {
  const response = await fetch(request.url, { cache: 'no-cache' });
  if (response.ok) await cache.put(request.url, response.clone());
  return response;
}
async function answer(event) {
  const cache = await caches.open(CACHE);
  const fresh = newest(event.request, cache);
  event.waitUntil(fresh.catch(() => {}));
  const late = new Promise(resolve => setTimeout(resolve, WAIT_MS));
  const first = await Promise.race([fresh.catch(() => null), late]);
  if (first?.ok) return first;
  return (await cache.match(event.request, { ignoreSearch: true })) ?? fresh;
}
self.addEventListener('fetch', event => {
  const { method, url } = event.request;
  if (method === 'GET' && url.startsWith(self.registration.scope)) event.respondWith(answer(event));
});
