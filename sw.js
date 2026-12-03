// sw.js
// The service worker is what lets Garmen open without internet.
// It keeps a copy of the app's own files, and of the label reader once it has been downloaded.
// When I change the app, I bump VERSION so phones fetch the new files.

const VERSION = 'garmen-v8';
const APP_FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css', './fonts/marcellus.woff2', './fonts/jost.woff2',
  './js/data.js', './js/icons.js', './js/theme.js', './js/tags.js', './js/store.js', './js/colour.js', './js/fabric.js', './js/weather.js',
  './js/outfit.js', './js/packing.js', './js/ui.js', './js/today.js', './js/planner.js',
  './js/closet.js', './js/shop.js', './js/settings.js', './js/app.js',
  './icons/garmen-logo.svg', './icons/garmen-192.png', './icons/garmen-512.png', './icons/garmen-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'dressme-ocr').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;

  // Weather and place search: always live. The app saves forecasts itself.
  if (url.hostname.endsWith('open-meteo.com')) return;

  // Label reader files from the CDN: keep a copy after the first download.
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname.endsWith('tessdata.projectnaptha.com')) {
    e.respondWith(caches.open('dressme-ocr').then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) c.put(e.request, res.clone());
      return res;
    }));
    return;
  }

  // My own files: get the newest version when online, use the saved copy when offline.
  if (url.origin === self.location.origin) {
    e.respondWith(caches.open(VERSION).then(async c => {
      try {
        const res = await fetch(e.request);
        if (res.ok) c.put(e.request, res.clone());
        return res;
      } catch (err) {
        return (await c.match(e.request, { ignoreSearch: true })) || c.match('./index.html');
      }
    }));
  }
});
