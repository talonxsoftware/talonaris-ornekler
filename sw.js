// Yalnız ?indir ile indirilen örnekleri internetsiz açar. İndirmeyi ve sürüm yenilemeyi vitrin.js yapar; burada telefondaki kopya, yoksa ağ.
const ON = 'talonaris-vitrin-';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/surum.json') || e.request.cache === 'reload') return;   // 'reload': vitrin.js yeni sürümü indiriyor, telefondaki eskiyi verme
  e.respondWith((async () => {
    for (const a of (await caches.keys()).filter((k) => k.startsWith(ON))) {
      const y = await (await caches.open(a)).match(e.request, { ignoreSearch: true, ignoreVary: true });
      if (y) return y;
    }
    return fetch(e.request);
  })());
});
