// Celá hra se uloží do telefonu najednou, takže běží i bez signálu a verze se nikdy nepomíchají.
// __BUILD__ nahradí při nasazení číslo verze, tím se spustí aktualizace.
const CACHE = 'hrdina-__BUILD__';
const FILES = ['./',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/app.js',
  'js/audio.js',
  'js/battle.js',
  'js/core.js',
  'js/fights.js',
  'js/focus.js',
  'js/hero.js',
  'js/houses.js',
  'js/icons.js',
  'js/items.js',
  'js/map.js',
  'js/mobs.js',
  'js/pixel.js',
  'js/play.js',
  'js/props.js',
  'js/rules.js',
  'js/scene.js',
  'js/share.js',
  'js/shops.js',
  'js/sprites.js',
  'js/state.js',
  'js/tasks.js',
  'js/ui.js',
  'js/view.js',
  'js/wins.js',
  'js/world.js',
  'fonts/jersey10-latin-ext.woff2',
  'fonts/jersey10-latin.woff2',
  'fonts/jersey15-latin-ext.woff2',
  'fonts/jersey15-latin.woff2',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && !u.pathname.endsWith('.ics') ? await c.match('index.html') : null) || fetch(e.request)));
});
