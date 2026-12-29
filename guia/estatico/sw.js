// Guarda la guía para abrirla sin señal. Siempre intenta primero la red.
const CAJA = 'guia-v1';
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copia = res.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(r, copia))); }
    return res;
  }).catch(async () => (await caches.match(r, { ignoreSearch: true })) || Response.error()));
});
