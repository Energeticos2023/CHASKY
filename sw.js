/* ─────────────────────────────────────────────────────────────
   CHASKI — Service Worker
   RyC Contratistas Generales SAC · YACUSOL

   Sin este archivo la app NO se puede instalar en Android:
   Chrome exige manifest + service worker con handler de fetch.

   ⚠️ AL PUBLICAR UNA VERSIÓN NUEVA cambia la fecha de CACHE.
      Si no la cambias, los celulares seguirán mostrando la versión vieja.
   ───────────────────────────────────────────────────────────── */

const CACHE = 'chaski-2026-12-05-radar';

/* Esqueleto de la app: lo que hace falta para que abra sin señal. */
const SHELL = [
  './',
  './index.html',
  './search-core.js',
  './radar-ui.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      /* addAll falla entero si un archivo no existe. Vamos uno por uno
         para que un ícono faltante no rompa la instalación completa. */
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  /* Todo lo externo —SEACE, PerúContrata, prensa, las otras apps—
     va siempre a la red. Nunca lo cacheamos. */
  if (url.origin !== self.location.origin) return;

  /* RED PRIMERO, en todo lo propio.
     Es deliberado: oportunidades.json cambia a diario y una convocatoria
     vencida servida desde caché es peor que no abrir la app.
     El caché es solo la red de seguridad cuando no hay señal. */
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then(r =>
          r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)
        )
      )
  );
});
