// Upozornění: co a kdy má telefon říct, zapečetění zpráv a domluva se serverem (složka server/).
import * as R from './rules.js';
import * as St from './state.js';
/** Adresa serveru. Prázdná = hra upozornění vůbec nenabízí. */
export const SERVER = 'https://hrdina-dne.plant-stocking-8a6.workers.dev';
const pl = R.plural, utf = s => new TextEncoder().encode(s), join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

// ---------- Rozvrh: co zazvoní v příštích čtrnácti dnech, když se hra už neotevře ----------
const DAYS = 14, SOON = 7e3;
/** Po třech dnech bez hry už jen občas, po dvou týdnech ticho. */
const AWAY = { 3: ['Hrdina čeká u ohně', 1], 5: ['Oheň dohořívá', 'Jeden úkol ho zase rozdělá.'], 7: ['V městečku je ticho', 1], 10: ['Stačí jeden malý úkol', 'Hrdina vyrazí hned za tebou.'], 13: ['Až budeš chtít', 'Hrdina, městečko i oheň počkají.'] };
/** Čas hh:mm herního dne k. Hodiny před čtvrtou ranní patří ještě k předchozímu dni. */
export const when = (k, hm) => { const [h, m] = hm.split(':').map(Number), d = R.parseDay(h < R.DAY_START ? R.addDays(k, 1) : k); d.setHours(h, m, 0, 0); return d.getTime(); };
export const hour = hm => hm.replace(/^0/, '');
/** „v 8:00“, ale „ve 14:30“. */
export const atHour = hm => `${[2, 3, 4, 12, 13, 14, 20, 21, 22, 23].includes(parseInt(hm, 10)) ? 've' : 'v'} ${hour(hm)}`;
/** Kdy má úkol zazvonit, nebo ''. */
export const bellOf = t => St.isTodo(t) ? t.at || '' : t.bell && t.from || '';
const names = l => { let s = l[0].name, i = 1; for (; i < l.length && (s + l[i].name).length < 72; i++) s += ', ' + l[i].name; return i < l.length ? `${s} a ještě ${l.length - i}` : s; };
const evening = (left, need, st) => need > 0 && st > 1 ? `Série ${pl(st, 'den', 'dny', 'dní')}: ještě ${pl(need, 'úkol', 'úkoly', 'úkolů')}` : `${left > 1 && left < 5 ? 'Zbývají' : 'Zbývá'} ${pl(left, 'úkol', 'úkoly', 'úkolů')}${need > 0 ? '' : ' do truhly'}`;
/** Seřazená zazvonění { id, at, title, body, tag, n }. Dnešní, která už proběhla, v seznamu zůstávají. */
export function plan() {
  const S = St.S, P = S.push, T = St.today(), out = []; let st = S.streak, sh = S.shields, was = null;
  for (let i = 0; i < DAYS; i++) {
    const k = R.addDays(T, i), all = [...St.habitsOn(k), ...St.todosOn(k)], left = all.filter(t => !St.isDone(t, k)), n = left.length, need = R.needForGood(all.length) - all.length + n, bonus = i ? was === false : St.comeback(), day = [], add = (id, hm, title, body, tag = 'den') => day.push({ id: `${k}/${id}`, at: when(k, hm), title, body, tag, n: S.set.badge ? n : undefined });
    if (n) {
      const g = {}; if (i < 7) for (const t of left) { const hm = bellOf(t); if (hm && (!St.isTodo(t) || t.due === k)) (g[hm] ||= []).push(t); }
      for (const [hm, l] of Object.entries(g)) add('t' + hm, hm, l.length > 1 ? `Teď ${pl(l.length, 'úkol', 'úkoly', 'úkolů')}` : l[0].name, l.length > 1 ? names(l) : l[0].from ? `Do ${hour(l[0].to)} odměna +20 %.` : 'Čas na úkol.', 't' + hm);
      if (i < 3 && P.am && !S.log[k]?.n && !day.some(r => Math.abs(r.at - when(k, P.amAt)) < 9e5)) add('am', P.amAt, `Dnes ${pl(n, 'úkol', 'úkoly', 'úkolů')}`, (bonus ? 'První úkol +50 %: ' : '') + names(left));
      if (i < 3 && P.pm) add('pm', P.pmAt, evening(n, need, st), names(left));
      if (AWAY[i] && (P.pm || P.am)) add('pm', P.pm ? P.pmAt : P.amAt, AWAY[i][0], AWAY[i][1] === 1 ? bonus ? 'První úkol má bonus +50 %.' : 'Stačí jeden úkol na rozjezd.' : AWAY[i][1]);
    }
    out.push(...day); was = all.length ? need <= 0 : null; if (was) st++; else if (was === false) { if (st > 0 && sh > 0) sh--; else st = 0; }
  }
  return out.sort((a, b) => a.at - b.at);
}
/** Dnešek jednou větou: pro zazvonění, která mezitím přestala platit. */
export function summary() { const T = St.today(), p = St.progress(), left = [...St.habitsOn(T), ...St.todosOn(T)].filter(t => !St.isDone(t)); return left.length ? [evening(left.length, R.needForGood(p.total) - p.done, St.S.streak), names(left)] : ['Dnes splněno', 'Hrdina odpočívá u ohně.']; }

// ---------- Zapečetění: zprávu přečte jen tenhle telefon (RFC 8291) ----------
export async function seal(text, { p256dh, auth }, { pad = 320, salt = crypto.getRandomValues(new Uint8Array(16)), me } = {}) {
  const c = crypto.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' }, hkdf = async (ikm, salt, info, n) => new Uint8Array(await c.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await c.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8)); me ||= await c.generateKey(EC, true, ['deriveBits']);
  const you = new Uint8Array(p256dh), mine = new Uint8Array(await c.exportKey('raw', me.publicKey)), shared = await c.deriveBits({ name: 'ECDH', public: await c.importKey('raw', you, EC, false, []) }, me.privateKey, 256);
  const ikm = await hkdf(shared, new Uint8Array(auth), join(utf('WebPush: info\0'), you, mine), 32), key = await hkdf(ikm, salt, utf('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(ikm, salt, utf('Content-Encoding: nonce\0'), 12), data = utf(text);
  const box = await c.encrypt({ name: 'AES-GCM', iv }, await c.importKey('raw', key, 'AES-GCM', false, ['encrypt']), join(data, [2], new Uint8Array(Math.max(0, pad - data.length)))); return b64(join(salt, [0, 0, 16, 0, 65], mine, new Uint8Array(box)));
}
/** Zpráva ve tvaru, který iPhone umí ukázat i sám, bez pomoci hry. Příznak mutable (hra smí text ještě upravit) čte iOS 18.4 až 26.0 uvnitř, novější podle normy vně. */
export const letter = (r, home) => JSON.stringify({ web_push: 8030, mutable: true, notification: { title: r.title, body: r.body, navigate: home, lang: 'cs', tag: r.tag, mutable: true, data: { id: r.id, n: r.n } } });

// ---------- Domluva se serverem ----------
const MARK = 'hrdina-dne-push', granted = () => Notification.permission === 'granted', slow = () => AbortSignal.timeout(12e3), worker = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(no, 12e3))]), current = async () => (await (await worker()).pushManager.getSubscription());
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
/** 'ok' = jde zapnout, 'install' = až z ikony na ploše, '' = nenabízet. */
export const support = () => !SERVER ? '' : 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator && isSecureContext ? 'ok' : /iPhone|iPad|iPod/.test(navigator.userAgent) && !standalone() ? 'install' : '';
export const isOn = () => support() === 'ok' && !!St.S.push.on && granted();
let timer = 0, chain = Promise.resolve(), boxes = new Map(), bad = null, healed = 0;
/** Proč telefon poslední upozornění nedostal, nebo ''. */
export const refused = () => { if (!bad) return ''; let w = bad[2] || ''; try { w = JSON.parse(w).reason || w; } catch { } return `${bad[1]} ${w}`.trim().slice(0, 60); };
async function subscribe() {
  const q = await fetch(SERVER + '/key', { signal: slow() }); if (!q.ok) throw new Error('server'); const key = await q.text(), pm = (await worker()).pushManager, old = await pm.getSubscription();
  if (old) { const k = old.options?.applicationServerKey; if (k && b64(k) === key) return old; await old.unsubscribe(); } return pm.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
}
const post = (to, list) => { const body = JSON.stringify({ to, list }); return fetch(SERVER + '/plan', { method: 'POST', body, keepalive: body.length < 6e4, signal: slow() }).then(r => r.ok ? r.json() : null).catch(() => null); };
/** Uloží rozvrh pro service worker a pošle ho serveru, když se od minula změnil. */
async function send(extra = []) {
  const S = St.S, now = Date.now(), all = plan(), list = [...extra, ...all.filter(r => r.at > now + SOON)].slice(0, 48); await St.keep('plan', { day: St.today(), sum: summary(), list: all });
  let sub = await current(); if (!sub || S.push.srv !== SERVER) { sub = await subscribe(); S.push.srv = SERVER; St.save(1); }
  const home = new URL('./', location.href).href, letters = list.map(r => letter(r, home)), n = extra.length, mark = `${R.hash(sub.endpoint + letters.slice(n) + list.slice(n).map(r => r.at))}`; if (!n && localStorage.getItem(MARK) === mark) return true;
  const key = { p256dh: sub.getKey('p256dh'), auth: sub.getKey('auth') }, next = new Map(); for (const l of letters) next.set(l, boxes.get(sub.endpoint + l) || await seal(l, key)); boxes = new Map([...next].map(([l, b]) => [sub.endpoint + l, b]));
  const r = await post(sub.endpoint, list.map((r, i) => [r.at, next.get(letters[i])])), s = r?.last?.[1]; if (!r) return false; localStorage.setItem(MARK, mark); bad = s >= 400 && s < 500 && s !== 429 ? r.last : null;
  if (bad && !healed) { healed = 1; if (s === 404 || s === 410) { await post(sub.endpoint, []); await sub.unsubscribe(); } if ((await subscribe()).endpoint !== sub.endpoint) { bad = null; return send(extra); } } // vypršelá adresa nebo nový klíč: přihlásit znovu
  return true;
}
/** Jedno odeslání po druhém, ať se rozvrhy nepředběhnou. */
export const sync = extra => { clearTimeout(timer); timer = 0; return chain = chain.then(() => isOn() ? send(extra) : false).catch(() => false); };
const later = (ms = 1200) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
/** Zkušební zazvonění za pár vteřin. */
export const probe = () => { const now = Date.now(), T = St.today(), n = plan().find(r => r.at > now + SOON), d = n && new Date(n.at), k = n && R.dayKey(n.at); return sync([{ id: 'test', at: now + SOON, tag: 'test', title: 'Upozornění fungují', body: n ? `Další přijde ${k === T ? 'dnes' : k === R.addDays(T, 1) ? 'zítra' : `${d.getDate()}. ${d.getMonth() + 1}.`} ${atHour(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`)}.` : 'Hrdina odpočívá u ohně.' }]); };
/** Zeptá se serveru, jak dopadlo poslední zvonění. Vrací důvod odmítnutí, nebo ''. */
export const verdict = async () => { localStorage.removeItem(MARK); await sync(); return refused(); };
/** Zapne upozornění. Volat přímo z klepnutí, jinak se iPhone nezeptá. Vrací 'ok', 'denied' nebo 'fail'. */
export async function turnOn() {
  if (await Notification.requestPermission() !== 'granted') return 'denied'; try { await subscribe(); } catch { return 'fail'; }
  const S = St.S; if (!S.push.on) S.set.badge = 1; S.push.on = 1; S.push.srv = SERVER; St.save(1); if (await probe()) return 'ok'; await turnOff(); return 'fail';
}
export async function turnOff() { if (St.S) { St.S.push.on = 0; St.save(1); } try { localStorage.removeItem(MARK); const s = await current(); if (s) { await post(s.endpoint, []); await s.unsubscribe(); } } catch { } }
/** Hlídá změny stavu, návrat do hry i odchod z ní. */
export function watch() {
  if (support() !== 'ok') return; if (St.S.push.on ? !granted() : granted()) current().then(s => (s || St.S.push.on) && turnOff()).catch(() => { });
  St.onChange(() => later()); later(2500); addEventListener('online', () => later()); document.addEventListener('visibilitychange', () => document.hidden ? timer && sync() : later());
}
