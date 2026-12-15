'use strict';
// Funzionamento offline: prima la rete (così si vede sempre l'ultima versione),
// se la rete manca o è troppo lenta si usa la copia salvata sul telefono.
const CACHE = 'fgs-schemi-v11';
const BASE = ['./', 'index.html', 'app.js', 'app.css', 'config.js', 'schemi.json', 'manifest.webmanifest', 'stemma.png', 'icona.png', 'icona-192.png', 'apple-touch-icon.png',
  'fonts/barlow-400-latin.woff2', 'fonts/barlow-500-latin.woff2', 'fonts/barlow-600-latin.woff2',
  'fonts/barlow-condensed-600-latin.woff2', 'fonts/barlow-condensed-700-latin.woff2'];
const ATTESA_MAX = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  e.respondWith(reteOCopia(req, url));
});

async function reteOCopia(req, url) {
  const cache = await caches.open(CACHE);
  const chiave = url.origin + url.pathname; // schemi.json?t=… e simili: una sola copia
  const rete = fetch(req).then(r => { if (r.ok) cache.put(chiave, r.clone()); return r; });
  let copia = await cache.match(chiave, { ignoreSearch: true });
  if (!copia && req.mode === 'navigate') copia = await cache.match(new URL('index.html', self.registration.scope).href, { ignoreSearch: true });
  if (!copia) return rete.catch(() => Response.error());
  const lenta = new Promise(r => setTimeout(() => r(copia), ATTESA_MAX));
  return Promise.race([rete, lenta]).catch(() => copia);
}
