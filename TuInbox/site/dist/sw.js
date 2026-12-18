// Lightweight PWA Service Worker for Tú Space (v=3d71).
// Never intercepts /api/, /webhooks/, /health or SSE streams; network-first for HTML, cache-first for immutable ?v= assets.
const CACHE_NAME = 'tuspace-static-v3d71';
const SHELL_URLS = ['/icon.svg?v=3d71', '/manifest.webmanifest?v=3d71', '/404.html'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(c => c.addAll(SHELL_URLS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('tuspace-static-') && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/webhooks') || url.pathname === '/health') return;

  // Immutable versioned assets or fonts/webp: cache-first for blazing repeat loads
  if (url.searchParams.has('v') || /\.(woff2|webp|png|svg)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {});
        }
        return res;
      }))
    );
    return;
  }

  // HTML navigations: always network-first so new deployments appear immediately
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(fetch(req).catch(() => caches.match('/404.html')));
  }
});
