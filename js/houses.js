// Budovy městečka. Každá vrací { c: obrázek, lights: světla, smoke: komín, fires: plameny }, souřadnice jsou uvnitř obrázku.
import { cv, draw, mix, dark, noise, outline, OUT, tint } from './pixel.js';
import { iconCanvas } from './sprites.js';
import { rock } from './props.js';
const board = (w, h) => { const c = cv(w, h), g = c.getContext('2d'); return { c, g, r: (col, x, y, a = 1, b = 1) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); } }; };
const WOOD = ['#5a3826', '#8a5a34', '#b07c4c'];
// ---------- Stavební materiály ----------
function stone(B, x, y, w, h, c, s = 1) { B.r(dark(c, .72), x, y, w, h); for (let j = 0, k = 0; j < h; j += 5, k++) for (let i = -((k % 2) * 4); i < w; i += 8) { const a = Math.max(0, i), b = Math.min(w, i + 7), n = noise(i + s * 9, j + s), q = n < .25 ? dark(c, .9) : n > .8 ? mix(c, '#ffffff', .14) : c; if (b > a) { B.r(q, x + a, y + j, b - a, Math.min(4, h - j)); B.r(mix(q, '#ffffff', .2), x + a, y + j, b - a, 1); } } }
function planks(B, x, y, w, h, c) { for (let i = 0; i < w; i++) { const n = noise(i / 5 | 0, 7); B.r(i % 5 === 4 ? dark(c, .65) : i % 5 === 0 ? mix(c, '#ffffff', .16) : n < .4 ? dark(c, .92) : c, x + i, y, 1, h); } for (let i = 0; i < w * h / 34; i++) B.r(dark(c, .8), x + noise(i, 3) * w, y + noise(5, i) * h, 1, 2); }
function plaster(B, x, y, w, h, c) { B.r(c, x, y, w, h); for (let i = 0; i < w * h / 16; i++) B.r(noise(i, 9) < .5 ? dark(c, .94) : mix(c, '#ffffff', .4), x + noise(i, 1) * (w - 2), y + noise(2, i) * (h - 1), 2, 1); B.r(dark(c, .82), x, y, w, 3); B.r(dark(c, .88), x + w - 2, y, 2, h); }
const beam = (B, x, y, w, h) => { B.r(WOOD[1], x, y, w, h); if (w > h) { B.r(WOOD[2], x, y, w, 1); B.r(WOOD[0], x, y + h - 1, w, 1); } else { B.r(WOOD[2], x, y, 1, h); B.r(WOOD[0], x + w - 1, y, 1, h); } };
/** Tašková střecha: nahoře užší, dole s přesahem. */
function roof(B, x, y, w, h, c, inset = 10) { for (let j = 0; j < h; j++) { const q = Math.round(inset * (1 - j / h)), a = x + q, b = x + w - q, k = j / 5 | 0; for (let i = a; i < b; i++) { const s = (i + (k % 2) * 3) % 6, n = noise((i + (k % 2) * 3) / 6 | 0, k + 40); B.r(j % 5 === 4 || s === 5 && j % 5 > 1 ? dark(c, .68) : j % 5 === 0 ? mix(c, '#ffffff', .22) : n < .22 ? dark(c, .87) : n > .82 ? mix(c, '#ffffff', .12) : c, i, y + j); } B.r(mix(c, '#ffffff', .3), a, y + j); B.r(dark(c, .6), b - 1, y + j); } B.r(mix(c, '#ffffff', .35), x + inset, y, w - inset * 2, 1); B.r(dark(c, .5), x, y + h, w, 1); }
function cone(B, cx, y, w, h, c) { for (let j = 0; j < h; j++) { const q = (j + 1) / h, half = w / 2 * (q * .82 + q * q * .18), k = j / 5 | 0; for (let i = Math.floor(cx - half); i < cx + half; i++) { const u = (i - cx) / half, s = (i + (k % 2) * 3 + 60) % 6; B.r(j % 5 === 4 || s === 5 ? dark(c, .66) : u < -.45 ? mix(c, '#ffffff', .24) : u > .5 ? dark(c, .74) : c, i, y + j); } } B.r(dark(c, .5), cx - w / 2, y + h, w, 1); }
function win(B, x, y, lit, { w = 9, h = 10, col = '#ffcf5a', box, shut } = {}) { B.r(OUT, x - 1, y - 1, w + 2, h + 2); const a = lit ? col : '#7fb4d8', b = lit ? mix(col, '#ffffff', .55) : '#c4e4f4'; B.r(a, x, y, w, h); B.r(b, x, y, w, 3); B.r(b, x + 1, y + 3, 2, h - 4); B.r(WOOD[0], x + (w >> 1), y, 1, h); B.r(WOOD[0], x, y + (h >> 1), w, 1); beam(B, x - 2, y + h, w + 4, 2); if (shut) for (const q of [x - 5, x + w + 1]) { B.r(OUT, q - 1, y - 1, 5, h + 2); B.r(shut, q, y, 3, h); B.r(dark(shut, .75), q, y + 2, 3, 1); B.r(dark(shut, .75), q, y + 6, 3, 1); } if (box) { B.r('#4f9a3c', x - 2, y + h - 1, w + 4, 2); for (let i = 0; i < w + 3; i += 2) B.r(['#f05444', '#ffd23e', '#f68fbe'][i / 2 % 3], x - 2 + i, y + h - 2, 1, 1); } }
function door(B, x, y, c = '#8a5238', w = 11, h = 17) { B.r(OUT, x - 1, y + 1, w + 2, h); B.r(OUT, x, y, w, 1); B.r(OUT, x + 1, y - 1, w - 2, 1); planks(B, x, y + 1, w, h - 1, c); B.r(c, x + 1, y, w - 2, 1); B.r(dark(c, .55), x, y + 5, w, 1); B.r(dark(c, .55), x, y + h - 4, w, 1); B.r('#ffc83d', x + w - 3, y + (h >> 1) + 1, 1, 2); B.r('#a8a2b4', x - 2, y + h, w + 4, 2); B.r('#d0cadc', x - 2, y + h, w + 4, 1); }
function sign(B, x, y, icon, tier) { const im = iconCanvas(icon, tier), w = im.width + 4, h = im.height + 3; beam(B, x - 2, y - 3, w + 4, 2); B.r(WOOD[0], x + 1, y - 1, 1, 2); B.r(WOOD[0], x + w - 2, y - 1, 1, 2); B.r(OUT, x - 1, y, w + 2, h + 1); B.r('#f0d8a4', x, y + 1, w, h - 1); B.r('#d8b87c', x, y + h - 1, w, 1); B.g.drawImage(im, x + 2, y + 2); }
function chimney(B, x, y, h, c = '#8a8498', w = 9) { stone(B, x, y, w, h, c, 4); B.r(mix(c, '#ffffff', .25), x - 1, y, w + 2, 2); B.r(OUT, x + 2, y - 1, w - 4, 1); }
const grass = (B, x, y, w) => { for (let i = 0; i < w; i += 3) { const n = noise(i, x); B.r(n < .5 ? '#4f9a3c' : '#6cb84a', x + i, y - 1 - (n * 3 | 0), 1, 3); } };

// ---------- Domy ----------
export function smithy(lit) {
  const B = board(92, 82); stone(B, 10, 40, 72, 38, '#8f8a9c', 2); chimney(B, 14, 2, 30, '#7c7690', 13); roof(B, 4, 16, 84, 26, '#55607c', 14); beam(B, 8, 42, 76, 3);
  for (let y = 0; y < 26; y++) { const q = y < 6 ? 6 - y : 0; B.r(OUT, 15 + q - 1, 51 + y, 28 - q * 2 + 2, 1); B.r(y > 16 ? '#5a2a24' : '#34202c', 15 + q, 52 + y, 28 - q * 2, 1); } B.r('#ff8a2d', 19, 70, 20, 5); B.r('#ffd23e', 22, 70, 14, 3); B.r('#fff0b0', 26, 70, 6, 2); B.r('#7a3426', 17, 75, 24, 3); for (let i = 0; i < 6; i++) B.r('#2b1b2e', 19 + i * 4, 74, 2, 2);
  door(B, 55, 60, '#6a4632'); win(B, 71, 56, lit, { w: 7, h: 9 }); sign(B, 46, 46, 'hammer', 3);
  const a = iconCanvas('anvil'); outline(B.c); grass(B, 44, 78, 8); grass(B, 72, 78, 12); B.g.drawImage(a, 44 - a.width / 2 | 0, 82 - a.height); return { c: B.c, lights: [{ x: 29, y: 70, r: 46, col: [255, 150, 60], k: 1, f: 1 }, ...(lit ? [{ x: 74, y: 60, r: 26, col: [255, 205, 110], k: .8 }] : [])], smoke: [20, 1], sparks: [29, 68], door: [44, 84] };
}
export function magic(lit) {
  const B = board(76, 104); stone(B, 14, 48, 34, 52, '#8a7ab0', 5); cone(B, 31, 4, 46, 46, '#5a3fb0'); B.r('#ffc83d', 30, 0, 2, 6); B.r('#ffc83d', 28, 2, 6, 2); for (const [x, y] of [[26, 26], [36, 34], [22, 40], [32, 18]]) { B.r('#ffe27a', x, y - 1, 1, 3); B.r('#ffe27a', x - 1, y, 3, 1); }
  stone(B, 46, 70, 24, 30, '#7a6aa0', 8); roof(B, 43, 58, 30, 14, '#7a4fc8', 6); B.g.fillStyle = OUT; B.g.beginPath(); B.g.arc(31, 60, 7, 0, 7); B.g.fill(); B.g.fillStyle = lit ? '#f08af4' : '#9ac4e8'; B.g.beginPath(); B.g.arc(31, 60, 5.4, 0, 7); B.g.fill(); B.r(OUT, 31, 54, 1, 12); B.r(OUT, 25, 60, 12, 1);
  door(B, 25, 81, '#4a5ab0', 12, 18); win(B, 54, 78, lit, { w: 8, h: 9, col: '#b98af8' }); sign(B, 1, 70, 'potion'); for (let y = 0; y < 30; y++) if (noise(y, 4) < .8) B.r(y % 4 ? '#3f8a4a' : '#7cc452', 46 + Math.sin(y * .7) * 2, 98 - y, 2, 1);
  outline(B.c); grass(B, 14, 100, 10); grass(B, 38, 100, 34); const k = iconCanvas('cauldron'); B.g.drawImage(k, 62, 104 - k.height); return { c: B.c, lights: [{ x: 67, y: 94, r: 30, col: [130, 240, 90], k: .8, f: 1 }, ...(lit ? [{ x: 31, y: 60, r: 34, col: [240, 140, 255], k: .9 }, { x: 58, y: 82, r: 24, col: [190, 140, 255], k: .8 }] : [])], bubbles: [67, 92], door: [31, 106] };
}
export function market(lit) {
  const B = board(96, 80); plaster(B, 12, 40, 72, 37, '#fff0cc'); for (const x of [12, 46, 81]) beam(B, x, 40, 3, 37); beam(B, 12, 40, 72, 3); beam(B, 12, 74, 72, 3); chimney(B, 68, 4, 20, '#a87a68'); roof(B, 5, 14, 86, 27, '#d8485a', 14);
  door(B, 66, 59, '#8a5238'); win(B, 52, 50, lit, { shut: 0, w: 8, h: 9, box: 1 }); B.r('#4a2c30', 17, 52, 27, 16); for (let i = 0; i < 27; i += 9) B.r('#7a4e34', 17 + i, 60, 8, 1); for (let i = 0; i < 6; i++) B.r(['#e8455a', '#ffc83d', '#5ac54f', '#4fa4f7', '#c86ae0', '#f7922d'][i], 18 + i * 4, 56 + i % 2, 3, 4);
  for (let i = 0; i < 36; i++) { const s = i / 6 | 0, h = 9 + (i % 6 < 1 || i % 6 > 4 ? 0 : 1); B.r(s % 2 ? '#fff6e0' : '#e8455a', 13 + i, 46, 1, h); B.r(s % 2 ? '#d8c8b8' : '#b02c48', 13 + i, 46 + h - 2, 1, 2); } beam(B, 13, 45, 36, 2); beam(B, 14, 67, 34, 4); planks(B, 14, 70, 34, 7, '#a06a3c'); for (let i = 0; i < 9; i++) { B.r('#e0364a', 16 + i * 3, 65, 2, 2); B.r('#ff8a9a', 16 + i * 3, 65); }
  sign(B, 81, 50, 'coin'); outline(B.c); return { c: B.c, lights: lit ? [{ x: 56, y: 54, r: 28, col: [255, 205, 110], k: .85 }, { x: 30, y: 60, r: 34, col: [255, 190, 100], k: .7 }] : [], smoke: [72, 3], door: [71, 82] };
}
export function petshop(lit) {
  const B = board(92, 78); planks(B, 12, 36, 62, 39, '#c2504a'); for (const x of [12, 71]) B.r('#fff0dc', x, 36, 3, 39); B.r('#fff0dc', 12, 72, 62, 2); for (let y = 0; y < 12; y++) { B.r('#7a4a3a', 43 - 10 - y * 2.2, 5 + y, 20 + y * 4.4, 1); } roof(B, 6, 16, 74, 21, '#8a5a48', 8); B.r('#fff0dc', 6, 36, 74, 2);
  for (let y = 0; y < 23; y++) { const q = y < 3 ? 3 - y : 0; B.r(OUT, 31 + q, 50 + y, 24 - 2 * q, 1); } planks(B, 32, 52, 11, 21, '#a03c3a'); planks(B, 44, 52, 10, 21, '#a03c3a'); for (const x of [32, 44]) { for (let i = 0; i < 10; i++) { B.r('#fff0dc', x + i, 53 + i * 1.9, 1, 2); B.r('#fff0dc', x + 9 - i, 53 + i * 1.9, 1, 2); } B.r('#fff0dc', x, 52, 10, 1); B.r('#fff0dc', x, 72, 10, 1); }
  B.r(OUT, 37, 23, 12, 10); B.r(lit ? '#ffcf5a' : '#4a2c34', 38, 24, 10, 8); B.r('#e8c05a', 38, 29, 10, 3); B.r('#ffe08a', 39, 28, 2, 2); B.r('#ffe08a', 44, 28, 3, 1); win(B, 18, 50, lit, { w: 8, h: 8, box: 1 }); win(B, 59, 50, lit, { w: 8, h: 8, box: 1 }); sign(B, 74, 46, 'paw');
  outline(B.c); grass(B, 12, 76, 16); grass(B, 58, 76, 14); return { c: B.c, lights: lit ? [{ x: 22, y: 54, r: 26, col: [255, 205, 110], k: .8 }, { x: 63, y: 54, r: 26, col: [255, 205, 110], k: .8 }] : [], door: [43, 80] };
}
export function dungeon() {
  const B = board(88, 72), S = ['#4a4658', '#67627a', '#8a859c', '#b2adc2']; for (const [x, y, w, h, s] of [[2, 34, 34, 34, 3], [50, 32, 36, 36, 5], [14, 12, 60, 54, 9]]) B.g.drawImage(rock(S, s, w, h, '#5f9a48'), x, y);
  for (let y = 0; y < 40; y++) { const q = y < 9 ? Math.round(9 - Math.sqrt(81 - (9 - y) * (9 - y))) : 0; B.r(OUT, 28 + q, 30 + y, 32 - 2 * q, 1); } stone(B, 24, 40, 6, 30, '#9a94ae', 3); stone(B, 58, 40, 6, 30, '#9a94ae', 6); for (let a = 0; a <= 12; a++) { const t = Math.PI + a / 12 * Math.PI, x = 44 + Math.cos(t) * 17, y = 42 + Math.sin(t) * 15; B.r(a % 2 ? '#a8a2bc' : '#8a849e', x - 3, y - 3, 6, 6); } B.r('#d0cadf', 40, 23, 8, 8); B.r('#8a849e', 40, 30, 8, 1);
  for (let i = 0; i < 6; i++) { const w = 26 - i * 2.4; B.r(mix('#1a1020', '#8a859c', .16 + (5 - i) * .14), 44 - w / 2, 68 - i * 4, w, 3); B.r(mix('#1a1020', '#c8c2d8', .16 + (5 - i) * .14), 44 - w / 2, 67 - i * 4, w, 1); } const s = iconCanvas('skull'); B.g.drawImage(s, 44 - s.width / 2 | 0, 13); outline(B.c); for (const x of [19, 65]) { B.r('#6a4030', x, 50, 3, 8); B.r(OUT, x - 1, 48, 5, 3); }
  return { c: B.c, lights: [{ x: 20, y: 46, r: 34, col: [255, 170, 80], k: 1, f: 1 }, { x: 67, y: 46, r: 34, col: [255, 170, 80], k: 1, f: 1 }], fires: [[20, 49, .6], [67, 49, .6]], door: [44, 74] };
}
export function arena() {
  const B = board(108, 72); stone(B, 6, 26, 96, 42, '#c8a878', 7); B.r('#e8cfa0', 4, 22, 100, 5); B.r('#a08458', 4, 27, 100, 1); for (let x = 6; x < 102; x += 12) { B.r('#c8a878', x, 14, 7, 9); B.r('#e8cfa0', x, 14, 7, 1); }
  for (const x of [12, 70]) { for (let y = 0; y < 30; y++) { const q = y < 7 ? 7 - Math.sqrt(49 - (7 - y) ** 2) | 0 : 0; B.r(OUT, x + q, 38 + y, 26 - 2 * q, 1); } B.r('#5a3a34', x + 2, 47, 22, 20); for (let i = 0; i < 5; i++) B.r('#8a8498', x + 3 + i * 5, 42, 1, 26); }
  for (let y = 0; y < 34; y++) { const q = y < 9 ? 9 - Math.sqrt(81 - (9 - y) ** 2) | 0 : 0; B.r(OUT, 42 + q, 34 + y, 24 - 2 * q, 1); } B.r('#6a4a3a', 45, 60, 18, 8); B.r('#8a6248', 45, 60, 18, 1); for (const [x, c] of [[8, '#e8455a'], [92, '#3b8fe8'], [39, '#e8455a'], [63, '#3b8fe8']]) { B.r('#6a4030', x + 2, 2, 1, 26); for (let y = 0; y < 14; y++) B.r(y % 5 ? c : dark(c, .8), x - 1, 28 + y - 24, 7 - (y > 10 ? y - 10 : 0), 1); }
  outline(B.c); const d = iconCanvas('duel'); B.r(OUT, 46, 14, 17, 17); B.r('#f0d8a4', 47, 15, 15, 15); B.g.drawImage(d, 48, 16); return { c: B.c, lights: [], door: [54, 74] };
}
export function home(lit, { roof: rc = '#3b7fd0', wall = '#fff0cc', dc = '#a8643a', side = 0 } = {}) {
  const B = board(70, 66); plaster(B, 9, 32, 52, 31, wall); for (const x of [9, 58]) beam(B, x, 32, 3, 31); beam(B, 9, 32, 52, 2); if (side) { beam(B, 26, 32, 2, 31); beam(B, 42, 32, 2, 31); } chimney(B, side ? 13 : 48, 2, 18, '#a87a68', 8); roof(B, 3, 10, 64, 23, rc, 12); door(B, 29, 45, dc); win(B, 15, 42, lit, { box: 1 }); win(B, 46, 42, lit, { box: 1 }); outline(B.c); grass(B, 9, 64, 18); grass(B, 44, 64, 16);
  return { c: B.c, lights: lit ? [{ x: 19, y: 47, r: 28, col: [255, 205, 110], k: .9 }, { x: 50, y: 47, r: 28, col: [255, 205, 110], k: .9 }] : [], smoke: [side ? 17 : 52, 1], door: [34, 68] };
}
/** Brána na cestu do světa. */
export function gateway(lit) {
  const B = board(100, 62); for (const x of [4, 74]) { planks(B, x + 2, 16, 18, 44, '#8a5a34'); beam(B, x, 26, 22, 3); beam(B, x, 52, 22, 3); roof(B, x - 2, 4, 26, 13, '#4f7f5a', 7); win(B, x + 7, 33, lit, { w: 8, h: 7 }); } beam(B, 24, 14, 52, 5); beam(B, 24, 22, 52, 3); B.r(OUT, 33, 17, 34, 13); B.r('#f0d8a4', 34, 18, 32, 11); B.r('#d8b87c', 34, 28, 32, 1); const m = iconCanvas('map'), s = iconCanvas('sword', 3); B.g.drawImage(m, 37, 18); B.g.drawImage(s, 51, 17); outline(B.c);
  return { c: B.c, lights: lit ? [{ x: 15, y: 37, r: 26, col: [255, 205, 110], k: .8 }, { x: 85, y: 37, r: 26, col: [255, 205, 110], k: .8 }] : [], door: [50, 58] };
}
// ---------- Stavby, které přibývají se splněnými úkoly ----------
export const bench = () => draw(`
bbbbbbbbbbbbbbbbbb
hhhhhhhhhhhhhhhhhh
bbbbbbbbbbbbbbbbbb
..d..........d....
hhhhhhhhhhhhhhhhhh
bbbbbbbbbbbbbbbbbb
dddddddddddddddddd
.dd............dd.
.dd............dd.`, { b: '#a06a3c', h: '#d09a5a', d: '#6a4030' });
export function well() {
  const B = board(38, 44); for (const x of [6, 29]) beam(B, x, 12, 3, 24); roof(B, 1, 2, 36, 13, '#d8485a', 9); beam(B, 8, 17, 22, 2); B.r('#d8c8a8', 18, 19, 1, 9); B.r('#6a4030', 15, 27, 7, 5); B.r('#a06a3c', 15, 27, 7, 1); stone(B, 3, 31, 32, 11, '#a8a2b4', 3); B.r('#4a7ac0', 6, 31, 26, 2); B.r('#d8d2e0', 3, 30, 32, 1); return { c: outline(B.c), lights: [] };
}
export function garden() {
  const B = board(60, 34); B.r('#7a4e34', 2, 8, 56, 24); for (let y = 0; y < 4; y++) { B.r('#5a3828', 2, 13 + y * 6, 56, 1); for (let x = 0; x < 9; x++) { const px = 5 + x * 6, py = 8 + y * 6; if (y === 0) { B.r('#4f9a3c', px, py - 2, 3, 5); B.r('#e8455a', px, py - 1, 2, 2); B.r('#e8455a', px + 2, py + 1, 1, 1); } else if (y === 1) { B.r('#7cc452', px - 1, py, 5, 3); B.r('#a6e06a', px, py, 2, 1); } else if (y === 2) { B.r('#f7922d', px, py + 1, 2, 2); B.r('#4f9a3c', px, py - 2, 2, 3); } else { B.r('#3f8a4a', px, py - 1, 1, 4); B.r(['#ffd23e', '#f68fbe', '#ffffff'][x % 3], px - 1, py - 2, 3, 2); } } } outline(B.c); return { c: B.c, lights: [] };
}
export function mill(lit) {
  const B = board(56, 78); for (let y = 0; y < 50; y++) { const w = 13 + y * .16, cx = 28; for (let x = -w; x <= w; x++) { const n = noise(x + 50, y >> 1); B.r(x < -w * .55 ? '#fff8e4' : x > w * .5 ? '#cdb894' : n < .12 ? '#e4d2ac' : '#f4e6c8', cx + x, 26 + y); } } cone(B, 28, 5, 36, 23, '#c2504a'); beam(B, 11, 48, 35, 2); door(B, 22, 58); win(B, 24, 36, lit, { w: 8, h: 8 }); outline(B.c); grass(B, 8, 76, 40); return { c: B.c, lights: lit ? [{ x: 28, y: 40, r: 26, col: [255, 205, 110], k: .8 }] : [], blades: [28, 26] };
}
export const millBlades = () => Array.from({ length: 8 }, (_, n) => { const B = board(63, 63); for (let b = 0; b < 4; b++) { const a = (b + n / 8) * Math.PI / 2; for (let d = 2; d < 30; d += .5) { const x = 31 + Math.cos(a) * d, y = 31 + Math.sin(a) * d; if (d > 7) for (let q = 1; q < 7; q++) B.r(q === 6 || (d | 0) % 6 === 0 ? '#a8845a' : '#fff6e0', x + Math.cos(a + 1.57) * q, y + Math.sin(a + 1.57) * q); B.r('#6a4030', x, y, 2, 2); } } B.r('#ffc83d', 29, 29, 5, 5); return outline(B.c); });
export function clockTower(lit) {
  const B = board(44, 98); stone(B, 8, 32, 28, 62, '#b0a8bc', 6); cone(B, 22, 4, 38, 27, '#3b6fc0'); B.r('#ffc83d', 21, 0, 2, 6); B.r('#d8d2e0', 6, 31, 32, 3); B.r('#8a849e', 6, 34, 32, 1); B.r(OUT, 12, 38, 20, 20); B.r(lit ? '#ffe9a0' : '#fff6e0', 13, 39, 18, 18); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; B.r('#5a4a62', 21.5 + Math.cos(a) * 7.5, 47.5 + Math.sin(a) * 7.5, 1, 1); } win(B, 18, 63, lit, { w: 8, h: 9 }); door(B, 17, 77, '#6a4632', 11, 16); outline(B.c);
  return { c: B.c, lights: lit ? [{ x: 22, y: 48, r: 34, col: [255, 220, 130], k: .9 }, { x: 22, y: 67, r: 22, col: [255, 205, 110], k: .7 }] : [], clock: [22, 48] };
}
export function statue(hero) { const g = tint(hero, '#ffb52a', .72), B = board(g.width * 2 + 8, g.height * 2 + 16), y = g.height * 2 - 2; B.g.imageSmoothingEnabled = false; B.g.drawImage(g, 4, 0, g.width * 2, g.height * 2); stone(B, 1, y, g.width * 2 + 6, 16, '#a8a2b4', 4); B.r('#e0dcea', 0, y, g.width * 2 + 8, 2); B.r('#ffc83d', g.width - 1, y + 6, 10, 4); return { c: outline(B.c), lights: [] }; }
export function fountain() { const B = board(54, 40); B.g.fillStyle = '#8a849e'; B.g.beginPath(); B.g.ellipse(27, 28, 25, 11, 0, 0, 7); B.g.fill(); B.g.fillStyle = '#c8c2d8'; B.g.beginPath(); B.g.ellipse(27, 25, 25, 10, 0, 0, 7); B.g.fill(); B.g.fillStyle = '#3f8fd8'; B.g.beginPath(); B.g.ellipse(27, 25, 21, 7.6, 0, 0, 7); B.g.fill(); B.r('#8a849e', 24, 10, 7, 16); B.r('#c8c2d8', 24, 10, 2, 16); B.g.fillStyle = '#c8c2d8'; B.g.beginPath(); B.g.ellipse(27, 11, 11, 4, 0, 0, 7); B.g.fill(); B.g.fillStyle = '#7fc8f4'; B.g.beginPath(); B.g.ellipse(27, 10, 8, 2.4, 0, 0, 7); B.g.fill(); return { c: outline(B.c), lights: [], water: [27, 10] }; }
/** Vlaječky mezi dvěma body. */
export function bunting(w, sag = 8) { const B = board(w, sag + 8), C = ['#f05444', '#ffc83d', '#4fa4f7', '#5fbf3a', '#f68fbe']; let k = 0; for (let a = 0; a < w; a++) { const y = Math.round(1 + Math.sin(a / (w - 1) * Math.PI) * sag); B.r('#5a4a52', a, y); if (a % 9 === 3 && a < w - 6) { const c = C[k++ % 5]; B.r(c, a, y + 1, 6, 2); B.r(c, a + 1, y + 3, 4, 2); B.r(dark(c, .75), a + 2, y + 5, 2, 1); } } return B.c; }
