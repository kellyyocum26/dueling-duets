/* Dueling Duets Admin service worker: works offline, loads fast, updates itself. */
const VERSION = '20261211142101';
const CORE = `ddadmin-core-${VERSION}`;
const RUNTIME = `ddadmin-runtime-${VERSION}`;
const PRECACHE = ["/admin", "/admin/login", "/admin/dashboard", "/admin/analytics", "/runtime.js", "/preact.min.umd.js", "/offline.html", "/admin/manifest.webmanifest", "/admin-favicon.svg", "/admin-favicon-32.png", "/admin-apple-touch-icon.png", "/admin-icon-192.png", "/admin-icon-512.png", "/campmaid-logo-cream.png", "/durango-hero-graded.jpg"];
const SKIP = []; // paths that belong to the other app

self.addEventListener('install', (event) => {
  // Cache each file on its own, so one missing file never blocks the app from installing
  event.waitUntil(caches.open(CORE).then((c) => Promise.allSettled(PRECACHE.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ddadmin-') && k !== CORE && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin && SKIP.some((p) => url.pathname === p || url.pathname.startsWith(p + '/'))) return;

  // Pages: network first (always fresh), fall back to cache, then the offline page
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(RUNTIME).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('/offline.html')))
    );
    return;
  }

  // Google Fonts: serve from cache, refresh in the background
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(RUNTIME).then((c) => c.match(req).then((hit) => {
        const net = fetch(req).then((res) => { c.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      }))
    );
    return;
  }

  // Our own files: cache first, then network (and remember it)
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(RUNTIME).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
  }
});
