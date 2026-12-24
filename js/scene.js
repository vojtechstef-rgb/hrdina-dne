// Živý obrázek nad úkoly: městečko z boku. Oheň roste s každým splněným úkolem.
import * as Sp from './sprites.js';
import * as P from './props.js';
import * as Ho from './houses.js';
import * as M from './map.js';
import * as St from './state.js';
import { petStage, rngFrom, villageHas } from './rules.js';
import { cv, mix, dark, noise } from './pixel.js';
import { daylight, isWinter, glow, sky as ambient } from './view.js';
let raf = 0, joy = 0;
const DAY = ['#3f9be6', '#63b6f0', '#90d0f8', '#bfe6fb', '#e6f6ee'], DUSK = ['#3d4a9a', '#7a63b4', '#c47ab0', '#f29a8a', '#ffcf8f'], NIGHT = ['#0e1434', '#16204e', '#223066', '#31427c', '#46568e'];
const lerp = (a, b, t) => a.map((c, i) => mix(c, b[i], t)), BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const board = (w, h) => { const c = cv(w, h), g = c.getContext('2d'); return { c, g, r: (col, x, y, a = 1, b = 1) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); } }; };

/** Obloha: přechod z pěti barev s jemným rastrem, slunce, měsíc a hvězdy. */
function heaven(w, h, gy, d) {
  const B = board(w, h), S = d > .5 ? lerp(DUSK, DAY, d * 2 - 1) : lerp(NIGHT, DUSK, d * 2), r = rngFrom(5), disc = (x, y, R, c) => { B.g.fillStyle = c; for (let j = -R; j <= R; j++) { const q = Math.round(Math.sqrt(R * R - j * j)); B.g.fillRect(x - q, y + j, q * 2, 1); } };
  for (let y = 0; y < gy + 4; y++) { const t = Math.min(3.99, y / gy * 4), i = t | 0; for (let x = 0; x < w; x++) B.r(S[i + ((t - i) * 16 > BAYER[(y % 4) * 4 + x % 4] + .5 ? 1 : 0)], x, y); }
  if (d < .45) for (let i = 0; i < 60; i++) { B.g.globalAlpha = 1 - d * 2; B.r(i % 6 ? '#c8d4ff' : '#fff6c0', r() * w, r() * gy * .75); } B.g.globalAlpha = 1;
  const x = Math.round(w * .66); if (d < .3) { disc(x, 19, 9, '#fff2c8'); disc(x - 3, 17, 2, '#e6d4a4'); disc(x + 3, 22, 2, '#e6d4a4'); B.r('#e6d4a4', x + 2, 14, 2, 1); } else { const y = Math.round(gy - 12 - d * 44); B.g.globalAlpha = .25; disc(x, y, 14, '#fff6c8'); B.g.globalAlpha = 1; disc(x, y, 9, d < .75 ? '#ffe08a' : '#fff6c8'); }
  return { c: B.c, S };
}
function cloud(n, S, d) { const B = board(58, 22), r = rngFrom(n * 77), top = mix('#ffffff', S[2], (1 - d) * .75), low = mix(S[3], S[1], .3), P0 = Array.from({ length: 6 }, (_, i) => [9 + i * 8 + r() * 4, 13 - Math.sin(i / 5 * Math.PI) * 4 + r() * 2, 4 + Math.sin(i / 5 * Math.PI) * 4 + r() * 2]); for (const [c, o] of [[low, 1], [top, -1]]) for (const [x, y, R] of P0) for (let j = -R; j <= R; j++) { const q = Math.sqrt(R * R - j * j) - (o < 0 ? 1 : 0), yy = y + j + o; if (yy < 17 && q > 0) B.r(c, x - q, yy, q * 2, 1); } return B.c; }
/** Krajina: kopce, stromy, domy a zem. Všechno se namaluje jednou a rovnou osvětlí. */
function land(w, h, gy, S, d, x) {
  const B = board(w, h), win = isWinter(), L = M.lookOf(-1, win), lit = d < .45, lamps = [], smoke = [], has = villageHas(St.S?.stats?.done ?? 999), r = rngFrom(11);
  const far = mix(win ? '#a9c6de' : '#6fae9a', S[3], .45), mid = win ? '#c6dbea' : '#68a85c'; const hill = (y0, amp, f, s, c) => { for (let i = 0; i < w; i++) { const y = Math.round(gy - y0 - Math.sin(i * f + s) * amp - Math.sin(i * f * 2.6 + s * 3) * amp * .35); B.r(c, i, y, 1, h - y); B.r(mix(c, '#ffffff', .2), i, y); if (noise(i, s) < .3) B.r(dark(c, .9), i, y + 2 + noise(s, i) * 8, 2, 1); if (i % 5 === 2 && noise(i * 3, s) < .62) for (let k = 0; k < 7; k++) B.r(dark(c, win ? .82 : .74), i - (k >> 1), y - 5 + k, 1 + (k >> 1) * 2, 1); } };
  hill(20, 7, .034, 1, far); hill(7, 4, .058, 4, mid);
  const put = (b, X, Y, o = {}) => { const c = b.c || b; if (win && o.snow !== 0) M.snowcap(c, 3); const l = Math.round(X), t = Math.round(Y - c.height); B.g.fillStyle = 'rgba(28,18,48,.2)'; if (o.sh !== 0) { B.g.beginPath(); B.g.ellipse(l + c.width / 2 + 3, Y - 1, c.width * .46, 3, 0, 0, 7); B.g.fill(); } B.g.drawImage(c, l, t); for (const q of b.lights || []) lamps.push([l + q.x, t + q.y, q.r, q.col, q.k]); if (b.smoke) smoke.push([l + b.smoke[0], t + b.smoke[1]]); };
  const T = M.pool(-1, win).trees, uniq = [...new Set(T.map(t => t.c))]; const tree = (i, X, Y) => { const c = uniq[i % uniq.length]; B.g.drawImage(c, Math.round(X - c.width / 2), Math.round(Y - c.height)); }; tree(1, 52, gy + 3); tree(0, w - 62, gy + 2); tree(win ? 2 : 4, 74, gy + 1);
  for (let y = gy; y < h; y++) for (let i = 0; i < w; i++) { const n = noise(i >> 2, y >> 1), q = noise(i, y * 3); B.r(y === gy ? L.g[3] : n < .28 ? L.g[1] : n > .82 ? L.g[2] : q < .05 ? L.g[2] : L.g[0], i, y); }
  for (let i = 0; i < w; i++) { const a = gy + 14 + Math.sin(i * .05) * 2 + noise(i >> 1, 3) * 1.6, b = 11 + noise(i >> 1, 8) * 2; B.r(L.p[1], i, a - 1, 1, b + 2); B.r(L.p[0], i, a, 1, b); if (noise(i, 5) < .4) B.r(noise(i, 6) < .5 ? L.p[2] : L.p[1], i, a + 1 + noise(i, 9) * (b - 3), 2, 1); }
  put(Ho.home(lit, { roof: '#3b7fd0' }), -17, gy + 9); put(Ho.home(lit, { roof: '#d8485a', wall: '#ffe6bc', side: 1 }), w - 54, gy + 9);
  for (let i = 0; i < 14; i++) { const X = 4 + r() * (w - 8), Y = gy + (r() < .4 ? 5 + r() * 5 : 29 + r() * 4); if (Y > h - 1) continue; B.r(L.tuft[0], X, Y - 3, 1, 3); B.r(L.tuft[1], X + 1, Y - 4, 1, 4); B.r(L.tuft[0], X + 2, Y - 2, 1, 2); if (!win && r() < .5) B.r(L.fl[i % L.fl.length], X + 4, Y - 2, 2, 2); }
  if (has.bench) put(Ho.bench(), 52, gy + 13); if (has.lamps) for (const X of [w / 2 - 30, w / 2 + 34]) { const c = P.lantern(lit), k = c.c || c; put(k, X - k.width / 2, gy + 11, { sh: 0 }); if (lit) lamps.push([X, gy + 13 - k.height, 30, [255, 214, 130], 1]); } if (has.flags) { const c = Ho.bunting(w - 96, 10); B.g.drawImage(c, 48, 12); }
  // osvětlení: barva podle denní doby, kolem oken a lamp teplé kruhy
  if (d < .98) { const m = board(w, h), a = ambient(d).map(Math.round); m.g.fillStyle = `rgb(${a})`; m.g.fillRect(0, 0, w, h); m.g.globalCompositeOperation = 'lighten'; for (const [X, Y, R, c, k] of lamps) { m.g.globalAlpha = Math.min(1, k * (1.3 - d)); m.g.drawImage(glow(c), X - R, Y - R, R * 2, R * 2); } const keep = cv(w, h); keep.getContext('2d').drawImage(B.c, 0, 0); B.g.globalCompositeOperation = 'multiply'; B.g.drawImage(m.c, 0, 0); B.g.globalCompositeOperation = 'destination-in'; B.g.drawImage(keep, 0, 0); B.g.globalCompositeOperation = 'source-over'; }
  return { c: B.c, smoke, win };
}
/** prog = { now: 0–1, from, party }; čte se průběžně, takže stačí měnit hodnoty. */
export function start(c, prog) {
  stop(); const D = Math.min(3, devicePixelRatio || 1), b = c.getBoundingClientRect(); if (!b.width) return; c.width = Math.round(b.width * D); c.height = Math.round(b.height * D); const g = c.getContext('2d'), k = Math.max(1, Math.min(Math.round(c.width / (b.width > 600 ? 330 : 195)), Math.floor(c.height / 64))), w = Math.ceil(c.width / k), h = Math.ceil(c.height / k), gy = h - 35; g.imageSmoothingEnabled = false;
  const d = daylight(), x = St.xmas(), A = heaven(w, h, gy, d), G = land(w, h, gy, A.S, d, x), S = St.S, night = d < .45, stage = petStage(St.goodDays()), pet = Sp.petSprite(S.pet, stage), awake = S.pet !== 'egg' || stage > 0, HS = Sp.heroSprite(S.look, S.gear), weapon = Sp.flip(Sp.heldWeapon(S.gear)), logs = P.campfire(), F = [[5, 7], [8, 12], [11, 17], [15, 22], [19, 28]].map(q => P.flames(...q)), sky = [0, 1, 2].map(i => ({ c: cloud(i + 1, A.S, d), x: i * w * .42 - 20, y: 4 + i * 11, v: 1.1 + i * .7 })), trees = x ? [0, 1, 2].map(P.xmasTree) : null, gifts = x ? P.gifts() : null;
  const fx = Math.round(w / 2) + 3, fy = gy + 23, hx = fx - 31, hy = fy + 1, flakes = Array.from({ length: G.win ? 46 : night ? 12 : 9 }, () => [Math.random(), Math.random(), Math.random()]); let cur = prog.from ?? prog.now, last = 0, parts = [], rockets = [];
  const loop = t => {
    raf = requestAnimationFrame(loop); if (t - last < 38) return; const dt = Math.min(.1, (t - last) / 1000); last = t; cur += (prog.now - cur) * .08; const T = t / 1000, img = (im, X, Y, s = 1) => g.drawImage(im, Math.round(X) * k, Math.round(Y) * k, im.width * s * k, im.height * s * k), R = (col, X, Y, a = 1, e = 1) => { g.fillStyle = col; g.fillRect(Math.round(X) * k, Math.round(Y) * k, a * k, e * k); }, halo = (X, Y, r, col, a) => { g.globalAlpha = Math.min(1, a); g.drawImage(glow(col), (X - r) * k, (Y - r) * k, r * 2 * k, r * 2 * k); g.globalAlpha = 1; };
    g.drawImage(A.c, 0, 0, w * k, h * k); if (night) for (let i = 0; i < 9; i++) if (Math.sin(T * 1.7 + i * 2.1) > .5) { const X = (i * 53 + 17) % w, Y = 4 + i * 23 % (gy * .55); R('#ffffff', X - 1, Y, 3, 1); R('#ffffff', X, Y - 1, 1, 3); } g.globalAlpha = night ? .55 : .95; for (const q of sky) img(q.c, (q.x + T * q.v) % (w + 70) - 60, q.y); g.globalAlpha = 1; if (prog.party) fireworks(R, w, gy);
    img(G.c, 0, 0); for (const [X, Y] of G.smoke) if (Math.random() < .07) parts.push({ x: X, y: Y, vx: 2.5, vy: -7, t: 2.4, m: 2.4, c: '#e4dcec', s: 2, k: 1 });
    if (x) { const c2 = trees[Math.floor(T * 1.6) % 3]; img(c2, fx + 28 - c2.width / 2, gy + 12 - c2.height); if (St.giftReady()) img(gifts, fx + 28 - gifts.width / 2, gy + 17 - gifts.height - Math.abs(Math.sin(T * 3)) * 3); }
    g.globalCompositeOperation = 'lighter'; const lv = 20 + cur * 62 + Math.sin(T * 9) * 2; halo(fx, fy - 6, lv, [255, 170, 80], (night ? .34 : .24) + cur * (G.win ? .08 : .16)); if (night) halo(fx, fy - 4, lv * 1.6, [255, 140, 60], .16 + cur * .08); g.globalCompositeOperation = 'source-over';
    const shade = (X, Y, a) => { g.fillStyle = 'rgba(28,18,48,.28)'; g.beginPath(); g.ellipse(X * k, Y * k, a * k, a * .3 * k, 0, 0, 7); g.fill(); }, hop = joy > t ? Math.abs(Math.sin((joy - t) / 120)) * 7 : 0;
    { const f = HS[Math.floor(T / .9) % 7 === 6 ? 'ri' : 'di'], X = hx - f.width / 2, Y = hy - f.height - hop, br = !hop && Math.sin(T * 2.4) > .2 ? 1 : 0; shade(hx, hy, 6); if (f === HS.di) img(weapon, hx - 5 - weapon.width + 2, hy - 5 - weapon.height - hop + br); g.drawImage(f, 0, 10, f.width, f.height - 10, Math.round(X) * k, Math.round(Y + 10) * k, f.width * k, (f.height - 10) * k); g.drawImage(f, 0, 0, f.width, 11, Math.round(X) * k, Math.round(Y + br) * k, f.width * k, 11 * k); }
    { const egg = !awake, bob = egg ? 0 : Math.abs(Math.sin(T * 3.4)) * 2, jig = egg && T % 4 < .4 ? Math.sin(T * 50) : 0, X = fx - 14 - (egg ? 2 : 4); shade(X, hy + 3, pet.c.width * .36); img(pet.l, X - pet.c.width / 2 + jig, hy + 4 - pet.c.height - bob - hop * .7); }
    const fl = F[Math.min(4, Math.round(cur * 4))][Math.floor(T * 10) % 6]; img(logs, fx - logs.width / 2, fy - logs.height + 4); img(fl, fx - fl.width / 2, fy - fl.height); if (Math.random() < .12 + cur * .35) parts.push({ x: fx + (Math.random() - .5) * 8, y: fy - fl.height * .6, vx: (Math.random() - .5) * 8, vy: -16 - Math.random() * 16, t: 1, m: 1, c: Math.random() < .5 ? '#ffd23e' : '#ff8a2d', s: 1 });
    for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; const a = Math.max(0, p.t / p.m), s = p.k ? 2 + Math.round((1 - a) * 3) : p.s; g.globalAlpha = p.k ? a * .5 : a; R(p.c, p.x - s / 2, p.y - s / 2, s, s); } g.globalAlpha = 1; parts = parts.filter(p => p.t > 0);
    for (const q of flakes) { if (G.win) { const X = ((q[0] + Math.sin(T * .7 + q[2] * 9) * .02 + T * .008) % 1) * w, Y = ((q[1] + T * (.05 + q[2] * .06)) % 1) * h; R('#ffffff', X, Y, q[2] > .7 ? 2 : 1, q[2] > .7 ? 2 : 1); } else if (night) { const a = Math.sin(T * 2 * (.6 + q[2]) + q[0] * 9); if (a > 0) { const X = (q[0] + Math.sin(T * .4 + q[1] * 9) * .04) * w, Y = gy - 18 + q[1] * 44 + Math.sin(T * .9 + q[2] * 7) * 4; g.globalCompositeOperation = 'lighter'; halo(X, Y, 5, [190, 230, 90], a * .6); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; R('#e8ff8a', X, Y); g.globalAlpha = 1; } } else { const X = ((q[0] + T * .02 * (.6 + q[2])) % 1) * w, Y = ((q[1] + T * .03 * (.6 + q[2])) % 1) * h; R('#ffe0f0', X, Y, Math.sin(T * 3 + q[0] * 9) > 0 ? 2 : 1, 1); } }
    if (joy > t && Math.random() < .5) parts.push({ x: hx + (Math.random() - .5) * 12, y: hy - 16, vx: (Math.random() - .5) * 50, vy: -30 - Math.random() * 20, g: 90, t: .8, m: .8, c: ['#ffd23e', '#a8f05a', '#7fe0ff', '#ff9ab8'][Math.random() * 4 | 0], s: Math.random() < .5 ? 2 : 1 });
  };
  function fireworks(R, w, gy) {
    if (Math.random() < .05 && rockets.length < 4) rockets.push({ x: 20 + Math.random() * (w - 40), y: gy, top: 12 + Math.random() * 22, c: ['#ffc83d', '#ff7ab8', '#7fe0ff', '#a8f05a', '#ff8a5a'][Math.random() * 5 | 0], n: 0 });
    for (const r of rockets) { if (r.y > r.top) { r.y -= 2.4; R('#fff6c0', r.x, r.y, 1, 2); continue; } r.n++; const q = 3 + r.n * 1.1; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; if (r.n < 15 || i % 2) { R(r.n < 5 ? '#ffffff' : r.c, r.x + Math.cos(a) * q, r.y + Math.sin(a) * q + r.n * r.n * .02, r.n < 12 ? 2 : 1, r.n < 12 ? 2 : 1); if (r.n < 14) R(r.c, r.x + Math.cos(a + .2) * q * .55, r.y + Math.sin(a + .2) * q * .55); } } } rockets = rockets.filter(r => r.n < 22);
  }
  raf = requestAnimationFrame(loop);
}
/** Hrdina radostně poskočí. */
export const cheer = () => { joy = performance.now() + 900; };
export const stop = () => cancelAnimationFrame(raf);
