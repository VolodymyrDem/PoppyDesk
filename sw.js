// Keeps the film (its video and first frames) once it has come, so the next visit plays at once, asking
// for none of it. Only the film: everything else goes to the network as usual. A new cut of the film
// (`?cut=`) gets a cache of its own, and the old one is let go.
let current = '';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || e.request.headers.has('range') || url.origin !== location.origin || !url.pathname.includes('/film/')) return;
  const name = 'film-' + (url.searchParams.get('cut') || '0');
  if (name !== current) {
    current = name;
    caches.keys().then(keys => keys.filter(k => k.startsWith('film-') && k !== name).forEach(k => caches.delete(k)));
  }
  e.respondWith(caches.open(name).then(async cache => {
    const kept = await cache.match(e.request);
    if (kept) return kept;
    const res = await fetch(e.request);
    if (res.ok) cache.put(e.request, res.clone());
    return res;
  }));
});
