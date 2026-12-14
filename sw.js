/* Genome offline worker.
   The app is one page, so it is served from the cache first and refreshed in the background:
   it opens instantly at the gym with no signal, and picks up a new version on the next launch. */
const SHELL = 'orbit-shell-v15', FONTS = 'orbit-fonts';
const INDEX = new URL('./', self.location).href;
const ASSETS = ['./', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'exercises/pull.webp', 'exercises/push.webp', 'exercises/legs.webp',
  'exercises/dumbbells.webp', 'exercises/bodyweight.webp', 'exercises/core.webp',
  'icons/maskable-192.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/favicon.svg',
  'vendor/supabase.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('orbit-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* serve the cached copy now, refresh it for next time */
async function fresh(e, cacheName, key, req) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(key, { ignoreSearch: true });
  const net = fetch(req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
    return res;
  }).catch(() => null);
  e.waitUntil(net);
  return hit || (await net) || Response.error();
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (r.mode === 'navigate' && u.origin === self.location.origin) {
    e.respondWith(fresh(e, SHELL, INDEX, new Request(INDEX, { cache: 'no-cache' })));
  } else if (u.origin === self.location.origin) {
    e.respondWith(fresh(e, SHELL, r, r));
  } else if (u.hostname === 'fonts.googleapis.com') {
    e.respondWith(fresh(e, FONTS, r, r));
  } else if (u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(c => c.match(r).then(hit => hit || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') c.put(r, res.clone());
      return res;
    }))));
  }
});
