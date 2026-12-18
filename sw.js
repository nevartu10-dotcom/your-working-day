// Valtra App service worker: app shell cached for offline use, map tiles cached as you browse.
const VERSION = 'v2.0.3';
const SHELL = `shell-${VERSION}`;
const RUNTIME = 'runtime-v1';
const TILES = 'tiles-v1';
const ASSETS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/help.js', 'js/config.js', 'js/store.js', 'js/i18n.js', 'js/util.js', 'js/map.js', 'js/services.js', 'js/engine.js', 'js/calc.js', 'js/invoice-core.js', 'js/training-data.js',
  'js/pages/today.js', 'js/pages/farm.js', 'js/pages/tasks.js', 'js/pages/weather.js', 'js/pages/invoicing.js', 'js/pages/geofence.js',
  'js/pages/fleet.js', 'js/pages/market.js', 'js/pages/places.js', 'js/pages/logbook.js',
  'icons/valtra-icon-192.png', 'icons/valtra-icon-512.png', 'icons/valtra-logo-600.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Map tiles: cache-first, keep a bounded cache so fields work offline
  if (/tile\.openstreetmap\.org|arcgisonline\.com/.test(url.host + url.pathname)) {
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') { await c.put(req, res.clone()); trim(c, 1500); }
        return res;
      } catch { return hit || Response.error(); }
    }));
    return;
  }
  // APIs: network only (app keeps its own offline copy)
  if (/open-meteo|nominatim|rss2json|news\.google|api-ninjas|frankfurter/.test(url.host) || url.pathname === '/markets') return;
  // App shell & libs: stale-while-revalidate
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(url.origin === location.origin ? SHELL : RUNTIME).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()));
    return hit || net;
  }));
});

async function trim(cache, max) {
  const keys = await cache.keys();
  if (keys.length > max) for (const k of keys.slice(0, keys.length - max)) await cache.delete(k);
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => (cs[0] ? cs[0].focus() : self.clients.openWindow('./'))));
});
