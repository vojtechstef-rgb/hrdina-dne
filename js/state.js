// Stav hry, ukládání v telefonu a všechny akce, které stav mění.
import * as R from './rules.js';
const KEY = 'hrdina-dne', TRIAL = KEY + '-zk', MODE = KEY + '-hra';
export let S = null;
/** Zkušební hra má vlastní uložení. Která hra se otevře, se rozhodne jednou při startu a do té druhé se pak už nezapisuje. */
let trial = false, closed = false;
export const inTrial = () => trial;
const subs = new Set();
export const onChange = f => subs.add(f);
let timer = 0;

export function fresh() {
  return {
    v: 4, name: '', look: { hair: 0, skin: 0, cloth: 0, long: 0, hat: '' }, created: R.dayKey(), lastDay: R.dayKey(),
    xp: 0, coins: 20, potions: 2, hp: 1, attr: { sil: 0, vit: 0, kaz: 0, mys: 0, srd: 0 },
    habits: [], todos: [], log: {}, streak: 0, best: 0, shields: 1,
    gear: R.starterGear(), up: {}, bag: [], mats: Array(9).fill(0), dry: 2, hold: 0, elix: {}, pets: ['egg'], pet: 'egg',
    world: { zone: -1, x: 0, y: 0, prog: Array(8).fill(0), farm: 0, grit: 0, down: { day: '', list: [], mobs: {} } }, tower: 1,
    shop: { day: '', items: [], potions: 0, week: '', epic: null }, ach: {}, friends: [], focus: null,
    stats: { done: 0, good: 0, perfect: 0, kills: 0, deaths: 0, duels: 0, epic: 0, legend: 0, coins: 0, back: 0, focus: 0, mobs: {} }, set: { sound: 1, music: 0, badge: 0, hand: 'l' }, seen: { v4: 1, v5: 1 },
    push: { on: 0, am: 1, pm: 1, amAt: '08:00', pmAt: '20:00', srv: '' },
  };
}
// ---------- Uložení: localStorage a kopie v IndexedDB ----------
let dbp;
const db = () => (dbp ||= new Promise((ok, no) => { const q = indexedDB.open(KEY, 1); q.onupgradeneeded = () => { q.result.createObjectStore('photos', { keyPath: 'id' }); q.result.createObjectStore('kv'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
const tx = async (store, mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
/** Uloží vedle hry věc, kterou čte i service worker. */
export const keep = async (k, v) => { if (!trial) await tx('kv', 'readwrite', s => s.put(v, k)).catch(() => { }); };
const plain = o => o && typeof o === 'object' && !Array.isArray(o);
function merge(a, b) { for (const k in b) if (plain(b[k]) && plain(a[k])) merge(a[k], b[k]); else a[k] = b[k]; return a; }
/** Doplní do uložené hry vše, co v ní chybí. Výbava se nemíchá se startovní. Kdo hrál ještě s malými šancemi na dobrou výbavu (před v5), má do příští truhly náskok. */
function adopt(d) { const s = fresh(), gear = d.gear; merge(s, d); if (gear) s.gear = { ...Object.fromEntries(R.SLOT_KEYS.map(k => [k, null])), ...gear }; if (d.seen?.v5 === undefined) { s.seen.v5 = 0; s.dry = Math.max(s.dry, 3); } return s; }

/** Vrátí datum založení úkolům, kterým ho dřívější verze při úpravě smazala (zmizely tím ze seznamu). */
function mend() {
  const T = today(), days = Object.keys(S.log).sort();
  for (const h of S.habits) if (!h.created) { h.created = days.find(k => S.log[k].h?.[h.id]) || T; const m = R.medalOf(timesDone(h)); if (m >= 0) h.medal = m; }
  for (const t of S.todos) { if (!t.created) t.created = t.due && t.due < T ? t.due : T; t.done ||= ''; }
}
/** Převod z druhé verze: kusy dostanou kvalitu ze šesti stupňů, vylepšení se přesune na místo výbavy a XP mají desetkrát jemnější měřítko. */
export function migrate2(o) {
  const d = structuredClone(o), items = [...Object.values(d.gear || {}), ...(d.bag || [])].filter(Boolean); d.v = 3; d.up = {}; d.xp = Math.round((d.xp || 0) * 10); d.shop = { day: '' };
  for (const [k, it] of Object.entries(d.gear || {})) if (it?.plus) d.up[k] = Math.ceil(it.plus * 1.8);
  for (const it of items) { it.rar = Math.min(R.LEGENDARY, (it.rar || 0) + (it.tier ? 1 : 0)); delete it.plus; if (it.slot === 'belt') it.name = it.rar === R.LEGENDARY ? 'Plášť pevné vůle' : R.CAPES[it.tier]; }
  for (const l of Object.values(d.log || {})) for (const e of Object.values(l.h || {})) if (e.r?.length) e.r[0] *= 10; for (const t of d.todos || []) if (t.r?.length) t.r[0] *= 10; for (const f of d.friends || []) f.atk *= 2;
  d.stats = { ...d.stats, epic: items.filter(it => it.rar >= R.EPIC).length }; return d;
}
/** Převod z třetí verze: tábory mají jiné úrovně a vydělává se víc. Hrdina proto dostane aspoň úroveň tábora, na který se chystá, a doplatek na vylepšení. Lektvar teď doplní všechny životy, takže jich stačí míň. */
export function migrate3(o) {
  const s = adopt({ ...structuredClone(o), v: 4 }), l = s.log[today()], l0 = R.levelOf(s.xp).level, z = R.topZone(s), Z = R.ZONES[z], lv = Math.max(l0, Z.lv[s.world.prog[z]] ?? Z.bossLv), n = Math.min(900, 60 * lv);
  if (lv > l0) s.xp = R.xpTotal(lv); s.hp = 1; s.potions = R.clamp(s.potions, 1, R.POTION_MAX); s.shop.potions = 0; s.coins += n; s.seen = { ...s.seen, v4: 0, pay: n, up: lv - l0 };
  if (l) { delete l.debt; if (Object.values(l.h || {}).some(e => e.r?.[2])) l.po = 1; } return s;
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
const upgradeSave = d => (d.v || 1) < 2 ? migrate(d) : d.v < 3 ? migrate3(migrate2(d)) : d.v < 4 ? migrate3(d) : adopt(d);
/** Rozehraná zkušební hra, nebo null. */
export function savedTrial() { try { const d = JSON.parse(localStorage.getItem(TRIAL)); return d?.trial && d.name ? d : null; } catch { return null; } }
/** Přepne na zkušební hru d, bez ní zpátky na opravdovou. Platí po novém načtení stránky, do té doby už se nic neukládá. */
export function switchTo(d) { saveNow(); if (d) { localStorage.setItem(TRIAL, JSON.stringify({ ...d, trial: { ...d.trial, on: R.dayKey() } })); localStorage.setItem(MODE, 'zk'); } else localStorage.removeItem(MODE); closed = true; }
export async function load() {
  trial = closed = false; let raw = null;
  try { if (localStorage.getItem(MODE)) { const d = savedTrial(); if (d?.trial.on === R.dayKey()) { trial = true; S = adopt(d); return true; } localStorage.removeItem(MODE); } } catch { } // další den se zase otevře opravdová hra
  try { raw = localStorage.getItem(KEY); } catch { }
  if (!raw) try { raw = await tx('kv', 'readonly', s => s.get('state')); } catch { }
  let data = null; try { data = raw && JSON.parse(raw); } catch { }
  if (data?.name && (data.v || 1) < 4) { // původní hra zůstane uložená stranou
    const old = '-v' + (data.v || 1); try { localStorage.setItem(KEY + old, raw); } catch { } tx('kv', 'readwrite', s => s.put(raw, 'state' + old)).catch(() => { }); S = upgradeSave(data); saveNow();
  } else S = data?.name ? adopt(data) : fresh();
  S.world.farm = 0; mend();
  navigator.storage?.persist?.().catch(() => { });
  return !!data?.name;
}
export function saveNow() { clearTimeout(timer); timer = 0; if (!S || closed) return; const raw = JSON.stringify(S); try { localStorage.setItem(trial ? TRIAL : KEY, raw); } catch { } keep('state', raw); }
export function save(quiet) { if (!timer) timer = setTimeout(saveNow, 400); if (!quiet) for (const f of subs) f(); }
export async function wipe() { clearTimeout(timer); timer = 0; S = null; for (const k of [KEY, KEY + '-v1', KEY + '-v2', KEY + '-v3', TRIAL, MODE]) try { localStorage.removeItem(k); } catch { } try { await tx('kv', 'readwrite', s => s.clear()); await tx('photos', 'readwrite', s => s.clear()); } catch { } }
export const exportData = () => JSON.stringify({ app: 'hrdina-dne', at: new Date().toISOString(), state: S });
export function importData(text) { const d = JSON.parse(text); if (d.app !== 'hrdina-dne' || !d.state?.name || !Array.isArray(d.state.habits)) throw new Error('Tohle není záloha Hrdiny dne.'); S = upgradeSave(d.state); mend(); saveNow(); }

// ---------- Úkoly: opakované (habits) i jednorázové (todos) ----------
/** Ve zkušební hře jde den přeskočit. */
export const today = () => R.dayKey(Date.now() + (S?.trial?.day || 0) * 864e5);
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
      if (p.done === p.total) S.stats.perfect++; if (R.goodDay(p.done, p.total) && !dayLog(k).chest) { S.dry++; S.hold = Math.max(S.hold, R.chestKind(S.streak)); }
    }
    rep = { day: k, ...p, streak: S.streak, shield: shield || rep?.shield, lost: rep?.lost || (before > 0 && S.streak === 0 && p.total > 0 ? before : 0) };
    k = R.addDays(k, 1);
  }
  const old = R.addDays(now, -60); S.todos = S.todos.filter(t => !t.done || t.done > old);
  S.lastDay = now; S.hp = 1; S.world.farm = 0; save(); return rep;
}

// ---------- Životy a odměny ----------
export const level = () => R.levelOf(S.xp).level;
export const stats = () => R.heroStats(S, today());
/** Kolik životů má hrdina ve světě. Doplní je ráno, lektvar, nová úroveň a každý nově dobytý tábor. Podzemí a denní boss se jich netýkají. */
export const life = (h = stats()) => ({ hp: S.hp > 0 ? R.clamp(Math.ceil(S.hp * h.hp - 1e-6), 1, h.hp) : 0, max: h.hp });
export const drink = () => { if (S.potions < 1 || S.hp >= 1) return 0; const b = S.hp; S.potions--; S.hp = 1; save(); return 1 - b; };
/** Za kolik milisekund začne nový den a s ním plné životy. */
export const untilDawn = (t = Date.now()) => { const d = new Date(t), e = new Date(d); e.setHours(R.DAY_START, 0, 0, 0); if (e <= d) e.setDate(e.getDate() + 1); return e - d; };
/** Hrdina padl: nemá žádné životy a farmení končí. Když padl v táboře, který ještě nedobyl (fresh), příště tam bije o kus víc. */
export const fall = fresh => { S.hp = 0; S.world.farm = 0; S.stats.deaths++; if (fresh) S.world.grit = Math.min(R.GRIT_MAX, (S.world.grit || 0) + 1); save(1); };
/** Kolik pokusů dnes zbývá v podzemí ('tower') a s denním bossem ('daily'). Počítají se jen prohry. */
export const tries = k => Math.max(0, R.TRIES - (S.log[today()]?.lost?.[k] || 0));
export const lose = k => { const l = dayLog(); (l.lost ||= {})[k] = (l.lost[k] || 0) + 1; save(1); };
/** Jakmile den platí, přijde jeden lektvar. Jednou za den, i kdyby se úkoly vracely a plnily znovu. */
export const potionDue = () => !S.log[today()]?.po;
function dayPotion() { const l = dayLog(); if (l.po || !todayGood()) return 0; if (S.potions >= R.POTION_MAX) { l.po = 2; return 0; } l.po = 1; S.potions++; return 1; }
export function gain({ xp = 0, coins = 0, potions = 0, mat = 0, tier = 1, item = null, heal = 0 }) {
  const l0 = level(); S.xp += xp; S.coins += coins; S.stats.coins += coins; S.potions = Math.min(R.POTION_MAX, S.potions + potions); if (mat) S.mats[tier] += mat;
  let sold = 0; if (item) sold = addItem(item); const up = level() - l0; if (up > 0 || heal) S.hp = 1;
  return { up, level: level(), sold };
}
export const BAG = 24;
export function addItem(it) { if (it.rar >= R.EPIC) S.stats.epic++; if (it.rar === R.LEGENDARY) S.stats.legend++; if (S.bag.length >= BAG) { const p = R.sellPrice(it); S.coins += p; return p; } it.fresh = 1; S.bag.push(it); return 0; }

/** Splní úkol (nebo jednu jeho část). Vrací odměnu. */
export function tick(t) {
  if (isDone(t)) return null; const l = dayLog(), todo = isTodo(t);
  if (!todo) { const e = l.h[t.id] ||= { n: 0 }; e.n++; if (e.n < (t.target || 1)) { save(); return { partial: true, n: e.n, target: t.target }; } }
  const back = comeback(), focus = !!l.f?.[t.id], onTime = !todo && R.inWindow(t), r = R.taskReward({ diff: t.diff, level: level(), streak: S.streak, onTime, doneToday: l.n || 0, back, focus });
  let c = 0; if (l.debt) { c = Math.min(l.debt, r.coins); r.coins -= c; l.debt -= c; }
  const cat = R.ATTR[t.cat] ? t.cat : 'kaz', g = gain(r); S.attr[cat] += r.attr; S.stats.done++; l.n = (l.n || 0) + 1; if (back) S.stats.back++;
  const rec = [r.xp, r.coins + c, 0, r.attr]; if (todo) { t.done = today(); t.r = rec; } else Object.assign(l.h[t.id], { r: rec, at: Date.now() });
  S.best = Math.max(S.best, streakNow()); let medal = null; if (!todo) { const m = R.medalOf(timesDone(t)); if (m > (t.medal ?? -1)) { t.medal = m; medal = m; } }
  const potions = dayPotion(); save(); return { ...r, potions, cat, onTime, back, focus, medal, ...g };
}
/** Vrátí splnění i s odměnou. Co už je utracené, strhne se z příští odměny. */
export function untick(t) {
  const l = dayLog(), todo = isTodo(t), e = todo ? t : l.h[t.id]; if (todo ? !t.done : !e?.n) return false;
  if (e.r?.length) {
    const [xp, c, , at] = e.r, cat = R.ATTR[t.cat] ? t.cat : 'kaz', dc = Math.max(0, c - S.coins); S.xp = Math.max(0, S.xp - xp); S.coins = Math.max(0, S.coins - c); S.attr[cat] = Math.max(0, S.attr[cat] - at); S.stats.done = Math.max(0, S.stats.done - 1);
    if (dc) l.debt = (l.debt || 0) + dc; if (!todo || t.done === today()) l.n = Math.max(0, (l.n || 1) - 1);
  }
  if (todo) { t.done = ''; delete t.r; } else { e.n = Math.max(0, e.n - 1); delete e.r; delete e.at; if (!e.n) delete l.h[t.id]; }
  if (l.po === 1 && S.potions && !todayGood()) { S.potions--; delete l.po; } save(); return true;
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
/** Truhla, kterou dá den po dnech série (ahead = kolikátý den odteď). */
const chestOn = ahead => R.chestKind(S.streak + 1 + ahead);
/** Dnešní truhla. Zlatá nebo legendární, na kterou v její den nedošlo, počká na nejbližší den, kdy bude hotovo všechno (S.hold). */
export const chest = () => ({ open: !!S.log[today()]?.chest, ready: !S.log[today()]?.chest && allDone(), kind: S.hold || chestOn(0) });
/** Nejbližší truhly, když se bude plnit všechno a nic epického mezitím nepadne: [{ k: den, kind, p: šance }]. Poslední je ta, která ho má jistý. */
export function chestAhead() {
  const luck = stats().luck, out = [], skip = chest().open ? 1 : 0; let hold = S.hold;
  for (let i = 0; i < 9 && !(out.at(-1)?.p >= 1); i++) { const own = chestOn(i + skip), kind = hold || own; hold = hold ? own : 0; out.push({ k: R.addDays(today(), i + skip), kind, p: R.epicChance(kind, S.dry + i, luck) }); } return out;
}
/** S.dry = kolik splněných dní už z truhly nic epického nepadlo. Každý takový den zvedá šanci. */
export function openChest() {
  const c = chest(); if (!c.ready) return null; dayLog().chest = 1; const out = R.chestLoot({ level: level(), tier: craftTier(), kind: c.kind, luck: stats().luck, dry: S.dry, gear: S.gear }), g = gain(out);
  S.dry = out.item.rar >= R.EPIC ? 0 : S.dry + 1; S.hold = S.hold ? chestOn(0) : 0; save(); return { ...out, kind: c.kind, ...g };
}
export const bossOpen = () => todayGood();
export const bossBeaten = () => S.log[today()]?.boss === 1;

// ---------- Obchody ----------
const monday = () => R.addDays(today(), -R.dow(today()));
/** Kupec: každý den čtyři jiné kusy a na celý týden jeden epický ve výloze, čas od času legendární. */
export function shop() {
  const t = craftTier();
  if (S.shop.day !== today()) { const r = R.rngFrom(R.hash('s' + today() + S.created)), sl = [...R.SLOT_KEYS]; for (let i = sl.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sl[i], sl[j]] = [sl[j], sl[i]]; } Object.assign(S.shop, { day: today(), potions: 0, items: sl.map((slot, i) => R.makeItem(t, { r, slot, rar: i === 0 ? 3 : r() < .4 ? 2 : 1 })).sort((a, b) => better(b) - better(a) || b.rar - a.rar).slice(0, 4) }); save(1); }
  if (S.shop.week !== monday()) { const r = R.rngFrom(R.hash('w' + monday() + S.created)); S.shop.week = monday(); const rar = r() < R.TOP.shop ? R.LEGENDARY : R.EPIC; S.shop.epic = R.makeItem(t, { r, slot: R.luckySlot(S.gear, rar, r), rar }); save(1); }
  return S.shop;
}
const pay = c => S.coins >= c && ((S.coins -= c), true);
export const potionsLeft = () => R.POTIONS_PER_DAY - shop().potions;
export const potionCost = () => R.potionPrice(level(), shop().potions);
export function buyPotion() { if (potionsLeft() < 1 || S.potions >= R.POTION_MAX || !pay(potionCost())) return false; S.shop.potions++; S.potions++; save(); return true; }
export function buyShield() { if (S.shields >= R.SHIELDS_MAX || !pay(R.shieldPrice(level()))) return false; S.shields++; save(); return true; }
export function buyElixir(k) { if (S.elix[k] === today() || !pay(R.elixirPrice(level()))) return false; S.elix[k] = today(); save(); return true; }
export function buyItem(id) { const Q = shop(), it = Q.epic?.id === id ? Q.epic : Q.items.find(x => x.id === id); if (!it || S.bag.length >= BAG || !pay(R.offerPrice(it))) return null; if (it === Q.epic) Q.epic = null; else Q.items.splice(Q.items.indexOf(it), 1); addItem(it); save(); return it; }
export function buyPet(id) { const p = R.PETS.find(x => x.id === id); if (!p || S.pets.includes(id) || R.topZone(S) < p.zone || !pay(p.cost)) return false; S.pets.push(id); S.pet = id; save(); return true; }
export const setPet = id => { if (S.pets.includes(id)) { S.pet = id; save(); } };

// ---------- Kovář ----------
export const upOf = slot => S.up[slot] || 0;
export const canUp = slot => !!S.gear[slot] && upOf(slot) < level() + R.UP_OVER && S.coins >= R.upCost(slot, upOf(slot));
/** Vylepší místo ve výbavě o stupeň. Platí i pro každý další kus, který tam přijde. */
export function upgrade(slot) { if (!canUp(slot)) return false; S.coins -= R.upCost(slot, upOf(slot)); S.up[slot] = upOf(slot) + 1; save(); return true; }
/** Kolik vylepšení jde koupit najednou, když se bere pokaždé to nejlevnější: { n, coins, up }. */
export function upPlan() {
  const up = { ...S.up }, max = level() + R.UP_OVER, cost = k => R.upCost(k, up[k] || 0), out = { n: 0, coins: 0, up };
  for (;;) { const k = R.SLOT_KEYS.filter(k => S.gear[k] && (up[k] || 0) < max).sort((a, b) => cost(a) - cost(b))[0]; if (!k || out.coins + cost(k) > S.coins) return out; out.coins += cost(k); out.n++; up[k] = (up[k] || 0) + 1; }
}
export function upgradeAll() { const p = upPlan(); if (!p.n) return 0; S.coins -= p.coins; S.up = p.up; save(); return p.n; }
/** Nejlepší materiál, ze kterého může kovář pro hrdinu pracovat. */
export const craftTier = () => { let t = tierNow(); while (t > 1 && R.TIERS[t].lv > level()) t--; return t; };
/** Co by kovář na tom místě udělal: na prázdné místo vyrobí obyčejný kus, jinak překove ten můj na lepší materiál a kvalita zůstane. */
export function work(slot) {
  const t = craftTier(), it = S.gear[slot]; if (it?.rar && it.tier >= t) return null; const cost = R.forgeCost(slot, t, it?.rar);
  return { make: !it, tier: t, ...cost, item: it ? R.reforged(it, t) : { ...R.makeItem(t, { r: R.rngFrom(R.hash(slot + t + today())), slot, rar: 1 }), id: 'made' }, ok: S.coins >= cost.coins && S.mats[t] >= cost.mat };
}
export function forge(slot) { const w = work(slot); if (!w?.ok) return null; S.coins -= w.coins; S.mats[w.tier] -= w.mat; S.gear[slot] = w.item; if (w.make) w.item.id = R.uid(); save(); return w.item; }

// ---------- Výměna: dobrý kus se neztratí, jen se promění ----------
export const canSwap = it => S.bag.includes(it) && it.rar > 2;
/** Vzácný a lepší kus z batohu se vymění za stejně dobrý na jiné místo. */
export function swap(id, slot) { const i = S.bag.findIndex(x => x.id === id), it = S.bag[i]; if (!it || !canSwap(it) || slot === it.slot || !pay(R.swapPrice(it))) return null; return S.bag[i] = { ...R.makeItem(it.tier, { slot, rar: it.rar }), fresh: 1 }; }
/** Tři stejně dobré kusy z batohu na spojení: ten vybraný a k němu dva nejslabší. */
export const trio = it => it.rar > 1 && it.rar < R.LEGENDARY && S.bag.includes(it) ? [it, ...S.bag.filter(x => x !== it && x.rar === it.rar).sort((a, b) => usable(a) - usable(b) || a.tier - b.tier).slice(0, 2)] : [];
export const mergeTier = a => Math.max(...a.map(x => x.tier));
export function fuse(id, slot) {
  const it = S.bag.find(x => x.id === id), a = it ? trio(it) : []; if (a.length < 3 || !pay(R.mergePrice(it.rar, mergeTier(a)))) return null; S.bag = S.bag.filter(x => !a.includes(x));
  const n = R.makeItem(mergeTier(a), { slot, rar: it.rar + 1 }); addItem(n); save(); return n;
}

// ---------- Batoh ----------
export const byId = id => S.bag.find(x => x.id === id) || Object.values(S.gear).find(x => x?.id === id);
export const better = it => R.itemScore(it) > R.itemScore(S.gear[it.slot]) + .01;
export const usable = it => R.canWear(it, level()) && better(it);
export function equip(id) { const i = S.bag.findIndex(x => x.id === id); if (i < 0 || !R.canWear(S.bag[i], level())) return false; const it = S.bag.splice(i, 1)[0], old = S.gear[it.slot]; delete it.fresh; S.gear[it.slot] = it; if (old) S.bag.push(old); save(); return true; }
export function unequip(slot) { if (S.gear[slot] && S.bag.length < BAG) { S.bag.push(S.gear[slot]); S.gear[slot] = null; save(); } }
export function sell(id) { const i = S.bag.findIndex(x => x.id === id); if (i < 0) return 0; const p = R.sellPrice(S.bag[i]); S.bag.splice(i, 1); S.coins += p; save(); return p; }
/** Co jde hromadně prodat: slabší kusy, vzácné a lepší nikdy. */
export const junk = () => S.bag.filter(it => it.rar < 3 && !better(it));
export function sellJunk() { const j = new Set(junk()), p = [...j].reduce((a, it) => a + R.sellPrice(it), 0); S.bag = S.bag.filter(it => !j.has(it)); S.coins += p; save(); return { p, n: j.size }; }
export function equipBest() { let n = 0; for (const slot of R.SLOT_KEYS) { const b = S.bag.filter(x => x.slot === slot && usable(x)).sort((a, c) => R.itemScore(c) - R.itemScore(a))[0]; if (b && equip(b.id)) n++; } return n; }

// ---------- Postup světem ----------
const down = () => { const d = S.world.down; if (d.day !== today()) { d.day = today(); d.list = []; d.mobs = {}; } return d; };
/** Kdo dnes padl, vrátí se nejdřív zítra. */
export const isDown = (z, c) => down().list.includes(`${z}-${c}`);
export const slain = z => (down().mobs[z] ||= []);
/** Dobytý tábor zůstane prázdný navždycky. Dají se ale vyzvat znovu kvůli coinům, každý jednou denně (nejdřív den po dobytí). */
export const farmable = z => z < 0 ? [] : Array.from({ length: S.world.prog[z] }, (_, c) => c).filter(c => !isDown(z, c));
export const setFarm = on => { S.world.farm = on ? 1 : 0; save(1); };
/** Kolik coinů dá hrdinovi celý tábor, když ho vyčistí znovu. */
export const campPay = (z, c, h = stats()) => Math.round(R.campCoins(z, c, h.level) * h.coin);
/** Porážka náčelníka nebo bosse. Napoprvé otevře další část mapy, dá výbavu (z bosse aspoň epickou) a doplní životy. */
export function conquer(z, c) {
  down().list.push(`${z}-${c}`); const first = S.world.prog[z] === c, Z = R.ZONES[z], boss = c === R.CAMPS, K = boss ? R.BOSS : R.CHIEF, lv = boss ? Z.bossLv : Z.lv[c] + 1, h = stats(); if (first) { S.world.prog[z]++; S.world.grit = 0; }
  const rar = R.rollOf(R.campOdds(c)), item = first ? R.makeItem(Z.tier, { slot: boss ? R.luckySlot(S.gear, rar) : Z.loot[c], rar }) : null;
  const out = { xp: first ? K.first : K.xp, coins: Math.round((first ? K.prize : K.coins * R.pay(lv, h.level)) * R.coinScale(lv) * h.coin), mat: boss ? first ? 14 : 8 : first ? 8 : 4, tier: Z.tier, item, heal: first ? 1 : 0 }; S.stats.kills++; const g = gain(out); save(1); return { ...out, first, ...g };
}
export function towerWin() { const f = S.tower++, w = R.towerReward(f), out = { ...w, item: w.item ? R.makeItem(w.tier, { rar: R.rollOf(R.towerOdds(f, stats().luck)) }) : null }, g = gain(out); save(); return { ...out, ...g }; }
export function dailyWin() { dayLog().boss = 1; const out = { ...R.dailyReward(level()), tier: tierNow() }, g = gain(out); save(); return { ...out, ...g }; }

// ---------- Úspěchy a ozdoby ----------
export function checkAch() { const out = []; for (const [id, name, text, f] of R.ACH) if (!S.ach[id] && f(S)) { S.ach[id] = today(); out.push({ name, text }); } if (out.length) save(1); return out; }
/** Stavby, které v městečku přibyly od posledního pohledu. */
export function newBuilds() { const n = R.VILLAGE.filter(b => S.stats.done >= b.at).length, was = S.seen.built ?? n; if (S.seen.built === undefined || n > was) { S.seen.built = n; save(1); } return R.VILLAGE.slice(was, n); }
/** Nově odemčené pokrývky hlavy (každá se ohlásí jednou). */
export function newHats() { const got = S.seen.hats ||= []; const out = R.HATS.filter(h => !got.includes(h.id) && h.f(S)); if (out.length) { got.push(...out.map(h => h.id)); save(1); } return out; }
export const xmas = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 18) || (d.getMonth() === 0 && d.getDate() <= 6);
export const giftReady = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 31 && !S.seen['gift' + d.getFullYear()];
export function openGift() { if (!giftReady()) return null; S.seen['gift' + new Date().getFullYear()] = 1; const it = R.makeItem(craftTier(), { slot: 'amulet', rar: 3 }); it.name = 'Vánoční hvězda'; const out = { coins: 100, potions: 2, item: it }, g = gain(out); save(); return { ...out, ...g }; }
