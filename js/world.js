// Svět: pohyb, souboje, tábory a kořist. Kreslení má na starosti view.js.
import * as R from './rules.js';
import * as M from './map.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import * as View from './view.js';
import { sfx, music, haptic } from './audio.js';
const { TS } = M, TAU = Math.PI * 2, rnd = Math.random;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

export const hooks = { hud() { }, action() { }, title() { }, level() { }, camp() { }, died() { }, auto() { }, goal() { }, loot() { }, farm() { } };
export const input = { dx: 0, dy: 0, auto: false };
export const cds = { dash: 0, spin: 0, rage: 0 };
export const SKILLS = { dash: { lv: 2, cd: 4, name: 'Úskok', icon: 'dash' }, spin: { lv: 5, cd: 8, name: 'Vír', icon: 'spin' }, rage: { lv: 10, cd: 30, name: 'Hněv', icon: 'rage' } };
// Každá zbraň se drží jinak, ale za vteřinu ublíží stejně: dýka bodá rychle, kladivo pomalu a odhazuje.
const HOLD = { stick: { cd: .42, m: 1, arc: 1, push: 1 }, sword: { cd: .42, m: 1, arc: 1.1, push: 1 }, axe: { cd: .5, m: 1.19, arc: 1.45, push: 1.1 }, hammer: { cd: .6, m: 1.43, arc: 1, push: 1.9 }, dagger: { cd: .32, m: .762, arc: .8, push: .6 }, staff: { cd: .46, m: 1.095, arc: 1.25, push: 1.3 } };
/** Všechno, co se ve světě právě děje. */
export const w = { map: null, zone: -1, hero: null, mobs: [], act: [], shots: [], drops: [], parts: [], texts: [], marks: [], folk: [], pen: [], hens: [], birds: [], ghosts: [], steps: [], later: [], pet: null, stats: null, fig: null, foe: null, goal: null, near: null, fade: null, look: null, matUp: null, lost: null, ghost: false, might: 1, live: [], from: 0, shake: 0, freeze: 0, time: 0, glow: 0, day: '' };
let raf = 0, last = 0, running = false, paused = false, saveT = 0, dayT = 0;

// ---------- Mapy ----------
const built = new Map();
const { isWinter } = View;
const townKey = () => { const d = new Date(); return `town|${View.daylight(d) < .45 ? 1 : 0}|${isWinter(d) ? 1 : 0}|${R.VILLAGE.filter(b => St.S.stats.done >= b.at).length}`; };
/** Vytvoří a namaluje mapu, nebo vezme hotovou z paměti. V paměti zůstává městečko a jedna oblast. */
function build(z) {
  const key = z < 0 ? townKey() : 'z' + z; if (built.has(key)) return built.get(key);
  for (const k of [...built.keys()]) if (k.startsWith('town') === z < 0) built.delete(k);
  const m = plan(z, key); m.ground = M.paint(m); m.props.sort((a, b) => a.y - b.y); built.set(key, m); return m;
}
let half = null;
/** Rozložení mapy bez malování. Příprava na pozadí ho nechává stranou, aby se nedělalo dvakrát. */
function plan(z, key) { if (half?.key === key) { const m = half.m; half = null; return m; } const [, lit, win] = key.split('|'); return z < 0 ? M.townMap({ lit: lit === '1', winter: win === '1', done: St.S.stats.done, hero: Sp.heroFull(St.S.look, St.S.gear) }) : M.zoneMap(z); }
const place = () => { const p = St.S.world; if (!Number.isInteger(p.zone) || p.zone > 7 || (p.zone >= 0 && !R.zoneOpen(St.S, p.zone))) { p.zone = -1; p.x = 0; } return p; };
/** Připraví mapu předem, aby se svět otevřel hned. */
const idle = () => new Promise(f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 80));
export async function prepare() {
  if (!St.S?.name) return; const z = place().zone, key = z < 0 ? townKey() : 'z' + z; if (built.has(key)) return; await idle(); if (running) return; M.pool(z, z < 0 && isWinter());
  await idle(); if (running || built.has(key)) return; half = { key, m: plan(z, key) }; await idle(); if (!running && place().zone === z) build(z);
}
function gates() {
  const m = w.map; for (const g of m.gates) { const open = St.S.world.prog[w.zone] >= g.need; if (g.open === false && open) { g.sink = .001; for (const [x, y] of g.stakes) burst(x, y, ['#8a5f36', '#e0ba84', '#c9b28a'], 4, 50); } g.open = open; for (const k of g.tiles) m.T[k] = open ? M.PATH : M.GATE; }
}

// ---------- Bytosti ----------
function unit(id, lv, x, y, o = {}) {
  const b = R.MOBS[id] || { hp: 1, dmg: 1, spd: 30, ai: 'melee' }, q = R.mobStats(lv), k = o.boss ? R.BOSS : o.chief ? R.CHIEF : null, big = k ? 1.5 : 1, even = k ? Math.sqrt(R.evenOf(w.zone, o.c)) : 1, hp = Math.round(q.hp * (k ? k.hp * even * Math.sqrt(b.hp) : b.hp));
  return { id, lv, x, y, hx: x, hy: y, max: hp, hp, dmg: q.dmg * b.dmg * (k ? k.dmg * even : R.BITE) * ((o.c ?? o.s?.c) < St.S.world.prog[w.zone] ? R.TAME : 1), touch: k?.touch, spec: k?.spec, spd: k ? Math.max(30, b.spd * .8) : b.spd, ai: b.ai, fly: b.fly, pack: b.pack, glow: b.glow, r: Sp.MOB[id].w * big / 2, k: big, st: k ? 'sleep' : 'idle', t: rnd() * 2, cd: 0, face: rnd() < .5 ? 1 : -1, hit: 0, kx: 0, ky: 0, dead: 0, ph: rnd() * 9, n: 0, ...o };
}
const spot = k => [k % w.map.W * TS + 8, (k / w.map.W | 0) * TS + 12];
function mobAt(s, i) { const Z = R.ZONES[w.zone]; return unit(Z.mobs[s.mix && s.c ? s.c - 1 : s.c], Math.max(1, Z.lv[s.c] - (s.mix ? 1 : 0)), ...spot(s.k), { s, i }); }
/** Náčelník sedí u ohně svého tábora. */
function chiefAt(c) { const Z = R.ZONES[w.zone], C = w.map.camps[c]; return unit(Z.mobs[c], Z.lv[c] + 1, C.X, C.Y + 27, { chief: 1, c, name: Z.chiefs[c], atk: R.chiefAttack(Z.mobs[c]), see: 74, leash: 176, every: 3.6 }); }
const bossAt = () => { const Z = R.ZONES[w.zone], [x, y] = w.map.arena; return unit(Z.boss, Z.bossLv, x * TS + 8, y * TS + 14, { boss: 1, c: R.CAMPS, name: R.BOSSES[Z.boss].name, atk: R.BOSSES[Z.boss].atk, see: 86, leash: 196, every: 2.4 }); };
/** Osídlí mapu. Dobyté tábory zůstávají prázdné, jen při farmení se do nich příšery vrátí. Kdo dnes padl, přijde nejdřív zítra. */
function populate() {
  const z = w.zone; w.day = St.today(); w.mobs = []; w.act = []; w.foe = null; if (z < 0) return; const p = St.S.world.prog[z], old = St.S.world.farm ? St.farmable(z) : [], on = c => c >= p || old.includes(c), gone = new Set(St.slain(z));
  w.map.spots.forEach((s, i) => on(s.c) && !gone.has(i) && w.mobs.push(mobAt(s, i))); for (let c = 0; c < R.CAMPS; c++) if (on(c)) w.mobs.push(chiefAt(c)); if (on(R.CAMPS)) w.mobs.push(bossAt());
}
/** Všichni od jednoho tábora: příšery i náčelník. */
const campOf = m => m.minion ? -1 : m.s ? m.s.c : m.c;
/** Patří k táboru, který hrdina ještě nedobyl. Přivolaní pomocníci patří k tomu, kdo je přivolal. */
const isNew = m => m.minion ? !!w.foe && campOf(w.foe) >= w.prog : campOf(m) >= w.prog;
const vanish = o => { o.dead = .001; burst(o.x, o.y - 6, ['#c9c3d4', '#efe9f4'], 9, 60); };

// ---------- Pohyb a překážky ----------
const tile = (x, y) => { const m = w.map, i = x / TS | 0, j = y / TS | 0; return x < 0 || y < 0 || i >= m.W || j >= m.H ? M.WALL : m.T[j * m.W + i]; };
const free = t => t === M.G || t === M.PATH || t === M.STONE, solid = (x, y) => !free(tile(x, y));
const block = (x, y, r) => solid(x - r, y) || solid(x + r, y) || solid(x - r, y - 5) || solid(x + r, y - 5);
function move(e, dx, dy, r = 4) { let ok = false; if (dx && !block(e.x + dx, e.y, r)) { e.x += dx; ok = true; } if (dy && !block(e.x, e.y + dy, r)) { e.y += dy; ok = true; } return ok; }
const step1 = (m, a, v, dt) => { const s = v * dt; if (!move(m, Math.cos(a) * s, Math.sin(a) * s, 5)) m.stuck = (m.stuck || 0) + dt; if (Math.abs(Math.cos(a)) > .15) m.face = Math.cos(a) > 0 ? 1 : -1; };
const tileOf = e => (Math.max(0, e.y - 2) / TS | 0) * w.map.W + (e.x / TS | 0);
/** Vzdálenost všech dlaždic od cíle po schůdné zemi. shut = zavřené palisády nevadí. */
function field(k0, shut) { const m = w.map, D = new Int16Array(m.T.length).fill(-1), q = [k0]; D[k0] = 0; for (let h = 0; h < q.length; h++) for (const d of [1, -1, m.W, -m.W]) { const n = q[h] + d; if (D[n] === -1 && (free(m.T[n]) || (shut && m.T[n] === M.GATE))) { D[n] = D[q[h]] + 1; q.push(n); } } return D; }

// ---------- Životní cyklus ----------
export function refresh() {
  const S = St.S, d = St.goodDays(); w.stats = St.stats(); w.fig = Sp.figure(S.look, S.gear); w.hold = HOLD[S.gear.weapon?.icon] || HOLD.stick; w.flag = Sp.CLOTH[S.look.cloth || 0]; w.fiery = S.pet === 'egg'; w.gift = St.giftReady(); w.trail = R.trailOf(St.streakNow()); w.might = R.might(w.stats); vital();
  w.pet = { cd: 0, face: 1, hop: 0, x: w.hero?.x - 10 || 0, y: w.hero?.y || 0, ...w.pet, sp: Sp.petSprite(S.pet, R.petStage(d)), awake: S.pet !== 'egg' || R.petStage(d) > 0 };
}
/** Co se má kreslit podle životů a postupu. Bez životů je z hrdiny duch: chodit může, bojovat ne. */
function vital() { const { hp, world } = St.S; w.ghost = hp <= 0; w.low = hp > 0 && hp < .25; w.prog = w.zone < 0 ? 0 : world.prog[w.zone]; w.live = world.farm ? St.farmable(w.zone) : []; }
/** Kde hrdina na mapě začne: u ohně posledního dobytého tábora, při farmení před vchodem do vybraného. */
function spawn(m, at) {
  const c = Math.min(St.S.world.prog[m.z], R.CAMPS) - 1; if (m.z === undefined || m.z < 0) return m.start; if (at?.in) { const g = m.gates[at.in]; return [g.X + (g.hor ? g.dir * 12 : 0), g.Y + (g.hor ? 5 : g.dir * 12)]; }
  return at?.in === 0 || c < 0 ? m.start : [m.camps[c].X, m.camps[c].Y + 30];
}
function enter(z, at) {
  const S = St.S, m = build(z); w.zone = z; w.map = m; S.world.zone = z; if (z < 0) S.world.farm = 0; vital(); let [x, y] = Array.isArray(at) ? at : spawn(m, at);
  for (const k of ['shots', 'drops', 'parts', 'texts', 'marks', 'birds', 'ghosts', 'steps', 'later']) w[k] = []; for (const g of m.gates) { g.open = undefined; g.sink = 0; } gates(); if (block(x, y, 4)) [x, y] = m.start;
  w.hero = { x, y, dir: 'd', walk: 0, atk: 0, swing: 0, ang: 0, inv: 1.4, hurt: 0, dash: 0, rage: 0, spin: 0, dead: 0, still: 0 }; w.near = null; w.look = null; hooks.action(null); refresh(); w.pet.x = x + (w.map.door?.[0] > x ? 24 : -24); w.pet.y = y + 4;
  populate(); people(); aim(); music(S.set.music, Math.max(0, z)); persist(); View.snap(w); hooks.hud();
}
export function start(canvas) {
  const p = place(), m = built.get(p.zone < 0 ? townKey() : 'z' + p.zone); View.attach(canvas); w.fade = null; if (!w.hero || w.hero.dead || w.zone !== p.zone || w.map !== m || w.day !== St.today()) enter(p.zone, p.x ? [p.x, p.y] : undefined); else { refresh(); gates(); aim(); }
  input.dx = input.dy = 0; input.auto = false; running = true; paused = false; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); music(St.S.set.music, Math.max(0, w.zone)); hooks.action(w.near); hooks.hud();
}
export function stop() { if (!running) return; running = false; cancelAnimationFrame(raf); persist(); music(false); St.saveNow(); }
export const pause = p => { paused = p; if (!p) last = performance.now(); };
export const isRunning = () => running;
export const resize = () => View.resize();
export const setHudTop = v => View.setHudTop(v);
/** Zapomene všechno, co patřilo k předchozí hře (po obnovení zálohy nebo smazání). */
export const reset = () => { built.clear(); w.hero = null; w.map = null; };
function persist() { const p = St.S?.world; if (!p || !w.hero || w.hero.dead) return; p.zone = w.zone; p.x = Math.round(w.hero.x); p.y = Math.round(w.hero.y); }
function loop(t) { if (!running) return; const raw = Math.max(0, (t - last) / 1000), dt = Math.min(.05, raw); last = t; if (!paused) { w.time += dt; update(dt); } View.render(w, raw); raf = requestAnimationFrame(loop); }
/** Pro testy: odehraje kus hry bez vykreslování. */
export const step = (sec, dt = 1 / 30) => { for (let i = 0; i < sec / dt; i++) { w.time += dt; update(dt); } };
/** Přesun jinam: setmí se, postaví se nová mapa a zase se rozsvítí. at = [x, y], { in: tábor }, nebo nic: pak k poslednímu dobytému táboru. */
export function go(z, at, done, quiet) { if (w.fade) return; input.auto = false; hooks.auto(); w.fade = { t: 0, z, at, done, quiet }; }
/** Zapne farmení na mapě z od tábora c, nebo ho vypne: příšery z dobytých táborů se rozplynou a cesta k dalšímu náčelníkovi je volná. */
export function farm(on, z = w.zone, c = 0) {
  if (w.fade) return; St.setFarm(on); if (on) { w.from = c; return go(z, { in: c }); } if (w.zone < 0) return;
  for (const o of w.mobs) if (!o.dead && campOf(o) < w.prog) vanish(o); if (w.foe && campOf(w.foe) < w.prog) w.foe = null; w.shots = []; w.marks = []; vital(); aim(); hooks.hud(); hooks.farm(0);
}

// ---------- Efekty ----------
const text = (x, y, s, col = '#fff6e0', big = 0) => { w.texts.push({ x: x + rnd() * 8 - 4, y, s: String(s), col, big, t: 0 }); if (w.texts.length > 40) w.texts.shift(); };
const burst = (x, y, col, n = 8, v = 60) => { for (let i = 0; i < n && w.parts.length < 220; i++) { const a = rnd() * TAU, s = v * (.3 + rnd()); w.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, t: .3 + rnd() * .4, col: Array.isArray(col) ? R.pick(col) : col, s: rnd() < .4 ? 2 : 1 }); } };
const after = (t, f) => w.later.push({ t, f });

// ---------- Boj ----------
function hurtMob(m, mult = 1, src = w.hero) {
  if (m.dead) return; if (m.st === 'sleep') wake(m); const h = w.hero, s = w.stats, e = R.edge(s.level, m.lv), crit = rnd() < s.crit, d = Math.max(1, Math.round(s.atk * mult * (.9 + rnd() * .2) * (crit ? s.critDmg : 1) * e.deal * (isNew(m) ? 1 + R.gritOf(St.S) : 1)));
  m.hp -= d; m.hit = .12; m.prov = true; if (m.st === 'idle' || m.st === 'back') { m.st = 'chase'; if (m.pack) for (const o of w.act) if (o !== m && o.id === m.id && o.st === 'idle' && dist(o, m) < 90) o.st = 'chase'; }
  const a = angle(src, m), far = m.k > 1 && Math.hypot(m.x - m.hx, m.y - m.hy) > 40 && Math.cos(a) * (m.x - m.hx) + Math.sin(a) * (m.y - m.hy) > 0, k = far ? 0 : (m.boss ? 10 : m.chief || m.spd < 30 ? 26 : crit ? 150 : 90) * (src === h ? w.hold.push : .5); m.kx = Math.cos(a) * k; m.ky = Math.sin(a) * k;
  text(m.x, m.y - m.r * 1.2 - 4, d, crit ? '#ffd23e' : e.deal < .8 ? '#c9c3d4' : '#fff6e0', crit ? 1 : 0); sfx(crit ? 'crit' : 'hit'); if (crit) { w.shake = Math.max(w.shake, 2.5); w.freeze = .045; }
  burst(m.x, m.y - 6, ['#fff6e0', '#ffd23e'], 3, 50); if (m.hp <= 0) kill(m);
}
function kill(m) {
  const S = St.S, s = w.stats, big = m.chief || m.boss; m.dead = .001; m.hp = 0; sfx('die'); burst(m.x, m.y - 6, ['#fff6e0', '#c9c3d4', '#8a8498'], big ? 40 : 12, big ? 130 : 80); w.freeze = Math.max(w.freeze, big ? .16 : .03);
  S.stats.mobs[m.id] = (S.stats.mobs[m.id] || 0) + 1; if (big) return triumph(m); S.stats.kills++; if (m.minion) return; St.slain(w.zone).push(m.i);
  const xp = R.mobXp(m.lv, s.level), c = R.mobCoins(m.lv, s.level) * s.coin * (.7 + rnd() * .6), coins = Math.floor(c) + (rnd() < c % 1 ? 1 : 0), n = Math.min(3, coins), tier = R.ZONES[w.zone].tier;
  if (xp) { S.xp += xp; text(m.x, m.y - 24, `+${xp} XP`, '#a8f05a'); levels(St.level() - s.level); } for (let i = 0; i < n; i++) drop(m, 'coin', { n: Math.floor(coins / n) + (i < coins % n ? 1 : 0) });
  if (rnd() < R.matChance(m.lv, s.level, s.luck)) drop(m, 'mat', { tier }); if (s.level - m.lv <= 4 && rnd() < .015 * (1 + s.luck)) drop(m, 'item', { it: R.makeItem(tier, { luck: s.luck }) }); St.save(1); hooks.hud();
}
function levels(up) { if (up <= 0) return; const h = w.hero; St.S.hp = 1; refresh(); sfx('level'); burst(h.x, h.y - 8, ['#a8f05a', '#ffd23e', '#fff6e0'], 44, 110); w.glow = 1; text(h.x, h.y - 30, 'NOVÁ ÚROVEŇ', '#a8f05a', 2); hooks.level(w.stats.level); }
/** Padl náčelník nebo boss: jeho příšery se rozplynou. Napoprvé je tábor navždycky volný, doplní se životy a otevře se palisáda. */
function triumph(m) {
  const z = w.zone, h = w.hero; w.shake = 7; w.shots = []; w.marks = []; if (w.foe === m) w.foe = null; for (const o of w.mobs) if (!o.dead && (o.minion || campOf(o) === m.c)) vanish(o);
  const out = St.conquer(z, m.c); for (let i = 0; i < (m.boss ? 16 : 8); i++) drop(m, i % 3 ? 'coin' : 'mat', { n: 0, tier: out.tier, show: 1 }); sfx('win'); haptic(); levels(out.up); if (out.first) after(out.up > 0 ? .8 : .35, () => healed(h)); St.saveNow(); hooks.hud();
  after(.9, () => { if (out.first && !m.boss) { const g = w.map.gates[m.c + 1]; w.look = { x: g.X, y: g.Y, t: 1.7 }; after(.7, () => { sfx('chest'); gates(); vital(); aim(); }); } else { w.from = m.c + 1; aim(); } });
  vital(); after(out.first ? m.boss ? 1.8 : 2.9 : .5, () => { hooks.camp({ z, c: m.c, boss: m.boss, id: m.id, name: m.name, ...out }); if (St.S.world.farm && !St.farmable(z).length) { St.setFarm(0); input.auto = false; hooks.auto(); vital(); aim(); hooks.hud(); hooks.farm(1); } });
}
/** Životy jsou zase plné: záře, srdíčka a nápis. */
function healed(h) { vital(); w.glow = 1; h.inv = Math.max(h.inv, 1.4); burst(h.x, h.y - 8, ['#ff8a9a', '#ffd0d8', '#fff6e0'], 26, 80); text(h.x, h.y - 30, 'PLNÉ ŽIVOTY', '#ff9aa8', 2); hooks.hud(); }
const drop = (m, type, o = {}) => { const a = rnd() * TAU, v = 25 + rnd() * 35; w.drops.push({ type, x: m.x, y: m.y, z: 6, vz: 70 + rnd() * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, t: 0, ...o }); };
function take(d) {
  const S = St.S, h = w.hero; if (d.show) return void sfx('coin');
  if (d.type === 'coin') { S.coins += d.n; S.stats.coins += d.n; sfx('coin'); text(h.x, h.y - 20, `+${d.n}`, '#ffd23e'); }
  else if (d.type === 'mat') { S.mats[d.tier]++; sfx('coin'); w.matUp = { t: 1.4, tier: d.tier, n: S.mats[d.tier] }; }
  else { const sold = St.addItem(d.it); sfx('loot'); hooks.loot(d.it, sold); }
  St.save(1); hooks.hud();
}
function wake(b) { b.st = 'chase'; b.t = 1.7; b.n = 0; w.foe = b; sfx('boss'); w.shake = 4; hooks.title(b.name, b.boss ? `„${R.BOSSES[b.id].say}“` : `úroveň ${b.lv}`, b.boss); }
function hurtHero(d, from, lv) {
  const h = w.hero, S = St.S, s = w.stats; if (h.inv > 0 || h.dead || w.fade || w.ghost) return; const e = R.edge(s.level, lv ?? from.lv), dmg = Math.max(1, Math.round(d * (.9 + rnd() * .2) * (1 - s.red) * e.take)), a = angle(from, h);
  S.hp = Math.max(0, S.hp - dmg / s.hp); h.inv = .45; h.hurt = .18; w.shake = Math.max(w.shake, 2.4); w.freeze = Math.max(w.freeze, .03); sfx('hurt'); text(h.x, h.y - 20, `-${dmg}`, '#ff6a6a', dmg > s.hp * .2 ? 1 : 0); burst(h.x, h.y - 8, '#ff6a6a', 5); move(h, Math.cos(a) * 5, Math.sin(a) * 5);
  if (S.hp * s.hp < .5) die(from.by || from); vital(); hooks.hud();
}
/** Hrdina padl. Zapamatuje si, kdo to byl a kolik životů mu zbývalo, a probudí se bez životů u ohně posledního dobytého tábora. */
function die(by) {
  const f = w.foe && !w.foe.dead ? w.foe : by; w.lost = f?.id ? { id: f.id, name: f.name || R.mobName(f.id), left: R.clamp(f.hp / f.max, 0, 1), big: !!(f.chief || f.boss), fresh: isNew(f) } : null;
  w.hero.dead = 1.8; input.auto = false; hooks.auto(); w.shots = []; w.marks = []; w.freeze = .12; St.S.world.x = 0; St.fall(w.lost?.fresh); sfx('lose'); haptic();
}
/** Uprostřed souboje s náčelníkem se pít nedá: každý pokus je na jedny životy. */
export const duel = () => running && !!w.foe && !w.foe.dead;
export function drink() { const h = w.hero; if (running && (h?.dead || w.fade) || duel()) return 0; const f = St.drink(); if (!f) return 0; sfx('heal'); if (running) healed(h); return f; }
export const has = n => (w.stats?.level || St.level()) >= SKILLS[n].lv;
export function skill(n) {
  const h = w.hero; if (cds[n] > 0 || !has(n) || h.dead || w.fade || w.ghost && n !== 'dash') return false; cds[n] = SKILLS[n].cd; sfx('skill');
  if (n === 'spin') { h.spin = .4; for (const m of [...w.act]) if (dist(m, h) < 42 + m.r) hurtMob(m, 1.6 * w.hold.m); w.shake = 3; }
  if (n === 'dash') { h.da = input.dx || input.dy ? Math.atan2(input.dy, input.dx) : { d: Math.PI / 2, u: -Math.PI / 2, r: 0, l: Math.PI }[h.dir]; h.dash = .22; h.inv = Math.max(h.inv, .38); }
  if (n === 'rage') { h.rage = 5; burst(h.x, h.y - 8, ['#ff6a2d', '#ffd23e'], 30, 100); } return true;
}

// ---------- Každý okamžik ----------
function update(dt) {
  const h = w.hero, S = St.S; for (const k in cds) cds[k] = Math.max(0, cds[k] - dt); w.glow = Math.max(0, w.glow - dt); if (w.matUp && (w.matUp.t -= dt) < 0) w.matUp = null; if (w.look && (w.look.t -= dt) < 0) w.look = null;
  if (w.fade) { const f = w.fade, a = f.t; f.t += dt; if (a < .3 && f.t >= .3) { enter(f.z, f.at); f.t = .3; if (f.z >= 0 && !f.quiet) hooks.title(S.world.farm ? 'Farmení' : R.ZONES[f.z].name, '', false); } if (f.t > .65) { w.fade = null; f.done?.(); } fx(dt); return; }
  if (w.freeze > 0) { w.freeze -= dt; return; } for (const l of w.later) l.t -= dt; const due = w.later.filter(l => l.t <= 0); if (due.length) { w.later = w.later.filter(l => l.t > 0); for (const l of due) l.f(); }
  if (h.dead) { h.dead -= dt; if (h.dead <= 0) { h.dead = .01; go(w.zone, undefined, () => hooks.died(w.lost), 1); } fx(dt); return; }
  dayT += dt; if (dayT > 8) { dayT = 0; if (w.day !== St.today()) { vital(); populate(); aim(); hooks.hud(); } if (w.zone < 0 && !built.has(townKey())) enter(-1, [h.x, h.y]); }
  w.act = w.mobs.filter(m => !m.dead && Math.abs(m.x - h.x) < 230 && Math.abs(m.y - h.y) < 300); let gone = false;
  for (const m of w.mobs) if (m.dead) { m.dead += dt; gone ||= m.dead > 2; } else if (m.k > 1) { const near = w.act.includes(m); if (!near) { if (w.foe === m) w.foe = null; if (m.st !== 'sleep') Object.assign(m, { x: m.hx, y: m.hy, st: 'sleep', out: 0, stuck: 0, mad: 0, age: 0 }); } if (m.hp < m.max && (m.st === 'sleep' || m.st === 'home')) m.hp = Math.min(m.max, m.hp + m.max * .08 * dt); } if (gone) w.mobs = w.mobs.filter(m => m.dead <= 2);
  // pohyb hrdiny
  let dx = input.dx, dy = input.dy; if (dx || dy) { if (input.auto) { input.auto = false; hooks.auto(); } } else if (input.auto) [dx, dy] = autopilot(dt); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } h.moving = l > .12; h.mx = dx; h.my = dy;
  if (h.dash > 0) { h.dash -= dt; for (let i = 0; i < 3; i++) move(h, Math.cos(h.da) * 260 * dt / 3, Math.sin(h.da) * 260 * dt / 3); w.ghosts.push({ x: h.x, y: h.y, k: h.dir + 'a0', t: .25 }); }
  else if (h.moving) {
    const v = 78 * (h.rage > 0 ? 1.2 : 1) * (h.swing > 0 ? .55 : 1), f = h.walk | 0; move(h, dx * v * dt, dy * v * dt); h.walk += dt * 7; h.still = 0; if (h.swing <= 0) h.dir = Math.abs(dx) > Math.abs(dy) * .9 ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'd' : 'u';
    if ((h.walk | 0) !== f && (h.walk | 0) % 2 === 0) { if (w.fig.fx.feet) w.steps.push({ x: h.x + (h.walk % 4 < 2 ? -2 : 2), y: h.y - 1, t: 1, r: w.fig.fx.feet }); w.parts.push({ x: h.x + rnd() * 4 - 2, y: h.y, vx: -dx * 12, vy: -8, g: 10, t: .35, col: w.map.L.p[2], s: rnd() < .4 ? 2 : 1, a: .6 }); }
  } else { h.walk = 0; h.still += dt; }
  if (w.trail >= 0) burn(h);
  for (const k of ['inv', 'hurt', 'swing', 'rage', 'spin', 'atk']) h[k] = Math.max(0, h[k] - dt); if (w.ghosts.length) { for (const q of w.ghosts) q.t -= dt; w.ghosts = w.ghosts.filter(q => q.t > 0); } if (w.steps.length) { for (const q of w.steps) q.t -= dt * (q.f ? .95 : .7); w.steps = w.steps.filter(q => q.t > 0); }
  strike(); for (const m of [...w.act]) if (!m.dead) m.chief || m.boss ? brute(m, dt) : ai(m, dt); projectiles(dt); buddy(dt); loot(dt); if (w.zone < 0) townLife(dt); birds(dt); nearest(); guide(dt); fx(dt); saveT += dt; if (saveT > 5) { saveT = 0; persist(); St.save(1); }
}
/** Oheň za patami podle série dní: od tří dnů jiskry, od sedmi plamínky. */
function burn(h) {
  if (h.bx === undefined) { h.bx = h.x; h.by = h.y; } const d = Math.hypot(h.x - h.bx, h.y - h.by); if (d < 9) return; if (d < 60) { if (w.trail) w.steps.push({ x: h.bx + rnd() * 4 - 2, y: h.by, t: 1, f: w.trail, s: rnd() }); else for (let i = 0; i < 2; i++) w.parts.push({ x: h.bx + rnd() * 8 - 4, y: h.by, vx: rnd() * 16 - 8, vy: -14 - rnd() * 18, g: -12, t: .5 + rnd() * .3, col: R.pick(['#ff9a2d', '#ffe27a', '#f0503a']), s: 1 }); } h.bx = h.x; h.by = h.y;
}
/** Hrdina sám sekne po nejbližším nepříteli na dosah. Když před ním couvá, nesekne. */
function strike() {
  const h = w.hero; if (h.atk > 0 || w.ghost) return; let b = null, bd = 1e9; for (const m of w.act) { const d = dist(m, h) - m.r; if (!m.dead && d < 18 && d < bd) { bd = d; b = m; } } if (!b) return;
  const a = angle(h, b); if (h.moving && h.dash <= 0 && Math.cos(a) * h.mx + Math.sin(a) * h.my < -.35) return; h.ang = a; h.swing = .2; h.atk = w.hold.cd * (h.rage > 0 ? .5 : 1); h.dir = Math.abs(Math.cos(a)) > .7 ? Math.cos(a) > 0 ? 'r' : 'l' : Math.sin(a) > 0 ? 'd' : 'u';
  for (const m of [...w.act]) if (dist(m, h) - m.r < 20) { let q = Math.abs(angle(h, m) - a); q = Math.min(q, TAU - q); if (m === b || q < w.hold.arc) hurtMob(m, w.hold.m); }
}
function projectiles(dt) {
  const h = w.hero; for (const s of w.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; const t = tile(s.x, s.y + 4); if (!free(t) && t !== M.WATER) s.t = 0; else if (Math.hypot(s.x - h.x, s.y - h.y + 7) < 8) { hurtHero(s.d, s, s.lv); s.t = 0; } } w.shots = w.shots.filter(s => s.t > 0);
  for (const m of w.marks) { m.t -= dt; if (m.t <= 0 && !m.done) { m.done = 1; w.shake = Math.max(w.shake, 4); sfx('crit'); burst(m.x, m.y, ['#ff9a2d', '#fff6e0', '#c9a468'], 16, 90); if (Math.hypot(m.x - h.x, (m.y - h.y) * 1.3) < m.r) hurtHero(m.d, m, m.lv); } } w.marks = w.marks.filter(m => m.t > -.2);
}
function buddy(dt) {
  const p = w.pet, h = w.hero; p.cd -= dt; if (dist(p, h) > 170) { p.x = h.x - 10; p.y = h.y; } const tgt = p.awake && !w.ghost ? w.act.find(m => !m.dead && m.prov && dist(m, h) < 70) : null;
  if (tgt && dist(p, tgt) < 14 + tgt.r && p.cd <= 0) { p.cd = 1.1; p.lunge = .15; hurtMob(tgt, R.petDmg, p); } p.lunge = Math.max(0, (p.lunge || 0) - dt);
  const goal = tgt || h, d = dist(p, goal); p.go = d > (tgt ? 8 + tgt.r : 25); if (p.go) { const a = angle(p, goal), v = Math.min(120, d * 4 + 20); p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt; if (Math.abs(Math.cos(a)) > .2) p.face = Math.cos(a) > 0 ? 1 : -1; p.hop += dt * 10; }
}
function loot(dt) {
  const h = w.hero; for (const d of w.drops) { d.t += dt; d.vz -= 260 * dt; d.z = Math.max(0, d.z + d.vz * dt); if (!d.z) { d.vx *= .8; d.vy *= .8; } if (d.t > .55 && dist(d, h) < 140) { const a = Math.atan2(h.y - 4 - d.y, h.x - d.x), v = 90 + d.t * 130; d.x += Math.cos(a) * v * dt; d.y += Math.sin(a) * v * dt; if (dist(d, h) < 10) { d.got = 1; take(d); } } else { d.x += d.vx * dt; d.y += d.vy * dt; } } w.drops = w.drops.filter(d => !d.got && d.t < 60);
}
function fx(dt) {
  for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? 160) * dt; p.t -= dt; } w.parts = w.parts.filter(p => p.t > 0); for (const t of w.texts) t.t += dt; w.texts = w.texts.filter(t => t.t < .9); w.shake = Math.max(0, w.shake - dt * 14);
  for (const g of w.map.gates) if (g.sink) g.sink = Math.min(1, g.sink + dt * 1.4);
}

// ---------- Chování příšer ----------
function flinch(m, dt) { m.hit = Math.max(0, m.hit - dt); m.cd = Math.max(0, m.cd - dt); m.ph += dt; m.lunge = Math.max(0, (m.lunge || 0) - dt); if (Math.abs(m.kx) + Math.abs(m.ky) > 4) { move(m, m.kx * dt, m.ky * dt, 5); const f = .86 ** (dt * 60); m.kx *= f; m.ky *= f; } }
function ai(m, dt) {
  const h = w.hero; flinch(m, dt); const d = dist(m, h), a = angle(m, h), home = Math.hypot(m.x - m.hx, m.y - m.hy), meek = m.ai === 'calm' || R.danger(m.lv, w.stats.level) === 0; m.see = Math.max(0, (m.see || 0) - dt);
  if (m.st === 'idle') { m.t -= dt; if (m.t <= 0) { m.t = 1 + rnd() * 2; m.go = rnd() < .55 ? (home > 30 ? Math.atan2(m.hy - m.y, m.hx - m.x) : rnd() * TAU) : null; } if (m.go != null) step1(m, m.go, m.spd * .35, dt); if (!meek && !w.ghost && d < 62 && h.inv < 1) { m.st = 'chase'; m.see = .55; } }
  else if (m.st === 'back') { if (home < 8) { m.st = 'idle'; m.hp = m.max; m.prov = false; } else { step1(m, Math.atan2(m.hy - m.y, m.hx - m.x), m.spd * 1.3, dt); if ((m.stuck || 0) > 1.5) { m.x = m.hx; m.y = m.hy; m.stuck = 0; } } }
  else if (m.st === 'chase') {
    if (home > 150 || d > 170) { m.st = 'back'; return; }
    if (m.ai === 'ranged') { if (d > 78) step1(m, a, m.spd, dt); else if (d < 40) step1(m, a + Math.PI, m.spd * .7, dt); else m.face = h.x > m.x ? 1 : -1; if (m.cd <= 0 && d < 100) { m.st = 'wind'; m.t = .45; } }
    else if (m.ai === 'dash' && m.cd <= 0 && d > 26 + m.r && d < 66) { m.st = 'crouch'; m.t = .42; m.da = a; }
    else if (d < 20 + m.r && m.cd <= 0) { m.st = 'wind'; m.t = .36; } else if (d > 13 + m.r * .6) { m.run = (m.run || 0) + dt; step1(m, a + Math.sin(m.ph * 2) * .3, Math.min(72, m.spd * (1 + Math.min(.7, m.run * .1))), dt); }
  } else if (m.st === 'wind') { m.t -= dt; if (m.t <= 0) { m.st = 'chase'; m.cd = m.ai === 'ranged' ? 1.9 : 1.05; m.run = 0; if (m.ai === 'ranged') shot(m, a, 95); else { m.lunge = .15; if (d < 27 + m.r) hurtHero(m.dmg, m); } } }
  else if (m.st === 'crouch') { m.t -= dt; m.face = Math.cos(m.da) > 0 ? 1 : -1; if (m.t <= 0) { m.st = 'leap'; m.t = .34; } }
  else if (m.st === 'leap') { m.t -= dt; move(m, Math.cos(m.da) * 190 * dt, Math.sin(m.da) * 190 * dt, 5); if (d < 12 + m.r * .6) hurtHero(m.dmg, m); if (m.t <= 0) { m.st = 'chase'; m.cd = 1.5; } }
  for (const o of w.act) if (o !== m && Math.abs(o.x - m.x) < 12 && Math.abs(o.y - m.y) < 9) { const q = Math.atan2(m.y - o.y, m.x - o.x || .1); move(m, Math.cos(q) * 14 * dt, Math.sin(q) * 14 * dt, 5); }
}
const SHOT = { shroom: '#e8d05a', wisp: '#7ff0cf', glassspider: '#7fdcf4', shaman: '#a8f05a', cobra: '#a8e05a', snowman: '#ffffff', salamander: '#ff9a2d', imp: '#ff7a2d', skeleton: '#efe9dc', warlock: '#c87af0', scarecrow: '#f0cc6a', vodnik: '#7cd6f5', pharaoh: '#ff8ac0', queen: '#c8f0ff', dragon: '#ff9a2d', lenora: '#e08af0' };
const shot = (m, a, v, d = m.dmg) => w.shots.push({ by: m, x: m.x + Math.cos(a) * 8, y: m.y - 7, vx: Math.cos(a) * v, vy: Math.sin(a) * v, d, lv: m.lv, t: 2.2, col: SHOT[m.id] || '#fff6e0' });
/** Náčelníci a bossové: každý útok předem ukážou, takže se mu dá uhnout. */
function brute(b, dt) {
  const h = w.hero, d = dist(b, h), a = angle(b, h), hard = b.hp < b.max * .4, mad = b.mad || 0, rush = (hard ? .7 : 1) * (mad ? .6 : 1); flinch(b, dt);
  if (b.st === 'sleep') { if (d < b.see && h.inv < 1 && !w.ghost) wake(b); return; } if (b.st !== 'home') { b.age = (b.age || 0) + dt; const k = b.boss ? R.BOSS : R.CHIEF; if (b.age > k.mad) { if (!mad) { sfx('boss'); w.shake = 5; hooks.title(b.name, 'zuří!', 1); burst(b.x, b.y - 10, ['#ff4a3a', '#ffd23e'], 26, 110); } b.mad = 1 + (b.age - k.mad) / 12; } }
  const away = Math.hypot(h.x - b.hx, h.y - b.hy);
  if (b.st === 'home') { if (d < 64 && away < b.leash - 40) { b.st = 'chase'; b.t = 1; b.out = 0; w.foe = b; } else if (Math.hypot(b.x - b.hx, b.y - b.hy) < 6 || (b.stuck || 0) > 2) { b.x = b.hx; b.y = b.hy; b.st = 'sleep'; b.prov = false; b.stuck = 0; b.mad = 0; b.age = 0; } else step1(b, Math.atan2(b.hy - b.y, b.hx - b.x), 70, dt); return; }
  b.out = away > b.leash ? (b.out || 0) + dt : 0; if (b.out > 1.6) { b.st = 'home'; b.out = 0; if (w.foe === b) w.foe = null; return; } b.t -= dt;
  if (b.st === 'charge') { b.ct -= dt; for (let i = 0; i < 2; i++) move(b, Math.cos(b.ca) * 200 * dt / 2, Math.sin(b.ca) * 200 * dt / 2, 8); w.parts.push({ x: b.x, y: b.y, vx: 0, vy: -10, t: .4, col: w.map.L.p[2], s: 2 }); if (d < b.r + 8) hurtHero(b.dmg * 1.3 * b.spec * (mad || 1), b); if (b.ct <= 0) { b.st = 'chase'; b.t = b.every * .55; } return; }
  if (b.st === 'aim') { if (b.t <= 0) { b.st = 'charge'; b.ct = b.boss ? .65 : .5; sfx('skill'); } return; }
  if (b.st === 'cast') { if (b.t <= 0) { const n = b.boss ? hard ? 14 : 10 : hard ? 9 : 7, o = b.boss ? rnd() * TAU : a; for (let i = 0; i < n; i++) shot(b, o + i / n * TAU, mad ? 92 : 72, b.dmg * .8 * b.spec * (mad || 1)); sfx('skill'); b.st = 'chase'; b.t = b.every * rush; } return; }
  b.face = h.x > b.x ? 1 : -1; if (d > (b.ai === 'ranged' ? 60 : b.r + 8)) step1(b, a, Math.min(74, b.spd * (hard ? 1.35 : 1) * (mad ? 1.5 : 1)), dt); if (b.jab > 0) { b.jab -= dt; if (b.jab <= 0) { b.lunge = .15; if (d < b.r + 26) hurtHero(b.dmg * b.touch * (mad || 1), b); } } else if (d < b.r + 19 && b.cd <= 0) { b.cd = 1.35; b.jab = .3; }
  if (b.t > 0) return; const k = b.atk[b.n++ % b.atk.length]; b.t = b.every * rush;
  if (k === 'slam') for (let i = 0; i < (b.boss ? (hard ? 3 : 1) + (w.zone > 4 ? 1 : 0) : hard ? 2 : 1); i++) w.marks.push({ by: b, x: h.x + (i ? rnd() * 90 - 45 : 0), y: h.y + (i ? rnd() * 70 - 35 : 0), r: 27, t: .95 + i * .12, max: .95 + i * .12, d: b.dmg * 1.4 * b.spec * (mad || 1), lv: b.lv });
  if (k === 'burst') { b.st = 'cast'; b.t = .55; } if (k === 'charge') { b.st = 'aim'; b.t = .65; b.ca = a; }
  if (k === 'summon' && w.act.filter(m => m.minion).length < 3) for (const s of [-24, 24]) { const m = unit(R.ZONES[w.zone].mobs[s < 0 ? 0 : 2], b.lv - 3, b.x + s, b.y + 14, { minion: 1 }); m.max = m.hp = Math.round(m.max * .5); m.st = 'chase'; if (!block(m.x, m.y, 5)) w.mobs.push(m); }
}

// ---------- Cíl a automatika ----------
let F = null, guideT = 0, path = [], pathT = 0;
/** Další tábor k farmení: od toho vybraného dál, pak ty, které zbyly před ním. */
function crop() {
  const z = w.zone, a = St.farmable(z), c = a.find(c => c >= w.from) ?? a[0]; if (c === undefined) return null;
  const Z = R.ZONES[z], boss = c === R.CAMPS; return { z, c, boss, farm: St.campPay(z, c, w.stats), id: boss ? Z.boss : Z.mobs[c], name: boss ? R.BOSSES[Z.boss].name : Z.chiefs[c], lv: boss ? Z.bossLv : Z.lv[c] + 1 };
}
/** Kam teď vede cesta: v městečku k bráně, ve světě k dalšímu náčelníkovi, při farmení k dalšímu dobytému táboru. */
export function aim() {
  const g = w.zone >= 0 && St.S.world.farm && crop() || R.nextGoal(St.S), m = w.map; if (!m) return; w.goal = g; w.goalAt = null; w.arrow = null; F = null; if (w.zone < 0) w.goalAt = m.gateSpot; else if (g && g.z === w.zone) w.goalAt = g.boss ? [m.arena[0] * TS + 8, m.arena[1] * TS + 14] : [m.camps[g.c].X, m.camps[g.c].Y + 27];
  if (w.goalAt) F = field((w.goalAt[1] / TS | 0) * m.W + (w.goalAt[0] / TS | 0), true); hooks.goal(g);
}
function guide(dt) {
  guideT -= dt; if (guideT > 0) return; guideT = .2; w.arrow = null; const h = w.hero, W = w.map.W; if (!F || Math.hypot(w.goalAt[0] - h.x, w.goalAt[1] - h.y) < 96) return;
  let k = tileOf(h); if (F[k] < 0) return; for (let i = 0; i < 7 && F[k] > 0; i++) k += [1, -1, W, -W].find(d => F[k + d] >= 0 && F[k + d] < F[k]) || 0; w.arrow = Math.atan2((k / W | 0) * TS + 8 - h.y, k % W * TS + 8 - h.x);
}
/** Automatika bije jen to, na co hrdina stačí, a s málo životy přestane. Při farmení projde jen dobyté tábory i s náčelníky, na nového náčelníka si nikdy netroufne. */
function autopilot(dt) {
  const h = w.hero, m = w.map, W = m.W, lv = w.might, off = t => { input.auto = false; hooks.auto(t); return [0, 0]; }; if (w.zone < 0) return off(''); if (St.S.hp < .3) return off(w.ghost ? 'Nemáš životy' : 'Málo životů');
  const old = St.S.world.farm, big = o => o.chief || o.boss, fit = o => (!old || campOf(o) < w.prog) && (big(o) ? o.c < w.prog && o.lv <= Math.max(lv, w.stats.level) && !w.mobs.some(q => !q.dead && q.s?.c === o.c) : R.danger(o.lv, lv) <= 1);
  if (cds.spin <= 0 && has('spin') && w.act.filter(o => dist(o, h) < 40).length > 1) skill('spin'); if (w.act.some(o => dist(o, h) - o.r < 16)) { path = []; return [0, 0]; } pathT -= dt;
  if (pathT <= 0 || !path.length) {
    pathT = .6; const s = tileOf(h), near = (o, x, y) => Math.abs(o.hx - x) < 88 && Math.abs(o.hy - y) < 88, aims = new Set(w.mobs.filter(o => !o.dead && fit(o)).map(tileOf)), shy = w.mobs.filter(o => !o.dead && (big(o) ? campOf(o) >= w.prog || o.lv > Math.max(lv, w.stats.level) : R.danger(o.lv, lv) > 1) && !near(o, h.x, h.y)), from = new Map([[s, -1]]), q = [s]; path = [];
    for (let i = 0; i < q.length; i++) { const k = q[i]; if (aims.has(k)) { for (let c = k; c !== s && c !== -1; c = from.get(c)) path.unshift(c); break; } for (const d of [1, -1, W, -W]) { const n = k + d; if (from.has(n) || !free(m.T[n]) || shy.some(o => near(o, n % W * TS + 8, (n / W | 0) * TS + 8))) continue; from.set(n, k); q.push(n); } }
    if (!path.length && !w.act.some(o => o.st === 'chase')) return old && !St.farmable(w.zone).length ? [0, 0] : off(w.mobs.some(o => !o.dead && !big(o) && campOf(o) <= w.prog && !fit(o)) ? 'Nikdo na tvé síly' : w.goalAt ? w.goal.boss ? 'Teď už jen boss' : 'Teď už jen náčelník' : 'Tady je vyčištěno');
  }
  while (path.length) { const x = path[0] % W * TS + 8, y = (path[0] / W | 0) * TS + 12; if (Math.hypot(x - h.x, y - h.y) < 5) path.shift(); else return [(x - h.x) / 6, (y - h.y) / 6]; } return [0, 0];
}
/** Místo, u kterého se dá něco dělat. */
function nearest() {
  const h = w.hero, m = w.map; let best = null, bd = 1e9; const add = (x, y, o, r = 26) => { const d = Math.hypot(x - h.x, y - h.y); if (d < r && d < bd) { bd = d; best = o; } };
  if (w.zone < 0) { for (const p of m.places) add(p.x, p.y, p, p.r); if (m.tree && St.giftReady()) add(m.tree[0], m.tree[1] + 6, { id: 'gift', label: 'Rozbalit dárek' }, 34); }
  else add(m.door[0], m.door[1], { id: 'town', label: 'Do městečka' }, 34);
  if (best?.id !== w.near?.id) { w.near = best; hooks.action(best); }
}
/** Klepnutí v městečku: dům se otevře i bez chození. */
export function tapAt(px, py) {
  if (w.zone >= 0 || !w.map || w.fade) return null; const [x, y] = View.toWorld(px, py), t = w.map.tree; if (t && St.giftReady() && Math.abs(x - t[0]) < 24 && y < t[1] + 8 && y > t[1] - 56) return { id: 'gift' };
  return w.map.places.filter(p => Math.abs(x - p.x) < 42 && y < p.y + 12 && y > p.y - 74).sort((a, b) => Math.abs(x - a.x) - Math.abs(x - b.x))[0] || null;
}

// ---------- Městečko: obyvatelé, slepice, ptáci ----------
export const WHO = { smith: [{ hair: 4, skin: 2, cloth: 4 }, { gloves: 0 }], magic: [{ hair: 3, skin: 1, cloth: 3, long: 1, hat: 'wizard' }, {}], shop: [{ hair: 2, skin: 1, cloth: 1, hat: 'straw' }, {}], pets: [{ hair: 0, skin: 0, cloth: 2, long: 1 }, {}] };
const LOOKS = [{ hair: 1, skin: 3, cloth: 0 }, { hair: 6, skin: 1, cloth: 5, long: 1 }, { hair: 7, skin: 0, cloth: 1 }, { hair: 5, skin: 4, cloth: 2, long: 1 }];
function people() {
  w.folk = []; w.pen = []; w.hens = []; const m = w.map; if (w.zone >= 0) return;
  for (const p of m.places) if (WHO[p.id]) w.folk.push({ x: p.x + (p.id === 'pets' ? 24 : 20), y: p.y + 3, fig: Sp.figure(...WHO[p.id]), dir: 'd', walk: 0, stay: 1 });
  LOOKS.forEach((q, i) => { const [x, y] = m.walk[(i * 3 + 1) % m.walk.length]; w.folk.push({ x, y, fig: Sp.figure(m.winter && i === 1 ? { ...q, hat: 'santa' } : q, m.winter ? { gloves: 0, belt: 0 } : {}), dir: 'd', walk: 0, path: [], t: rnd() * 4 }); });
  const [px, py, pw, ph] = m.pen; w.pen = R.PETS.slice(1).filter(p => !St.S.pets.includes(p.id)).slice(0, 3).map((p, i) => ({ sp: Sp.petSprite(p.id), x: px + 10 + i * 20, y: py + 10 + i * 8, t: rnd() * 3, face: 1, box: [px, py, pw, ph] }));
  w.hens = [0, 1, 2].map(i => ({ hen: i, x: 12 * TS + i * 14, y: 34 * TS + i * 7, t: rnd() * 3, face: 1, box: [10 * TS, 33.4 * TS, 4 * TS, 2.6 * TS] }));
}
function townLife(dt) {
  const m = w.map, W = m.W;
  for (const f of w.folk) if (!f.stay) {
    if (!f.path.length) { f.walk = 0; f.moving = false; f.t -= dt; if (f.t > 0) continue; const [x, y] = R.pick(m.walk), D = field((y / TS | 0) * W + (x / TS | 0)); let k = tileOf(f); f.t = 2 + rnd() * 6; for (let n = 0; D[k] > 0 && n < 90; n++) { k += [1, -1, W, -W].find(d => D[k + d] >= 0 && D[k + d] < D[k]); f.path.push(k); } continue; }
    const x = f.path[0] % W * TS + 8, y = (f.path[0] / W | 0) * TS + 10, a = Math.atan2(y - f.y, x - f.x); if (Math.hypot(x - f.x, y - f.y) < 3) { f.path.shift(); continue; } if (dist(f, w.hero) < 14) { f.moving = false; f.walk = 0; continue; }
    f.x += Math.cos(a) * 26 * dt; f.y += Math.sin(a) * 26 * dt; f.walk += dt * 4; f.moving = true; f.dir = Math.abs(Math.cos(a)) > .6 ? Math.cos(a) > 0 ? 'r' : 'l' : Math.sin(a) > 0 ? 'd' : 'u';
  }
  for (const p of [...w.pen, ...w.hens]) { p.t -= dt; if (p.t <= 0) { p.t = .8 + rnd() * 3; p.go = rnd() < .6 ? rnd() * TAU : null; } if (p.go == null) continue; const [x, y, a, b] = p.box, nx = p.x + Math.cos(p.go) * 14 * dt, ny = p.y + Math.sin(p.go) * 9 * dt; if (nx > x && nx < x + a && ny > y && ny < y + b) { p.x = nx; p.y = ny; p.hop = (p.hop || 0) + dt * 12; } else p.go += Math.PI; p.face = Math.cos(p.go) > 0 ? 1 : -1; }
}
/** Ptáci zobou na zemi a před hrdinou uletí. */
function birds(dt) {
  if (w.zone > 1 && w.zone !== 5) return; const h = w.hero; if (w.birds.length < 5 && rnd() < dt * .8) { const a = rnd() * TAU, x = h.x + Math.cos(a) * 150, y = h.y + Math.sin(a) * 190; if (!block(x, y, 6)) for (let i = 0, n = 1 + rnd() * 3 | 0; i < n; i++) w.birds.push({ x: x + rnd() * 24 - 12, y: y + rnd() * 16 - 8, z: 0, t: rnd() * 2, c: rnd() * 3 | 0, face: rnd() < .5 ? 1 : -1 }); }
  for (const b of w.birds) { b.t += dt; if (b.fly) { b.z += 70 * dt; b.x += b.vx * dt; b.y -= 12 * dt; } else { if (rnd() < dt * .7) b.face *= -1; if (dist(b, h) < 38) { b.fly = 1; b.vx = (b.x > h.x ? 1 : -1) * (50 + rnd() * 40); b.face = Math.sign(b.vx); } } } w.birds = w.birds.filter(b => b.z < 160 && Math.abs(b.x - h.x) < 260 && Math.abs(b.y - h.y) < 320);
}
