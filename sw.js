/* Keeps the pocket app (app.html) working without internet. It answers for that page only. */
const NAME = 'kodea-pocket-3', OWN = ['app.html', 'assets/js/live.js', 'assets/css/pocket.css', 'assets/css/fonts.css', 'assets/fonts/alexandria-arabic.woff2', 'assets/fonts/alexandria-latin.woff2', 'assets/fonts/inter-latin.woff2', 'assets/img/favicon_192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAME).then((c) => c.addAll(OWN)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((n) => n.startsWith('kodea-pocket-') && n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const page = e.request.mode === 'navigate', key = page ? new URL('app.html', registration.scope).href : e.request;
  e.respondWith(caches.open(NAME).then(async (c) => {
    const kept = await c.match(key), fresh = fetch(e.request).then((r) => { if (r.ok) c.put(key, r.clone()); return r; });
    if (!kept) return fresh; // first time: from the network
    e.waitUntil(fresh.catch(() => {})); return kept; // after that: at once from here, refreshed for the next visit
  }));
});
