// Otevřený svět: pohyb, příšery, bossové, kořist, vesnice.
import * as R from './rules.js';
import * as M from './map.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import { sfx, music } from './audio.js';
const { TS, W, H } = M, I = (x, y) => y * W + x, C = k => [(k % W) * TS + 8, (k / W | 0) * TS + 12];
const NG = () => St.S.world.ng || 0, KEY = z => R.zoneKey(z, NG());
const TAU = Math.PI * 2, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const hooks = { hud() { }, toast() { }, action() { }, zone() { }, tired() { }, level() { }, bossDown() { }, bossLocked() { }, died() { } };
export let map = null, ground = null, miniMap = null;
let props, houses, camp0, camp1, board, npcs = [], cvs, g, S2 = 4, vw = 0, vh = 0, raf = 0, last = 0, time = 0, running = false, paused = false;
let hero, HS, stats, mobs = [], shots = [], drops = [], parts = [], texts = [], marks = [], shake = 0, cam = { x: 0, y: 0 }, boss = null, pet = null, saveT = 0, tiredT = 0, near = null, zoneI = -1, combo = 0, nightT = 0;
export const input = { dx: 0, dy: 0, auto: false };
export const cds = { spin: 0, dash: 0, rage: 0 };
export const SKILLS = { spin: { lv: 3, cd: 6, name: 'Vír' }, dash: { lv: 6, cd: 4, name: 'Úskok' }, rage: { lv: 12, cd: 20, name: 'Hněv' } };

export function init() {
  if (map) return;
  map = M.generate(); ground = M.paint(map); miniMap = M.mini(map); props = M.propSet();
  const hr = new Date().getHours(); nightT = hr >= 21 || hr < 6 ? .34 : hr >= 19 || hr < 7 ? .16 : 0;
  houses = M.HOUSES.map(h => ({ ...h, c: M.house(h, nightT > 0) })); camp0 = M.campSprite(false); camp1 = M.campSprite(true); board = M.boardSprite();
  const npc = (x, y, look, gear, id, label) => ({ x: x * TS + 8, y: y * TS + 12, c: Sp.heroSprite(look, gear).di, id, label });
  npcs = [npc(4, 16, { hair: 3, skin: 1, cloth: 1, long: 1 }, {}, 'shop', 'Obchod'), npc(10, 16, { hair: 4, skin: 2, cloth: 4 }, { armor: 0 }, 'smith', 'Kovář'), { x: 13 * TS, y: 17 * TS + 4, c: board, id: 'board', label: 'Úkoly' }];
  spawnAll();
}
const lvAt = (Z, k) => { const [a, b] = R.zoneLv(Z.z, NG()); return a + Math.round((Z.dist.get(k) / Z.maxD) * (b - a)); };
function newMob(Z, k, id, extra = {}) {
  const lv = extra.lv || lvAt(Z, k), b = R.MOBS[id], s = R.mobStats(lv), [x, y] = C(k), gold = extra.gold ?? Math.random() < .045;
  return { id, z: Z.z, k, x, y, hx: x, hy: y, lv, max: Math.round(s.hp * b.hp * (gold ? 2 : 1)), hp: Math.round(s.hp * b.hp * (gold ? 2 : 1)), dmg: s.dmg * b.dmg, spd: b.spd, ai: b.ai, gold, r: Sp.MOB[id].w / 2, st: 'idle', t: Math.random() * 2, cd: 0, face: 1, hit: 0, kx: 0, ky: 0, vx: 0, vy: 0, dead: 0, ph: Math.random() * 9, ...extra, gold };
}
function spawnAll() {
  mobs = [];
  for (const Z of map.zones) { const r = R.rngFrom(77 + Z.z), n = 22, used = []; let c = 0; while (used.length < n && c++ < 900) { const k = Z.spots[r() * Z.spots.length | 0]; if (used.some(u => Math.hypot(u % W - k % W, (u / W | 0) - (k / W | 0)) < 4)) continue; used.push(k); const f = Z.dist.get(k) / Z.maxD, ids = R.ZONES[Z.z].mobs; mobs.push(newMob(Z, k, ids[Math.min(2, Math.floor(f * 2.2 + r() * 1.2))])); } }
}
function makeBoss(z) {
  if (St.S.world.bosses[z]) return null; const Z = map.zones[z], lv = R.zoneBossLevel(z, NG()), s = R.bossStats(lv), id = R.ZONES[z].boss;
  return { boss: true, id, z, x: Z.arena[0] * TS + 8, y: Z.arena[1] * TS + 14, hx: Z.arena[0] * TS + 8, hy: Z.arena[1] * TS + 14, lv, max: Math.round(s.hp), hp: Math.round(s.hp), dmg: s.dmg, spd: 30, r: Sp.MOB[id].w * .75, st: 'sleep', t: 0, cd: 0, face: 1, hit: 0, kx: 0, ky: 0, vx: 0, vy: 0, dead: 0, ph: 0, ai: 'boss', n: 0 };
}
const T = (px, py) => { const x = px / TS | 0, y = py / TS | 0; return x < 0 || y < 0 || x >= W || y >= H ? M.WALL : map.T[I(x, y)]; };
const solid = (px, py) => { const t = T(px, py); return t === M.WALL || t === M.WATER || t === M.HOUSE || (t === M.GATE); };
const block = (x, y, r) => solid(x - r, y) || solid(x + r, y) || solid(x - r, y - 5) || solid(x + r, y - 5);
function move(e, dx, dy, r = 4) { let ok = false; if (dx && !block(e.x + dx, e.y, r)) { e.x += dx; ok = true; } if (dy && !block(e.x, e.y + dy, r)) { e.y += dy; ok = true; } return ok; }
export function applyGates() { for (let z = 0; z < 7; z++) for (const k of map.zones[z].gate) map.T[k] = St.S.world.bosses[z] ? M.PATH : M.GATE; }
export const heroPos = () => hero ? { x: hero.x / TS, y: hero.y / TS } : null;
export const heroHp = () => hero ? { hp: Math.ceil(hero.hp), max: stats.hp } : null;
export function refresh() {
  stats = R.heroStats(St.S); const G2 = St.S.gear; HS = Sp.heroSprite(St.S.look, { helm: G2.helm?.rar ?? -1, armor: G2.armor?.rar ?? -1, boots: G2.boots?.rar ?? -1 });
  if (hero) hero.hp = Math.min(hero.hp, stats.hp); const ps = R.petStage(St.goodDays()); if (!pet || pet.stage !== ps) pet = { x: hero?.x || 0, y: hero?.y || 0, stage: ps, ...Sp.petSprite(ps), cd: 0, face: 1 };
}

// ---------- Životní cyklus ----------
export function start(canvas) {
  init(); cvs = canvas; g = cvs.getContext('2d', { alpha: false }); const w = St.S.world; applyGates();
  if (!w.x || block(w.x, w.y, 4)) { w.x = M.VILLAGE.x * TS; w.y = M.VILLAGE.y * TS + 8; }
  if (!hero) hero = { x: w.x, y: w.y, dir: 'd', walk: 0, atk: 0, swing: 0, ang: 0, inv: 0, hurt: 0, calm: 9, dash: 0, rage: 0, spin: 0 };
  refresh(); hero.hp = Math.max(1, w.hp * stats.hp); pet.x = hero.x - 10; pet.y = hero.y; zoneI = -1; boss = null; shots = []; marks = []; near = null; input.dx = input.dy = 0;
  resize(); running = true; paused = false; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); hooks.hud();
}
export function stop() { if (!running) return; running = false; cancelAnimationFrame(raf); persist(); music(false); St.saveNow(); }
/** Začne svět znovu s příšerami o 38 úrovní silnějšími. */
export function nightmare() { const w = St.S.world; w.ng = NG() + 1; w.bosses = []; w.camps = [0]; w.chests = []; w.x = 0; boss = null; spawnAll(); applyGates(); hero.x = M.VILLAGE.x * TS; hero.y = M.VILLAGE.y * TS + 8; zoneI = -1; St.saveNow(); }
export const pause = p => { paused = p; if (!p) last = performance.now(); };
export const isRunning = () => running;
function persist() { const w = St.S?.world; if (!w || !hero) return; w.x = Math.round(hero.x); w.y = Math.round(hero.y); w.hp = R.clamp(hero.hp / stats.hp, 0, 1); }
export function resize() { if (!cvs) return; const d = Math.min(3, devicePixelRatio || 1), b = cvs.getBoundingClientRect(); cvs.width = Math.round(b.width * d); cvs.height = Math.round(b.height * d); S2 = Math.max(1, Math.round(cvs.width / 172)); if (b.width > 600) S2 = Math.max(1, Math.round(cvs.width / 380)); vw = cvs.width / S2; vh = cvs.height / S2; g.imageSmoothingEnabled = false; }
function loop(t) { if (!running) return; const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; if (!paused) { time += dt; update(dt); } render(); raf = requestAnimationFrame(loop); }
/** Pro testy: odehraje simulaci bez vykreslování. */
export const step = (sec, dt = 1 / 30) => { for (let i = 0; i < sec / dt; i++) { time += dt; update(dt); } };
export const debug = () => ({ hero, mobs, boss, stats, drops, shots, zone: zoneI });

const text = (x, y, s, col = '#fff6e0', big = 0) => { texts.push({ x: x + (Math.random() * 8 - 4), y, s: String(s), col, big, t: 0 }); if (texts.length > 40) texts.shift(); };
const burst = (x, y, col, n = 8, v = 60) => { for (let i = 0; i < n && parts.length < 220; i++) { const a = Math.random() * TAU, s = v * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, t: .3 + Math.random() * .4, col: Array.isArray(col) ? R.pick(col) : col, s: Math.random() < .4 ? 2 : 1 }); } };

// ---------- Boj ----------
function hurtMob(m, mult = 1, src = hero) {
  if (m.dead) return; if (m.boss && m.st === 'sleep') { if (St.lifetime() < KEY(m.z)) { if (!m.tell || time - m.tell > 2) { m.tell = time; text(m.x, m.y - 40, 'Chráněný!', '#a8d8f0', 1); hooks.bossLocked(m.z); } return; } wake(m); }
  const crit = Math.random() < stats.crit, d = Math.max(1, Math.round(stats.atk * mult * (.9 + Math.random() * .2) * (crit ? stats.critDmg : 1)));
  m.hp -= d; m.hit = .12; m.prov = true; if (m.st === 'idle' || m.st === 'back') m.st = 'chase';
  const a = Math.atan2(m.y - src.y, m.x - src.x), k = m.boss ? 12 : crit ? 150 : 90; m.kx = Math.cos(a) * k; m.ky = Math.sin(a) * k;
  text(m.x, m.y - m.r * 1.2, d, crit ? '#ffd23e' : '#fff6e0', crit); if (stats.ls) hero.hp = Math.min(stats.hp, hero.hp + d * stats.ls); hero.calm = 0; sfx(crit ? 'crit' : 'hit'); if (crit) shake = Math.max(shake, 2.5);
  burst(m.x, m.y - 6, ['#fff6e0', '#ffd23e'], 3, 50); if (m.hp <= 0) kill(m);
}
function kill(m) {
  m.dead = .001; m.hp = 0; sfx('die'); burst(m.x, m.y - 6, ['#fff6e0', '#c9c3d4', '#8a8498'], 12, 80); const S = St.S;
  if (m.boss) return bossKill(m);
  m.resp = 14 + Math.random() * 14; S.stats.kills++; St.quest('kill'); if (m.gold) St.quest('elite');
  const kc = S.stats.mobs[m.id] = (S.stats.mobs[m.id] || 0) + 1; if (kc === R.CARD) { const c = Math.round(60 * R.scale(m.lv)); St.gain({ coins: c }); hooks.toast(`Karta splněna: ${R.MOBS[m.id].name}. +${c} coinů`, '#ffe27a', 'star'); }
  if (S.energy < 1) { text(m.x, m.y - 18, 'bez energie', '#8fb8d8'); tired(); return; }
  S.energy -= 1; const xp = R.mobXp(m.lv) * (m.gold ? 4 : 1); reward({ xp }); if (xp >= .75) text(m.x, m.y - 26, `+${Math.round(xp)} XP`, '#a8f05a');
  const coins = Math.max(1, Math.round(R.mobCoins(m.lv) * stats.coin * (.7 + Math.random() * .6) * (m.gold ? 6 : 1))), n = Math.min(m.gold ? 8 : 3, coins); for (let i = 0; i < n; i++) drop(m, 'coin', { n: Math.floor(coins / n) + (i < coins % n ? 1 : 0) });
  if (Math.random() < .07) drop(m, 'heart'); const ch = (m.gold ? .5 : .022) * (1 + stats.luck); if (Math.random() < ch) drop(m, 'item', { it: R.makeItem(m.lv, { luck: stats.luck + (m.gold ? 1 : 0) }) });
  if (S.energy < 1) tired(); hooks.hud();
}
function tired() { input.auto = false; if (time - tiredT > 12 || !tiredT) { tiredT = time; hooks.tired(); } }
function reward(r) { const g2 = St.gain(r); if (g2.up > 0) { refresh(); hero.hp = stats.hp; sfx('level'); burst(hero.x, hero.y - 8, ['#a8f05a', '#ffd23e', '#fff6e0'], 40, 110); text(hero.x, hero.y - 26, 'NOVÁ ÚROVEŇ!', '#a8f05a', 2); hooks.level(g2.level); } St.save(1); }
const drop = (m, type, o = {}) => { const a = Math.random() * TAU, v = 25 + Math.random() * 35; drops.push({ type, x: m.x, y: m.y, z: 6, vz: 70 + Math.random() * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, t: 0, ...o }); };
function take(d) {
  if (d.type === 'coin') { St.S.coins += d.n; St.S.stats.coins += d.n; St.quest('coins', d.n); sfx('coin'); text(hero.x, hero.y - 20, `+${d.n}`, '#ffd23e'); }
  else if (d.type === 'heart') { hero.hp = Math.min(stats.hp, hero.hp + stats.hp * .15); sfx('heal'); text(hero.x, hero.y - 20, `+${Math.round(stats.hp * .15)}`, '#ff8a9a'); }
  else { const sold = St.addItem(d.it); sfx('loot'); hooks.toast(sold ? `Batoh je plný, prodáno za ${sold}` : d.it.name, sold ? '#ffd23e' : R.RAR[d.it.rar].color, d.it.icon); }
  St.save(1); hooks.hud();
}
function bossKill(m) {
  const S = St.S, z = m.z; shake = 8; S.world.bosses[z] = R.dayKey(); S.stats.kills++; shots = []; marks = [];
  const L = R.levelOf(S.xp).level; reward({ xp: 60 * R.scale(R.zoneBossLevel(z, NG())) }); for (let i = 0; i < 14; i++) drop(m, 'coin', { n: Math.round(R.bossCoins(z, NG()) / 14) });
  drop(m, 'item', { it: R.makeItem(Math.max(R.zoneBossLevel(z, NG()), Math.min(L, R.zoneBossLevel(z, NG()) + 3)) + 1, { rar: z >= 5 ? 3 : R.rollRarity(Math.random, 4) < 2 ? 2 : 3 }) });
  applyGates(); if (z < 7) for (const k of map.zones[z].gate) burst(...C(k), ['#a8d8f0', '#f07af0', '#fff'], 14, 90);
  sfx('win'); music(S.set.music, zoneI); St.saveNow(); hooks.hud(); setTimeout(() => hooks.bossDown(z), 1500);
}
function wake(b) { b.st = 'chase'; b.t = 1.6; b.n = 0; sfx('boss'); shake = 4; hooks.zone(R.BOSSES[b.id].name, `„${R.BOSSES[b.id].say}“`, true); }
function hurtHero(d, from) {
  if (hero.inv > 0 || hero.dead) return; const dmg = Math.max(1, Math.round(d * (.9 + Math.random() * .2) * (1 - stats.def))); hero.hp -= dmg; hero.inv = .45; hero.hurt = .18; hero.calm = 0; shake = Math.max(shake, 2); sfx('hurt'); text(hero.x, hero.y - 20, `-${dmg}`, '#ff6a6a'); burst(hero.x, hero.y - 8, '#ff6a6a', 5);
  if (from) { const a = Math.atan2(hero.y - from.y, hero.x - from.x); move(hero, Math.cos(a) * 5, Math.sin(a) * 5); }
  if (hero.hp <= 0) die(); hooks.hud();
}
function die() {
  hero.dead = 1.6; hero.hp = 0; input.auto = false; sfx('lose'); shots = []; marks = []; St.S.energy = Math.max(0, St.S.energy - 10); hooks.died();
}
function revive() { hero.dead = 0; const w = St.S.world, z = w.camps.includes(zoneI) ? zoneI : Math.max(...w.camps), c = map.zones[z].camp; hero.x = c[0] * TS + 8; hero.y = c[1] * TS + 26; hero.hp = stats.hp; hero.inv = 2; if (boss) { boss = null; } for (const m of mobs) if (!m.dead) { m.st = 'back'; } cam.x = hero.x; cam.y = hero.y; music(St.S.set.music, z); hooks.hud(); }
export function travel(z) { const c = map.zones[z].camp; hero.x = c[0] * TS + 8; hero.y = c[1] * TS + 26; hero.inv = 1.5; pet.x = hero.x - 10; pet.y = hero.y; boss = null; shots = []; marks = []; near = null; cam.x = hero.x; cam.y = hero.y; persist(); burst(hero.x, hero.y - 8, ['#ff9a2d', '#ffe27a'], 24, 80); sfx('skill'); }
export function drink() { const S = St.S; if (S.potions < 1 || hero.dead || hero.hp >= stats.hp) return false; S.potions--; hero.hp = Math.min(stats.hp, hero.hp + stats.hp * .5); sfx('heal'); burst(hero.x, hero.y - 8, ['#ff8a9a', '#fff'], 16, 50); text(hero.x, hero.y - 20, `+${Math.round(stats.hp * .5)}`, '#ff8a9a', 1); St.save(1); hooks.hud(); return true; }
export function skill(n) {
  const sk = SKILLS[n]; if (cds[n] > 0 || stats.level < sk.lv || hero.dead) return false; cds[n] = sk.cd; sfx('skill');
  if (n === 'spin') { hero.spin = .4; for (const m of targets()) if (dist(m, hero) < 46 + m.r) hurtMob(m, 2 + .1 * stats.attr.mys); shake = 3; }
  if (n === 'dash') { const a = input.dx || input.dy ? Math.atan2(input.dy, input.dx) : { d: Math.PI / 2, u: -Math.PI / 2, r: 0, l: Math.PI }[hero.dir]; hero.dash = .22; hero.da = a; hero.inv = .4; }
  if (n === 'rage') { hero.rage = 6; burst(hero.x, hero.y - 8, ['#ff6a2d', '#ffd23e'], 30, 100); }
  return true;
}
const targets = () => boss && !boss.dead ? [...act, boss] : act;
let act = [];

// ---------- Aktualizace ----------
function update(dt) {
  for (const k in cds) cds[k] = Math.max(0, cds[k] - dt);
  if (hero.dead) { hero.dead -= dt; if (hero.dead <= 0) revive(); fx(dt); return; }
  // oblast
  const z = M.zoneAt(hero.x / TS | 0, hero.y / TS | 0); if (z !== zoneI) { zoneI = z; St.S.world.zone = z; boss = makeBoss(z); hooks.zone(R.ZONES[z].name, `úroveň ${R.zoneLv(z, NG()).join('–')}`); music(St.S.set.music, z); }
  act = mobs.filter(m => m.z === z && !m.dead);
  for (const m of mobs) if (m.dead) { m.dead += dt; if (m.dead > m.resp && (m.z !== z || Math.hypot(m.hx - hero.x, m.hy - hero.y) > 110)) Object.assign(m, newMob(map.zones[m.z], m.k, m.id), { fade: .5 }); }
  // pohyb
  let dx = input.dx, dy = input.dy; if (!dx && !dy && input.auto) [dx, dy] = autopilot(dt); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  hero.moving = l > .12;
  if (hero.dash > 0) { hero.dash -= dt; for (let i = 0; i < 3; i++) move(hero, Math.cos(hero.da) * 260 * dt / 3, Math.sin(hero.da) * 260 * dt / 3); parts.push({ x: hero.x, y: hero.y - 6, vx: 0, vy: 0, t: .25, col: '#a8d8f0', s: 2 }); }
  else if (hero.moving) { const sp = 78 * (hero.rage > 0 ? 1.2 : 1); move(hero, dx * sp * dt, dy * sp * dt); hero.walk += dt * 7; if (hero.swing <= 0) hero.dir = Math.abs(dx) > Math.abs(dy) * .9 ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'd' : 'u'; } else hero.walk = 0;
  for (const k of ['inv', 'hurt', 'swing', 'rage', 'spin', 'atk']) hero[k] = Math.max(0, hero[k] - dt); hero.calm += dt;
  if (hero.calm > 3 && hero.hp < stats.hp) { const h0 = Math.ceil(hero.hp / stats.hp * 50); hero.hp = Math.min(stats.hp, hero.hp + stats.hp * .05 * dt); if (Math.ceil(hero.hp / stats.hp * 50) !== h0) hooks.hud(); }
  // automatický úder na nejbližší cíl
  if (hero.atk <= 0) { let b = null, bd = 1e9; for (const m of targets()) { const d = dist(m, hero) - m.r; if (d < 18 && d < bd) { bd = d; b = m; } } if (b) { const a = Math.atan2(b.y - hero.y, b.x - hero.x); hero.ang = a; hero.swing = .2; hero.atk = hero.rage > 0 ? .21 : .42; hero.dir = Math.abs(Math.cos(a)) > .7 ? Math.cos(a) > 0 ? 'r' : 'l' : Math.sin(a) > 0 ? 'd' : 'u'; for (const m of targets()) { const d = dist(m, hero) - m.r; if (d < 20) { let q = Math.abs(Math.atan2(m.y - hero.y, m.x - hero.x) - a); q = Math.min(q, TAU - q); if (m === b || q < 1) hurtMob(m); } } } }
  for (const m of act) ai(m, dt); if (boss) bossAi(boss, dt);
  // střely a varovné kruhy
  for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; if (solid(s.x, s.y + 4)) s.t = 0; else if (Math.hypot(s.x - hero.x, s.y - hero.y + 7) < 8) { hurtHero(s.d, s); s.t = 0; } } shots = shots.filter(s => s.t > 0);
  for (const m of marks) { m.t -= dt; if (m.t <= 0 && !m.done) { m.done = 1; shake = 4; sfx('crit'); burst(m.x, m.y, ['#ff9a2d', '#fff6e0'], 16, 90); if (Math.hypot(m.x - hero.x, (m.y - hero.y) * 1.3) < m.r) hurtHero(m.d, m); } } marks = marks.filter(m => m.t > -.15);
  // mazlíček
  const awake = St.petAwake() && pet.stage > 0; pet.awake = awake; const pd = dist(pet, hero); if (pd > 160) { pet.x = hero.x - 8; pet.y = hero.y; } let tgt = null; if (awake) { pet.cd -= dt; tgt = targets().find(m => m.st !== 'sleep' && m.prov && dist(m, hero) < 70); if (tgt && dist(pet, tgt) < 14 + tgt.r && pet.cd <= 0) { pet.cd = 1.1; hurtMob(tgt, R.petDmg(pet.stage), pet); } }
  const go = tgt || hero, need = tgt ? 8 + tgt.r : 18; if (dist(pet, go) > need) { const a = Math.atan2(go.y - pet.y, go.x - pet.x), v = Math.min(120, dist(pet, go) * 4 + 20); pet.x += Math.cos(a) * v * dt; pet.y += Math.sin(a) * v * dt; if (Math.abs(Math.cos(a)) > .2) pet.face = Math.cos(a) > 0 ? 1 : -1; pet.hop = (pet.hop || 0) + dt * 10; }
  // kořist
  for (const d of drops) { d.t += dt; d.vz -= 260 * dt; d.z = Math.max(0, d.z + d.vz * dt); if (!d.z) { d.vx *= .8; d.vy *= .8; } if (d.t > .55 && dist(d, hero) < (awake ? 190 : 130)) { const a = Math.atan2(hero.y - 4 - d.y, hero.x - d.x), v = 90 + d.t * 130; d.x += Math.cos(a) * v * dt; d.y += Math.sin(a) * v * dt; if (dist(d, hero) < 10) { d.got = 1; take(d); } } else { d.x += d.vx * dt; d.y += d.vy * dt; } } drops = drops.filter(d => !d.got && d.t < 40);
  points(); fx(dt); saveT += dt; if (saveT > 5) { saveT = 0; persist(); St.save(1); }
}
function fx(dt) {
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? 160) * dt; p.t -= dt; } parts = parts.filter(p => p.t > 0); for (const t of texts) t.t += dt; texts = texts.filter(t => t.t < .9); shake = Math.max(0, shake - dt * 14);
}
const step1 = (m, a, v, dt) => { const s = v * dt; if (!move(m, Math.cos(a) * s, Math.sin(a) * s, 5)) m.stuck = (m.stuck || 0) + dt; if (Math.abs(Math.cos(a)) > .15) m.face = Math.cos(a) > 0 ? 1 : -1; };
function ai(m, dt) {
  m.hit = Math.max(0, m.hit - dt); m.cd = Math.max(0, m.cd - dt); m.fade = Math.max(0, (m.fade || 0) - dt); m.ph += dt;
  if (Math.abs(m.kx) + Math.abs(m.ky) > 4) { move(m, m.kx * dt, m.ky * dt, 5); m.kx *= .86; m.ky *= .86; }
  const d = dist(m, hero), a = Math.atan2(hero.y - m.y, hero.x - m.x), home = Math.hypot(m.x - m.hx, m.y - m.hy);
  if (m.st === 'idle') { m.t -= dt; if (m.t <= 0) { m.t = 1 + Math.random() * 2; m.go = Math.random() < .55 ? (home > 30 ? Math.atan2(m.hy - m.y, m.hx - m.x) : Math.random() * TAU) : null; } if (m.go != null) step1(m, m.go, m.spd * .35, dt); if (m.ai !== 'calm' && d < 62 && hero.inv < 1) m.st = 'chase'; }
  else if (m.st === 'back') { if (home < 8) { m.st = 'idle'; m.hp = m.max; m.prov = false; } else { step1(m, Math.atan2(m.hy - m.y, m.hx - m.x), m.spd * 1.3, dt); if ((m.stuck || 0) > 1.5) { m.x = m.hx; m.y = m.hy; m.stuck = 0; } } }
  else if (m.st === 'chase') {
    if (home > 150 || d > 170) { m.st = 'back'; return; }
    if (m.ai === 'ranged') { if (d > 78) step1(m, a, m.spd, dt); else if (d < 40) step1(m, a + Math.PI, m.spd * .7, dt); else m.face = hero.x > m.x ? 1 : -1; if (m.cd <= 0 && d < 100) { m.st = 'wind'; m.t = .4; } }
    else if (d < 15 + m.r * .6) { if (m.cd <= 0) { m.st = 'wind'; m.t = .32; } } else step1(m, a + Math.sin(m.ph * 2) * .3, m.spd, dt);
  } else if (m.st === 'wind') { m.t -= dt; if (m.t <= 0) { m.st = 'chase'; m.cd = m.ai === 'ranged' ? 1.9 : 1.05; if (m.ai === 'ranged') shot(m, a, 95); else if (d < 24 + m.r * .5) { m.lunge = .15; hurtHero(m.dmg, m); } } }
  m.lunge = Math.max(0, (m.lunge || 0) - dt);
  for (const o of act) if (o !== m && Math.abs(o.x - m.x) < 12 && Math.abs(o.y - m.y) < 9) { const q = Math.atan2(m.y - o.y, m.x - o.x || .1); move(m, Math.cos(q) * 14 * dt, Math.sin(q) * 14 * dt, 5); }
}
const SHOT = { shroom: '#e8d05a', wisp: '#7ff0cf', cobra: '#a8e05a', snowman: '#ffffff', imp: '#ff7a2d', skeleton: '#efe9dc', vodnik: '#7cd6f5', pharaoh: '#ff8ac0', queen: '#c8f0ff', dragon: '#ff9a2d', lenora: '#e08af0' };
const shot = (m, a, v, d = m.dmg) => shots.push({ x: m.x + Math.cos(a) * 8, y: m.y - 7, vx: Math.cos(a) * v, vy: Math.sin(a) * v, d, t: 2.2, col: SHOT[m.id] || '#fff6e0' });
function bossAi(b, dt) {
  b.hit = Math.max(0, b.hit - dt); b.ph += dt; if (b.dead) { b.dead += dt; return; } const d = dist(b, hero), a = Math.atan2(hero.y - b.y, hero.x - b.x), B = R.BOSSES[b.id], open = St.lifetime() >= KEY(b.z);
  if (b.st === 'sleep') { if (d < 74) { if (open) wake(b); else if (!b.told) { b.told = 1; hooks.bossLocked(b.z); } } return; }
  if (Math.hypot(hero.x - b.hx, hero.y - b.hy) > 190) { boss = makeBoss(b.z); hooks.hud(); return; }
  b.t -= dt; b.face = hero.x > b.x ? 1 : -1;
  if (b.st === 'charge') { b.ct -= dt; for (let i = 0; i < 2; i++) move(b, Math.cos(b.ca) * 210 * dt / 2, Math.sin(b.ca) * 210 * dt / 2, 9); parts.push({ x: b.x, y: b.y, vx: 0, vy: -10, t: .4, col: '#d8c8b8', s: 2 }); if (d < b.r + 8) hurtHero(b.dmg * 1.3, b); if (b.ct <= 0) { b.st = 'chase'; b.t = 1.4; } return; }
  if (b.st === 'aim') { if (b.t <= 0) { b.st = 'charge'; b.ct = .65; sfx('skill'); } return; }
  if (d > b.r + 8) step1(b, a, b.spd * (b.hp < b.max * .4 ? 1.5 : 1), dt); else { b.cd -= dt; if (b.cd <= 0) { b.cd = 1.2; b.lunge = .15; hurtHero(b.dmg, b); } } b.lunge = Math.max(0, (b.lunge || 0) - dt);
  if (b.t <= 0) {
    const k = B.atk[b.n++ % B.atk.length], hard = b.hp < b.max * .4; b.t = hard ? 1.7 : 2.4;
    if (k === 'slam') for (let i = 0; i < (hard ? 3 : 1) + (b.z > 4 ? 1 : 0); i++) marks.push({ x: hero.x + (i ? (Math.random() * 90 - 45) : 0), y: hero.y + (i ? (Math.random() * 70 - 35) : 0), r: 27, t: .95 + i * .12, max: .95 + i * .12, d: b.dmg * 1.4 });
    if (k === 'burst') { const n = hard ? 14 : 10, o = Math.random() * TAU; for (let i = 0; i < n; i++) shot(b, o + i / n * TAU, 72, b.dmg * .8); sfx('skill'); }
    if (k === 'charge') { b.st = 'aim'; b.t = .65; b.ca = a; }
    if (k === 'summon' && act.filter(m => m.minion).length < 3) { const Z = map.zones[b.z]; for (let i = 0; i < 2; i++) { const m = newMob(Z, Z.spots[0], R.ZONES[b.z].mobs[i], { lv: b.lv - 3, gold: false }); m.x = m.hx = b.x + (i ? 24 : -24); m.y = m.hy = b.y + 14; m.st = 'chase'; m.minion = 1; m.hp = m.max = Math.round(m.max * .5); mobs.push(m); } }
  }
}
// ---------- Automatika: najde nejbližší příšeru a dojde k ní ----------
let path = [], pathT = 0;
function autopilot(dt) {
  if (hero.hp < stats.hp * .4 && St.S.potions > 0) drink();
  for (const n of ['spin', 'rage']) if (cds[n] <= 0 && stats.level >= SKILLS[n].lv && act.filter(m => dist(m, hero) < 44).length >= (n === 'spin' ? 1 : 2)) skill(n);
  if (act.some(m => dist(m, hero) - m.r < 16)) { path = []; return [0, 0]; } pathT -= dt;
  if (pathT <= 0 || !path.length) {
    pathT = .6; const s = I(hero.x / TS | 0, hero.y / TS | 0), goal = new Set(act.filter(m => !m.minion || 1).map(m => I(m.x / TS | 0, (m.y - 2) / TS | 0))), from = new Map([[s, -1]]), q = [s]; path = [];
    for (let h = 0; h < q.length && h < 1700; h++) { const k = q[h]; if (goal.has(k)) { let c = k; while (c !== s && c !== -1) { path.unshift(c); c = from.get(c); } break; } for (const d of [1, -1, W, -W]) { const n = k + d, t = map.T[n]; if (!from.has(n) && (t === M.G || t === M.PATH) && M.zoneAt(n % W, n / W | 0) === zoneI && !(boss && !boss.dead && Math.hypot(n % W - boss.hx / TS, (n / W | 0) - boss.hy / TS) < 6)) { from.set(n, k); q.push(n); } } }
  }
  while (path.length) { const [x, y] = C(path[0]); if (Math.hypot(x - hero.x, y - hero.y) < 5) path.shift(); else return [(x - hero.x) / 6, (y - hero.y) / 6]; } return [0, 0];
}
// ---------- Místa, se kterými jde něco dělat ----------
export function treasureTile() { const z = Math.min(7, St.S.world.bosses.filter(Boolean).length), Z = map.zones[z], r = R.rngFrom(R.hash('t' + St.today())); return Z.spots[r() * Z.spots.length | 0]; }
function points() {
  const S = St.S, w = S.world; let best = null, bd = 26; const add = (x, y, o) => { const d = Math.hypot(x - hero.x, y - hero.y); if (d < bd) { bd = d; best = o; } };
  if (zoneI === 0) for (const n of npcs) add(n.x, n.y, n);
  const Z = map.zones[zoneI], cx = Z.camp[0] * TS + 8, cy = Z.camp[1] * TS + 10; if (Math.hypot(cx - hero.x, cy - hero.y) < 30) { if (!w.camps.includes(zoneI)) { w.camps.push(zoneI); sfx('heal'); burst(cx, cy, ['#ff9a2d', '#ffe27a'], 26, 80); hooks.toast('Ohniště hoří. Můžeš sem cestovat z mapy.', '#ff9a2d', 'flame'); St.save(1); } if (hero.hp < stats.hp) hero.hp = Math.min(stats.hp, hero.hp + stats.hp * .01); }
  add(cx, cy, { id: 'camp', label: 'Cestovat' });
  Z.chests.forEach((k, i) => { if (!w.chests.includes(k)) { const [x, y] = C(k); add(x, y, { id: 'chest', k, label: 'Otevřít truhlu' }); } });
  if (w.treasure !== St.today()) { const k = treasureTile(); if (M.zoneAt(k % W, k / W | 0) === zoneI) { const [x, y] = C(k); add(x, y, { id: 'treasure', k, label: 'Dnešní poklad' }); } }
  if (best?.id !== near?.id || best?.k !== near?.k) { near = best; hooks.action(best); }
}
export function openWorldChest(k, daily) {
  const S = St.S, L = R.levelOf(S.xp).level, z = M.zoneAt(k % W, k / W | 0), lv = daily ? L : Math.min(L + 2, R.zoneLv(z, NG())[1]); if (daily) S.world.treasure = St.today(); else S.world.chests.push(k);
  const out = { coins: Math.round((daily ? 45 : 60) * R.scale(lv)), item: R.makeItem(lv + 1, { luck: stats.luck + 1, rar: Math.max(1, R.rollRarity(Math.random, stats.luck + 1)) }) }; const [x, y] = C(k); burst(x, y - 6, ['#ffd23e', '#fff6e0'], 30, 90); sfx('chest'); const g2 = St.gain(out); St.save(1); near = null; hooks.action(null); hooks.hud(); return { ...out, ...g2 };
}

// ---------- Vykreslení ----------
const img = (c, x, y) => g.drawImage(c, Math.round((x - ox) * S2), Math.round((y - oy) * S2), c.width * S2, c.height * S2);
let ox = 0, oy = 0;
const rect = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(Math.round((x - ox) * S2), Math.round((y - oy) * S2), Math.ceil(w * S2), Math.ceil(h * S2)); };
const shadow = (x, y, w) => { g.fillStyle = 'rgba(30,20,40,.26)'; g.beginPath(); g.ellipse((x - ox) * S2, (y - oy) * S2, w * S2, w * .38 * S2, 0, 0, TAU); g.fill(); };
function drawMob(m) {
  const sp = Sp.MOB[m.id], k = m.boss ? 1.5 : 1, w = sp.w * k, h = sp.h * k, bob = m.st === 'idle' || m.st === 'sleep' ? Math.sin(m.ph * 3) * .4 : Math.abs(Math.sin(m.ph * 9)) * 2, sq = m.st === 'wind' || m.st === 'aim' ? .85 : 1 + (m.boss ? Math.sin(m.ph * 2.4) * .02 : 0);
  if (m.dead) { if (!m.boss || m.dead > 1.2) return; g.globalAlpha = 1 - m.dead / 1.2; } shadow(m.x, m.y, w * .42);
  let c = m.hit > 0 ? sp.hit : m.gold ? m.face < 0 && sp.side ? sp.goldl : sp.gold : m.face < 0 && sp.side ? sp.l : sp.c; const lx = m.lunge ? Math.sign(hero.x - m.x) * 5 : 0, H2 = h * sq;
  if (m.boss && m.st === 'sleep' && St.lifetime() < KEY(m.z)) c = sp.shadow; if (m.fade) g.globalAlpha = 1 - m.fade * 2;
  if (m.hit > 0 && sp.side && m.face < 0) { g.save(); g.translate((m.x + lx - ox) * S2, 0); g.scale(-1, 1); g.drawImage(c, -w / 2 * S2, Math.round((m.y - H2 - bob - oy + 1) * S2), w * S2, H2 * S2); g.restore(); }
  else g.drawImage(c, Math.round((m.x - w / 2 + lx - ox) * S2), Math.round((m.y - H2 - bob - oy + 1) * S2), Math.round(w * S2), Math.round(H2 * S2)); g.globalAlpha = 1;
  if (!m.boss && !m.dead && (m.hp < m.max || dist(m, hero) < 60)) { const y = m.y - h - 5; rect('#2b1b2e', m.x - 9, y, 18, 4); rect('#5a2a3a', m.x - 8, y + 1, 16, 2); rect(m.gold ? '#ffd23e' : '#f05444', m.x - 8, y + 1, 16 * Math.max(0, m.hp / m.max), 2); label(`${m.lv}`, m.x - 14, y + 4, m.lv > stats.level + 3 ? '#ff8a7a' : '#fff6e0', 7); }
}
function label(s, x, y, col, size = 8, a = 1) { g.globalAlpha = a; g.font = `${Math.round(size * S2)}px Jersey10, Jersey, sans-serif`; g.textAlign = 'center'; g.lineWidth = Math.max(2, S2 * .9); g.lineJoin = 'round'; g.strokeStyle = '#2b1b2e'; const X = (x - ox) * S2, Y = (y - oy) * S2; g.strokeText(s, X, Y); g.fillStyle = col; g.fillText(s, X, Y); g.globalAlpha = 1; }
function drawHero() {
  if (hero.dead) { g.save(); g.translate((hero.x - ox) * S2, (hero.y - oy) * S2); g.rotate(-Math.PI / 2); g.globalAlpha = Math.min(1, hero.dead); g.drawImage(HS.ri, -8 * S2, -8 * S2, HS.ri.width * S2, HS.ri.height * S2); g.restore(); g.globalAlpha = 1; return; }
  const f = hero.moving ? ['a', 'i', 'b', 'i'][Math.floor(hero.walk) % 4] : 'i', k = hero.dir + f, c = (hero.hurt > 0 ? HS.hit : HS)[k], y = hero.y - c.height + 1 - (hero.moving && f !== 'i' ? 1 : 0), wp = Sp.iconCanvas(St.S.gear.weapon?.icon || 'sword');
  shadow(hero.x, hero.y, 6.5); if (hero.rage > 0) { g.fillStyle = `rgba(255,122,45,${.25 + Math.sin(time * 14) * .1})`; g.beginPath(); g.arc((hero.x - ox) * S2, (hero.y - 7 - oy) * S2, 13 * S2, 0, TAU); g.fill(); }
  const weapon = () => { const p = 1 - hero.swing / .2, a = hero.spin > 0 ? hero.spin * 32 : hero.ang - 1.2 + p * 2.4; g.save(); g.translate((hero.x - ox) * S2, (hero.y - 7 - oy) * S2); g.rotate(a + Math.PI / 4); g.drawImage(wp, 3 * S2, -(3 + wp.height) * S2 + 0, wp.width * S2, wp.height * S2); g.restore(); };
  const sw = hero.swing > 0 || hero.spin > 0; if (sw && hero.dir === 'u') weapon(); if (!(hero.inv > .5 && Math.sin(time * 30) > 0)) img(c, hero.x - c.width / 2, y); if (sw && hero.dir !== 'u') weapon();
  if (sw) { g.strokeStyle = hero.spin > 0 ? 'rgba(255,226,122,.8)' : 'rgba(255,255,255,.75)'; g.lineWidth = 2.5 * S2; g.beginPath(); const p = 1 - hero.swing / .2; if (hero.spin > 0) g.arc((hero.x - ox) * S2, (hero.y - 7 - oy) * S2, (24 + (0.4 - hero.spin) * 50) * S2, 0, TAU); else g.arc((hero.x - ox) * S2, (hero.y - 7 - oy) * S2, 19 * S2, hero.ang - 1.1, hero.ang - 1.1 + p * 2.2); g.stroke(); }
}
function render() {
  if (!cvs.width) return; const tx = hero.x, ty = hero.y - 6; cam.x = Math.abs(cam.x - tx) > 200 ? tx : cam.x + (tx - cam.x) * .18; cam.y = Math.abs(cam.y - ty) > 200 ? ty : cam.y + (ty - cam.y) * .18;
  ox = R.clamp(cam.x - vw / 2, 0, Math.max(0, W * TS - vw)); oy = R.clamp(cam.y - vh / 2, 0, Math.max(0, H * TS - vh)); if (shake) { ox += (Math.random() - .5) * shake; oy += (Math.random() - .5) * shake; } ox = Math.round(ox * S2) / S2; oy = Math.round(oy * S2) / S2;
  g.fillStyle = '#2b1b2e'; g.fillRect(0, 0, cvs.width, cvs.height); const sx = Math.max(0, Math.floor(ox)), sy = Math.max(0, Math.floor(oy)), sw = Math.min(W * TS - sx, Math.ceil(vw) + 2), sh = Math.min(H * TS - sy, Math.ceil(vh) + 2); g.drawImage(ground, sx, sy, sw, sh, (sx - ox) * S2, (sy - oy) * S2, sw * S2, sh * S2);
  const x0 = Math.max(0, (ox / TS | 0) - 1), x1 = Math.min(W - 1, ((ox + vw) / TS | 0) + 1), y0 = Math.max(0, (oy / TS | 0) - 1), y1 = Math.min(H - 1, ((oy + vh) / TS | 0) + 2), L = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = I(x, y), t = map.T[k]; if (t === M.WALL) { const s = props[M.zoneAt(x, y)], c = s[map.V[k] % s.length]; L.push([y * TS + 12 + (map.V[k] >> 3) % 6, () => img(c, x * TS + 8 - c.width / 2 + (map.V[k] % 7 - 3), y * TS + 15 - c.height + (map.V[k] >> 3) % 6 - 3)]); } else if (t === M.WATER) { const q = Math.sin(time * 1.6 + x * 1.3 + y * 2.1); if (q > .55) rect(M.LOOK[M.zoneAt(x, y)].w[1], x * TS + 3 + (map.V[k] % 6), y * TS + 4 + (map.V[k] % 7), 5, 1); } else if (t === M.GATE) L.push([y * TS + 15, () => { for (let i = 0; i < 4; i++) { const a = .45 + .35 * Math.sin(time * 4 + i + x + y); g.globalAlpha = a; rect(i % 2 ? '#f07af0' : '#8f6af7', x * TS + i * 4, y * TS - 10, 4, 26); } g.globalAlpha = 1; }]); }
  const wS = St.S.world, vis = (x, y, m = 30) => x > ox - m && x < ox + vw + m && y > oy - m && y < oy + vh + m + 20;
  for (const h of houses) if (vis(h.x * TS + 24, h.y * TS + 20, 50)) L.push([(h.y + 3) * TS - 2, () => { img(h.c, h.x * TS, h.y * TS + 2); const s = Sp.iconCanvas(h.sign); rect('#2b1b2e', h.x * TS + 17, h.y * TS + 10, 15, 13); rect('#e2c48c', h.x * TS + 18, h.y * TS + 11, 13, 11); img(s, h.x * TS + 24.5 - s.width / 2, h.y * TS + 16.5 - s.height / 2); }]);
  for (const n of npcs) if (vis(n.x, n.y)) L.push([n.y, () => { shadow(n.x, n.y, 6); img(n.c, n.x - n.c.width / 2, n.y - n.c.height + 1); label(n.label, n.x, n.y - n.c.height - 3, '#ffe27a', 9); }]);
  for (const Z of map.zones) { const cx = Z.camp[0] * TS + 8, cy = Z.camp[1] * TS + 12; if (vis(cx, cy)) { const lit = wS.camps.includes(Z.z), c = lit ? camp1 : camp0; L.push([cy, () => { if (lit) { { const X = (cx - ox) * S2, Y = (cy - 6 - oy) * S2, q = g.createRadialGradient(X, Y, 0, X, Y, 38 * S2); q.addColorStop(0, `rgba(255,190,80,${.42 + Math.sin(time * 7) * .05})`); q.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = q; g.fillRect(X - 38 * S2, Y - 38 * S2, 76 * S2, 76 * S2); } if (Math.random() < .08 && !paused) parts.push({ x: cx + Math.random() * 6 - 3, y: cy - 10, vx: 0, vy: -26, g: -10, t: .8, col: '#ff9a2d', s: 1 }); } img(c, cx - c.width / 2, cy - c.height + 2); }]); } for (const k of Z.chests) { const [x, y] = C(k); if (vis(x, y)) L.push([y, () => { const c = Sp.iconCanvas(wS.chests.includes(k) ? 'open' : 'chest0'); img(c, x - c.width / 2, y - c.height + 2); }]); } }
  if (wS.treasure !== St.today()) { const k = treasureTile(), [x, y] = C(k); if (vis(x, y)) L.push([y, () => { const c = Sp.iconCanvas('chest2'), b = Math.sin(time * 3) * 1.5; rect(`rgba(255,226,122,.35)`, x - 2, y - 40, 4, 38); img(c, x - c.width / 2, y - c.height + 1 + b * .3); }]); }
  for (const m of act) if (vis(m.x, m.y)) L.push([m.y, () => drawMob(m)]); if (boss && vis(boss.x, boss.y, 60)) L.push([boss.y, () => drawMob(boss)]);
  L.push([hero.y, drawHero]); L.push([pet.y - .1, () => { const b = pet.awake ? Math.abs(Math.sin(pet.hop || 0)) * 3 + 2 : 0; shadow(pet.x, pet.y, 4); g.globalAlpha = pet.awake || !pet.stage ? 1 : .55; img(pet.face < 0 ? pet.l : pet.c, pet.x - pet.c.width / 2, pet.y - pet.c.height - b); g.globalAlpha = 1; if (!pet.awake && pet.stage) label('z', pet.x + 6, pet.y - 12 - Math.sin(time * 2) * 2, '#a8d8f0', 8); }]);
  for (const d of drops) L.push([d.y, () => { const c = Sp.iconCanvas(d.type === 'item' ? d.it.icon : d.type), k = d.type === 'item' ? 1 : .7; if (d.type === 'item') { g.globalAlpha = .4; rect(R.RAR[d.it.rar].color, d.x - 2, d.y - 34, 4, 32); g.globalAlpha = 1; } g.drawImage(c, Math.round((d.x - c.width * k / 2 - ox) * S2), Math.round((d.y - c.height * k - d.z - oy) * S2), c.width * k * S2, c.height * k * S2); }]);
  for (const m of marks) { const p = R.clamp(1 - m.t / m.max, 0, 1), X = (m.x - ox) * S2, Y = (m.y - oy) * S2; g.fillStyle = 'rgba(240,68,58,.28)'; g.beginPath(); g.ellipse(X, Y, m.r * S2, m.r * .75 * S2, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(240,68,58,.4)'; g.beginPath(); g.ellipse(X, Y, m.r * p * S2, m.r * .75 * p * S2, 0, 0, TAU); g.fill(); g.strokeStyle = '#ffd0b8'; g.lineWidth = S2; g.beginPath(); g.ellipse(X, Y, m.r * S2, m.r * .75 * S2, 0, 0, TAU); g.stroke(); }
  if (boss?.st === 'aim') { g.save(); g.translate((boss.x - ox) * S2, (boss.y - 6 - oy) * S2); g.rotate(boss.ca); g.fillStyle = 'rgba(240,68,58,.35)'; g.fillRect(0, -11 * S2, 136 * S2, 22 * S2); g.restore(); }
  L.sort((a, b) => a[0] - b[0]); for (const e of L) e[1]();
  for (const s of shots) { rect('#2b1b2e', s.x - 3, s.y - 3, 6, 6); rect(s.col, s.x - 2, s.y - 2, 4, 4); rect('#ffffff', s.x - 1, s.y - 2, 1, 1); }
  for (const p of parts) rect(p.col, p.x, p.y, p.s, p.s);
  const night = Math.max(nightT, NG() ? .24 : 0); air(); if (night) { g.fillStyle = `rgba(24,20,70,${night})`; g.fillRect(0, 0, cvs.width, cvs.height); const X = (hero.x - ox) * S2, Y = (hero.y - 8 - oy) * S2, q = g.createRadialGradient(X, Y, 0, X, Y, 70 * S2); q.addColorStop(0, `rgba(255,214,140,${night * .5})`); q.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = q; g.fillRect(0, 0, cvs.width, cvs.height); }
  for (const t of texts) label(t.s, t.x, t.y - t.t * 22, t.col, t.big === 2 ? 14 : t.big ? 13 : 9, t.t > .6 ? (0.9 - t.t) / .3 : 1);
  if (boss && !boss.dead && boss.st !== 'sleep') { const w = vw * .7, x = ox + vw * .15, y = oy + (hudTop || 60); label(R.BOSSES[boss.id].name, ox + vw / 2, y - 3, '#fff6e0', 11); rect('#2b1b2e', x - 1, y, w + 2, 7); rect('#5a2a3a', x, y + 1, w, 5); rect('#e8455a', x, y + 1, w * Math.max(0, boss.hp / boss.max), 5); rect('#ff8a9a', x, y + 1, w * Math.max(0, boss.hp / boss.max), 1); }
  if (hero.dead) { g.fillStyle = `rgba(20,10,30,${Math.min(.75, 1.6 - hero.dead)})`; g.fillRect(0, 0, cvs.width, cvs.height); }
}
let hudTop = 60; export const setHudTop = px => { hudTop = px * (devicePixelRatio > 3 ? 3 : devicePixelRatio || 1) / S2; };
const AIR = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 9 }));
function air() { const [col, k] = M.LOOK[Math.max(0, zoneI)].air; g.fillStyle = col; for (const a of AIR) { const sp = k === 'snow' ? [.02, .09] : k === 'wind' ? [.25, .02] : k === 'ember' ? [.02, -.08] : [.015, -.012]; const x = ((a.x + time * sp[0] + Math.sin(time * .7 + a.p) * .02 - ox / vw) % 1 + 1) % 1, y = ((a.y + time * sp[1] - oy / vh) % 1 + 1) % 1, al = k === 'snow' || k === 'wind' ? .8 : .35 + .45 * Math.sin(time * 2 + a.p); if (al < .05) continue; g.globalAlpha = al; g.fillRect(Math.round(x * vw) * S2, Math.round(y * vh) * S2, (k === 'wind' ? 4 : k === 'snow' && a.p > 5 ? 2 : 1) * S2, (k === 'snow' && a.p > 5 ? 2 : 1) * S2); } g.globalAlpha = 1; }
