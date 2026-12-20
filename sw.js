// Offline-Cache: Seite, Artikelliste und Barcode-Leser bleiben auch ohne Netz nutzbar.
const CACHE = 'inventur-scanner-v2';
const LIB = 'https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.8/dist/';
const FILES = ['./', 'index.html', 'artikel.json', 'manifest.webmanifest', 'icon.svg',
  LIB + 'iife/reader/index.js', LIB + 'reader/zxing_reader.wasm'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url;
  // Barcode-Leser (feste Version): Cache zuerst
  if (url.startsWith(LIB)) {
    e.respondWith(caches.match(url).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(url, copy)); }
      return r;
    })));
    return;
  }
  if (new URL(url).origin !== location.origin) return;
  // eigene Dateien: Netz zuerst (damit Updates ankommen), sonst Cache
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
