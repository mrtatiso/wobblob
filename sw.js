// Primero la red, para tener siempre lo último. Sin red, lo que se guardó.
const CAJA = 'wobblob-1';
const TODO = ['./', 'estilo.css', 'varela-round.woff2', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'icono-180.png',
  'js/blober.js', 'js/filtro.js', 'js/formas.js', 'js/wobdoo.js', 'js/silabas.js', 'js/juego.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(TODO)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('wobblob-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
