// Stav hry, ukládání v telefonu a všechny akce, které stav mění.
import * as R from './rules.js';
const KEY = 'hrdina-dne';
export let S = null;
const subs = new Set();
export const onChange = f => subs.add(f);
let timer = 0;

export function fresh() {
  return {
    v: 1, name: '', look: { hair: 0, skin: 0, cloth: 0, long: 0 }, created: R.dayKey(), lastDay: R.dayKey(),
    xp: 0, coins: 30, energy: 80, potions: 2, attr: { sil: 0, vit: 0, mys: 0, kaz: 0, srd: 0 },
    habits: [], todos: [], log: {}, streak: 0, best: 0, shields: 1,
    gear: { weapon: null, helm: null, armor: null, boots: null, amulet: null }, bag: [],
    world: { x: 0, y: 0, hp: 1, bosses: [], camps: [0], chests: [], treasure: '', zone: 0 }, tower: 1,
    quests: { day: '', list: [] }, shop: { day: '', items: [] }, week: '', ach: {}, friends: [], hashes: [],
    stats: { done: 0, good: 0, perfect: 0, photos: 0, kills: 0, duels: 0, legend: 0, coins: 0 }, set: { sound: 1, music: 0, badge: 0 }, seen: {},
  };
}
// ---------- IndexedDB: fotky a záložní kopie stavu ----------
let dbp;
const db = () => (dbp ||= new Promise((ok, no) => { const q = indexedDB.open(KEY, 1); q.onupgradeneeded = () => { q.result.createObjectStore('photos', { keyPath: 'id' }); q.result.createObjectStore('kv'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
const tx = async (store, mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const savePhoto = p => tx('photos', 'readwrite', s => s.put(p));
export const getPhoto = id => tx('photos', 'readonly', s => s.get(id));
export const allPhotos = () => tx('photos', 'readonly', s => s.getAll());
export const delPhoto = id => tx('photos', 'readwrite', s => s.delete(id));

function merge(a, b) { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], b[k]); else a[k] = b[k]; return a; }
export async function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { }
  if (!raw) try { raw = await tx('kv', 'readonly', s => s.get('state')); } catch { }
  let data = null; try { data = raw && JSON.parse(raw); } catch { }
  S = merge(fresh(), data || {});
  navigator.storage?.persist?.().catch(() => { });
  return !!data?.name;
}
export function saveNow() { clearTimeout(timer); timer = 0; if (!S) return; const raw = JSON.stringify(S); try { localStorage.setItem(KEY, raw); } catch { } tx('kv', 'readwrite', s => s.put(raw, 'state')).catch(() => { }); }
export function save(quiet) { if (!timer) timer = setTimeout(saveNow, 400); if (!quiet) for (const f of subs) f(); }
export async function wipe() { clearTimeout(timer); timer = 0; S = null; try { localStorage.removeItem(KEY); } catch { } try { await tx('kv', 'readwrite', s => s.clear()); await tx('photos', 'readwrite', s => s.clear()); } catch { } }
export const exportData = () => JSON.stringify({ app: 'hrdina-dne', at: new Date().toISOString(), state: S });
export function importData(text) { const d = JSON.parse(text); if (d.app !== 'hrdina-dne' || !d.state?.name || !Array.isArray(d.state.habits)) throw new Error('Tohle není záloha Hrdiny dne.'); S = merge(fresh(), d.state); saveNow(); }

// ---------- Den ----------
export const today = () => R.dayKey();
export const dayLog = (k = today()) => (S.log[k] ||= { h: {}, c: [0, 0, 0], boss: 0 });
export const isOn = (h, k) => h.created <= k && (!h.archived || k < h.archived) && h.days.includes(R.dow(k));
export const habitsOn = (k = today()) => S.habits.filter(h => isOn(h, k));
export const isDone = (h, k = today()) => (S.log[k]?.h[h.id]?.n || 0) >= (h.target || 1);
export function progress(k = today()) {
  const l = S.log[k]; if (l?.sum) return { done: l.sum[0], total: l.sum[1] };
  const hs = habitsOn(k); return { done: hs.filter(h => isDone(h, k)).length, total: hs.length };
}
export const todayGood = () => { const p = progress(); return R.goodDay(p.done, p.total); };
export const streakNow = () => S.streak + (todayGood() ? 1 : 0);
export const goodDays = () => S.stats.good + (todayGood() ? 1 : 0);
export const petAwake = () => Object.values(S.log[today()]?.h || {}).some(e => e.r?.length) || !!S.log[today()]?.t;
export const lifetime = () => S.stats.done;
export function habitStreak(h) { let k = today(), n = 0; if (isOn(h, k) && isDone(h, k)) n++; for (let i = 0; i < 400; i++) { k = R.addDays(k, -1); if (k < h.created) break; if (!isOn(h, k)) continue; if (isDone(h, k)) n++; else break; } return n; }

/** Uzavře uplynulé dny. Vrací přehled pro ranní zprávu, nebo null. */
export function rollover() {
  const now = today(); if (S.lastDay >= now) return null;
  let k = S.lastDay, rep = null, n = 0;
  while (k < now && n++ < 800) {
    const p = progress(k), before = S.streak; let shield = false;
    if (p.total) {
      (S.log[k] ||= { h: {}, c: [0, 0, 0], boss: 0 }).sum = [p.done, p.total];
      if (R.goodDay(p.done, p.total)) { S.streak++; S.stats.good++; S.best = Math.max(S.best, S.streak); if (S.streak % 7 === 0) S.shields = Math.min(3, S.shields + 1); }
      else if (S.streak > 0 && S.shields > 0) { S.shields--; shield = true; }
      else S.streak = 0;
      if (p.done === p.total) S.stats.perfect++;
    }
    rep = { day: k, ...p, before, streak: S.streak, shield: shield || rep?.shield, lost: rep?.lost || (before > 0 && S.streak === 0 && p.total > 0 ? before : 0) };
    k = R.addDays(k, 1);
  }
  S.lastDay = now; S.world.hp = 1; S.energy = Math.max(S.energy, 30);
  save(); return rep?.total ? rep : null;
}

// ---------- Odměny ----------
const level = () => R.levelOf(S.xp).level;
export function gain({ xp = 0, coins = 0, energy = 0, potion = 0, item = null }) {
  const l0 = level(); S.xp += xp; S.coins += coins; S.stats.coins += coins; S.energy = Math.min(R.ENERGY_MAX, S.energy + energy); S.potions = Math.min(20, S.potions + potion);
  let sold = 0; if (item) sold = addItem(item);
  return { up: level() - l0, level: level(), sold };
}
export const BAG = 30;
export function addItem(it) { if (it.rar === 4) S.stats.legend++; if (S.bag.length >= BAG) { const p = R.sellPrice(it); S.coins += p; return p; } it.fresh = 1; S.bag.push(it); return 0; }

/** Přidá jedno splnění. photoId = fotka jako důkaz. Vrací odměnu, nebo null když návyk ještě není celý. */
export function tick(h, { photo = null } = {}) {
  const l = dayLog(), e = (l.h[h.id] ||= { n: 0, r: [] }), target = h.target || 1;
  if (e.n >= target) return null;
  e.n++; if (photo) e.photo = photo;
  if (e.n < target) { save(); return { partial: true, n: e.n, target }; }
  return finish(h, e, photo || e.photo);
}
function finish(h, e, photo) {
  const l = dayLog(), n = l.n || 0, onTime = R.inWindow(h);
  const r = R.habitReward({ diff: h.diff, level: level(), streak: S.streak, onTime, photo: !!photo, doneToday: n });
  const eBefore = S.energy; const g = gain(r); const real = { ...r, energy: S.energy - eBefore };
  l.n = n + 1; S.attr[h.cat] += r.attr; S.stats.done++; e.at = Date.now(); e.r = [real.xp, real.coins, real.energy, r.attr, photo ? 1 : 0, onTime ? 1 : 0];
  if (photo) { S.stats.photos++; quest('photo'); } if (onTime) quest('ontime');
  S.best = Math.max(S.best, streakNow());
  save(); return { ...r, onTime, photo: !!photo, ...g };
}
/** Doplní fotku k už splněnému návyku (bonus se dopočítá). */
export function addProof(h, photo) {
  const e = dayLog().h[h.id]; if (!e?.r?.length || e.r[4]) return null;
  const n = Math.max(0, (dayLog().n || 1) - 1), base = R.habitReward({ diff: h.diff, level: level(), streak: S.streak, onTime: !!e.r[5], photo: false, doneToday: n }), full = R.habitReward({ diff: h.diff, level: level(), streak: S.streak, onTime: !!e.r[5], photo: true, doneToday: n });
  const d = { xp: full.xp - base.xp, coins: full.coins - base.coins, energy: 10, attr: 1 }, g = gain(d);
  S.attr[h.cat] += 1; e.photo = photo; e.r = [e.r[0] + d.xp, e.r[1] + d.coins, e.r[2] + 10, e.r[3] + 1, 1, e.r[5]]; S.stats.photos++; quest('photo'); save(); return { ...d, photo: true, ...g };
}
export function untick(h) {
  const l = dayLog(), e = l.h[h.id]; if (!e?.n) return false;
  if (e.r?.length) { const [xp, c, en, at, ph] = e.r; S.xp = Math.max(0, S.xp - xp); S.coins = Math.max(0, S.coins - c); S.energy = Math.max(0, S.energy - en); S.attr[h.cat] = Math.max(0, S.attr[h.cat] - at); S.stats.done = Math.max(0, S.stats.done - 1); l.n = Math.max(0, (l.n || 1) - 1); if (ph) S.stats.photos = Math.max(0, S.stats.photos - 1); }
  if (e.photo) delPhoto(e.photo).catch(() => { });
  e.n = Math.max(0, e.n - 1); e.r = []; delete e.photo; delete e.at; if (!e.n) delete l.h[h.id]; save(); return true;
}
export function tickTodo(t, { photo = null } = {}) {
  if (t.done) return null; const l = dayLog(), n = l.n || 0;
  const r = R.habitReward({ diff: t.diff, level: level(), streak: S.streak, onTime: !!t.due && today() <= t.due, photo: !!photo, doneToday: n }), eb = S.energy, g = gain(r);
  l.n = n + 1; l.t = (l.t || 0) + 1; S.attr[t.cat] += r.attr; S.stats.done++; if (photo) { S.stats.photos++; quest('photo'); }
  t.done = today(); t.photo = photo; t.r = [r.xp, r.coins, S.energy - eb, r.attr, photo ? 1 : 0]; save(); return { ...r, onTime: !!t.due && today() <= t.due, photo: !!photo, ...g };
}
export function untickTodo(t) {
  if (!t.done) return; const [xp, c, en, at, ph] = t.r || [0, 0, 0, 0, 0], l = dayLog(); S.xp = Math.max(0, S.xp - xp); S.coins = Math.max(0, S.coins - c); S.energy = Math.max(0, S.energy - en); S.attr[t.cat] = Math.max(0, S.attr[t.cat] - at); S.stats.done = Math.max(0, S.stats.done - 1); if (ph) S.stats.photos--;
  if (t.photo) delPhoto(t.photo).catch(() => { }); if (t.done === today()) { l.n = Math.max(0, (l.n || 1) - 1); l.t = Math.max(0, (l.t || 1) - 1); } t.done = ''; t.photo = null; t.r = null; save();
}
export function openChest(i) {
  const l = dayLog(), p = progress(); if (l.c[i] || !R.chestReady(i, p.done, p.total)) return null;
  l.c[i] = 1; const s = R.scale(level()), rw = [{ coins: 12, energy: 16 }, { coins: 28, energy: 24, potion: 1 }, { coins: 50, energy: 50, xp: 25 }][i];
  const out = { coins: Math.round(rw.coins * s), energy: rw.energy, potion: rw.potion || 0, xp: Math.round((rw.xp || 0) * s) };
  if (i === 2 || (i === 1 && Math.random() < 0.35)) { const luck = R.heroStats(S).luck; out.item = R.makeItem(level() + (i === 2 ? 1 : 0), { luck: luck + (i === 2 ? 1.2 : 0), rar: i === 2 ? Math.max(1, R.rollRarity(Math.random, luck + 1.2)) : undefined }); }
  const g = gain(out); save(); return { ...out, ...g };
}
// ---------- Úkoly, obchod, kovář ----------
export function quests() { if (S.quests.day !== today()) { S.quests = { day: today(), list: R.rollQuests(today(), S) }; save(1); } return S.quests.list; }
export function quest(id, n = 1) { for (const q of quests()) if (q.id === id && !q.claimed) q.have = Math.min(q.n, q.have + n); }
export function claimQuest(q) { if (q.claimed || q.have < q.n) return null; q.claimed = true; const g = gain({ coins: q.coins, energy: q.energy }); save(); return { coins: q.coins, energy: q.energy, ...g }; }
export function shop() {
  if (S.shop.day !== today()) { const r = R.rngFrom(R.hash('s' + today() + S.created)), L = level(), sl = Object.keys(R.SLOTS).sort(() => r() - .5); S.shop = { day: today(), items: sl.slice(0, 4).map((slot, i) => R.makeItem(L + (i === 0 ? 2 : 1), { r, slot, luck: .6 })) }; save(1); }
  return S.shop.items;
}
export const potionPrice = () => Math.round(9 * R.scale(level()));
export const shieldPrice = () => Math.round(220 * R.scale(level()));
export function buy(what) {
  const pay = c => S.coins >= c && ((S.coins -= c), true);
  if (what === 'potion') { if (S.potions >= 20 || !pay(potionPrice())) return false; S.potions++; }
  else if (what === 'shield') { if (S.shields >= 3 || !pay(shieldPrice())) return false; S.shields++; }
  else { const i = S.shop.items.findIndex(x => x.id === what); if (i < 0 || S.bag.length >= BAG || !pay(R.buyPrice(S.shop.items[i]))) return false; addItem(S.shop.items.splice(i, 1)[0]); }
  save(); return true;
}
export function equip(id) { const i = S.bag.findIndex(x => x.id === id); if (i < 0) return; const it = S.bag.splice(i, 1)[0], old = S.gear[it.slot]; delete it.fresh; S.gear[it.slot] = it; if (old) S.bag.push(old); save(); }
export function unequip(slot) { if (S.gear[slot] && S.bag.length < BAG) { S.bag.push(S.gear[slot]); S.gear[slot] = null; save(); } }
export function sell(id) { const i = S.bag.findIndex(x => x.id === id); if (i < 0) return 0; const p = R.sellPrice(S.bag[i]); S.bag.splice(i, 1); S.coins += p; save(); return p; }
export function sellJunk() { let p = 0, n = 0; S.bag = S.bag.filter(it => { if (it.rar <= 1 && R.itemScore(it) <= R.itemScore(S.gear[it.slot])) { p += R.sellPrice(it); n++; return false; } return true; }); S.coins += p; save(); return { p, n }; }
export function equipBest() { let n = 0; for (const slot of Object.keys(R.SLOTS)) { const b = S.bag.filter(x => x.slot === slot).sort((a, c) => R.itemScore(c) - R.itemScore(a))[0]; if (b && R.itemScore(b) > R.itemScore(S.gear[slot])) { equip(b.id); n++; } } return n; }
export function upgrade(it) { const c = R.upgradeCost(it); if ((it.plus || 0) >= R.MAX_PLUS || S.coins < c) return false; S.coins -= c; it.plus = (it.plus || 0) + 1; quest('upgrade'); save(); return true; }
/** Nově splněné úspěchy (odměna 25 coinů × měřítko). */
export function checkAch() { const out = []; for (const [id, name, text, f] of R.ACH) if (!S.ach[id] && f(S)) { S.ach[id] = today(); const c = Math.round(25 * R.scale(level())); S.coins += c; out.push({ name, text, coins: c }); } if (out.length) save(1); return out; }

// ---------- Týdenní výzva a vánoční dárek ----------
export function week() {
  const now = today(), mon = R.addDays(now, -R.dow(now)); let plan = 0, done = 0;
  for (let i = 0; i < 7; i++) { const k = R.addDays(mon, i), hs = habitsOn(k); plan += hs.length; done += hs.filter(h => isDone(h, k)).length; }
  const goal = Math.max(Math.min(plan, 5), Math.ceil(plan * .75)); return { key: mon, plan, done, goal, ready: plan > 0 && done >= goal, claimed: S.week === mon, left: 7 - R.dow(now) };
}
export function claimWeek() { const w = week(); if (!w.ready || w.claimed) return null; S.week = w.key; const L = level(), out = { coins: Math.round(120 * R.scale(L)), energy: 80, item: R.makeItem(L + 2, { rar: Math.random() < .3 ? 3 : 2 }) }, g = gain(out); save(); return { ...out, ...g }; }
export const xmas = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 18) || (d.getMonth() === 0 && d.getDate() <= 6);
export const giftReady = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 31 && !S.seen['gift' + d.getFullYear()];
export function openGift() { if (!giftReady()) return null; S.seen['gift' + new Date().getFullYear()] = 1; const L = level(), it = R.makeItem(L + 2, { slot: 'amulet', rar: 3 }); it.name = 'Vánoční hvězda'; const out = { coins: 240, energy: 100, item: it }, g = gain(out); save(); return { ...out, ...g }; }
