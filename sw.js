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
  'js/figure.js',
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
  'js/push.js',
  'js/reveal.js',
  'js/rules.js',
  'js/scene.js',
  'js/share.js',
  'js/shops.js',
  'js/sprites.js',
  'js/stage.js',
  'js/state.js', 'js/trial.js', 'js/lab.js',
  'js/tasks.js',
  'js/ui.js',
  'js/view.js',
  'js/wear.js',
  'js/wins.js',
  'js/world.js',
  'fonts/jersey10-latin-ext.woff2',
  'fonts/jersey10-latin.woff2',
  'fonts/jersey15-latin-ext.woff2',
  'fonts/jersey15-latin.woff2',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/zvonek.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && !u.pathname.endsWith('.ics') ? await c.match('index.html') : null) || fetch(e.request)));
});

// ---------- Upozornění ----------
/** Rozvrh, který si hra uložila při posledním otevření. Je čerstvější než zpráva ze serveru. */
const saved = () => new Promise(ok => { const q = indexedDB.open('hrdina-dne', 1); q.onupgradeneeded = () => q.transaction.abort(); q.onerror = () => ok(null); q.onsuccess = () => { try { const r = q.result.transaction('kv').objectStore('kv').get('plan'); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); } catch { ok(null); } }; });
async function ring(e) {
  let m = null; try { m = e.data.json().notification; } catch { } m ||= e.notification || {}; const d = m.data || {}; let title = m.title || 'Hrdina dne', body = m.body ?? 'Čas na úkoly.', n = d.n;
  try { const p = await Promise.race([saved(), new Promise(r => setTimeout(r, 1500))]), own = p.list.find(r => r.id === d.id); if (own) ({ title, body, n } = own); else if (String(d.id).startsWith(p.day)) { [title, body] = p.sum; n = undefined; } } catch { } // bez rozvrhu platí text ze zprávy
  await self.registration.showNotification(title, { body, tag: m.tag || 'den', renotify: true, icon: 'icons/icon-192.png', badge: 'icons/zvonek.png', lang: 'cs', data: d, navigate: './' }); // bez navigate iPhone úpravu odmítne
  if (n !== undefined) await self.navigator.setAppBadge?.(n).catch(() => { });
}
self.addEventListener('push', e => e.waitUntil(ring(e)));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { for (const c of l) try { await c.focus(); return c.postMessage('ukoly'); } catch { } return self.clients.openWindow('./'); })); });
