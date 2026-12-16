// Service worker (perfiles/web-spa/pwa.md): sin conexión. Red primero y caché de respaldo. SHELL = todos los ficheros que publica la app (un test lo comprueba).
const VERSION = '0.11.0'; // sincronizado por tools/sync-version.mjs
const CACHE = `chromafront-${VERSION}`;
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/styles.css',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/icon.svg',
  'js/ai/ai.js',
  'js/app.js',
  'js/audio/synth.js',
  'js/core/rng.js',
  'js/core/weather.js',
  'js/core/fx.js',
  'js/core/rank.js',
  'js/core/rules.js',
  'js/core/state.js',
  'js/data/campaign.js',
  'js/data/campaign-maps.js',
  'js/data/factions.js',
  'js/data/commanders.js',
  'js/data/shop.js',
  'js/data/terrain.js',
  'js/data/units.js',
  'js/gen/mapgen.js',
  'js/render/board.js',
  'js/render/portraits.js',
  'js/render/sprites.js',
  'js/store/save.js',
  'js/ui/dom.js',
  'js/ui/game.js',
  'js/ui/menus.js',
  'js/version.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('chromafront-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))),
  );
});
