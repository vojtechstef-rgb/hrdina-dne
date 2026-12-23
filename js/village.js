// Stavby ve vesnici: kresba. Pravidla a ceny jsou v rules.js.
import { draw, tint } from './sprites.js';
const O = '#2b1b2e', cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((col, x, y, W, H) => { g.fillStyle = col; g.fillRect(x, y, W, H); }, g); return c; };
const bench = () => draw(`
.tttttttttttt.
tlttlttltttltt
tttttttttttttt
.dd........dd.
.dd........dd.`, { t: '#b0703f', l: '#d09a5a', d: '#6a4030' });
const lamp = dark => draw(`
..k..
.kkk.
kyyyk
kywyk
kyyyk
.kkk.
..k..
..k..
..k..
..k..
..k..
..k..
.kkk.`, { k: '#4a4258', y: dark ? '#ffd860' : '#c8d8e0', w: dark ? '#fff6d0' : '#eef6fa' });
const well = () => draw(`
......rr
....rrrr
..rrrrdr
rrrrdrrr
rdrrrrrr
.b......
.b.....w
.b.....w
.b....cc
.b....cc
ssssssss
stssstss
sssstsss
tsssssst`, { r: '#d8455a', d: '#a83048', b: '#8a5238', c: '#b0703f', w: '#d8c8a8', s: '#a8a2b4', t: '#857e94' }, { m: 1 });
const garden = x => draw(x ? `
..g....g....g..
.ggg..ggg..ggg.
.grg..grg..grg.
ggggggggggggggg
.g..g..g..g..g.
bbbbbbbbbbbbbbb
bdbdbdbdbdbdbdb` : `
.r....y....p..r
ryr..ywy..pyp.r
.r.w..y.w..p.w.
.g.g..g.g..g.gg
ggggggggggggggg
bbbbbbbbbbbbbbb
bdbdbdbdbdbdbdb`, { r: '#f05444', y: '#ffc83d', p: '#c86ae0', w: '#ffffff', g: x ? '#4f9a7a' : '#5ab03c', b: '#a8693f', d: '#7a4528' });
const mill = x => cv(20, 28, (r, g) => { for (let y = 8; y < 28; y++) { const w = 4 + (y - 8) * .2 | 0; r(O, 9 - w, y, w * 2 + 2, 1); r('#f4e6c8', 10 - w, y, w * 2, 1); r('#d8c4a0', 10 + w - 2, y, 2, 1); } r(O, 4, 27, 12, 1); for (let y = 0; y < 8; y++) { const w = 1 + y * .7 | 0; r(O, 9 - w, y, w * 2 + 2, 1); if (y) r(x ? '#ffffff' : '#d8455a', 10 - w, y, w * 2, 1); } r(O, 7, 19, 6, 9); r('#8a5238', 8, 20, 4, 8); r(O, 8, 12, 4, 4); r('#a8d8f0', 9, 13, 2, 2); });
/** Vrtule mlýna, úhel v krocích, aby zůstala pixelová. */
const blades = Array.from({ length: 8 }, (_, n) => cv(29, 29, r => { for (let b = 0; b < 4; b++) { const a = (b + n / 8) * Math.PI / 2; for (let d = 1; d < 14; d++) { const x = 14 + Math.cos(a) * d, y = 14 + Math.sin(a) * d; if (d > 3) { const px = Math.cos(a + 1.57) * 2, py = Math.sin(a + 1.57) * 2; r(d % 3 ? '#fff6e0' : '#d8c4a0', Math.round(x + px), Math.round(y + py), 2, 2); } r('#6a4030', Math.round(x), Math.round(y), 1, 1); } } r(O, 13, 13, 3, 3); r('#ffc83d', 14, 14, 1, 1); }));
const tower = (dark, x) => cv(16, 38, r => { r(O, 2, 10, 12, 28); r('#b8b0c4', 3, 11, 10, 27); r('#968ea6', 11, 11, 2, 27); for (let y = 26; y < 37; y += 4) for (let a = 3 + (y / 4 % 2) * 3; a < 12; a += 6) r('#a49cb4', a, y, 3, 1); for (let y = 0; y < 10; y++) { const w = y * .8 | 0; r(O, 7 - w, y, w * 2 + 2, 1); if (y > 1) r(x && y < 6 ? '#fff' : '#3b6fc0', 8 - w, y, w * 2, 1); } r(O, 4, 13, 8, 9); r(dark ? '#ffe9a0' : '#fff6e0', 5, 14, 6, 7); r(O, 6, 31, 4, 7); r('#8a5238', 7, 32, 2, 6); });
const statue = hero => cv(hero.width + 4, hero.height + 8, (r, g) => { g.drawImage(tint(hero, '#ffb52a', .72), 2, 0); r(O, 0, hero.height, hero.width + 4, 8); r('#b8b0c4', 1, hero.height + 1, hero.width + 2, 6); r('#d8d2e0', 1, hero.height + 1, hero.width + 2, 1); r('#ffc83d', hero.width / 2, hero.height + 3, 4, 2); });
export const pic = (id, { dark = false, x = false, hero } = {}) => ({ bench: () => bench(), flags: () => cv(30, 12, r => flags(r, 0, 1, 30, 5)), lamps: () => lamp(true), well: () => well(), garden: () => garden(x), mill: () => { const c = cv(29, 38, () => { }); const g = c.getContext('2d'); g.drawImage(mill(x), 5, 10); g.drawImage(blades[1], 0, 0); return c; }, tower: () => { const c = tower(dark, x); hands((col, a, y, w, h) => { const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(a, y, w, h); }, 0, 0); return c; }, statue: () => statue(hero) })[id]();
function flags(r, x0, y0, w, sag) { const C = ['#f05444', '#ffc83d', '#4fa4f7', '#5fbf3a', '#f68fbe']; let k = 0; for (let a = 0; a < w; a++) { const t = a / (w - 1), y = Math.round(y0 + Math.sin(t * Math.PI) * sag); r(O, x0 + a, y, 1, 1); if (a % 7 === 2 && a < w - 5) { const c = C[k++ % 5]; r(c, x0 + a, y + 1, 5, 2); r(c, x0 + a + 1, y + 3, 3, 1); r(c, x0 + a + 2, y + 4, 1, 1); } } }
function hands(r, x, y) { const d = new Date(), cx = x + 8, cy = y + 17.5, m = d.getMinutes() / 60 * 6.283 - 1.571, h = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * 6.283 - 1.571; for (let i = 0; i < 4; i++) r('#5a4a62', Math.round(cx - .5 + Math.cos(m) * i), Math.round(cy - .5 + Math.sin(m) * i), 1, 1); for (let i = 0; i < 2.5; i++) r(O, Math.round(cx - .5 + Math.cos(h) * i), Math.round(cy - .5 + Math.sin(h) * i), 1, 1); }
/** Vrstvy do scény: back = za domy, mid = kolem ohně, live = pohyblivé části. w a gy jsou rozměry scény. */
export function plan(V, { w, h, gy, dark, x, hero }) {
  const fx = Math.round(w / 2 + 4), at = (c, a, y) => q => q.drawImage(c, Math.round(a), Math.round(y - c.height)), back = [], front = [], live = [], R = q => (col, a, y, W, H) => { q.fillStyle = col; q.fillRect(a, y, W, H); };
  if (V.mill) { const mx = Math.round(w * .37), c = mill(x); back.push(at(c, mx, gy + 1)); live.push((D, t) => D(blades[(t / 110 | 0) % 8], mx - 5, gy + 1 - 28 + 8 + 14)); }
  if (V.tower) { const tx = Math.round(w * .56), c = tower(dark, x); back.push(at(c, tx, gy + 2)); live.push((D, t, P) => hands((col, a, y, W, H) => P(col, a, y, W, H), tx, gy + 2 - 38)); }
  if (V.flags) back.push(q => flags(R(q), 38, gy - 27, w - 38 - 41, 7));
  if (V.lamps) { const c = lamp(dark), xs = [44, w - 53]; for (const a of xs) front.push(at(c, a, gy + 10)); if (dark) live.push((D, t, P, glow) => xs.forEach(a => glow(a + 3, gy, 17, .4))); }
  if (V.bench) front.push(at(bench(), fx + 10, gy + 24)); if (V.well) front.push(at(well(), 3, h - 1)); if (V.garden) front.push(at(garden(x), w - 42, h - 1)); if (V.statue) front.push(at(statue(hero), 25, h - 1));
  return { back, front, live };
}
