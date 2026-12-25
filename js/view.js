// Kreslení světa: krajina, postavy, světlo, stíny a počasí.
import * as R from './rules.js';
import * as M from './map.js';
import * as Sp from './sprites.js';
import * as P from './props.js';
import * as Ho from './houses.js';
import { cv, draw, flip, tint, mix, dark, glow } from './pixel.js';
const { TS } = M, TAU = Math.PI * 2, INK = '#2b1b2e';
let cvs = null, g = null, wide = 190, S2 = 4, vw = 0, vh = 0, ox = 0, oy = 0, D = 1, hudPx = 60, slow = .016, since = 0, quality = 2, lc = null, lg = null, time = 0, day = 1, dayT = -99;
const cam = { x: 0, y: 0 };

// ---------- Denní doba ----------
/** Kolik je venku světla: 1 = den, 0 = noc. Slunce vychází a zapadá podle ročního období. */
export function daylight(d = new Date()) {
  const n = (d - new Date(d.getFullYear(), 0, 0)) / 864e5, s = Math.cos((n + 10) / 365 * TAU), dst = d.getTimezoneOffset() < new Date(d.getFullYear(), 0, 1).getTimezoneOffset() ? 1 : 0, up = 5.9 + 1.7 * s + dst, down = 18 - 2 * s + dst, h = d.getHours() + d.getMinutes() / 60;
  return R.clamp(Math.min(h - up, down - h) / 1.4 + .5, 0, 1);
}
export const isWinter = (d = new Date()) => d.getMonth() === 11 || d.getMonth() < 2;
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), DAY = [255, 255, 255], DUSK = [255, 206, 170], NIGHT = [104, 112, 178];
export const sky = d => d > .5 ? lerp(DUSK, DAY, d * 2 - 1) : lerp(NIGHT, DUSK, d * 2);

// ---------- Drobné kresby ----------
let art = null;
const need = () => art ||= (() => {
  const bird = (c, l) => { const p = { b: c, l, k: INK, o: '#ffa02d' }, q = { p: ['..bb.', 'obkbb', '.lbbb', '.llb.', '..o..'], e: ['.....', '..bb.', 'obkbb', 'olbb.', '..o..'], u: ['b...b', 'bb.bb', '.bbb.', '..b..'], d: ['.....', '.bbb.', 'bbbbb', 'b...b'] }; return Object.fromEntries(Object.entries(q).flatMap(([k, r]) => { const s = draw(r, p); return [[k, s], [k + 'r', flip(s)]]; })); };
  const hen = (c, d) => { const s = draw(['.....r.', '....cckc', '....cco.', 'd..ccc..', 'ddccccc.', '.dcccc..', '..o.o...'].map(r => r.padEnd(8, '.').slice(0, 8)), { c, d, r: '#e8455a', o: '#ffa02d', k: INK }); return { c: s, l: flip(s) }; };
  const fly = c => [draw(['a.a', 'aba', 'a.a'], { a: c, b: INK }, { out: null }), draw(['.a.', '.b.', '.a.'], { a: c, b: INK }, { out: null })];
  return {
    birds: [bird('#8a6a4e', '#d8b890'), bird('#5a7ab0', '#e8a07a'), bird('#6a6478', '#c8c2d4')], hens: [hen('#fff6e0', '#d8c8a8'), hen('#d08a4e', '#8a5232'), hen('#5a4a52', '#2e2430')], moths: ['#ffffff', '#ffd23e', '#f68fbe', '#8fd0ff'].map(fly),
    duck: draw(['..gg....', '.gkgg...', 'oogg...w', '.wwwwwww', '.wwbbbw.', '..wwwww.'], { g: '#3f8a4a', k: INK, o: '#ffb02e', w: '#e8dcc8', b: '#a07a56' }), fires: { big: P.flames(17, 24), mid: P.flames(13, 18), small: P.flames(7, 10) }, logs: P.campfire(), torch: P.torch(), stakes: [0, 1, 2, 3].map(P.stake), blades: null,
    arrow: draw(['yy....', 'yhyy..', '.yhyy.', '..yhyy', '.yhyy.', 'yhyy..', 'yy....'], { y: '#ffc83d', h: '#fff0a0' }), down: draw(['yy...yy', 'yhy.yhy', '.yhyhy.', '..yhy..', '...y...'], { y: '#ffc83d', h: '#fff0a0' }), foeFlag: [1, 2, 3, 4, 5, 6, 0].map(n => P.banner(n, '#c23a4a')), flags: {}, skull: Sp.iconCanvas('skull'), tree: null,
  };
})();
/** Trs trávy nebo rákosu v pěti polohách podle větru. */
const tuftArt = {};
function tufts(z, L) {
  return tuftArt[z] ||= [0, 1].map(reed => [-2, -1, 0, 1, 2].map(q => { const h = reed ? 17 : 8, c = cv(13, h + 1), x = c.getContext('2d'), px = (col, a, b, w = 1, k = 1) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), w, k); }; for (const [i, len] of reed ? [[3, 11], [6, 15], [9, 12]] : [[2, 4], [4, 6], [6, 7], [8, 5], [10, 4]]) for (let y = 0; y < len; y++) { const s = q * (y / len) ** 1.6 * (reed ? 2 : 1.5); px(y > len * .6 ? L.tuft[1] : y < 2 ? dark(L.tuft[0], .85) : L.tuft[0], i + s, h - y); if (reed && y > len - 5 && y < len - 1) px('#8a5a34', i + s, h - y, 2, 1); } return c; }));
}
// ---------- Světlo ----------
export { glow };
let vig = null;
const vignette = () => vig ||= (() => { const c = cv(96, 160), x = c.getContext('2d'); x.scale(1, 160 / 96); const q = x.createRadialGradient(48, 48, 26, 48, 48, 66); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = q; x.fillRect(0, 0, 96, 96); return c; })();
let cloud = null;
const clouds = () => cloud ||= (() => { const c = cv(180, 96), x = c.getContext('2d'); x.fillStyle = '#1c1230'; for (const [a, b, r] of [[46, 54, 30], [80, 40, 34], [118, 48, 32], [140, 62, 22], [64, 66, 24], [100, 66, 26]]) { x.beginPath(); x.ellipse(a, b, r, r * .72, 0, 0, TAU); x.fill(); } return c; })();
let ray = null;
const rays = () => ray ||= (() => { const c = cv(32, 128), x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,246,200,0)'); q.addColorStop(.25, 'rgba(255,246,200,1)'); q.addColorStop(1, 'rgba(255,246,200,0)'); x.fillStyle = q; for (const [a, b, o] of [[0, 32, .3], [4, 24, .4], [9, 12, .5]]) { x.globalAlpha = o; x.fillRect(a, 0, b, 128); } return c; })();

// ---------- Plátno ----------
export function attach(c) { cvs = c; g = c.getContext('2d', { alpha: false }); slow = .016; since = performance.now(); resize(); }
export function resize() {
  if (!cvs) return; D = Math.min([1.5, 2, 3][quality], devicePixelRatio || 1); const b = cvs.getBoundingClientRect(); if (!b.width) return; cvs.width = Math.round(b.width * D); cvs.height = Math.round(b.height * D); S2 = Math.max(1, Math.round(cvs.width / (b.width > 600 ? wide * 2.1 : wide))); vw = cvs.width / S2; vh = cvs.height / S2; g.imageSmoothingEnabled = false; lc = cv(Math.ceil(vw / 3) + 2, Math.ceil(vh / 3) + 2); lg = lc.getContext('2d');
}
export const setHudTop = px => { hudPx = px; };
export const toWorld = (px, py) => { const b = cvs.getBoundingClientRect(); return [ox + (px - b.left) * D / S2, oy + (py - b.top) * D / S2]; };
export const toScreen = (x, y) => { const b = cvs.getBoundingClientRect(); return [b.left + (x - ox) * S2 / D, b.top + (y - oy) * S2 / D]; };
/** Kamera rovnou na hrdinu, bez dojezdu. */
export function snap(w) { const q = w.zone < 0 ? 234 : 190; if (q !== wide) { wide = q; resize(); } cam.x = w.hero.x; cam.y = w.hero.y - 6; airZ = null; moths = null; vis = []; }
const X = x => Math.round((x - ox) * S2), Y = y => Math.round((y - oy) * S2);
const img = (c, x, y, k = 1) => g.drawImage(c, X(x), Y(y), c.width * S2 * k, c.height * S2 * k);
const rect = (col, x, y, a, b) => { g.fillStyle = col; g.fillRect(X(x), Y(y), Math.ceil(a * S2), Math.ceil(b * S2)); };
const oval = (x, y, a, b) => { g.beginPath(); g.ellipse((x - ox) * S2, (y - oy) * S2, a * S2, b * S2, 0, 0, TAU); };
const seen = (x, y, m = 24) => x > ox - m && x < ox + vw + m && y > oy - m && y < oy + vh + m + 24;
/** Stín postavy: ovál pod nohama a šikmá silueta na stejnou stranu, kam padají stíny stromů. */
function shade(c, x, y, k, a = .26, r = c.width * k * .3, ax = c.width / 2, ay = c.height - 1) {
  g.fillStyle = `rgba(28,18,48,${a})`; oval(x, y - .5, r, r * .37); g.fill(); if (!quality) return; const s = S2 * k;
  g.save(); g.globalAlpha = a * .8; g.setTransform(s, 0, -.62 * s, -.34 * s, (x - ox) * S2, (y - 1 - oy) * S2); g.drawImage(c, -ax, -ay); g.restore();
}
// Nápisy se kreslí jednou a pak se jen přikládají.
const notes = new Map(); document.fonts?.ready.then(() => notes.clear());
function label(s, x, y, col, size = 8, a = 1) {
  const k = s + col + size + S2; let c = notes.get(k); if (!c) { const px = Math.round(size * S2), f = `${px}px Jersey10, Jersey, sans-serif`; g.font = f; const w = Math.ceil(g.measureText(s).width) + S2 * 3; c = cv(w, Math.ceil(px * 1.3)); const q = c.getContext('2d'); q.font = f; q.textAlign = 'center'; q.lineWidth = Math.max(2, S2 * .95); q.lineJoin = 'round'; q.strokeStyle = INK; q.strokeText(s, w / 2, px); q.fillStyle = col; q.fillText(s, w / 2, px); if (notes.size > 240) notes.delete(notes.keys().next().value); notes.set(k, c); }
  if (a < 1) g.globalAlpha = Math.max(0, a); g.drawImage(c, Math.round((x - ox) * S2 - c.width / 2), Math.round((y - oy) * S2 - size * S2)); g.globalAlpha = 1;
}
const LEVEL = ['#b8b2c6', '#fff6e0', '#ffb43d', '#ff5a4a'];

// ---------- Postavy ----------
function drawMob(w, m) {
  const sp = Sp.MOB[m.id], k = Math.round(S2 * m.k) / S2, lift = m.fly ? 7 + Math.sin(m.ph * 4) * 1.6 : 0, busy = m.st !== 'idle' && m.st !== 'sleep', leap = m.st === 'leap' ? Math.sin((1 - m.t / .34) * Math.PI) * 9 : 0, bob = m.fly ? 0 : busy ? Math.abs(Math.sin(m.ph * 9)) * 2 : 0, squash = ['wind', 'aim', 'crouch', 'cast'].includes(m.st) ? .84 : 1 + Math.sin(m.ph * 3) * .025;
  if (m.dead) { if (m.dead > (m.k > 1 ? .9 : .3)) return; g.globalAlpha = Math.max(0, 1 - m.dead / (m.k > 1 ? .9 : .3)); }
  if (!m.dead) shade(sp.shade, m.x, m.y, k, m.fly ? .16 : .26); const W = sp.w * k, H = sp.h * k * squash * (m.dead ? 1 - m.dead * .8 : 1), left = m.face < 0 && sp.side, c = m.hit > 0 || m.dead ? left ? sp.hitl : sp.hit : left ? sp.l : sp.c, lx = m.lunge ? Math.sign(w.hero.x - m.x) * 5 : m.st === 'aim' ? Math.sin(time * 60) * .7 : 0, y = m.y - H - bob - lift - leap + 1;
  if (m.st === 'cast') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; const r = 30 - m.t * 24; g.drawImage(glow([255, 200, 120]), X(m.x - r), Y(m.y - H / 2 - r), r * 2 * S2, r * 2 * S2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  g.drawImage(c, X(m.x - W / 2 + lx), Y(y), Math.round(W * S2), Math.round(H * S2)); g.globalAlpha = 1; if (m.dead) return;
  if (m.st === 'sleep' && m.boss) label('z', m.x + W * .4, y + 4 - Math.sin(time * 2) * 2, '#a8d8f0', 9); if (m.see > 0) label('!', m.x, y - 2, '#ff5a4a', 13); if (m === w.foe) return; const far = Math.hypot(m.x - w.hero.x, m.y - w.hero.y); if (m.hp >= m.max && far > 74) return;
  const dg = R.danger(m.lv, w.might), top = y - 5; if (m.k > 1) { label(m.boss ? '' : m.name, m.x, top - 5, '#ffe27a', 8); label(`${m.lv}`, m.x, top + 3, LEVEL[dg], 8); return; }
  if (m.hp < m.max) { rect(INK, m.x - 9, top, 18, 4); rect('#5a2a3a', m.x - 8, top + 1, 16, 2); rect(dg ? '#f05444' : '#b8b2c6', m.x - 8, top + 1, 16 * Math.max(0, m.hp / m.max), 2); label(`${m.lv}`, m.x - 14, top + 4, LEVEL[dg], 8); } else label(`${m.lv}`, m.x, top + 4, LEVEL[dg], 8, R.clamp(((dg > 1 ? 130 : 74) - far) / 14, 0, 1));
}
const STEP = ['a', 'i', 'b', 'i'], gait = u => u.moving ? STEP[Math.floor(u.walk) % 4] : 'i', wave = u => Math.floor(time * (u.moving ? 7 : 2.4)) % 4;
/** Stín postavy s výbavou. */
const cast = (f, x, y, a) => shade(f.shade, x, y, 1, a, 6.5, 24, 44);
function drawHero(w) {
  const h = w.hero, H = w.fig, x = Math.round((h.x - ox) * S2), y = Math.round((h.y - oy) * S2);
  if (h.dead) { const c = H.at('ri0').c, q = Math.min(1, (1.8 - h.dead) * 4); g.save(); g.translate(x, y - 3 * S2); g.rotate(-Math.PI / 2 * q); g.drawImage(c, -24 * S2, -40 * S2, 48 * S2, 48 * S2); g.restore(); return; }
  const f = gait(h), key = h.dir + f + wave(h), hop = h.moving && f !== 'i' ? 1 : 0, sw = h.swing > 0 || h.spin > 0, turn = sw ? h.spin > 0 ? h.spin * 32 : h.ang - w.hold.arc * 1.15 + (1 - h.swing / .2) * w.hold.arc * 2.3 : null; w.pose = { key, x, y, hop, breath: !h.moving && Math.sin(time * 2.6) > .3 ? 1 : 0, sw };
  for (const q of w.ghosts) { g.globalAlpha = q.t * 1.6; img(H.at(q.k).ghost, q.x - 24, q.y - 44); } g.globalAlpha = 1; if (w.ghost) return spirit(H, key, x, y, hop); cast(H.at(key), h.x, h.y);
  if (h.rage > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 + Math.sin(time * 14) * .12; g.drawImage(glow([255, 110, 40]), X(h.x - 26), Y(h.y - 37), 52 * S2, 52 * S2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (sw && h.dir === 'u') slash(w); Sp.paint(g, H, key, x, y, S2, { t: time, hop, breath: w.pose.breath, hit: h.hurt > 0, turn, low: !quality, alpha: h.inv > .5 && h.inv < 1.3 && Math.sin(time * 30) > 0 ? .5 : 1 }); if (sw && h.dir !== 'u') slash(w);
}
/** Bez životů je z hrdiny duch: průsvitný, bez stínu, v modré záři se vznáší nad zemí. */
let pale = new WeakMap();
function spirit(H, key, x, y, hop) {
  const q = H.at(key), up = Math.round((2 + Math.sin(time * 2.2) * 1.5) * S2), a = .5 + Math.sin(time * 1.7) * .08; let c = pale.get(q.c); if (!c) pale.set(q.c, c = tint(q.c, '#9fd0ff', .55));
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34 + Math.sin(time * 1.7) * .06; const r = 24 * S2; g.drawImage(glow([110, 170, 255]), x - r, y - 12 * S2 - up - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; g.drawImage(c, x - 24 * S2, y - (44 + hop) * S2 - up, 48 * S2, 48 * S2); g.globalAlpha = 1;
}
/** Stopa po máchnutí: srpek, u epických a legendárních zbraní barevný a s jiskrami. */
function slash(w) {
  const h = w.hero, W = w.fig.wp, p = 1 - h.swing / .2, spin = h.spin > 0, r = (13 + W.len * .62) * S2, tone = W.rar > 2 ? Sp.TRIM[W.rar] : [Sp.MATERIAL[W.tier][0], Sp.MATERIAL[W.tier][1]]; g.save(); g.translate((h.x - ox) * S2, (h.y - 9 - oy) * S2);
  if (spin) { const q = (.4 - h.spin) * 50; g.lineWidth = 3 * S2; for (const [c, a, o] of [[tone[1], .5, 0], [tone[0], .9, 3]]) { g.strokeStyle = c; g.globalAlpha = a; g.beginPath(); g.arc(0, 0, r + (q - o) * S2, 0, TAU); g.stroke(); } g.restore(); g.globalAlpha = 1; return; }
  const a0 = h.ang - w.hold.arc + Math.max(0, p - .5) * w.hold.arc * 1.6, a1 = h.ang - w.hold.arc + p * w.hold.arc * 2, crescent = (R2, d, c, a) => { g.fillStyle = c; g.globalAlpha = a; g.beginPath(); g.arc(0, 0, R2, a0, a1); const m = (a0 + a1) / 2; g.arc(-Math.cos(m) * d, -Math.sin(m) * d, R2 - d * .35, a1, a0, true); g.fill(); };
  if (a1 > a0 + .05) { crescent(r, 7 * S2, tone[1], .55); crescent(r - S2 * .5, 4 * S2, tone[0], .9); crescent(r - S2, 1.8 * S2, '#ffffff', .95); if (W.rar > 3 && quality) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 * (1 - p); const q = 13 * S2; g.drawImage(glow(Sp.AURA[W.rar]), Math.cos(a1) * r - q, Math.sin(a1) * r - q, q * 2, q * 2); } } g.restore(); g.globalAlpha = 1;
}
function drawPet(w) { const p = w.pet, c = p.face < 0 ? p.sp.l : p.sp.c, b = p.awake && p.go ? Math.abs(Math.sin(p.hop)) * 3 : 0, lx = p.lunge ? p.face * 4 : 0; shade(p.sp.shade, p.x, p.y, 1, .22); img(c, p.x - c.width / 2 + lx, p.y - c.height - b + 1); }
function drawFolk(f) { const q = f.fig.at(f.dir + gait(f) + '0'); cast(q, f.x, f.y); img(q.c, f.x - 24, f.y - 44 - (f.stay && Math.sin(time * 2 + f.x) > .4 ? .5 : 0)); }

// ---------- Vzduch: listí, sníh, jiskry, světlušky ----------
let airZ = null, air = [], moths = null, vis = [], spawn = 0;
function drawAir(w) {
  const z = w.zone, [kind, col] = w.map.winter ? ['snow', '#ffffff'] : w.map.L.air, night = day < .35, fireflies = (z === 0 || z === 1 || z < 0 && !w.map.winter) && night, type = fireflies ? 'fly' : kind; if (airZ !== z + type) { airZ = z + type; air = Array.from({ length: quality ? 34 : 16 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 9, s: .6 + Math.random() * .8 })); }
  const v = { petal: [.02, .03], leaf: [.03, .05], snow: [.02, .07], wind: [.3, .02], ember: [.015, -.07], spark: [.006, -.02], fly: [.008, .004] }[type], lit = type === 'fly' || type === 'ember' || type === 'spark'; g.fillStyle = fireflies ? '#e8ff8a' : col; if (lit) g.globalCompositeOperation = 'lighter';
  for (const a of air) { const x = (((a.x + time * v[0] * a.s + Math.sin(time * .7 + a.p) * .03 - ox / vw) % 1 + 1) % 1) * vw, y = (((a.y + time * v[1] * a.s + (type === 'fly' ? Math.sin(time * .9 + a.p * 2) * .02 : 0) - oy / vh) % 1 + 1) % 1) * vh, al = type === 'snow' || type === 'wind' ? .85 : type === 'leaf' || type === 'petal' ? .8 : .35 + .55 * Math.sin(time * 2 * a.s + a.p); if (al < .06) continue;
    const PX = Math.round(x) * S2, PY = Math.round(y) * S2; if (lit && quality) { g.globalAlpha = al * .5; g.drawImage(glow(type === 'fly' ? [190, 230, 90] : type === 'ember' ? [255, 120, 40] : z === 7 ? [210, 120, 255] : [120, 210, 255]), PX - 6 * S2, PY - 6 * S2, 13 * S2, 13 * S2); } g.globalAlpha = al; if (type === 'leaf' || type === 'petal') { const t = Math.sin(time * 3 * a.s + a.p) > 0; g.fillRect(PX, PY, (t ? 3 : 2) * S2, (t ? 1 : 2) * S2); } else { const q = type === 'snow' && a.p > 5 ? 2 : 1; g.fillRect(PX, PY, (type === 'wind' ? 5 : q) * S2, q * S2); } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function drawMoths(w) { if (day < .45 || w.map.winter || w.zone > 1) return; moths ||= Array.from({ length: 4 }, (_, i) => ({ i, p: Math.random() * 50, x: Math.random() * 300, y: Math.random() * 500 })); for (const m of moths) { const t = time * .5 + m.p, x = ((m.x + Math.sin(t) * 40 + time * 5 - ox) % (vw + 60) + vw + 60) % (vw + 60) - 30, y = ((m.y + Math.cos(t * 1.3) * 26 - oy) % (vh + 60) + vh + 60) % (vh + 60) - 30, c = need().moths[m.i][Math.floor(time * 9 + m.p) % 2]; g.fillStyle = 'rgba(28,18,48,.18)'; g.fillRect(Math.round(x) * S2, Math.round(y + 9) * S2, 2 * S2, S2); g.drawImage(c, Math.round(x - 1) * S2, Math.round(y + Math.sin(time * 6 + m.p) * 1.4) * S2, c.width * S2, c.height * S2); } }
/** Kouř z komínů, jiskry z výhně, bubliny z kotle a nad ohni. */
function puffs(w, dt) {
  const m = w.map; spawn -= dt; if (spawn < 0) { spawn = .22; for (const [x, y] of m.smoke || []) if (seen(x, y) && Math.random() < .5) vis.push({ x, y, vx: 3 + Math.random() * 3, vy: -9, t: 2.6, T: 2.6, col: '#e4dcec', s: 2, k: 1 }); if (m.sparks && Math.random() < .3) for (let i = 0; i < 4; i++) vis.push({ x: m.sparks[0], y: m.sparks[1], vx: Math.random() * 40 - 20, vy: -30 - Math.random() * 20, g: 110, t: .5, T: .5, col: '#ffd23e', s: 1 }); if (m.bubbles && Math.random() < .6) vis.push({ x: m.bubbles[0] + Math.random() * 7 - 3, y: m.bubbles[1], vx: 0, vy: -9, t: 1, T: 1, col: '#a8f05a', s: 1 }); for (const [x, y] of fires(w)) if (Math.random() < .35 && seen(x, y)) vis.push({ x: x + Math.random() * 6 - 3, y: y - 10, vx: Math.random() * 6 - 3, vy: -24, t: .9, T: .9, col: Math.random() < .5 ? '#ffb43d' : '#ff7a2d', s: 1 }); if (vis.length > 90) vis.splice(0, 10); }
  for (const p of vis) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; const a = p.t / p.T; g.globalAlpha = Math.max(0, p.k ? a * .5 : a); const s = p.k ? 2 + (1 - a) * 4 : p.s; rect(p.col, p.x - s / 2, p.y - s / 2, s, s); } g.globalAlpha = 1; vis = vis.filter(p => p.t > 0);
}
const fires = w => w.zone < 0 ? [w.map.bonfire] : w.map.camps.map(c => c.fire);

// ---------- Světelná vrstva ----------
function ambient(w) { const a = w.map.L.amb, z = w.zone; if (!a) return sky(day); return z === 2 ? lerp(a, a.map((v, i) => v * NIGHT[i] / 200), 1 - day) : a; }
function lights(w) {
  const am = ambient(w), dim = 1 - (am[0] + am[1] + am[2]) / 765; if (dim < .02) return; const m = w.map, h = w.hero, x = lg; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = `rgb(${am.map(Math.round)})`; x.fillRect(0, 0, lc.width, lc.height); x.globalCompositeOperation = 'lighten'; const halo = [];
  const lamp = (px, py, r, col, k, f) => { if (px < ox - r || px > ox + vw + r || py < oy - r || py > oy + vh + r) return; const q = f ? 1 + Math.sin(time * 9 + px) * .04 + Math.sin(time * 23 + py) * .03 : 1, R2 = r * q; x.globalAlpha = Math.min(1, k * (.5 + dim)); x.drawImage(glow(col), (px - ox - R2) / 3, (py - oy - R2) / 3, R2 * 2 / 3, R2 * 2 / 3); if (r < 60 || f) halo.push([px, py, R2 * .5, col, k * dim * (f ? .42 : .2)]); };
  for (const l of m.lights) lamp(l.x, l.y, l.r, l.col, l.k, l.f); if (!h.dead) lamp(h.x, h.y - 8, w.zone < 0 ? 52 : 104, [255, 228, 186], .8); const fx = w.fig.fx, au = fx.light || fx.body || (w.fig.wp.rar > 3 ? w.fig.wp.rar : 0); if (au && !h.dead && !w.ghost) lamp(h.x, h.y - 11, fx.light ? 46 : 32, Sp.AURA[au], .85, 1); for (const q of w.steps) q.f ? lamp(q.x, q.y - 4, 20, BURN[q.f][0], Math.min(1, q.t * 1.4), 1) : lamp(q.x, q.y, 9, Sp.AURA[q.r], q.t * .7); for (const [a, b] of w.zone < 0 ? [] : fires(w)) lamp(a, b - 8, 84, [255, 180, 90], 1, 1);
  for (const q of m.gates) for (const [a, b] of q.posts) lamp(a, b - 16, 44, [255, 180, 90], .9, 1); for (const q of w.act) if (q.glow) lamp(q.x, q.y - 8, 30, R.hash(q.glow) ? hexRGB(q.glow) : DAY, .8); for (const s of w.shots) lamp(s.x, s.y, 20, hexRGB(s.col), .9); if (h.rage > 0) lamp(h.x, h.y - 8, 50, [255, 120, 50], .9, 1); if (w.pet?.sp && w.pet.awake && w.fiery) lamp(w.pet.x, w.pet.y - 6, 30, [255, 170, 80], .8, 1); for (const d of w.drops) if (d.type === 'item') lamp(d.x, d.y - 8, 30, hexRGB(R.RAR[d.it.rar].color), .9);
  g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'multiply'; g.drawImage(lc, 0, 0, lc.width * 3 * S2, lc.height * 3 * S2); if (quality) { g.globalCompositeOperation = 'lighter'; for (const [a, b, r, col, k] of halo) { g.globalAlpha = Math.min(.6, k); g.drawImage(glow(col), (a - ox - r) * S2, (b - oy - r) * S2, r * 2 * S2, r * 2 * S2); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; embers(w);
}
/** Oheň svítí i ve tmě: plameny se po setmění dokreslí ještě jednou v plné barvě. */
function embers(w) {
  const h0 = w.hero, q0 = w.pose; if (!h0.dead && !w.ghost && q0 && !q0.sw && !w.hid) Sp.paintLit(g, w.fig, q0.key, q0.x, q0.y, S2, { t: time, hop: q0.hop, breath: q0.breath });
  const A = need(), h = w.hero, hidden = (x, y) => [h, w.pet, ...w.act].some(q => q.y > y && q.y < y + 22 && Math.abs(q.x - x) < 14), flame = (f, x, y) => { if (seen(x, y) && !hidden(x, y)) img(f[Math.floor(time * 10 + x) % 6], x - f[0].width / 2, y); };
  for (const [x, y] of fires(w)) flame(A.fires.big, x, y - A.fires.big[0].height - 1); for (const q of w.map.gates) for (const [x, y] of q.posts) flame(A.fires.small, x, y - A.torch.height - A.fires.small[0].height + 5); for (const [x, y] of w.map.torches || []) flame(A.fires.small, x, y - A.torch.height - A.fires.small[0].height + 5); for (const [x, y, k] of w.map.fires || []) { const f = A.fires[k > .9 ? 'mid' : 'small']; flame(f, x, y - f[0].height + 1); }
}
const rgbs = {}, hexRGB = c => rgbs[c] ||= [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

// ---------- Celý snímek ----------
const L = []; let n = 0; const put = (y, k, a, b) => { const e = L[n] ||= {}; e.y = y; e.k = k; e.a = a; e.b = b; n++; };
const from = (list, y, f) => { let a = 0, b = list.length; while (a < b) { const c = (a + b) >> 1; f(list[c]) < y ? a = c + 1 : b = c; } return a; };
function gather(w) {
  const m = w.map, h = w.hero, A = need(); n = 0; w.hid = false;
  for (let i = from(m.props, oy - 2, p => p.y); i < m.props.length && m.props[i].y < oy + vh + 100; i++) { const p = m.props[i], c = p.c, a = c.width / 2; if (p.x + a < ox || p.x - a > ox + vw || p.y - c.height > oy + vh) continue; const hide = p.tall && p.y > h.y + 1 && p.y - c.height * .9 < h.y - 4 && Math.abs(p.x - h.x) < a * .85; if (hide) w.hid = true; p.a = (p.a ?? 1) + ((hide ? .4 : 1) - (p.a ?? 1)) * .18; put(p.y, 0, p); }
  if (quality) for (let i = from(m.tufts, oy, t => t[1]); i < m.tufts.length && m.tufts[i][1] < oy + vh + 16; i++) if (m.tufts[i][0] > ox - 8 && m.tufts[i][0] < ox + vw + 8) put(m.tufts[i][1], 1, m.tufts[i]);
  for (const q of m.gates) { if (!seen(q.X, q.Y, 50)) continue; if (!q.open || q.sink > 0 && q.sink < 1) q.stakes.forEach(([x, y], i) => put(y, 2, [x, y, i], q.sink || 0)); for (const p of q.posts) put(p[1], 3, p); } if (m.torches) for (const t of m.torches) if (seen(...t)) put(t[1] + 1, 3, t);
  const prog = R.clamp(w.prog ?? 0, 0, 7); for (const c of m.camps) if (seen(c.X, c.Y, 60)) { put(c.fire[1] + 2, 4, c.fire); put(c.flag[1], 5, c.flag, prog > c.c && !w.live.includes(c.c) ? A.flags[c.c] ||= P.banner(c.c + 1, w.flag || '#3b8fe8') : A.foeFlag[c.c]); }
  for (const f of m.fires || []) if (seen(f[0], f[1])) put(f[3] + .5, 6, f); if (w.zone < 0) { put(m.bonfire[1] + 2, 4, m.bonfire); if (m.tree) put(m.tree[1], 7, m.tree); if (m.blades) put(m.blades[2] + 1, 8, m.blades); if (m.clock) put(m.clock[2] + 1, 9, m.clock); for (const b of m.bunting || []) put(b[1] - 8, 10, b); for (const f of w.folk) if (seen(f.x, f.y)) put(f.y, 11, f); for (const p of w.pen) put(p.y, 12, p); for (const p of w.hens) put(p.y, 13, p); }
  for (const q of w.steps) if (seen(q.x, q.y)) put(q.y - 3, q.f ? 20 : 19, q); for (const q of w.mobs) if ((!q.dead || q.dead < 1) && seen(q.x, q.y, 40)) put(q.y, 14, q); put(h.y, 15); put(w.pet.y - .1, 16); for (const d of w.drops) put(d.y, 17, d); for (const b of w.birds) if (!b.fly) put(b.y, 18, b);
  const list = L.slice(0, n).sort((a, b) => a.y - b.y); for (const e of list) paintOne(w, e, A);
}
function paintOne(w, e, A) {
  const a = e.a, m = w.map; switch (e.k) {
    case 0: if (a.a < .98) g.globalAlpha = a.a; img(a.c, a.x - (a.c.width / 2), a.y - a.c.height); g.globalAlpha = 1; break;
    case 1: { const [x, y, k, q] = a, h = w.hero; let s = Math.round(Math.sin(time * 1.7 + x * .05 + y * .03) * 1.1); const d = x - h.x; if (Math.abs(d) < 9 && Math.abs(y - h.y) < 7) s = d < 0 ? -2 : 2; const c = tufts(w.zone + (m.winter ? 'w' : ''), m.L)[k][s + 2]; img(c, x - 6, y - c.height); break; }
    case 2: { const c = A.stakes[a[2] % 4], s = Math.round(c.height * e.b), h = c.height - s; if (h > 0) g.drawImage(c, 0, 0, c.width, h, X(a[0] - c.width / 2), Y(a[1] - h), c.width * S2, h * S2); break; }
    case 3: { const c = A.torch, f = A.fires.small[Math.floor(time * 10 + a[0]) % 6]; img(c, a[0] - c.width / 2, a[1] - c.height); img(f, a[0] - f.width / 2, a[1] - c.height - f.height + 5); break; }
    case 4: { const c = A.logs, f = A.fires.big[Math.floor(time * 10 + a[0]) % 6]; img(c, a[0] - c.width / 2, a[1] - c.height + 3); img(f, a[0] - f.width / 2, a[1] - f.height - 1); break; }
    case 5: img(e.b, a[0] - 9, a[1] - 36); break;
    case 6: { const f = A.fires[a[2] > .9 ? 'mid' : 'small'][Math.floor(time * 10 + a[0]) % 6]; img(f, a[0] - f.width / 2, a[1] - f.height + 1); break; }
    case 7: { A.tree ||= [0, 1, 2].map(i => P.xmasTree(i)); const c = A.tree[Math.floor(time * 1.6) % 3]; shade(A.treeShade ||= tint(c, '#1c1230'), a[0], a[1], 1, .2); img(c, a[0] - c.width / 2, a[1] - c.height); if (w.gift) { A.gifts ||= P.gifts(); img(A.gifts, a[0] - A.gifts.width / 2, a[1] - A.gifts.height + 5 - Math.abs(Math.sin(time * 3)) * 2); } break; }
    case 8: { A.blades ||= Ho.millBlades(); img(A.blades[Math.floor(time * 7) % 8], a[0] - 31, a[1] - 31); break; }
    case 9: { const d = new Date(), H = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * TAU, Q = d.getMinutes() / 60 * TAU; for (const [t, l, c] of [[H, 4, INK], [Q, 6, '#c2453a']]) for (let i = 0; i <= l; i++) rect(c, a[0] - .5 + Math.sin(t) * i, a[1] - .5 - Math.cos(t) * i, 1, 1); break; }
    case 10: { const c = (A.bunt ||= {})[a[2]] ||= Ho.bunting(a[2], 12); img(c, a[0], a[1] - 26); break; }
    case 11: drawFolk(a); break;
    case 12: { const c = a.face < 0 ? a.sp.l : a.sp.c, b = a.go != null ? Math.abs(Math.sin(a.hop || 0)) * 2 : 0; shade(a.sp.shade, a.x, a.y, 1, .2); img(c, a.x - c.width / 2, a.y - c.height - b + 1); break; }
    case 13: { const c = A.hens[a.hen][a.face < 0 ? 'l' : 'c'], b = a.go != null ? Math.abs(Math.sin(a.hop || 0)) : Math.sin(time * 5 + a.hen * 2) > .6 ? -1 : 0; g.fillStyle = 'rgba(28,18,48,.22)'; oval(a.x, a.y, 4, 1.5); g.fill(); img(c, a.x - 5, a.y - c.height - b + 1); break; }
    case 14: drawMob(w, a); break; case 15: drawHero(w); break; case 16: drawPet(w); break;
    case 17: { const it = a.type === 'item', c = it ? Sp.itemCanvas(a.it) : Sp.iconCanvas(a.type === 'mat' ? Sp.matIcon(a.tier) : 'coin'), k = it ? .8 : .67; if (it) beam(a.x, a.y, a.it.rar); g.fillStyle = 'rgba(28,18,48,.25)'; oval(a.x, a.y, 4, 1.6); g.fill(); g.drawImage(c, X(a.x - c.width * k / 2), Y(a.y - c.height * k - a.z), c.width * k * S2, c.height * k * S2); break; }
    case 19: { const [c, d] = Sp.TRIM[a.r], q = a.t; g.globalAlpha = Math.min(1, q * 1.3); rect(d, a.x - 2, a.y - 1, 4, 2); rect(c, a.x - 1, a.y - 1, 2, 1); if (q < .7) rect(c, a.x - 1 + Math.sin(a.x) * 2, a.y - 2 - (1 - q) * 9, 1, 1); g.globalAlpha = 1; break; }
    case 20: { const F = burning(a.f), c = F[a.t > .62 ? 0 : a.t > .3 ? 1 : 2][Math.floor(time * 11 + a.s * 6) % 6]; g.globalAlpha = Math.min(1, a.t * 3.5); img(c, a.x - c.width / 2, a.y - c.height + 2); g.globalAlpha = 1; break; }
    case 18: { const c = A.birds[a.c][(Math.sin(a.t * 6) > .3 ? 'e' : 'p') + (a.face > 0 ? 'r' : '')]; img(c, a.x - 3, a.y - 6); break; }
  }
}
/** Oheň za patami: světlo a barvy podle stupně, každý plamínek dohořívá ve třech velikostech. */
const BURN = [null, [[255, 150, 60]], [[90, 160, 255], ['#2b5fd9', '#4a9bff', '#9fe0ff', '#ffffff']], [[210, 120, 255], ['#7a2fd0', '#c45cff', '#ffc8ff', '#fffbd8']]];
export const burning = f => BURN[f][2] ||= [[8, 12], [6, 9], [4, 6]].map(([a, b]) => P.flames(a, b, BURN[f][1]));
/** Sloup světla nad kořistí: čím lepší kvalita, tím vyšší a sytější. */
function beam(x, y, r) { const c = R.RAR[r].color, h = [0, 14, 26, 44, 74, 110][r], w = 2 + r; if (!h) return; g.globalCompositeOperation = 'lighter'; for (const [k, a] of [[1, .18], [.55, .3], [.22, .6]]) for (let i = 0; i < 6; i++) { g.globalAlpha = a * (1 - i / 6) * (.85 + Math.sin(time * 5) * .15); rect(c, x - w * k, y - h * (i + 1) / 6, w * 2 * k, h / 6); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
export function render(w, raw = 0) {
  if (!cvs?.width || !w.map?.ground) return; time = w.time; watch(raw); if (time - dayT > 20 || time < dayT) { dayT = time; day = daylight(); } const h = w.hero, m = w.map, look = w.look && w.look.t > .3 ? w.look : null, tx = look ? look.x : h.x + (h.moving ? Math.cos(Math.atan2(h.y - cam.y, h.x - cam.x)) * 0 : 0), ty = look ? look.y : h.y - 6, e = look ? .07 : Math.min(1, .16 * Math.max(1, raw * 60)); cam.x += (tx - cam.x) * e; cam.y += (ty - cam.y) * e;
  const MW = m.W * TS, MH = m.H * TS; ox = MW < vw ? (MW - vw) / 2 : R.clamp(cam.x - vw / 2, 0, MW - vw); oy = MH < vh ? (MH - vh) / 2 : R.clamp(cam.y - vh / 2, 0, MH - vh); if (w.shake) { ox += (Math.random() - .5) * w.shake; oy += (Math.random() - .5) * w.shake; } ox = Math.round(ox * S2) / S2; oy = Math.round(oy * S2) / S2;
  g.fillStyle = m.L.sky && m.L.amb ? m.L.cliff?.[0] || INK : INK; g.fillRect(0, 0, cvs.width, cvs.height); const sx = Math.max(0, Math.floor(ox)), sy = Math.max(0, Math.floor(oy)), sw = Math.min(MW - sx, Math.ceil(vw) + 2), sh = Math.min(MH - sy, Math.ceil(vh) + 2); g.drawImage(m.ground, sx, sy, sw, sh, X(sx), Y(sy), sw * S2, sh * S2);
  water(m); if (w.zone < 0 && !m.winter) for (let i = 0; i < 2; i++) { const c = need().duck, t = time * .22 + i * 3; const x = 36 * TS + Math.cos(t) * 26, y = 38.2 * TS + Math.sin(t) * 14; img(Math.sin(t) > 0 ? c : flipOf(c), x - 5, y - 6 + Math.sin(time * 2 + i) * .5); } warn(w); gather(w); front(w); puffs(w, Math.min(.05, raw));
  for (const p of w.parts) { if (p.a) g.globalAlpha = p.a; rect(p.col, p.x, p.y, p.s, p.s); g.globalAlpha = 1; } for (const b of w.birds) if (b.fly) img(need().birds[b.c][(Math.floor(b.t * 11) % 2 ? 'u' : 'd')], b.x - 3, b.y - b.z - 6); drawMoths(w);
  const out = !m.L.amb; if (out && day > .55 && quality) { const c = clouds(), WW = MW + 360; for (let i = 0; i < 5; i++) { const x = (i * 331 + time * 5) % WW - 180, y = (i * 283) % MH - 40; if (!seen(x + 90, y + 48, 110)) continue; g.globalAlpha = .1; g.drawImage(c, X(x), Y(y), c.width * S2, c.height * S2); } g.globalAlpha = 1; if (w.zone < 2 && !m.winter) { g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; const c2 = rays(); for (let i = 0; i < 4; i++) { const x = ((i * 97 - ox * .9) % (vw + 120) + vw + 120) % (vw + 120) - 60, a = .05 + .045 * Math.sin(time * .35 + i * 1.9); if (a < .02) continue; g.save(); g.globalAlpha = a; g.translate(x * S2, -20 * S2); g.rotate(.42); g.drawImage(c2, 0, 0, (22 + i * 9) * S2, vh * .95 * S2); g.restore(); } g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'source-over'; } }
  if (quality || m.L.amb || day < .4) lights(w); drawAir(w); overlay(w, look);
}
/** Vlnky na vodě a bubliny v lávě. */
function water(m) { const x0 = Math.max(0, ox / TS | 0), x1 = Math.min(m.W - 1, (ox + vw) / TS | 0), y0 = Math.max(0, oy / TS | 0), y1 = Math.min(m.H - 1, (oy + vh) / TS | 0), lava = m.z === 6; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = y * m.W + x; if (m.T[k] !== M.WATER) continue; const v = m.V[k], q = Math.sin(time * (lava ? .9 : 1.5) + v); if (lava) { if (q > .9) { const s = Math.round((q - .9) * 50); rect('#ffd23e', x * TS + v % 10, y * TS + v % 7 + 4 - s / 2, s, s); } } else if (q > .45) { const a = m.L.ice ? 0 : (v + (time * 3 | 0)) % 6; rect(m.L.w[q > .85 ? 3 : 2], x * TS + 3 + a, y * TS + 4 + v % 7, q > .85 ? 3 : 6, 1); } } }
/** Varování na zemi: kruhy dopadů a dráha rozběhu. */
function warn(w) {
  for (const m of w.marks) { if (m.t < 0) continue; const p = R.clamp(1 - m.t / m.max, 0, 1); g.fillStyle = 'rgba(240,68,58,.25)'; oval(m.x, m.y, m.r, m.r * .75); g.fill(); g.fillStyle = 'rgba(240,68,58,.42)'; oval(m.x, m.y, m.r * p, m.r * .75 * p); g.fill(); g.strokeStyle = Math.sin(time * 26) > 0 ? '#fff0d8' : '#ff9a7a'; g.lineWidth = S2; oval(m.x, m.y, m.r, m.r * .75); g.stroke(); }
  for (const b of w.act) if (b.st === 'aim' || b.st === 'crouch') { const a = b.st === 'aim' ? b.ca : b.da, l = b.st === 'aim' ? (b.boss ? 130 : 100) : 62, q = b.st === 'aim' ? 11 : 6; g.save(); g.translate((b.x - ox) * S2, (b.y - 3 - oy) * S2); g.scale(1, .82); g.rotate(a); g.fillStyle = 'rgba(240,68,58,.3)'; g.fillRect(0, -q * S2, l * S2, q * 2 * S2); g.fillStyle = 'rgba(255,240,216,.5)'; g.fillRect(0, -q * S2, l * S2, S2); g.fillRect(0, (q - 1) * S2, l * S2, S2); g.restore(); }
}
function front(w) { for (const s of w.shots) { const a = Math.atan2(s.vy, s.vx); for (let i = 1; i < 4; i++) { g.globalAlpha = .5 - i * .13; rect(s.col, s.x - Math.cos(a) * i * 3 - 1.5, s.y - Math.sin(a) * i * 3 - 1.5, 3, 3); } g.globalAlpha = 1; rect(INK, s.x - 3, s.y - 3, 6, 6); rect(s.col, s.x - 2, s.y - 2, 4, 4); rect('#ffffff', s.x - 1, s.y - 2, 2, 1); } }
/** Čísla, nápisy, šipka k cíli a ukazatel životů bosse. */
function overlay(w, look) {
  const h = w.hero, m = w.map, dark = m.L.amb || day < .5; if (dark && quality) { g.globalAlpha = .42; g.imageSmoothingEnabled = true; g.drawImage(vignette(), 0, 0, cvs.width, cvs.height); g.imageSmoothingEnabled = false; g.globalAlpha = 1; }
  if (w.zone < 0) { for (const p of m.places) if (seen(p.x, p.y - 40, 40)) label(p.label, p.x, p.y + 17, w.near === p ? '#ffd23e' : '#fff6e0', 9); } else if (seen(...m.door) && Math.hypot(w.hero.x - m.door[0], w.hero.y - m.door[1]) > 40) label('Městečko', m.door[0], Math.max(m.door[1] - 18, oy + hudPx * D / S2 + 33), '#ffe27a', 9);
  if (w.arrow != null && !look && !h.dead && !w.foe && !w.fade) { const r = 25 + Math.sin(time * 5) * 2; g.save(); g.translate((h.x + Math.cos(w.arrow) * r - ox) * S2, (h.y - 7 + Math.sin(w.arrow) * r - oy) * S2); g.rotate(w.arrow); const c = need().arrow; g.drawImage(c, -c.width / 2 * S2, -c.height / 2 * S2, c.width * S2, c.height * S2); g.restore(); }
  if (w.goalAt && w.zone >= 0 && seen(...w.goalAt, 0) && !w.foe) { const b = w.mobs.find(q => !q.dead && (q.chief || q.boss) && q.c === w.goal?.c); if (b) { const c = need().down; img(c, b.x - c.width / 2, b.y - Sp.MOB[b.id].h * b.k - 27 + Math.sin(time * 4) * 2); } }
  for (const t of w.texts) label(t.s, t.x, t.y - (1 - (1 - t.t) ** 2) * 18, t.col, t.big === 2 ? 14 : t.big ? 13 : 9, t.t > .6 ? (.9 - t.t) / .3 : 1);
  if (w.matUp && !h.dead) { const c = Sp.iconCanvas(Sp.matIcon(w.matUp.tier)), a = Math.min(1, w.matUp.t * 3), y = h.y - 34; g.globalAlpha = a; img(c, h.x - 12, y - c.height / 2); g.globalAlpha = 1; label(`${w.matUp.n}`, h.x + 7, y + 4, '#fff6e0', 9, a); }
  if (w.glow > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = w.glow * .7; const r = 60 + (1 - w.glow) * 60; g.drawImage(glow([190, 255, 120]), X(h.x - r), Y(h.y - 8 - r), r * 2 * S2, r * 2 * S2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (w.foe && !w.foe.dead && !h.dead) { const b = w.foe, W = vw * .66, x = ox + (vw - W) / 2, y = oy + hudPx * D / S2 + 14; label(b.name, ox + vw / 2, y - 3, '#fff6e0', 10); rect(INK, x - 1, y, W + 2, 7); rect('#5a2a3a', x, y + 1, W, 5); rect('#e8455a', x, y + 1, W * Math.max(0, b.hp / b.max), 5); rect('#ff9aa8', x, y + 1, W * Math.max(0, b.hp / b.max), 1); }
  if ((w.low || w.ghost) && !h.dead) { g.globalAlpha = w.ghost ? .5 : .3 + .14 * Math.sin(time * 5); g.imageSmoothingEnabled = true; g.drawImage(w.ghost ? coldVig() : redVig(), 0, 0, cvs.width, cvs.height); g.imageSmoothingEnabled = false; g.globalAlpha = 1; }
  if (h.dead) { g.fillStyle = `rgba(40,8,24,${Math.min(.55, (1.8 - h.dead) * .4)})`; g.fillRect(0, 0, cvs.width, cvs.height); }
  if (w.fade) { const t = w.fade.t, k = t < .3 ? 1 - t / .3 : (t - .3) / .35, r = Math.max(0, k) ** 1.5 * Math.hypot(vw, vh) * .62 * S2; g.fillStyle = '#140d1c'; g.beginPath(); g.rect(0, 0, cvs.width, cvs.height); g.arc((h.x - ox) * S2, (h.y - 8 - oy) * S2, r, 0, TAU, true); g.fill('evenodd'); }
}
let red = null, cold = null; const redVig = () => red ||= tint(vignette(), '#d8203a'), coldVig = () => cold ||= tint(vignette(), '#3a5a9a');
/** Hlídá plynulost: když telefon nestíhá, ubere nejdřív ostrost a pak světla. */
function watch(raw) { if (!raw || raw > .25) return; slow = slow * .96 + raw * .04; if (slow > .028 && quality && performance.now() - since > 2500) { quality--; slow = .016; since = performance.now() - 1000; resize(); } }
export const info = () => ({ quality, S2, vw, vh, slow, day, drawn: n });
export const setQuality = q => { quality = q; if (cvs) resize(); };
/** Pro ukázky a testy: pevná denní doba. */
export const setDay = d => { day = d; dayT = Infinity; };
