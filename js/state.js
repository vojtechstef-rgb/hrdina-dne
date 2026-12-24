// Stav hry, ukládání v telefonu a všechny akce, které stav mění.
import * as R from './rules.js';
const KEY = 'hrdina-dne';
export let S = null;
const subs = new Set();
export const onChange = f => subs.add(f);
let timer = 0;

export function fresh() {
  return {
    v: 2, name: '', look: { hair: 0, skin: 0, cloth: 0, long: 0, hat: '' }, created: R.dayKey(), lastDay: R.dayKey(),
    xp: 0, coins: 20, potions: 2, hp: 1, attr: { sil: 0, vit: 0, kaz: 0, mys: 0, srd: 0 },
    habits: [], todos: [], log: {}, streak: 0, best: 0, shields: 1,
    gear: R.starterGear(), bag: [], mats: Array(9).fill(0), elix: {}, pets: ['egg'], pet: 'egg',
    world: { zone: -1, x: 0, y: 0, prog: Array(8).fill(0), down: { day: '', list: [] } }, tower: 1,
    shop: { day: '', items: [], potions: 0 }, ach: {}, friends: [], focus: null,
    stats: { done: 0, good: 0, perfect: 0, kills: 0, deaths: 0, duels: 0, legend: 0, coins: 0, back: 0, focus: 0, mobs: {} }, set: { sound: 1, music: 0, badge: 0 }, seen: {},
    push: { on: 0, am: 1, pm: 1, amAt: '08:00', pmAt: '20:00', srv: '' },
  };
}
// ---------- Uložení: localStorage a kopie v IndexedDB ----------
let dbp;
const db = () => (dbp ||= new Promise((ok, no) => { const q = indexedDB.open(KEY, 1); q.onupgradeneeded = () => { q.result.createObjectStore('photos', { keyPath: 'id' }); q.result.createObjectStore('kv'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
const tx = async (store, mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
/** Uloží vedle hry věc, kterou čte i service worker. */
export const keep = (k, v) => tx('kv', 'readwrite', s => s.put(v, k)).catch(() => { });
const plain = o => o && typeof o === 'object' && !Array.isArray(o);
function merge(a, b) { for (const k in b) if (plain(b[k]) && plain(a[k])) merge(a[k], b[k]); else a[k] = b[k]; return a; }
/** Doplní do uložené hry vše, co v ní chybí. Výbava se nemíchá se startovní. */
function adopt(d) { const s = fresh(), gear = d.gear; merge(s, d); if (gear) s.gear = { ...Object.fromEntries(R.SLOT_KEYS.map(k => [k, null])), ...gear }; return s; }

/** Vrátí datum založení úkolům, kterým ho dřívější verze při úpravě smazala (zmizely tím ze seznamu). */
function mend() {
  const T = today(), days = Object.keys(S.log).sort();
  for (const h of S.habits) if (!h.created) { h.created = days.find(k => S.log[k].h?.[h.id]) || T; const m = R.medalOf(timesDone(h)); if (m >= 0) h.medal = m; }
  for (const t of S.todos) { if (!t.created) t.created = t.due && t.due < T ? t.due : T; t.done ||= ''; }
}
/** Převod z první verze hry: návyky, historie a série zůstávají, herní část začíná nanovo. */
export function migrate(o) {
  const lv = (() => { let x = o.xp || 0, l = 1; const need = n => Math.round(40 * n ** 1.25); while (x >= need(l)) { x -= need(l); l++; } return { l, f: x / need(l) }; })();
  const s = fresh(), old = [...Object.values(o.gear || {}), ...(o.bag || [])].filter(Boolean), today = R.dayKey();
  for (const k of ['name', 'created', 'lastDay', 'streak', 'best']) if (o[k] !== undefined) s[k] = o[k];
  Object.assign(s.look, o.look); Object.assign(s.set, o.set); Object.assign(s.seen, o.seen);
  s.xp = Math.round(R.xpTotal(lv.l) + lv.f * R.xpNeed(lv.l)); s.shields = Math.min(R.SHIELDS_MAX, o.shields ?? 1);
  s.coins = Math.round(Math.min(300, (o.coins || 0) + (o.vow?.bet || 0)) + Math.min(80, old.length * 10)); s.potions = R.clamp((o.potions || 0) + Math.floor((o.energy || 0) / 90), 2, 5); s.mats[1] = Math.min(14, old.length * 2);
  for (const k in s.attr) s.attr[k] = o.attr?.[k] || 0;
  s.habits = (o.habits || []).map(({ photo, ...h }) => h);
  s.todos = (o.todos || []).map(({ photo, r, ...t }) => ({ ...t, ...(t.done ? { r: [0, 0, 0, 0] } : {}) }));
  for (const [k, l] of Object.entries(o.log || {})) {
    const h = {}; for (const [id, e] of Object.entries(l.h || {})) h[id] = { n: e.n, ...(e.r?.length ? { r: [0, 0, 0, 0] } : {}), ...(e.at ? { at: e.at } : {}) };
    s.log[k] = { h, n: l.n || 0, ...(l.sum ? { sum: l.sum } : {}), ...(l.f ? { f: l.f } : {}), ...(l.c?.[2] ? { chest: 1 } : {}), ...(l.boss === 1 ? { boss: 1 } : {}) };
  }
  for (const k in s.stats) if (k !== 'mobs' && k !== 'legend' && typeof o.stats?.[k] === 'number') s.stats[k] = o.stats[k];
  for (const [id, n] of Object.entries(o.stats?.mobs || {})) if (R.MOBS[id]) s.stats.mobs[id] = n;
  for (const [id] of R.ACH) if (o.ach?.[id] && !/^[bctk]\d/.test(id)) s.ach[id] = o.ach[id];
  s.friends = (o.friends || []).map(f => { const q = R.foe(f.level || 1); return { name: f.name, level: f.level || 1, atk: Math.round(q.atk * .8), hp: q.hp, crit: .08, critDmg: 1.75, red: 0, look: f.look || {}, streak: f.streak || 0, gear: {}, weapon: 'stick', pet: 'egg', stage: 0, w: f.w || 0, l: f.l || 0 }; });
  s.focus = null; delete s.seen.move; s.seen.v1 = today; return s;
}
export async function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { }
  if (!raw) try { raw = await tx('kv', 'readonly', s => s.get('state')); } catch { }
  let data = null; try { data = raw && JSON.parse(raw); } catch { }
  if (data?.name && (data.v || 1) < 2) { // původní hra zůstane uložená stranou
    try { localStorage.setItem(KEY + '-v1', raw); } catch { } tx('kv', 'readwrite', s => s.put(raw, 'state-v1')).catch(() => { }); S = migrate(data); saveNow();
  } else S = data?.name ? adopt(data) : fresh();
  mend();
  navigator.storage?.persist?.().catch(() => { });
  return !!data?.name;
}
export function saveNow() { clearTimeout(timer); timer = 0; if (!S) return; const raw = JSON.stringify(S); try { localStorage.setItem(KEY, raw); } catch { } tx('kv', 'readwrite', s => s.put(raw, 'state')).catch(() => { }); }
export function save(quiet) { if (!timer) timer = setTimeout(saveNow, 400); if (!quiet) for (const f of subs) f(); }
export async function wipe() { clearTimeout(timer); timer = 0; S = null; for (const k of [KEY, KEY + '-v1']) try { localStorage.removeItem(k); } catch { } try { await tx('kv', 'readwrite', s => s.clear()); await tx('photos', 'readwrite', s => s.clear()); } catch { } }
export const exportData = () => JSON.stringify({ app: 'hrdina-dne', at: new Date().toISOString(), state: S });
export function importData(text) { const d = JSON.parse(text); if (d.app !== 'hrdina-dne' || !d.state?.name || !Array.isArray(d.state.habits)) throw new Error('Tohle není záloha Hrdiny dne.'); S = (d.state.v || 1) < 2 ? migrate(d.state) : adopt(d.state); mend(); saveNow(); }

// ---------- Úkoly: opakované (habits) i jednorázové (todos) ----------
export const today = () => R.dayKey();
export const dayLog = (k = today()) => (S.log[k] ||= { h: {}, n: 0 });
export const isTodo = t => !t.days;
export const isOn = (h, k) => h.created <= k && (!h.archived || k < h.archived) && h.days.includes(R.dow(k));
export const habitsOn = (k = today()) => S.habits.filter(h => isOn(h, k));
/** Jednorázové úkoly, které patří do daného dne: splněné ten den, nebo s termínem nejpozději ten den. */
export const todosOn = (k = today()) => S.todos.filter(t => t.done ? t.done === k : t.due && t.due <= k && t.created <= k);
export const countOf = (t, k = today()) => isTodo(t) ? (t.done === k ? 1 : 0) : S.log[k]?.h[t.id]?.n || 0;
export const isDone = (t, k = today()) => isTodo(t) ? !!t.done : countOf(t, k) >= (t.target || 1);
export function progress(k = today()) {
  const l = S.log[k]; if (l?.sum) return { done: l.sum[0], total: l.sum[1] };
  const a = [...habitsOn(k), ...todosOn(k)]; return { done: a.filter(t => isDone(t, k)).length, total: a.length };
}
export const allDone = () => { const p = progress(); return p.total > 0 && p.done === p.total; };
export const todayGood = () => { const p = progress(); return R.goodDay(p.done, p.total); };
export const streakNow = () => S.streak + (todayGood() ? 1 : 0);
export const goodDays = () => S.stats.good + (todayGood() ? 1 : 0);
export const findTask = id => S.habits.find(h => h.id === id) || S.todos.find(t => t.id === id);
export function habitStreak(h) { let k = today(), n = 0; if (isOn(h, k) && isDone(h, k)) n++; for (let i = 0; i < 400; i++) { k = R.addDays(k, -1); if (k < h.created) break; if (!isOn(h, k)) continue; if (isDone(h, k)) n++; else break; } return n; }
export const timesDone = h => { let n = 0; for (const k in S.log) if (S.log[k].h[h.id]?.r?.length) n++; return n; };
/** Včera to nevyšlo a dnes ještě není nic splněno: první úkol má bonus za návrat. */
export const comeback = () => { const y = R.addDays(today(), -1), p = progress(y); return !(S.log[today()]?.n) && p.total > 0 && !R.goodDay(p.done, p.total); };

/** Uzavře uplynulé dny. Vrací přehled pro ranní zprávu, nebo null. */
export function rollover() {
  const now = today(); if (S.lastDay >= now) return null;
  let k = S.lastDay, rep = null, n = 0;
  while (k < now && n++ < 800) {
    const p = progress(k), before = S.streak; let shield = false;
    if (p.total) {
      dayLog(k).sum = [p.done, p.total];
      if (R.goodDay(p.done, p.total)) { S.streak++; S.stats.good++; S.best = Math.max(S.best, S.streak); if (S.streak % 7 === 0) S.shields = Math.min(R.SHIELDS_MAX, S.shields + 1); }
      else if (S.streak > 0 && S.shields > 0) { S.shields--; shield = true; } else S.streak = 0;
      if (p.done === p.total) S.stats.perfect++;
    }
    rep = { day: k, ...p, streak: S.streak, shield: shield || rep?.shield, lost: rep?.lost || (before > 0 && S.streak === 0 && p.total > 0 ? before : 0) };
    k = R.addDays(k, 1);
  }
  const old = R.addDays(now, -60); S.todos = S.todos.filter(t => !t.done || t.done > old);
  S.lastDay = now; S.hp = 1; save(); return rep;
}

// ---------- Životy a odměny ----------
export const level = () => R.levelOf(S.xp).level;
export const stats = () => R.heroStats(S, today());
/** Kolik životů hrdina má. Samy se nedoplňují: jen lektvarem, novou úrovní, ránem nebo výhrou nad denním bossem. */
export const life = (h = stats()) => ({ hp: R.clamp(Math.ceil(S.hp * h.hp - 1e-6), 1, h.hp), max: h.hp });
export const drink = () => { if (S.potions < 1 || S.hp >= 1) return 0; const b = S.hp; S.potions--; S.hp = Math.min(1, S.hp + R.POTION_HEAL); save(); return S.hp - b; };
/** Hrdina padl: probudí se v městečku s posledním životem. */
export const fall = () => { S.hp = 1 / stats().hp; S.stats.deaths++; save(1); };
export function gain({ xp = 0, coins = 0, potions = 0, mat = 0, tier = 1, item = null, heal = 0 }) {
  const l0 = level(); S.xp += xp; S.coins += coins; S.stats.coins += coins; S.potions = Math.min(R.POTION_MAX, S.potions + potions); if (mat) S.mats[tier] += mat;
  let sold = 0; if (item) sold = addItem(item); const up = level() - l0; if (up > 0 || heal) S.hp = 1;
  return { up, level: level(), sold };
}
export const BAG = 24;
export function addItem(it) { if (it.rar === 4) S.stats.legend++; if (S.bag.length >= BAG) { const p = R.sellPrice(it); S.coins += p; return p; } it.fresh = 1; S.bag.push(it); return 0; }

/** Splní úkol (nebo jednu jeho část). Vrací odměnu. */
export function tick(t) {
  if (isDone(t)) return null; const l = dayLog(), todo = isTodo(t);
  if (!todo) { const e = l.h[t.id] ||= { n: 0 }; e.n++; if (e.n < (t.target || 1)) { save(); return { partial: true, n: e.n, target: t.target }; } }
  const back = comeback(), focus = !!l.f?.[t.id], onTime = !todo && R.inWindow(t), r = R.taskReward({ diff: t.diff, level: level(), streak: S.streak, onTime, doneToday: l.n || 0, back, focus });
  let c = 0, p = 0; if (l.debt) { c = Math.min(l.debt[0], r.coins); p = Math.min(l.debt[1], r.potions); r.coins -= c; r.potions -= p; l.debt = [l.debt[0] - c, l.debt[1] - p]; }
  const cat = R.ATTR[t.cat] ? t.cat : 'kaz', had = S.potions, g = gain(r); S.attr[cat] += r.attr; S.stats.done++; l.n = (l.n || 0) + 1; if (back) S.stats.back++;
  const rec = [r.xp, r.coins + c, S.potions - had + p, r.attr]; if (todo) { t.done = today(); t.r = rec; } else Object.assign(l.h[t.id], { r: rec, at: Date.now() });
  S.best = Math.max(S.best, streakNow()); let medal = null; if (!todo) { const m = R.medalOf(timesDone(t)); if (m > (t.medal ?? -1)) { t.medal = m; medal = m; } }
  save(); return { ...r, cat, onTime, back, focus, medal, ...g };
}
/** Vrátí splnění i s odměnou. Co už je utracené, strhne se z příští odměny. */
export function untick(t) {
  const l = dayLog(), todo = isTodo(t), e = todo ? t : l.h[t.id]; if (todo ? !t.done : !e?.n) return false;
  if (e.r?.length) {
    const [xp, c, p, at] = e.r, cat = R.ATTR[t.cat] ? t.cat : 'kaz', dc = Math.max(0, c - S.coins), dp = Math.max(0, p - S.potions); S.xp = Math.max(0, S.xp - xp); S.coins = Math.max(0, S.coins - c); S.potions = Math.max(0, S.potions - p); S.attr[cat] = Math.max(0, S.attr[cat] - at); S.stats.done = Math.max(0, S.stats.done - 1);
    if (dc || dp) l.debt = [(l.debt?.[0] || 0) + dc, (l.debt?.[1] || 0) + dp]; if (!todo || t.done === today()) l.n = Math.max(0, (l.n || 1) - 1);
  }
  if (todo) { t.done = ''; delete t.r; } else { e.n = Math.max(0, e.n - 1); delete e.r; delete e.at; if (!e.n) delete l.h[t.id]; } save(); return true;
}
export function saveTask(d) {
  const old = d.id && findTask(d.id), { rep, ...t } = d; t.name = t.name.trim().slice(0, 60);
  if (rep === 'once') { for (const k of ['days', 'target', 'from', 'to', 'after', 'bell', 'medal', 'focus', 'archived']) delete t[k]; } else { delete t.at; delete t.due; delete t.done; delete t.r; t.days = [...t.days].sort(); }
  if (old && isTodo(old) === (rep === 'once')) Object.assign(old, t);
  else { if (old) removeTask(old); const n = { ...t, id: R.uid(), created: today() }; if (rep === 'once') S.todos.push({ due: '', ...n, done: '' }); else S.habits.push(n); }
  save();
}
export function removeTask(t) { if (isTodo(t)) S.todos = S.todos.filter(x => x !== t); else if (t.created === today() && !timesDone(t)) S.habits = S.habits.filter(x => x !== t); else t.archived = today(); save(); }

// ---------- Denní truhla ----------
export const tierNow = () => R.topZone(S) + 1;
export const chest = () => ({ open: !!S.log[today()]?.chest, ready: !S.log[today()]?.chest && allDone(), kind: R.chestKind(streakNow()) });
export function openChest() { const c = chest(); if (!c.ready) return null; dayLog().chest = 1; const out = R.chestLoot({ level: level(), tier: tierNow(), kind: c.kind, luck: stats().luck }), g = gain(out); save(); return { ...out, kind: c.kind, ...g }; }
export const bossOpen = () => todayGood();
export const bossBeaten = () => S.log[today()]?.boss === 1;

// ---------- Obchody ----------
export function shop() {
  if (S.shop.day !== today()) { const r = R.rngFrom(R.hash('s' + today() + S.created)), t = tierNow(), sl = [...R.SLOT_KEYS]; for (let i = sl.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sl[i], sl[j]] = [sl[j], sl[i]]; } S.shop = { day: today(), potions: 0, items: sl.map((slot, i) => R.makeItem(t, { r, slot, rar: Math.min(R.maxRarity(t), i === 0 ? 2 : r() < .5 ? 1 : 0) })).sort((a, b) => better(b) - better(a)).slice(0, 4) }; save(1); }
  return S.shop;
}
const pay = c => S.coins >= c && ((S.coins -= c), true);
export const potionsLeft = () => R.POTIONS_PER_DAY - shop().potions;
export function buyPotion() { if (potionsLeft() < 1 || S.potions >= R.POTION_MAX || !pay(R.potionPrice(level()))) return false; S.shop.potions++; S.potions++; save(); return true; }
export function buyShield() { if (S.shields >= R.SHIELDS_MAX || !pay(R.shieldPrice(level()))) return false; S.shields++; save(); return true; }
export function buyElixir(k) { if (S.elix[k] === today() || !pay(R.elixirPrice(level()))) return false; S.elix[k] = today(); save(); return true; }
export function buyItem(id) { const i = shop().items.findIndex(x => x.id === id); if (i < 0 || S.bag.length >= BAG || !pay(R.offerPrice(S.shop.items[i]))) return null; const it = S.shop.items.splice(i, 1)[0]; addItem(it); save(); return it; }
export function buyPet(id) { const p = R.PETS.find(x => x.id === id); if (!p || S.pets.includes(id) || R.topZone(S) < p.zone || !pay(p.cost)) return false; S.pets.push(id); S.pet = id; save(); return true; }
export const setPet = id => { if (S.pets.includes(id)) { S.pet = id; save(); } };

// ---------- Kovář ----------
/** Nejlepší materiál, ze kterého může kovář pro hrdinu vyrábět. */
export const craftTier = () => { let t = tierNow(); while (t > 1 && R.TIERS[t].lv > level()) t--; return t; };
export const canCraft = (slot, tier) => { const c = R.craftCost(slot, tier); return S.coins >= c.coins && S.mats[tier] >= c.mat && S.bag.length < BAG; };
/** Náhled vyrobeného kusu: stejný den vypadá pořád stejně. */
export const craftItem = (slot, tier) => { const it = R.makeItem(tier, { r: R.rngFrom(R.hash(slot + tier + today())), slot, rar: 0 }); it.id = 'craft'; return it; };
export function craft(slot, tier) { if (!canCraft(slot, tier)) return null; const c = R.craftCost(slot, tier); S.coins -= c.coins; S.mats[tier] -= c.mat; const it = craftItem(slot, tier); it.id = R.uid(); const old = S.gear[slot]; if (R.canWear(it, level()) && better(it)) { S.gear[slot] = it; if (old) S.bag.push(old); } else S.bag.push(it); save(); return it; }
export const canUpgrade = it => { const c = R.upgradeCost(it); return it.tier > 0 && (it.plus || 0) < R.MAX_PLUS && S.coins >= c.coins && S.mats[it.tier] >= c.mat; };
export function upgrade(it) { if (!canUpgrade(it)) return false; const c = R.upgradeCost(it); S.coins -= c.coins; S.mats[it.tier] -= c.mat; it.plus = (it.plus || 0) + 1; if (it.plus >= 5) S.stats.plus5 = 1; if (it.plus >= 10) S.stats.plus10 = 1; save(); return true; }

// ---------- Batoh ----------
export const byId = id => S.bag.find(x => x.id === id) || Object.values(S.gear).find(x => x?.id === id);
export const better = it => R.itemScore(it) > R.itemScore(S.gear[it.slot]) * 1.001;
export const usable = it => R.canWear(it, level()) && better(it);
export function equip(id) { const i = S.bag.findIndex(x => x.id === id); if (i < 0 || !R.canWear(S.bag[i], level())) return false; const it = S.bag.splice(i, 1)[0], old = S.gear[it.slot]; delete it.fresh; S.gear[it.slot] = it; if (old) S.bag.push(old); save(); return true; }
export function unequip(slot) { if (S.gear[slot] && S.bag.length < BAG) { S.bag.push(S.gear[slot]); S.gear[slot] = null; save(); } }
export function sell(id) { const i = S.bag.findIndex(x => x.id === id); if (i < 0) return 0; const p = R.sellPrice(S.bag[i]); S.bag.splice(i, 1); S.coins += p; save(); return p; }
export const junk = () => S.bag.filter(it => it.rar < 3 && !better(it));
export function sellJunk() { const j = new Set(junk()), p = [...j].reduce((a, it) => a + R.sellPrice(it), 0); S.bag = S.bag.filter(it => !j.has(it)); S.coins += p; save(); return { p, n: j.size }; }
export function equipBest() { let n = 0; for (const slot of R.SLOT_KEYS) { const b = S.bag.filter(x => x.slot === slot && usable(x)).sort((a, c) => R.itemScore(c) - R.itemScore(a))[0]; if (b && equip(b.id)) n++; } return n; }

// ---------- Postup světem ----------
const down = () => { const d = S.world.down; if (d.day !== today()) { d.day = today(); d.list = []; } return d.list; };
/** Náčelníci a bossové se vracejí až další den. */
export const isDown = (z, c) => down().includes(`${z}-${c}`);
/** Porážka náčelníka nebo bosse. Napoprvé otevře další část mapy a dá výbavu. */
export function conquer(z, c) {
  down().push(`${z}-${c}`); const first = S.world.prog[z] === c, Z = R.ZONES[z], boss = c === R.CAMPS, lv = boss ? Z.bossLv : Z.lv[c] + 1, s = R.coinScale(lv); if (first) S.world.prog[z]++;
  const out = boss ? { xp: first ? R.BOSS.xp : 20, coins: Math.round((first ? 120 : 40) * s), mat: first ? 14 : 8, tier: Z.tier, item: first ? R.makeItem(Z.tier, { rar: Math.min(R.maxRarity(Z.tier), 2 + (z > 1 ? 1 : 0)) }) : null }
    : { xp: first ? R.CHIEF.first : R.CHIEF.xp, coins: Math.round((first ? 30 : 12) * s), mat: first ? 6 : 4, tier: Z.tier, item: first ? R.makeItem(Z.tier, { slot: Z.loot[c], rar: 1 }) : null };
  S.stats.kills++; const g = gain(out); save(1); return { ...out, first, ...g };
}
export function towerWin() { const f = S.tower++, w = R.towerReward(f), out = { ...w, item: w.item ? R.makeItem(w.tier, { luck: stats().luck + (f % 10 === 0 ? 4 : 1) }) : null }, g = gain(out); save(); return { ...out, ...g }; }
export function dailyWin() { dayLog().boss = 1; const out = { ...R.dailyReward(level()), tier: tierNow() }, g = gain(out); save(); return { ...out, ...g }; }

// ---------- Úspěchy a ozdoby ----------
export function checkAch() { const out = []; for (const [id, name, text, f] of R.ACH) if (!S.ach[id] && f(S)) { S.ach[id] = today(); out.push({ name, text }); } if (out.length) save(1); return out; }
/** Stavby, které v městečku přibyly od posledního pohledu. */
export function newBuilds() { const n = R.VILLAGE.filter(b => S.stats.done >= b.at).length, was = S.seen.built ?? n; if (S.seen.built === undefined || n > was) { S.seen.built = n; save(1); } return R.VILLAGE.slice(was, n); }
/** Nově odemčené pokrývky hlavy (každá se ohlásí jednou). */
export function newHats() { const got = S.seen.hats ||= []; const out = R.HATS.filter(h => !got.includes(h.id) && h.f(S)); if (out.length) { got.push(...out.map(h => h.id)); save(1); } return out; }
export const xmas = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 18) || (d.getMonth() === 0 && d.getDate() <= 6);
export const giftReady = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 31 && !S.seen['gift' + d.getFullYear()];
export function openGift() { if (!giftReady()) return null; S.seen['gift' + new Date().getFullYear()] = 1; const it = R.makeItem(tierNow(), { slot: 'amulet', rar: 2 }); it.name = 'Vánoční hvězda'; const out = { coins: 60, potions: 3, item: it }, g = gain(out); save(); return { ...out, ...g }; }
