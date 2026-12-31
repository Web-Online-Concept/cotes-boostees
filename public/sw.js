// Le site est toujours charge depuis Internet : seule une page de secours est gardee sur l'appareil.
const CACHE = 'cb-secours-1';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/hors-ligne.html', '/icones/192.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('/hors-ligne.html')));
  else if (new URL(e.request.url).pathname === '/icones/192.png') e.respondWith(fetch(e.request).catch(() => caches.match('/icones/192.png')));
});
