// Stromy, skály, tábory a domy. Kreslí se výpočtem: světlo jde zleva shora, tvary drží pohromadě tmavý obrys.
import { cv, draw, mix, dark, noise, outline, OUT } from './pixel.js';
import { rngFrom } from './rules.js';
const TAU = Math.PI * 2;
/** Plátno s malým štětcem: r(barva, x, y, šířka, výška). */
const board = (w, h) => { const c = cv(w, h), g = c.getContext('2d'); return { c, g, w, h, r: (col, x, y, a = 1, b = 1) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); } }; };

// ---------- Listí ----------
/** Koruna z kuliček: každá má vlastní světlo a stín, takže strom působí plasticky. pal = [tma, stín, listí, světlo, odlesk] */
function leaves(B, blobs, pal, seed = 1) {
  for (const [cx, cy, R, sy = 1] of blobs) for (let y = Math.floor(cy - R * sy); y <= cy + R * sy; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    const dx = (x - cx) / R, dy = (y - cy) / (R * sy), d = Math.hypot(dx, dy), n = noise(x + seed * 7, y * 3 + seed), e = noise((x >> 1) + seed, (y >> 1) - seed);
    if (d > 1 - (n < .35 ? .1 : 0)) continue; const l = -dx * .55 - dy * .85 + (n - .5) * .35 + (e - .5) * .5;
    B.r(d > .84 && l < .1 ? pal[0] : l > .62 ? pal[4] : l > .26 ? pal[3] : l > -.3 ? pal[2] : l > -.75 ? pal[1] : pal[0], x, y);
  }
}
const trunk = (B, x, y, w, h, [d, m, l]) => { for (let i = 0; i < h; i++) { const f = i > h - 3 ? 1 : 0; for (let k = -f; k < w + f; k++) B.r(k < w * .35 ? l : k < w * .7 ? m : d, x + k, y + i); if (noise(x, y + i) < .25) B.r(d, x + 1 + Math.floor(noise(y + i, x) * (w - 2)), y + i); } };
const BARK = ['#4e2f22', '#7a4b30', '#a26a42'];
export function oak(pal, seed, { fruit, size = 1, bark = BARK } = {}) {
  const r = rngFrom(seed), w = Math.round(38 * size), h = Math.round(44 * size), B = board(w, h), c = w / 2, R = 9.5 * size, j = () => (r() - .5) * 3 * size;
  trunk(B, c - 3 * size, h - 16 * size, Math.max(4, Math.round(6 * size)), 15 * size, bark);
  leaves(B, [[c + j(), 14 * size, R * 1.15], [c - 9 * size + j(), 20 * size + j(), R], [c + 9 * size + j(), 20 * size + j(), R], [c + j(), 25 * size, R * 1.1], [c - 5 * size + j(), 13 * size + j(), R * .8], [c + 6 * size + j(), 12 * size + j(), R * .75]], pal, seed);
  if (fruit) for (let i = 0; i < 7; i++) { const x = c + (r() - .5) * 24 * size, y = 12 * size + r() * 16 * size; B.r(dark(fruit, .7), x, y + 1, 2, 1); B.r(fruit, x, y, 2, 1); }
  return outline(B.c);
}
export function pine(pal, seed, { snow, size = 1 } = {}) {
  const w = Math.round(30 * size), h = Math.round(46 * size), B = board(w, h), c = w / 2; trunk(B, c - 2, h - 8, 4, 7, BARK);
  const L = 5; for (let k = 0; k < L; k++) { const y0 = 2 + k * (h - 14) / L, H = (h - 8) / L + 6 * size, W = (5 + (k + 1) * (w / 2 - 6) / L);
    for (let y = 0; y < H; y++) { const half = W * (y + 1) / H; for (let x = -Math.ceil(half); x <= half; x++) { const n = noise(x + 90 + seed, y + k * 31), e = Math.abs(x) / half; if (y > H - 3 && n < .45) continue; if (e > .92 && n < .4) continue; const l = -x / W * .7 - (y / H - .4) * 1.1 + (n - .5) * .5;
      B.r(snow && y < H * .5 + (n - .5) * 4 && l > -.15 ? (l > .3 ? '#ffffff' : '#dcecf8') : l > .55 ? pal[4] : l > .2 ? pal[3] : l > -.35 ? pal[2] : l > -.75 ? pal[1] : pal[0], c + x, y0 + y); } } }
  return outline(B.c);
}
export function willow(pal, seed) {
  const r = rngFrom(seed), B = board(44, 46), c = 22; trunk(B, c - 3, 18, 7, 27, ['#3a2a22', '#5a4632', '#7c6444']);
  leaves(B, [[c, 13, 12, .8], [c - 10, 17, 9, .8], [c + 10, 17, 9, .8]], pal, seed);
  for (let i = 0; i < 17; i++) { const x = 3 + i * 2.4 + r(), y0 = 14 + r() * 6, L = 9 + r() * 16; for (let y = 0; y < L; y++) { const q = Math.round(x + Math.sin(y * .3 + i) * .7); B.r(y > L - 3 ? pal[3] : i % 3 ? pal[2] : pal[1], q, y0 + y, 1, 1); if (y % 3 === i % 3) B.r(pal[i % 2 ? 1 : 3], q + 1, y0 + y); } }
  return outline(B.c);
}
export function deadTree([d, m, l], seed) {
  const r = rngFrom(seed), B = board(36, 42), limb = (x, y, a, len, w) => { for (let i = 0; i < len; i++) { x += Math.cos(a); y += Math.sin(a); a += (r() - .5) * .25; const q = Math.max(1, w * (1 - i / len * .5)); B.r(m, x - q / 2, y, q, 1); B.r(l, x - q / 2, y); if (q > 2) B.r(d, x + q / 2 - 1, y); } if (w > 1.6) { limb(x, y, a - .5 - r() * .4, len * .62, w * .6); limb(x, y, a + .5 + r() * .4, len * .62, w * .6); } };
  limb(18, 41, -Math.PI / 2, 15, 5); limb(17, 30, -2.5, 8, 2); limb(19, 28, -.7, 8, 2); B.r(m, 14, 40, 9, 2); return outline(B.c);
}
export function palm(pal, seed) {
  const r = rngFrom(seed), B = board(44, 48); let x = 20, y = 47; const lean = r() < .5 ? -1 : 1; for (let i = 0; i < 30; i++) { x += lean * i * .012; B.r(i % 4 === 0 ? '#7a5030' : '#a8764a', x - 2, y - i, 5, 1); B.r('#c89a64', x - 2, y - i); B.r('#6a4228', x + 2, y - i); }
  y -= 30; for (let k = 0; k < 8; k++) { const a = -Math.PI * (k + .5) / 8 + (r() - .5) * .2, L = 17; let px = x, py = y; for (let i = 0; i < L; i++) { px += Math.cos(a) * 1; py += Math.sin(a) * .8 + i * .075; const q = i < 3 ? 1 : 3 - Math.abs(i - 9) / 6; for (let j = -q; j <= q; j++) B.r(j < 0 ? pal[3] : j < 1 ? pal[2] : pal[1], px, py + j); } }
  B.r('#7a4a28', x - 2, y, 3, 3); B.r('#8a5a34', x + 1, y + 1, 3, 3); return outline(B.c);
}
export function cactus(pal, seed) {
  const r = rngFrom(seed), B = board(26, 34), col = (x, y, w, h) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { if ((i === 0 || i === w - 1) && (j === 0)) continue; B.r(i < 1 ? pal[3] : i % 3 === 1 ? pal[2] : i === w - 1 ? pal[0] : pal[1], x + i, y + j); } for (let j = 2; j < h; j += 4) B.r('#fff6e0', x + 2 + (j % 3), y + j); };
  col(9, 3, 8, 30); const a = 10 + r() * 6, b = 7 + r() * 6; col(2, a, 5, 9); col(3, a + 6, 8, 4); col(19, b, 5, 11); col(15, b + 8, 8, 4); if (r() < .6) { B.r('#f06a9a', 11, 1, 4, 2); B.r('#ffb0c8', 12, 1, 2, 1); } return outline(B.c);
}
export const bush = (pal, seed, berry) => { const B = board(24, 17), r = rngFrom(seed); leaves(B, [[7, 10, 6], [16, 10, 6.5], [12, 7, 6]], pal, seed); if (berry) for (let i = 0; i < 6; i++) B.r(berry, 4 + r() * 16, 4 + r() * 9, 2, 2); return outline(B.c); };
export function shroomTree(cap, spot, seed, k = 1) { const B = board(30, 32), c = 15; for (let y = 14; y < 31; y++) for (let x = -4; x <= 4; x++) B.r(x < -1 ? '#fff0dc' : x < 2 ? '#e4cdb4' : '#b89a86', c + x * (y > 27 ? 1.2 : 1), y); for (let y = 0; y < 15; y++) { const w = Math.sqrt(1 - ((14 - y) / 15) ** 2) * 14; for (let x = -w; x <= w; x++) { const l = -x / 14 * .6 + (10 - y) / 15; B.r(y > 12 ? dark(cap, .6) : l > .55 ? mix(cap, '#ffffff', .35) : l > .05 ? cap : dark(cap, .75), c + x, y + 1); } } for (const [x, y, s] of [[7, 7, 3], [15, 3, 4], [21, 8, 3], [12, 10, 2], [3 + k, 11, 2]]) B.r(spot, x, y, s, s - 1); return outline(B.c); }

// ---------- Kámen a krystaly ----------
/** Balvan z rovných plošek: každá má svůj odstín podle toho, kam se dívá. */
export function rock([d, m, l, h], seed, w = 22, H = 16, top) {
  const r = rngFrom(seed * 13 + 5), B = board(w + 2, H + 2), c = 1 + w / 2, n = 11, edge = Array.from({ length: n + 1 }, () => .8 + r() * .24), F = Array.from({ length: 4 + Math.round(w / 6) }, () => { const a = r() * Math.PI, q = Math.sqrt(r()) * .95; return [Math.cos(a) * q, -Math.sin(a) * q, (r() - .5) * .34]; });
  const at = (u, v) => { let b = null, bd = 9, sd = 9; for (const f of F) { const q = Math.hypot(u - f[0], (v - f[1]) * .85); if (q < bd) { sd = bd; bd = q; b = f; } else if (q < sd) sd = q; } return [b, sd - bd]; };
  for (let y = 1; y <= H; y++) for (let x = 1; x <= w; x++) { const u = (x - c) / (w / 2), v = (y - H - .5) / (H - 1), a = Math.atan2(-v, u) / Math.PI * n, i = Math.min(n - 1, Math.floor(a)), R = edge[i] + (edge[i + 1] - edge[i]) * (a - i), q = Math.hypot(u, v); if (q > R && !(y > H - 2 && Math.abs(u) < .95)) continue;
    const [f, gap] = at(u, v), t = -f[0] * .6 - f[1] * .75 + f[2] - .12 + (v > -.12 ? -.25 : 0); B.r(top && v < -R * .62 + noise(x, seed) * .22 ? (v < -R * .8 ? mix(top, '#ffffff', .28) : top) : gap < .07 && t < .62 ? (t > .1 ? m : d) : t > .5 ? h : t > .16 ? l : t > -.3 ? m : d, x, y); }
  return outline(B.c);
}
export function crystals([d, m, l, h], seed, big = 1) {
  const r = rngFrom(seed), w = 26 * big, H = 30 * big, B = board(w, H), n = 5, sp = (x, y, W, L, a) => { for (let i = 0; i < L; i++) { const q = i > L - W * 1.2 ? Math.max(1, (L - i) / 1.2) : W; for (let k = 0; k < q; k++) B.r(k < q * .3 ? h : k < q * .6 ? l : k < q * .85 ? m : d, x + Math.sin(a) * i + k - q / 2, y - Math.cos(a) * i); } B.r('#ffffff', x + Math.sin(a) * L * .7 - W * .25, y - Math.cos(a) * L * .7, 1, 2); };
  for (let i = 0; i < n; i++) { const u = (i - 2) / 2; sp(w / 2 + u * w * .28, H - 2, (4 + r() * 2) * big, (H * .4 + r() * H * .25) * (1 - Math.abs(u) * .25), u * .5 + (r() - .5) * .15); } sp(w / 2, H - 1, 6 * big, H * .82, (r() - .5) * .12); return outline(B.c);
}
export function pillar([d, m, l, h], broken, vine) {
  const B = board(18, 40), y0 = broken ? 16 : 5; for (let y = y0; y < 36; y++) for (let x = 0; x < 10; x++) { const k = broken && y < y0 + 3 && noise(x, 5) < .5; if (!k) B.r(x < 2 ? l : x === 3 || x === 6 ? m : x > 7 ? d : x % 2 ? m : l, 4 + x, y); }
  B.r(m, 2, 35, 14, 4); B.r(h, 2, 35, 14, 1); B.r(d, 2, 38, 14, 1); if (!broken) { B.r(l, 2, 1, 14, 4); B.r(h, 2, 1, 14, 1); B.r(d, 2, 4, 14, 1); } if (vine) for (let y = y0; y < 34; y++) { const x = 6 + Math.sin(y * .5) * 3; B.r(vine, x, y, 2, 1); if (y % 5 === 0) B.r(mix(vine, '#ffffff', .25), x + 2, y, 2, 2); }
  return outline(B.c);
}

/** Vztyčený kámen se svítící runou. */
export function monolith([d, m, l, h], rune) { const B = board(16, 36); for (let y = 0; y < 33; y++) { const w = y < 5 ? 3 + y * 1.1 : 8.5 + y * .06, o = y < 5 ? (5 - y) * .4 : 0; for (let x = 0; x < w; x++) { const n = noise(x >> 1, y >> 2), q = x / w; B.r(q < .2 ? h : q < .5 ? l : q < .8 ? (n < .25 ? d : m) : d, 8 - w / 2 + x + o, 2 + y); } } for (const [x, y, w, hh] of [[7, 10, 2, 9], [5, 12, 2, 2], [9, 12, 2, 2], [5, 16, 2, 2], [9, 16, 2, 2]]) { B.r(rune, x, y, w, hh); } B.r('#ffffff', 7, 11, 1, 6); return outline(B.c); }

// ---------- Oheň, světla, tábor ----------
const FIRE = ['#e8452e', '#ff8a2d', '#ffc83d', '#fff6c8'];
/** Šest snímků plamene. */
export const flames = (w = 13, h = 17, col = FIRE) => Array.from({ length: 6 }, (_, f) => { const B = board(w + 2, h + 2), c = (w + 1) / 2; for (let y = 0; y < h; y++) { const v = y / h, half = Math.sin(Math.min(1, v * 1.35) * Math.PI * .62) * w / 2 * (.7 + .3 * v), off = Math.sin(f / 6 * TAU + (1 - v) * 4.2) * (1 - v) * 2.4; for (let x = -Math.ceil(half); x <= half; x++) { const d = Math.abs(x) / Math.max(.5, half); if (v < .35 && noise(x + f * 9, y) < .3) continue; const k = d + (1 - v) * .75; B.r(k > 1.15 ? col[0] : k > .85 ? col[1] : k > .5 ? col[2] : col[3], c + x + off, 1 + y); } } return B.c; });
export const campfire = () => draw(`
..............
.bb........bb.
bhbbb....bbhbb
.dbhbbbbbbhbd.
s.ddbhhhhbdd.s
ssS.ddddddS.ss
.sSSs.ss.sSSs.
...sSs..sSs...`, { b: '#7a4b30', h: '#a86a42', d: '#4a2c20', s: '#8a8498', S: '#b8b2c6' });
export function tent(col, col2 = '#fff0cc') {
  const B = board(40, 32), c = 20; for (let y = 0; y < 27; y++) { const w = 2 + y * .66; for (let x = -w; x <= w; x++) { const s = Math.floor((x / Math.max(w, 1) + 1) * 3.5); B.r(x > w * .55 ? dark(s % 2 ? col2 : col, .68) : x < -w * .7 ? mix(s % 2 ? col2 : col, '#ffffff', .2) : s % 2 ? col2 : col, c + x, 3 + y); } }
  for (let y = 0; y < 18; y++) { const w = y * .4; B.r('#3a2436', c - w, 12 + y, w * 2 + 1, 1); if (y > 4) B.r('#5a3a44', c - w, 12 + y, 2, 1); } B.r('#8a5a34', c - .5, 0, 1, 5); B.r(dark(col, .6), 1, 29, 38, 1); return outline(B.c);
}
const DIGIT = { 1: ['.w.', 'ww.', '.w.', '.w.', 'www'], 2: ['ww.', '..w', '.w.', 'w..', 'www'], 3: ['ww.', '..w', '.w.', '..w', 'ww.'], 4: ['w.w', 'w.w', 'www', '..w', '..w'], 5: ['www', 'w..', 'ww.', '..w', 'ww.'], 6: ['.ww', 'w..', 'ww.', 'w.w', '.w.'] };
/** Praporec tábora s číslem. col = barva nepřítele, nebo tvoje po dobytí. */
export function banner(n, col) {
  const B = board(18, 36); B.r('#6a4030', 2, 2, 2, 33); B.r('#a86a42', 2, 2, 1, 33); B.r('#ffc83d', 1, 0, 4, 3); B.r('#6a4030', 2, 4, 14, 1);
  for (let y = 0; y < 15; y++) for (let x = 0; x < 12; x++) if (!(y > 11 && Math.abs(x - 5.5) < (y - 11) * 1.6)) B.r(x < 1 ? mix(col, '#ffffff', .25) : x > 9 || y < 1 ? dark(col, .72) : col, 4 + x, 5 + y);
  if (DIGIT[n]) DIGIT[n].forEach((row, y) => [...row].forEach((q, x) => q === 'w' && B.r('#fff6e0', 8 + x, 7 + y))); else { B.r('#fff6e0', 7, 7, 5, 4); B.r(OUT, 8, 8); B.r(OUT, 10, 8); B.r('#fff6e0', 8, 11, 1, 1); B.r('#fff6e0', 10, 11, 1, 1); } return outline(B.c);
}
/** Kůl palisády, 8 px široký. */
export const stake = (seed = 0) => { const B = board(10, 30), h = Math.floor(noise(seed, 3) * 4); for (let y = 0; y < 28 - h; y++) { const w = y < 4 ? 1 + y : 7; for (let x = 0; x < w; x++) B.r(x < w * .3 ? '#b07c4c' : x < w * .7 ? '#8a5a34' : '#5a3826', 1 + (8 - w) / 2 + x, h + 1 + y); } B.r('#d8b888', 1, 12, 8, 2); B.r('#a88a5c', 1, 13, 8, 1); return outline(B.c); };
export const crate = () => draw(`
hhhhhhhhhhhh
bddddddddddb
bdbbbbbbbbdb
bdbdbbbbdbdb
bdbbdbbdbbdb
bdbbbddbbbdb
bdbbdbbdbbdb
bdbdbbbbdbdb
bdbbbbbbbbdb
bddddddddddb
dddddddddddd`, { h: '#d8a468', b: '#b07840', d: '#7a4e2a' });
export const barrel = () => draw(`
..hhhhhh..
.hbbbbbbd.
gggggggggg
hbbhbbbdbd
hbbhbbbdbd
hbbhbbbdbd
gggggggggg
hbbhbbbdbd
hbbhbbbdbd
gggggggggg
.hbbbbbbd.
..dddddd..`, { h: '#c88a50', b: '#9a6236', d: '#6a3f24', g: '#8a8498' });
export const signpost = () => draw(`
....bb......
bbbbbbbbbbb.
bhhhhhhhhhhb
bbbbbbbbbbb.
....bb......
.bbbbbbbbbbb
bhhhhhhhhhhb
.bbbbbbbbbbb
....bd......
....bd......
....bd......
...ggdgg....
..gGggGggg..`, { b: '#8a5a34', h: '#d8a86a', d: '#5a3826', g: '#4f9a3c', G: '#8fd060' });
export const stump = () => draw(`
..hhhhhhhh..
.hhmmmmmmhh.
hhmmhhhhmmhh
hhmmhmmhmmhh
.hhmmmmmmhh.
bbhhhhhhhhbd
bbdbbbdbbbdd
bbdbbbdbbbdd
bbbbdbbbbddd
bd.bb..bd.dd`, { h: '#e0b880', m: '#c09258', b: '#8a5a34', d: '#5a3826' });
export const bones = () => draw(`
.www.......w
wwwww..w..ww
wkwkw.www.w.
wwwww..ww.w.
.wkw....www.
.........w..`, { w: '#efe4cc', k: '#2b1b2e' });
export const lantern = lit => draw(`
...kk...
..kkkk..
.kyyyyk.
.kywwyk.
.kywwyk.
.kyyyyk.
..kkkk..
...kk...
...kh...
...kh...
...kh...
...kh...
...kh...
...kh...
...kh...
..kkkh..`, lit ? { k: '#4a4058', h: '#7a708c', y: '#ffc83d', w: '#fffbe0' } : { k: '#4a4058', h: '#7a708c', y: '#8fa8b8', w: '#c8dce4' });
export const torch = () => draw(`
.ss.
bssb
.bb.
.bb.
.bb.
.bb.
.bb.
.bb.
.bb.
.bb.`, { s: '#8a8498', b: '#6a4030' });
/** Plot, 16 px dlouhý díl. post = sloupek na konci. */
export function fence(post = 1) { const B = board(18, 13), W = ['#e0ba84', '#b98850', '#8a5f36']; for (const y of [4, 8]) { B.r(W[0], 1, y, 16, 1); B.r(W[1], 1, y + 1, 16, 1); } for (const x of post ? [2, 10] : [2]) { B.r(W[0], x, 1, 1, 11); B.r(W[1], x + 1, 1, 2, 11); B.r(W[2], x + 3, 1, 1, 11); } return outline(B.c, '#4a2c20'); }
/** Svislý díl plotu do boku ohrady. */
export function fenceSide() { const B = board(6, 20), W = ['#e0ba84', '#b98850', '#8a5f36']; B.r(W[1], 2, 1, 2, 18); B.r(W[0], 2, 1, 1, 18); for (const y of [1, 11]) { B.r(W[0], 1, y, 1, 7); B.r(W[1], 2, y, 2, 7); B.r(W[2], 4, y, 1, 7); } return outline(B.c, '#4a2c20'); }
export const hay = () => { const B = board(24, 17); for (let y = 0; y < 15; y++) for (let x = 0; x < 22; x++) { if ((y === 0 || y === 14) && (x < 1 || x > 20)) continue; const n = noise(x, y * 3); B.r(n < .3 ? '#c99a3c' : n > .75 ? '#ffe08a' : y < 4 ? '#f4cc68' : '#e4b450', 1 + x, 1 + y); } B.r('#a8643a', 6, 1, 2, 15); B.r('#a8643a', 16, 1, 2, 15); return outline(B.c); };
export const flowerbed = (seed = 1, winter) => { const B = board(26, 12); B.r('#7a4e34', 1, 5, 24, 6); B.r('#b8b0b8', 0, 9, 26, 2); B.r('#d8d2dc', 0, 9, 26, 1); for (let i = 0; i < 12; i++) { const x = 1 + i * 2, y = 3 + noise(i, seed) * 3, c = winter ? '#ffffff' : ['#f05444', '#ffd23e', '#f68fbe', '#ffffff', '#a88af4'][(i + seed) % 5]; B.r('#4f9a3c', x, y + 1, 2, 4); B.r(c, x, y, 2, 2); } return outline(B.c); };
/** Vánoční stromek na náměstí: tři snímky blikajících světýlek. */
export function xmasTree(f) {
  const t = pine(['#174a34', '#22603c', '#2f7a46', '#46964e', '#7cc05c'], 4, { size: 1.42, snow: 1 }), c = cv(t.width, t.height + 8), g = c.getContext('2d'), r = (col, x, y, a = 1, b = 1) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), a, b); }, X = t.width / 2; g.drawImage(t, 0, 8); const D = t.getContext('2d').getImageData(0, 0, t.width, t.height).data;
  for (let y = 9, k = 0; y < t.height - 12; y += 6, k++) { let a = 0, b = t.width - 1; while (a < b && D[(y * t.width + a) * 4 + 3] < 200) a++; while (b > a && D[(y * t.width + b) * 4 + 3] < 200) b--; for (let x = a + 3 + (k % 2) * 3, i = 0; x < b - 2; x += 7, i++) { const on = (i + k + f) % 3 !== 0, col = ['#ff5a5a', '#ffd23e', '#5ac8ff', '#f68fbe'][(i + k * 2) % 4]; r(on ? col : dark(col, .62), x, y + 8 + Math.sin(x * .4) * 1.4, 2, 2); if (on) r('#ffffff', x, y + 8 + Math.sin(x * .4) * 1.4); } }
  for (const [x, y, w, h] of [[-1, 0, 3, 11], [-5, 3, 11, 3], [-3, 5, 7, 3], [-4, 8, 3, 2], [2, 8, 3, 2]]) r('#ffc83d', X + x, y, w, h); r('#fff6c0', X, 3, 1, 4); r('#fff6c0', X - 2, 4, 5, 1); return c;
}
export function gifts() { const B = board(40, 14), box = (x, y, w, h, c, s) => { B.r(c, x, y, w, h); B.r(mix(c, '#ffffff', .3), x, y, w, 1); B.r(dark(c, .75), x + w - 2, y + 1, 2, h - 1); B.r(s, x + (w >> 1) - 1, y, 2, h); B.r(s, x, y + (h >> 1) - 1, w, 2); B.r(s, x + (w >> 1) - 3, y - 2, 2, 2); B.r(s, x + (w >> 1) + 1, y - 2, 2, 2); }; box(2, 4, 11, 9, '#e8455a', '#ffd23e'); box(15, 6, 9, 7, '#3b8fe8', '#ffffff'); box(27, 3, 10, 10, '#8a4fc0', '#ffd23e'); return outline(B.c); }
