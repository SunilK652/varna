// Service worker: caches the app shell and static files. It never caches API calls, orders or admin data.
const VERSION = 'v1';
const STATIC = 'static-' + VERSION;
const IMAGES = 'images-' + VERSION;
const SHELL = ['/offline.html', '/manifest.webmanifest', '/icons/icon-192.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(STATIC).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => ![STATIC, IMAGES].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // always live
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
    return;
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) { // hashed build files: cache first
    e.respondWith(caches.open(STATIC).then(async c => { const hit = await c.match(req); if (hit) return hit; const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; }));
    return;
  }
  if (url.pathname.startsWith('/uploads/')) { // photos: show cached, refresh in background
    e.respondWith(caches.open(IMAGES).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok) { c.put(req, res.clone()); trim(c, 80); } return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
async function trim(cache, max) { const keys = await cache.keys(); if (keys.length > max) await cache.delete(keys[0]); }
