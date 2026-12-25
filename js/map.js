// Mapy: každá oblast je vlastní krajina se šesti tábory za sebou, městečko je zvlášť. Tady se tvoří a malují.
import { rngFrom, clamp, CAMPS, villageHas } from './rules.js';
import { cv, rgb, mix, dark, noise, tint, outline } from './pixel.js';
import * as P from './props.js';
import * as Ho from './houses.js';
export const TS = 16, N = 84, CELL = 28;
export const G = 0, PATH = 1, WALL = 2, WATER = 3, GATE = 4, SOLID = 5, STONE = 6;
const GREEN = ['#2c6a38', '#3f8a3c', '#58a844', '#7cc452', '#a6e06a'], DEEP = ['#1a4a34', '#256040', '#357a48', '#4f9a50', '#7cc05c'], AUT = ['#7a3a24', '#a8542c', '#cc7434', '#e89a48', '#f8c878'], MURK = ['#33452a', '#465c32', '#5f7a3c', '#7f984c', '#a4b85e'], SNOW = ['#2f5f7e', '#437a98', '#5f98b4', '#86b8cc', '#b8dcec'], CACT = ['#2a6a3c', '#3c8a48', '#58a854', '#86cc68'];
const ST = { grey: ['#6a6478', '#8e889c', '#b4aec0', '#dcd8e4'], moss: ['#4e5a54', '#6e7a70', '#94a094', '#bcc8b8'], sand: ['#a06a3c', '#c98f54', '#e4b478', '#f8d8a4'], basalt: ['#241a20', '#3a2a30', '#54404a', '#745a62'], ice: ['#6a8fb0', '#94b8d4', '#c0dcee', '#f4fbff'], cave: ['#2f2b48', '#454062', '#625c86', '#8a84b0'], brick: ['#332750', '#4c3e70', '#6a5a94', '#8f80b8'] };
const CYAN = ['#1f6a9a', '#38a0d0', '#7fdcf4', '#d8fbff'], PINK = ['#7a2a9a', '#b04ad0', '#e08af4', '#ffe0ff'];
const Lt = (y, r, col, k = .8, f = 0) => [{ x: 0, y: -y, r, col, k, f }];
// wall: jak vypadají hranice. trees = [kresba, váha, světla]. small = drobné překážky uvnitř. amb = barva světla (null = podle denní doby).
export const LOOK = [
  { stone: ST.grey, rune: '#ffd23e', g: ['#86cb56', '#74b84a', '#9bda66', '#b4e67c'], p: ['#e2c48c', '#c9a468', '#f0d8a8'], w: ['#3f94dc', '#5cb0ee', '#8ed4fa', '#e8fbff'], bank: '#a8844e', wall: 'trees', under: ['#4f8f3e', '#437e38'], fl: ['#ffffff', '#ffd23e', '#f68fbe', '#a88af4'], tuft: ['#5fa53c', '#a6e06a'],
    trees: [[() => P.oak(GREEN, 1), 5], [() => P.oak(GREEN, 2), 5], [() => P.oak(GREEN, 6, { size: 1.15 }), 3], [() => P.oak(GREEN, 7, { fruit: '#f05444' }), 2], [() => P.pine(GREEN, 4), 1]], small: [[() => P.bush(GREEN, 3), 3], [() => P.bush(GREEN, 4, '#e8455a'), 2], [() => P.rock(ST.grey, 3), 2], [() => P.stump(), 1]], air: ['petal', '#ffe0f0'], sky: '#8fd0ee' },
  { stone: ST.moss, rune: '#a8f05a', g: ['#4f9a55', '#43894a', '#5fac60', '#7cc06c'], p: ['#b48c5a', '#94703f', '#caa574'], w: ['#2f78ac', '#4694c4', '#78bfe0', '#d8f4ff'], bank: '#7a5c38', wall: 'trees', under: ['#2f6a40', '#28593a'], fl: ['#e8455a', '#ffe27a', '#a8e0ff', '#ffffff'], tuft: ['#357a44', '#8fd07a'],
    trees: [[() => P.pine(DEEP, 1), 5], [() => P.pine(DEEP, 2, { size: 1.18 }), 5], [() => P.oak(DEEP, 5, { size: 1.15 }), 4], [() => P.oak(DEEP, 3), 2], [() => P.oak(AUT, 8), 1]], small: [[() => P.shroomTree('#e0453a', '#fff0dc', 1), 2], [() => P.bush(DEEP, 3), 3], [() => P.stump(), 2], [() => P.rock(ST.moss, 5, 24, 18, '#6cb84a'), 2]], air: ['leaf', '#c8e06a'], sky: '#9ad0c0' },
  { stone: ST.moss, rune: '#7ff0cf', g: ['#77864a', '#687641', '#8a9854', '#a0ac62'], p: ['#8f7048', '#735636', '#a88a5c'], w: ['#3a6650', '#4a7c5e', '#6f9c74', '#b8d8a0'], bank: '#5a4630', wall: 'trees', under: ['#4c5a34', '#414d2d'], fl: ['#c8a0e8', '#e6e08a', '#8ab85a', '#d0b0f0'], tuft: ['#4f6034', '#b0b868'], reeds: 1,
    trees: [[() => P.willow(MURK, 4), 5], [() => P.willow(MURK, 9), 4], [() => P.deadTree(['#3a2a28', '#5a4438', '#8a7058'], 3), 3], [() => P.oak(MURK, 5), 2]], small: [[() => P.deadTree(['#3a2a28', '#5a4438', '#8a7058'], 6), 2], [() => P.shroomTree('#7a5ae0', '#8ff0e0', 1), 1, Lt(12, 26, [150, 130, 255], .7)], [() => P.bush(MURK, 3), 2], [() => P.stump(), 2]], air: ['fly', '#d8ff8a'], sky: '#7a9a80', amb: [214, 226, 198] },
  { stone: ST.cave, rune: '#6ff0ff', g: ['#57517a', '#4b466c', '#645e8a', '#757099'], p: ['#7f79a2', '#67618a', '#938db4'], w: ['#2a4fa0', '#3a6cc4', '#5fa0ec', '#c8f0ff'], bank: '#3a355c', wall: 'cliff', cliff: ['#38335a', '#464070', '#2c2848', '#221e3a', '#5a5488'], fl: ['#6ff0ff', '#f07af0', '#a89cf0'], tuft: ['#3f3a62', '#8a84b0'], glowWater: [80, 150, 255],
    trees: [[() => P.rock(ST.cave, 4, 24, 20), 4], [() => P.crystals(CYAN, 2), 2, Lt(14, 44, [110, 220, 255], .9)], [() => P.crystals(PINK, 5), 2, Lt(14, 44, [240, 130, 255], .9)], [() => P.rock(ST.cave, 9, 18, 26), 3]], small: [[() => P.rock(ST.cave, 3), 3], [() => P.crystals(CYAN, 7), 2, Lt(14, 48, [110, 220, 255], .9)], [() => P.crystals(PINK, 8), 1, Lt(14, 48, [240, 130, 255], .9)], [() => P.shroomTree('#3a6ae0', '#8ff0ff', 1), 1, Lt(14, 40, [120, 170, 255], .9)]], air: ['spark', '#a8f0ff'], sky: '#241c3c', amb: [150, 144, 200] },
  { stone: ST.sand, rune: '#ffb43d', g: ['#eccb7c', '#dfb968', '#f6db98', '#fbe8b8'], p: ['#d6a45c', '#bd8a46', '#e6bc7c'], w: ['#2fa0b0', '#4cbcc4', '#8ce0dc', '#f0fff8'], bank: '#b08444', wall: 'cliff', cliff: ['#d09a5c', '#e2b478', '#b07840', '#8a5a30', '#f0cc94'], fl: ['#c2643a', '#fff6e0', '#a8b85a'], tuft: ['#b89a4c', '#d8c070'], ripple: '#dcb566',
    trees: [[() => P.rock(ST.sand, 4, 26, 20), 4], [() => P.cactus(CACT, 2), 3], [() => P.rock(ST.sand, 7, 18, 26), 2]], small: [[() => P.cactus(CACT, 2), 3], [() => P.cactus(CACT, 5), 3], [() => P.rock(ST.sand, 3), 2], [() => P.bones(), 1], [() => P.deadTree(['#6a4a34', '#94704c', '#c09a6c'], 4), 1]], shore: [() => P.palm(GREEN, 2), () => P.palm(GREEN, 5)], air: ['wind', '#fff0b8'], sky: '#f4d8a0' },
  { stone: ST.ice, rune: '#8fdcff', g: ['#e4f1fa', '#cfe3f1', '#f6fcff', '#ffffff'], p: ['#b9d0e3', '#9dbad2', '#cfe2f0'], w: ['#7ec4ec', '#9cd8f6', '#c4ecfd', '#ffffff'], bank: '#8fb0cc', wall: 'trees', under: ['#b4cfe2', '#a3c1d8'], fl: ['#a8d8f5', '#ffffff', '#8ab8e0'], tuft: ['#a8c8de', '#ffffff'], ice: 1,
    trees: [[() => P.pine(SNOW, 3, { snow: 1 }), 5], [() => P.pine(SNOW, 5, { snow: 1, size: 1.18 }), 5], [() => P.pine(SNOW, 8, { snow: 1, size: .85 }), 3], [() => P.rock(ST.ice, 8, 28, 22, '#ffffff'), 2]], small: [[() => P.rock(ST.ice, 3, 22, 16, '#ffffff'), 3], [() => P.crystals(['#4f9ad0', '#8fd0f4', '#d0f2ff', '#ffffff'], 4), 2, Lt(12, 30, [170, 225, 255], .5)], [() => P.pine(SNOW, 9, { snow: 1, size: .7 }), 2]], air: ['snow', '#ffffff'], sky: '#a8cce8' },
  { stone: ST.basalt, rune: '#ff7a2d', g: ['#5a3a3c', '#4c3034', '#694648', '#7a5454'], p: ['#80605a', '#664a48', '#967470'], w: ['#e8481e', '#ff7a2d', '#ffb43d', '#fff0a0'], bank: '#2a181c', wall: 'cliff', cliff: ['#3a262c', '#4c343a', '#2c1a20', '#1e1218', '#664850'], fl: ['#ff9a4a', '#3a2428', '#8a5a54'], tuft: ['#3a2428', '#7a5250'], glowWater: [255, 120, 40], cracks: '#ff7a2d',
    trees: [[() => P.rock(ST.basalt, 4, 26, 22), 4], [() => P.rock(ST.basalt, 9, 18, 28), 3], [() => P.deadTree(['#1c1218', '#2e2024', '#4a363a'], 9), 2]], small: [[() => P.rock(ST.basalt, 3), 3], [() => P.deadTree(['#1c1218', '#2e2024', '#4a363a'], 5), 2], [() => P.crystals(['#8a2418', '#d8452a', '#ff8a3d', '#fff0a0'], 6), 1, Lt(14, 44, [255, 130, 60], .9)]], air: ['ember', '#ff9a3d'], sky: '#3a1c24', amb: [204, 164, 156] },
  { stone: ST.brick, rune: '#f07af0', g: ['#4c3f6e', '#423660', '#57497c', '#64558c'], p: ['#8a3a6a', '#6c2a54', '#a04e80'], w: ['#2a1a4a', '#3c2464', '#7a3aa8', '#d88af4'], bank: '#2a2044', wall: 'cliff', cliff: ['#33284e', '#413462', '#6a5c92', '#4a3d6e', '#8678ae'], brick: 1, fl: ['#f07ac8', '#2e2246', '#7a66a0'], tuft: ['#362a54', '#6a5a94'], glowWater: [170, 80, 255],
    trees: [[() => P.pillar(ST.brick), 3], [() => P.pillar(ST.brick, 1), 2], [() => P.rock(ST.brick, 4, 22, 16), 2]], small: [[() => P.pillar(ST.brick), 3], [() => P.pillar(ST.brick, 1, '#5a4a7a'), 2], [() => P.crate(), 2], [() => P.barrel(), 1], [() => P.bones(), 1]], air: ['spark', '#e08af0'], sky: '#241c3c', amb: [142, 126, 184] },
];
const TOWN = { ...LOOK[0], trees: LOOK[0].trees, air: ['petal', '#ffe0f0'] };
const WTOWN = { ...LOOK[5], w: ['#5aa4dc', '#7cc0ee', '#b4e2fa', '#ffffff'], p: ['#cdb89a', '#b49e80', '#dccab0'], ice: 0, trees: [[() => snowcap(P.oak(SNOW, 1)), 3], [() => P.pine(SNOW, 3, { snow: 1 }), 5], [() => P.pine(SNOW, 5, { snow: 1, size: 1.18 }), 4]], small: LOOK[5].small.slice(0, 1) };
/** Sněhová čepice na všem, co má nahoře střechu nebo korunu. */
export function snowcap(c, k = 3) { const g = c.getContext('2d'), w = c.width, h = c.height, D = g.getImageData(0, 0, w, h).data; let py = -1; for (let x = 0; x < w; x++) { let y = 0; while (y < h && D[(y * w + x) * 4 + 3] < 200) y++; if (y > h * .72) { py = -1; continue; } const n = Math.round(k + (noise(x >> 1, 7) - .4) * 2.4); g.fillStyle = '#ffffff'; g.fillRect(x, y + 1, 1, n); g.fillStyle = '#c4dcee'; g.fillRect(x, y + 1 + n, 1, 1); py = y; } return c; }
const pools = {};
/** Hotové kresby stromů a kamenů pro oblast: { trees, small, shore }, v poměru jejich vah. */
export function pool(z, winter) {
  const key = z + (winter ? 'w' : ''); return pools[key] ||= (() => { const L = lookOf(z, winter), mk = a => (a || []).flatMap(([f, n, l]) => { const e = { c: f(), l }; return Array(n || 1).fill(e); }); return { trees: mk(L.trees), small: mk(L.small), shore: (L.shore || []).map(f => ({ c: f() })) }; })();
}
export const lookOf = (z, winter) => z < 0 ? winter ? WTOWN : TOWN : LOOK[z];

// ---------- Tvorba krajiny ----------
// Pořadí buněk 3×3: vstup, šest táborů, aréna. Devátá je jezero.
const ROUTES = [[[0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0], [0, 0], [1, 1]], [[0, 2], [1, 2], [2, 2], [2, 1], [1, 1], [0, 1], [0, 0], [1, 0], [2, 0]], [[1, 2], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [2, 2]], [[0, 2], [0, 1], [0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 1], [2, 0]]];
const PLAN = [[0, 0, 0], [1, 0, 0], [3, 0, 1], [2, 0, 0], [1, 1, 1], [3, 1, 0], [2, 1, 1], [1, 1, 0]]; // trasa, zrcadlit x, zrcadlit y
export function zoneMap(z) {
  const L = LOOK[z], r = rngFrom(5150 + z * 911), W = N, H = N, I = (x, y) => y * W + x, T = new Uint8Array(W * H).fill(WALL), V = new Uint8Array(W * H), reg = new Int8Array(W * H).fill(-1), [ro, fx, fy] = PLAN[z];
  for (let k = 0; k < V.length; k++) V[k] = r() * 256;
  const cells = ROUTES[ro].map(([x, y]) => [fx ? 2 - x : x, fy ? 2 - y : y]), C = cells.map(([x, y], i) => [x * CELL + 14 + (r() - .5) * (i === 8 ? 2 : 6), y * CELL + 14 + (r() - .5) * (i === 8 ? 2 : 6)].map(Math.round));
  const grid = s => { const n = Math.ceil(N / s) + 2, a = Array.from({ length: n * n }, () => r()), S = t => t * t * (3 - 2 * t); return (x, y) => { const p = x / s, q = y / s, i = p | 0, j = q | 0, u = S(p - i), v = S(q - j), A = a[j * n + i], B = a[j * n + i + 1], c = a[(j + 1) * n + i], d = a[(j + 1) * n + i + 1]; return (A + (B - A) * u) * (1 - v) + (c + (d - c) * u) * v; }; };
  const n1 = grid(7), n2 = grid(7), n3 = grid(5), n4 = grid(3), n5 = grid(6);
  // území: nejbližší střed, rozvlněné šumem
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + (n1(x, y) - .5) * 9, Y = y + (n2(x, y) - .5) * 9, k = I(x, y); let b = 0, d1 = 1e9, d2 = 1e9, b2 = 0; C.forEach(([cx, cy], i) => { const d = Math.hypot(X - cx, Y - cy) - (i === 8 ? -1.5 : 0); if (d < d1) { d2 = d1; b2 = b; d1 = d; b = i; } else if (d < d2) { d2 = d; b2 = i; } });
    const e = Math.min(x, y, W - 1 - x, H - 1 - y); reg[k] = b;
    if (e < 3 || (e < 4 && n4(x, y) > .5)) T[k] = WALL; else if (b === 8) T[k] = d2 - d1 < 1.5 ? G : WATER; else if (b2 !== 8 && d2 - d1 < 3.4) T[k] = WALL;
    else { const o = n3(x, y) * .62 + n4(x, y) * .38; T[k] = o > .68 ? WALL : n5(x, y) > .8 && z !== 7 ? WATER : G; }
  }
  const inside = (x, y) => x >= 3 && y >= 3 && x < W - 3 && y < H - 3, set = (x, y, v, i) => { if (inside(x, y) && (i === undefined || reg[I(x, y)] === i)) T[I(x, y)] = v; };
  const disc = (cx, cy, R, v, i) => { for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R + .5) set(x, y, v, i); };
  // průchody mezi sousedními územími
  const gates = [], pass = [];
  for (let i = 0; i < 7; i++) {
    const [ax, ay] = C[i], [bx, by] = C[i + 1], hor = cells[i][1] === cells[i + 1][1]; let t = 0, x = ax, y = ay; while (t < 1 && reg[I(Math.round(x), Math.round(y))] !== i + 1) { t += .01; x = ax + (bx - ax) * t; y = ay + (by - ay) * t; } const gx = Math.round(x), gy = Math.round(y), tiles = [];
    for (let k = -5; k <= 5; k++) for (let w = -4; w <= 4; w++) { const X = hor ? gx + k : gx + w, Y = hor ? gy + w : gy + k; if (!inside(X, Y)) continue; if (Math.abs(w) <= 1) T[I(X, Y)] = PATH; else if (Math.abs(k) <= 1) T[I(X, Y)] = WALL; else if (Math.abs(w) === 2 && T[I(X, Y)] !== PATH) T[I(X, Y)] = G; }
    for (let w = -1; w <= 1; w++) tiles.push(hor ? I(gx, gy + w) : I(gx + w, gy)); gates.push({ x: gx, y: gy, hor, tiles, dir: hor ? Math.sign(bx - ax) : Math.sign(by - ay), need: i }); pass.push([gx, gy]);
  }
  // cesty: od průchodu k táboru a dál
  const road = (a, b, i) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], q = (r() - .5) * .7, c = [mx - dy * q, my + dx * q], n = Math.ceil(Math.hypot(dx, dy) * 3); for (const [R, v] of [[2.6, G], [1.1, PATH]]) for (let k = 0; k <= n; k++) { const t = k / n, x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], y = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]; for (let j = Math.floor(y - R); j <= y + R; j++) for (let h = Math.floor(x - R); h <= x + R; h++) if ((h - x) ** 2 + (j - y) ** 2 <= R * R && inside(h, j) && reg[I(h, j)] !== 8 && (v === PATH || T[I(h, j)] !== PATH) && !pass.some(([X, Y]) => Math.abs(h - X) <= 1 && Math.abs(j - Y) <= 4 && Math.abs(h - X) + Math.abs(j - Y) > 0 && T[I(h, j)] === WALL && (Math.abs(h - X) <= 1 || Math.abs(j - Y) <= 1))) T[I(h, j)] = v; } };
  for (let i = 0; i < 8; i++) { const c = C[i]; disc(c[0], c[1], i === 7 ? 8.4 : i ? 6.2 : 4.4, G, i); if (i > 0) road(pass[i - 1], c, i); if (i < 7) road(c, pass[i], i); disc(c[0], c[1], i === 7 ? 6.4 : i ? 3.6 : 2.2, PATH, i); }
  for (const g of gates) { for (let w = -3; w <= 3; w++) for (let k = -1; k <= 1; k++) { const X = g.hor ? g.x + k : g.x + w, Y = g.hor ? g.y + w : g.y + k; T[I(X, Y)] = Math.abs(w) <= 1 ? PATH : WALL; } }
  // vstup z městečka: nejbližší kraj mapy
  const [ex, ey] = C[0], sides = [[ex, 0, -1, 0], [W - 1 - ex, 0, 1, 0], [ey, 1, 0, -1], [H - 1 - ey, 1, 0, 1]].sort((a, b) => a[0] - b[0])[0], exit = [ex, ey]; while (exit[0] > 2 && exit[1] > 2 && exit[0] < W - 3 && exit[1] < H - 3) { exit[0] += sides[2]; exit[1] += sides[3]; for (let w = -2; w <= 2; w++) { const X = exit[0] + (sides[2] ? 0 : w), Y = exit[1] + (sides[2] ? w : 0); if (Math.abs(w) < 2) T[I(X, Y)] = PATH; else if (T[I(X, Y)] !== PATH && inside(X, Y)) T[I(X, Y)] = G; } }
  // co není odnikud dosažitelné, zaroste
  const seen = new Uint8Array(W * H), q = [I(ex, ey)]; seen[q[0]] = 1; for (let h = 0; h < q.length; h++) for (const d of [1, -1, W, -W]) { const n = q[h] + d; if (!seen[n] && (T[n] === G || T[n] === PATH)) { seen[n] = 1; q.push(n); } } for (let k = 0; k < T.length; k++) if (!seen[k] && T[k] === G) T[k] = reg[k] === 8 ? WATER : WALL;
  { const [x, y] = C[8]; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) if (i * i / 12 + j * j / 6 <= 1 && inside(x + i, y + j)) T[I(x + i, y + j)] = i * i / 6 + j * j / 3 <= 1 && L.wall !== 'cliff' ? WALL : G; }
  // osamělé dlaždice hranic, které by vypadaly jako chyba
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = I(x, y), n = [1, -1, W, -W].filter(d => T[k + d] === T[k]).length; if ((T[k] === WATER && n < 2) || (T[k] === WALL && L.wall === 'cliff' && n < 1)) T[k] = G; }
  // nepřátelé: rozeseti po území, u tábora dvojice stráží
  const camps = C.slice(1, 7).map(([x, y], c) => ({ c, x, y })), far = (k, [x, y], d) => Math.hypot(k % W - x, (k / W | 0) - y) > d, spots = [];
  for (let i = 0; i < 7; i++) { const ok = q.filter(k => reg[k] === i && T[k] === G && far(k, C[i], i ? 7.5 : 4) && pass.every(p => far(k, p, 4)) && far(k, exit, 7)), used = [], want = i ? 9 : 5; let g = 0; while (used.length < want && g++ < 1500 && ok.length) { const k = ok[r() * ok.length | 0]; if (used.every(u => Math.hypot(u % W - k % W, (u / W | 0) - (k / W | 0)) >= (g < 900 ? 4.6 : 3))) used.push(k); }
    used.forEach((k, j) => spots.push({ k, c: Math.max(0, i - 1), first: i === 0, mix: j % 4 === 3 })); }
  const m = { z, W, H, T, V, reg, gates, camps, spots, entry: C[0], exit, arena: C[7], lake: C[8], props: [], lights: [], L, U: new Uint8Array(W * H) };
  scatter(m, r, ok => far(ok, C[7], 9) && C.every((c, i) => far(ok, c, i === 0 ? 4 : 7)) && pass.every(p => far(ok, p, 4.5)) && spots.every(s => s.k !== ok)); dress(m, r); seat(m, C, pass); return m;
}
/** Stromy a voda mohly příšeru odříznout. Kdo má zavřenou cestu k táboru, posadí se na nejbližší volné místo, kam se dojít dá. */
function seat({ T, W, reg, spots }, C, pass) {
  const gap = (a, b) => Math.hypot(a % W - b % W, (a / W | 0) - (b / W | 0)), at = ([x, y]) => y * W + x;
  for (let i = 0; i < 7; i++) {
    const home = at(C[i]), way = new Set([home]); for (const k of way) for (const d of [1, -1, W, -W]) if (reg[k + d] === i && [G, PATH, STONE].includes(T[k + d])) way.add(k + d);
    for (const s of spots) if (reg[s.k] === i && !way.has(s.k)) { const free = [...way].filter(k => T[k] === G && gap(k, home) > 6 && pass.every(p => gap(k, at(p)) > 4) && spots.every(o => gap(o.k, k) >= 3.5)).sort((a, b) => gap(a, s.k) - gap(b, s.k)); if (free.length) s.k = free[0]; }
  }
}
/** Osamělé stromy, keře a kameny uvnitř území, aby louka nebyla prázdná. */
function scatter(m, r, ok) {
  const { T, W, reg } = m, Q = pool(m.z), free = []; for (let k = 0; k < T.length; k++) if (T[k] === G && reg[k] !== 8 && [1, -1, W, -W, W + 1, W - 1, -W - 1, 1 - W].every(d => T[k + d] === G) && ok(k)) free.push(k);
  m.solo = []; let n = 0, g = 0; while (n < 74 && g++ < 4000 && free.length) { const k = free[r() * free.length | 0]; if (T[k] !== G || m.solo.some(s => Math.hypot(s % W - k % W, (s / W | 0) - (k / W | 0)) < 3.2)) continue; T[k] = WALL; m.solo.push(k); n++; }
}
/** Rozestaví stromy, kameny, stany a světla. */
function dress(m, r) {
  const { T, V, W, H, z, L, reg } = m, I = (x, y) => y * W + x, Q = pool(z, m.winter), put = (e, x, y, o = {}) => { const p = { x, y, c: e.c, ...o }; m.props.push(p); for (const l of e.l || []) m.lights.push({ ...l, x: x + l.x, y: y + l.y }); return p; };
  const open = k => T[k] === G || T[k] === PATH || T[k] === WATER || T[k] === STONE, nb = (x, y, R) => { for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && open(I(X, Y))) return true; } return false; };
  // hranice: stromy v náhodném rozestupu, aby netvořily mřížku
  const taken = new Float32Array(W * H), order = Array.from({ length: W * H }, (_, k) => k); for (let i = order.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  const lone = new Set(m.solo), solo = k => lone.has(k) || [1, -1, W, -W].filter(d => T[k + d] === WALL).length <= 1;
  for (const k of order) {
    const x = k % W, y = k / W | 0; if (T[k] !== WALL || taken[k]) continue; const edge = nb(x, y, 1), s = x > 0 && y > 0 && x < W - 1 && y < H - 1 && solo(k), cliff = L.wall === 'cliff';
    if (cliff && (!s && (!edge || r() < .82))) continue; if (!cliff && !edge && !nb(x, y, 3) && r() < .25) continue;
    const set2 = s && !(lone.has(k) && !cliff && V[k] < 90) ? Q.small : Q.trees, e = set2[(V[k] * 7 + k) % set2.length]; if (cliff && !s && T[k + W] !== WALL && r() < .8) continue;
    put(e, x * TS + 8 + (r() - .5) * 7, y * TS + 14 + (r() - .5) * 4, { tall: e.c.height > 26 }); const R = s ? 0 : cliff ? 2 : 1; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (x + i >= 0 && x + i < W && y + j >= 0 && y + j < H && (R < 2 || Math.abs(i) + Math.abs(j) < 4)) if (Math.abs(i) + Math.abs(j) < 2 || cliff) taken[I(x + i, y + j)] = 1;
  }
  if (z < 0) return;
  if (L.glowWater) for (let y = 2; y < H; y += 4) for (let x = 2; x < W; x += 4) if (T[I(x, y)] === WATER) m.lights.push({ x: x * TS + 8, y: y * TS + 8, r: 62, col: L.glowWater, k: .75 });
  // palmy u vody
  if (Q.shore.length) for (const k of order.slice(0, 5200)) if (T[k] === G && r() < .1 && [1, -1, W, -W].some(d => T[k + d] === WATER) && m.gates.every(g => Math.hypot(g.x - k % W, g.y - (k / W | 0)) > 4)) { T[k] = SOLID; const e = Q.shore[V[k] % Q.shore.length]; put(e, k % W * TS + 8, (k / W | 0) * TS + 13, { tall: 1 }); }
  // tábory
  const col = ['#c2453a', '#7a3a9a', '#5a6a3a', '#3a7ac0', '#c2643a', '#4a7ab8', '#a8322a', '#6a2a7a'][z], kit = [P.crate(), P.barrel(), z === 7 ? P.bones() : P.stump()], tents = [P.tent(col), P.tent(dark(col, .75), '#d8c8b0')];
  for (const c of m.camps) {
    const X = c.x * TS + 8, Y = c.y * TS + 8, a = r() < .5 ? 1 : -1; c.X = X; c.Y = Y; c.fire = [X, Y + 2];
    if (z !== 7) for (const [dx, dy, i] of [[-58 * a, -22, 0], [40 * a, -44, 1]]) block(m, X + dx, Y + dy, 2, 1), put({ c: tents[(i + c.c) % 2] }, X + dx, Y + dy + 6, { tall: 0 }); else for (const dx of [-52, 52]) block(m, X + dx, Y - 26, 1, 1), put({ c: Q.trees[0].c }, X + dx, Y - 20, {});
    for (let i = 0; i < 3; i++) { const dx = (i - 1) * 21 + 62 * a, dy = 30 + (i % 2) * 9; if (i < 2 + (c.c % 2)) block(m, X + dx, Y + dy, 1, 1), put({ c: kit[(c.c + i) % 3] }, X + dx, Y + dy + 5); } c.flag = [X + 26 * a, Y - 24];
  }
  { const [ax, ay] = m.arena, X = ax * TS + 8, Y = ay * TS + 8, st = P.monolith(L.stone || ST.grey, L.rune || '#ffd23e'), lc = rgb(L.rune || '#ffd23e'); m.ring = [X, Y, 104, 88, L.rune || '#ffd23e']; for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * Math.PI * 2, x = X + Math.cos(a) * 118, y = Y + Math.sin(a) * 102; if (T[(y / TS | 0) * W + (x / TS | 0)] === WALL || Math.hypot(m.gates[6].x * TS + 8 - x, m.gates[6].y * TS + 8 - y) < 58) continue; block(m, x, y - 3, 1, 1); put({ c: st, l: Lt(16, 26, lc, .6) }, x, y, {}); } }
  // zátarasy a světla na cestě
  for (const g of m.gates) { g.X = g.x * TS + 8; g.Y = g.y * TS + 8; g.posts = g.hor ? [[g.X, g.Y - 26], [g.X, g.Y + 30]] : [[g.X - 28, g.Y + 6], [g.X + 28, g.Y + 6]]; g.stakes = Array.from({ length: g.hor ? 7 : 6 }, (_, i) => g.hor ? [g.X + (i % 2) * 2 - 1, g.Y - 18 + i * 7] : [g.X - 21 + i * 8.4, g.Y + 6 + (i % 2)]); }
  { const [x, y] = m.entry; put({ c: P.signpost() }, x * TS + 34, y * TS - 6); block(m, x * TS + 34, y * TS - 8, 1, 1); m.start = [m.exit[0] * TS + 8, m.exit[1] * TS + 8]; const d = [Math.sign(m.entry[0] - m.exit[0]), Math.sign(m.entry[1] - m.exit[1])]; m.start = [m.start[0] + d[0] * 34, m.start[1] + d[1] * 34]; m.door = [m.exit[0] * TS + 8 - d[0] * 6, m.exit[1] * TS + 8 - d[1] * 6]; }
  if (L.brick) for (let i = 0; i < 2600; i++) { const k = order[i], x = k % W, y = k / W | 0; if (T[k] === WALL && y < H - 1 && open(k + W) && T[k + W] !== WATER && r() < .16) m.torches = [...(m.torches || []), [x * TS + 8, y * TS + 14]]; } for (const [x, y] of m.torches || []) m.lights.push({ x, y: y - 6, r: 52, col: [255, 170, 110], k: .9, f: 1 });
}
function block(m, X, Y, w, h) { const x = X / TS | 0, y = Y / TS | 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (y - j) * m.W + x - (w > 1 ? 1 : 0) + i; if (m.T[k] !== WALL && m.T[k] !== WATER && m.T[k] !== SOLID) { m.U[k] = m.T[k]; m.T[k] = SOLID; } } }

// ---------- Městečko ----------
// Hlavní ulice vede od brány přes náměstí k čaroobchodu, takže se vše vejde na výšku telefonu.
export const TW = 42, TH = 54;
export function townMap({ lit, winter, done = 0, hero }) {
  const W = TW, H = TH, I = (x, y) => y * W + x, T = new Uint8Array(W * H).fill(G), V = new Uint8Array(W * H), r = rngFrom(77), reg = new Int8Array(W * H); for (let k = 0; k < V.length; k++) V[k] = r() * 256;
  const m = { z: -1, W, H, T, V, reg, gates: [], camps: [], spots: [], props: [], lights: [], L: lookOf(-1, winter), winter, lit, places: [], smoke: [], fires: [], walk: [], U: new Uint8Array(W * H), solo: [] }, has = villageHas(done);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.min(x, W - 1 - x, H - 1 - y), n = noise(x >> 1, y >> 1); if (e < 2 || (e < 3 && n < .5) || y < 4 || (y < 6 && n < .5)) T[I(x, y)] = WALL; }
  const set = (x, y, v) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) { const k = I(x, y); if (v === SOLID && T[k] !== SOLID) m.U[k] = T[k]; T[k] = v; } }, fill = (x, y, w, h, v, only) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (only === undefined || T[I(x + i, y + j)] === only) set(x + i, y + j, v); };
  const disc = (cx, cy, R, v, sy = 1) => { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y / sy / sy <= R * R + 1) set(cx + x, cy + y, v); };
  // ulice, náměstí a rybník
  fill(20, 13, 2, 40, PATH); fill(10, 21, 22, 2, PATH); fill(8, 31, 27, 2, PATH); fill(9, 44, 24, 2, PATH); fill(8, 13, 3, 9, PATH, G); fill(9, 14, 1, 8, PATH); disc(20, 27, 5, STONE, .9); disc(21, 27, 5, STONE, .9); fill(20, 33, 2, 4, STONE); disc(36, 38, 3, WATER); disc(34, 39, 2, WATER); disc(37, 36, 2, WATER);
  const put = (b, X, Y, o = {}) => { const c = b.c || b, l = Math.round(X - c.width / 2), t = Math.round(Y - c.height); if (winter && !o.bare) snowcap(c, o.snow ?? 3); m.props.push({ x: X, y: Y, c, ...o }); for (const q of b.lights || []) m.lights.push({ ...q, x: l + q.x, y: t + q.y }); if (b.smoke) m.smoke.push([l + b.smoke[0], t + b.smoke[1]]); for (const q of b.fires || []) m.fires.push([l + q[0], t + q[1], q[2], Y]); if (b.sparks) m.sparks = [l + b.sparks[0], t + b.sparks[1]]; if (b.bubbles) m.bubbles = [l + b.bubbles[0], t + b.bubbles[1]]; return [l, t]; };
  // domy: [kresba, sloupec, řádek země, místo, nápis]
  const homes = [['magic', 21, 13, 'magic', 'Čaroobchod'], ['smithy', 11, 21, 'smith', 'Kovář'], ['market', 31, 21, 'shop', 'Kupec'], ['petshop', 8, 31, 'pets', 'Zvěřinec'], ['arena', 34, 31, 'arena', 'Aréna'], ['dungeon', 10, 44, 'tower', 'Podzemí'], ['home', 32, 44, 'home', 'Domů']];
  const cottages = [[9, 13, { roof: '#5a8f4a', side: 1 }], [15, 39, { roof: '#d88a3a', wall: '#f4e4cc', side: 1 }], [27, 38, { roof: '#8a4fa0', wall: '#fff4e4' }]];
  for (const [f, x, y, id, label] of [...homes, ...cottages.map(([x, y, o]) => [o, x, y])]) {
    const b = typeof f === 'string' ? Ho[f](lit) : Ho.home(lit, f), X = x * TS, Y = y * TS - 2, w0 = Math.floor(b.c.width / TS / 2 + .1); fill(x - w0, y - (id === 'tower' ? 3 : 2), w0 * 2, id === 'tower' ? 3 : 2, SOLID); const [l] = put(b, X, Y, { tall: 1, house: 1 }); if (id) m.places.push({ id, label, x: l + b.door[0], y: Y + 9 });
  }
  { const b = Ho.gateway(lit), X = 21 * TS, Y = 51 * TS; put(b, X, Y, { tall: 1, house: 1 }); fill(1, 49, 17, 5, WALL, G); fill(24, 49, 17, 5, WALL, G); fill(18, 49, 2, 3, SOLID); fill(23, 49, 1, 3, SOLID); fill(19, 49, 1, 3, SOLID); m.places.push({ id: 'gate', label: 'Do světa', x: X, y: Y, r: 32 }); }
  m.bonfire = [21 * TS, 27 * TS + 12]; fill(20, 27, 2, 1, SOLID); m.lights.push({ x: m.bonfire[0], y: m.bonfire[1] - 8, r: 78, col: [255, 180, 90], k: 1, f: 1 });
  const deco = (b, x, y, o) => { put(b, x * TS + 8, y * TS + 12, o); set(x, y, SOLID); };
  for (const [f, x, y] of [[P.barrel, 14, 20], [P.crate, 15, 20], [P.crate, 27, 20], [P.barrel, 26, 20], [P.crate, 35, 20], [P.hay, 4, 30], [P.hay, 12, 30], [P.signpost, 18, 47]]) deco(f(), x, y, { snow: 2 }); for (const [x, y, k] of [[17, 14, 1], [24, 14, 2], [18, 40, 3], [30, 39, 4]]) deco(P.flowerbed(k, winter), x, y, { bare: 1 });
  // ohrada u zvěřince
  { const f = P.fence(1), q = P.fenceSide(); for (let i = 0; i < 5; i++) for (const y of [34, 37]) { put({ c: f }, 3 * TS + 8 + i * 16, y * TS + 8, { snow: 1 }); set(3 + i, y, SOLID); } for (const x of [3 * TS, 8 * TS]) for (let i = 0; i < 3; i++) put({ c: q }, x, 34 * TS + 22 + i * 15, { bare: 1 }); fill(3, 35, 5, 2, SOLID); m.pen = [3 * TS + 6, 34 * TS + 14, 4 * TS + 2, 34]; }
  // co přibylo splněnými úkoly
  if (has.bench) for (const x of [17, 24]) { put(Ho.bench(), x * TS + 8, 30 * TS - 2, { snow: 1 }); set(x, 29, SOLID); }
  if (has.lamps) for (const [x, y] of [[18, 17], [23, 17], [18, 23], [23, 23], [15, 30], [26, 30], [18, 35], [23, 35], [18, 42], [23, 42], [13, 33], [29, 33], [17, 48], [24, 48]]) { put(P.lantern(lit), x * TS + 8, y * TS + 10, { bare: 1 }); set(x, y, SOLID); if (lit) m.lights.push({ x: x * TS + 8, y: y * TS - 2, r: 48, col: [255, 210, 120], k: .95 }); }
  if (has.well) { put(Ho.well(), 14 * TS, 27 * TS); fill(13, 25, 2, 2, SOLID); } if (has.garden) { put(Ho.garden(), 37 * TS, 47 * TS, { bare: 1 }); fill(35, 45, 4, 2, SOLID); } if (has.statue) { put(Ho.statue(hero), 28 * TS, 28 * TS); fill(27, 26, 2, 2, SOLID); }
  if (has.mill) { const b = Ho.mill(lit), [x, y] = put(b, 35 * TS, 13 * TS, { tall: 1, house: 1 }); fill(33, 11, 4, 2, SOLID); m.blades = [x + b.blades[0], y + b.blades[1], 13 * TS]; } if (has.tower) { const b = Ho.clockTower(lit), [x, y] = put(b, 28 * TS, 14 * TS, { tall: 1, house: 1 }); fill(27, 12, 2, 2, SOLID); m.clock = [x + b.clock[0], y + b.clock[1], 14 * TS]; }
  if (has.flags) m.bunting = [[15 * TS, 23 * TS - 4, 11 * TS]];
  // stromy v zahradách, dost daleko od domů a cest
  let g = 0, n = 0; while (n < 26 && g++ < 900) { const x = 3 + r() * (W - 6) | 0, y = 7 + r() * (H - 13) | 0; let ok = true; for (let j = -1; j <= 1; j++) for (let h = -1; h <= 1; h++) if (T[I(x + h, y + j)] !== G) ok = false; if (ok && m.props.every(p => p.house ? Math.abs(p.x - x * TS - 8) > p.c.width / 2 + 16 || y * TS + 12 < p.y - p.c.height + 6 || y * TS - 44 > p.y : Math.hypot(p.x - x * TS, p.y - y * TS) > 24) && m.solo.every(k => Math.hypot(k % W - x, (k / W | 0) - y) > 2.6)) { T[I(x, y)] = WALL; m.solo.push(I(x, y)); n++; } }
  dress(m, r); m.start = [21 * TS, 30 * TS + 4]; m.gateSpot = [21 * TS, 47 * TS]; if (winter) { m.tree = [21 * TS, 24 * TS]; fill(20, 23, 2, 1, SOLID); m.lights.push({ x: m.tree[0], y: m.tree[1] - 20, r: 50, col: [255, 220, 140], k: .7 }); }
  m.walk = [[21, 16], [12, 22], [29, 22], [21, 22], [16, 28], [26, 29], [12, 32], [30, 32], [21, 34], [21, 40], [14, 45], [28, 45], [21, 47]].map(([x, y]) => [x * TS, y * TS + 8]); return m;
}

// ---------- Malování země ----------
const pack = c => { const [r, g, b] = rgb(c); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };
const SIN = Array.from({ length: 1024 }, (_, i) => Math.sin(i / 1024 * Math.PI * 2));
export function paint(m) {
  const { T, V, L } = m, w = m.W * TS, h = m.H * TS, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = new Uint32Array(im.data.buffer), K = new Uint8Array(w * h), pk = a => a.map(pack), PG = pk(L.g), PP = pk(L.p), PW = pk(L.w), bank = pack(L.bank), PU = pk(L.under || [L.g[1], L.g[1]]), PC = pk(L.cliff || L.g), cliff = L.wall === 'cliff', brick = L.brick, amp = brick ? 0 : 1, A1 = 2.2 * amp, A2 = 2 * amp, A3 = .9 * amp;
  const STO = pk(m.winter ? ['#c4ccd8', '#aab4c4', '#dce4ee', '#8a94a8'] : ['#b8b0b8', '#a49ca8', '#ccc6cc', '#857d8c']), SH = c => { const r = c & 255, g2 = c >> 8 & 255, b = c >> 16 & 255; return (255 << 24 | (b * .74 | 0) << 16 | (g2 * .7 | 0) << 8 | (r * .68 | 0)) >>> 0; };
  // okraje se vlní, aby nebyla vidět mřížka
  const lone = new Set(m.solo), KT = Uint8Array.from(T, (t, k) => { if (lone.has(k)) return 0; if (t === SOLID) t = m.U?.[k] ?? G; return t === PATH || t === GATE ? 1 : t === WATER ? 3 : t === WALL ? 2 : t === STONE ? 4 : 0; }), MW = m.W, sum = new Float32Array(5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (brick) { K[y * w + x] = KT[(y >> 4) * MW + (x >> 4)]; continue; }
    const X = (x + SIN[(x * 51 + y * 28) & 1023] * A1 + SIN[(x * 21 - y * 47) & 1023] * A2 + SIN[(x * 116 + y * 86) & 1023] * A3) / TS - .5, Y = (y + SIN[(y * 51 + x * 28 + 300) & 1023] * A1 + SIN[(y * 21 - x * 47 + 700) & 1023] * A2 + SIN[(y * 116 + x * 86 + 100) & 1023] * A3) / TS - .5;
    const i = X < 0 ? 0 : X >= MW - 1 ? MW - 2 : X | 0, j = Y < 0 ? 0 : Y >= m.H - 1 ? m.H - 2 : Y | 0, o = j * MW + i, a = KT[o], b = KT[o + 1], c2 = KT[o + MW], d = KT[o + MW + 1]; if (a === b && a === c2 && a === d) { K[y * w + x] = a; continue; }
    const u = clamp(X - i, 0, 1), v = clamp(Y - j, 0, 1); sum.fill(0); sum[a] += (1 - u) * (1 - v); sum[b] += u * (1 - v); sum[c2] += (1 - u) * v; sum[d] += u * v; let q = 0; for (let z = 1; z < 5; z++) if (sum[z] > sum[q]) q = z; K[y * w + x] = q;
  }
  // velké světlejší a tmavší plochy trávy
  const gn = 34, GR = Array.from({ length: (w / gn + 3 | 0) * (h / gn + 3 | 0) }, (_, i) => noise(i, 77)), gw = w / gn + 3 | 0, tone = (x, y) => { const p = x / gn, q = y / gn, i = p | 0, j = q | 0, u = p - i, v = q - j, a = GR[j * gw + i], b = GR[j * gw + i + 1], d = GR[(j + 1) * gw + i], e = GR[(j + 1) * gw + i + 1]; return (a + (b - a) * u) * (1 - v) + (d + (e - d) * u) * v; };
  const F = brick ? 15 : 13;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, kd = K[k], n = noise(x, y), at = (dx, dy) => { const X = x + dx, Y = y + dy; return X < 0 || Y < 0 || X >= w || Y >= h ? kd : K[Y * w + X]; }; let q;
    if (kd === 1) { const up = at(0, -2) !== 1 || at(-1, 0) !== 1; if (brick) { const e = at(3, 0) !== 1 || at(-3, 0) !== 1 || at(0, 3) !== 1 || at(0, -3) !== 1; q = e ? (at(1, 0) !== 1 || at(-1, 0) !== 1 || at(0, 1) !== 1 || at(0, -1) !== 1 ? PP[1] : pack('#d8a24a')) : (x + y) % 8 === 0 || (x - y + 8000) % 8 === 0 ? PP[1] : n > .93 ? PP[2] : PP[0]; } else { const s = noise(x >> 1, y); q = up ? PP[1] : at(0, 2) !== 1 ? PP[2] : s < .05 ? PP[1] : s > .955 ? PP[2] : tone(x + 400, y) > .62 && n < .5 ? PP[2] : PP[0]; } }
    else if (kd === 4) { const row = y / 7 | 0, cx = x + (row % 2) * 5, col = cx / 10 | 0; q = y % 7 === 0 || cx % 10 === 0 ? STO[3] : y % 7 === 1 || cx % 10 === 1 ? STO[2] : noise(col, row) < .3 ? STO[1] : STO[0]; }
    else if (kd === 3) { const u = at(0, -2) !== 3, u2 = at(0, -5) !== 3, sd = at(-3, 0) !== 3 || at(3, 0) !== 3 || at(0, 3) !== 3, deep = at(0, -13) === 3 && at(-10, 0) === 3 && at(10, 0) === 3 && at(0, 10) === 3; q = u ? (cliff && !L.glowWater ? PW[1] : bank) : u2 && n < .8 ? PW[3] : sd ? PW[2] : L.ice ? (noise(x - y >> 2, x + y >> 4) < .05 ? PW[3] : deep ? PW[0] : PW[1]) : deep && !(noise(x >> 3, y) < .05) ? PW[0] : PW[1]; }
    else if (kd === 2 && cliff) {
      if (at(0, F) !== 2) { let d = 1; while (d < F && at(0, d) === 2) d++; const f = d / F; if (brick) { const by = (y + 1000) >> 2, bx = (x + (by % 2) * 5) % 10; q = f > .9 ? PC[4] : (y & 3) === 0 || bx === 0 ? PC[3] : noise((x + (by % 2) * 5) / 10 | 0, by) < .25 ? PC[1] : PC[2]; } else { const s = noise((x + SIN[(y * 60) & 1023] * 1.6) / 3 | 0, y >> 4); q = f > .88 ? PC[4] : d <= 1 ? PC[3] : s < .3 ? PC[3] : s > .84 ? PC[0] : PC[2]; } }
      else q = at(0, -1) !== 2 || at(-1, 0) !== 2 || at(1, 0) !== 2 ? PC[3] : at(0, F + 2) !== 2 ? PC[4] : noise(x >> 1, y >> 1) < .08 ? PC[1] : tone(x, y) > .58 && n < .55 ? PC[1] : PC[0];
    } else if (kd === 2) q = n < .3 ? PU[1] : at(0, 3) !== 2 && n < .6 ? PG[1] : PU[0];
    else {
      const t = tone(x, y) + (n - .5) * .16; q = t > .74 ? PG[2] : t < .3 ? PG[1] : PG[0]; if (brick) { const a = x % 16, b = y % 16; q = a === 0 || b === 0 ? PG[1] : a === 1 || b === 1 ? PG[3] : noise(x >> 4, y >> 4) < .22 ? PG[1] : noise(x >> 4, y >> 4) > .8 ? PG[2] : PG[0]; } if (at(0, 3) === 3 || at(0, 1) === 1 && n < .6) q = at(0, 3) === 3 ? (at(0, 1) === 3 ? bank : PG[1]) : PG[1];
      if (L.ripple && (y + SIN[(x * 20) & 1023] * 3 | 0) % 13 === 0 && tone(x, y * 2) > .45) q = pack(L.ripple);
      if (L.cracks && Math.abs(tone(x * 1.7, y * 1.7) - .5) < .006) q = pack(L.cracks);
    }
    // stín pod útesem
    if (cliff && kd !== 2) { let d = 1; while (d < 9 && at(0, -d) !== 2) d++; if (d < 6 || (d < 9 && (x + y) % 2)) q = SH(q); else if (at(-3, 0) === 2 && (x + y) % 2) q = SH(q); }
    D[k] = q;
  }
  g.putImageData(im, 0, 0); if (m.ring) ringMark(m, g); deco(m, g); shadows(m, g); return c;
}
/** Kruh v zemi, kde čeká boss. */
function ringMark(m, g) { const [x, y, a, b, col] = m.ring; for (const [k, al, w] of [[1, .5, 3], [.9, .35, 1], [.46, .4, 2]]) { g.globalAlpha = al; g.strokeStyle = dark(m.L.p[1], .8); g.lineWidth = w; g.beginPath(); g.ellipse(x, y, a * k, b * k, 0, 0, 7); g.stroke(); } g.globalAlpha = .55; for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2, X = x + Math.cos(t) * a * .95 | 0, Y = y + Math.sin(t) * b * .95 | 0; g.fillStyle = mix(col, m.L.p[1], .35); g.fillRect(X - 2, Y - 1, 4, 2); g.fillRect(X - 1, Y - 2, 2, 4); } g.globalAlpha = 1; }
/** Tráva, květiny, kamínky a lekníny. */
function deco(m, g) {
  const { T, V, L, W } = m, r = rngFrom(31 + m.z), px = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w, h); }; m.tufts = []; const bed = (x, y) => noise(x / 5 | 0, y / 5 | 0) > .8, few = L.wall === 'cliff';
  for (let k = 0; k < T.length; k++) {
    const x = k % W * TS, y = (k / W | 0) * TS, q = V[k], a = x + 2 + r() * 11, b = y + 3 + r() * 10, near = T[k - 1] === WATER || T[k + 1] === WATER || T[k - W] === WATER || T[k + W] === WATER;
    if (T[k] === G) {
      if (q < 74 && !L.brick) { for (let i = 0; i < 2 + q % 3; i++) { const c = a + i * 2 - 2, H = 2 + (q + i) % 3; px(L.tuft[0], c, b - H, 1, H); px(L.tuft[1], c, b - H); } }
      if (few ? q > 246 : bed(k % W, k / W | 0) ? q > 110 : q > 236) { const n = few ? 1 : 1 + q % 3; for (let i = 0; i < n; i++) { const c = a + (i * 5) % 9 - 3, d = b + (i * 3) % 6 - 3, f = L.fl[(q + i) % L.fl.length]; px(L.tuft[0], c, d + 1, 1, 2); px(f, c - 1, d - 1, 3, 1); px(f, c, d - 2, 1, 3); px('#ffd23e', c, d - 1); } } else if (q > 90 && q < 101) { px(L.p[1], a, b, 3, 2); px(L.p[2], a, b, 2, 1); }
      if (L.reeds && near && q % 3 === 0 || (near && q % 7 === 0 && !L.ice && !L.glowWater)) m.tufts.push([a, b + 3, 1, q]); else if (!L.brick && !L.ice && !L.glowWater && q % 11 === 0) m.tufts.push([a, b + 3, 0, q]);
    } else if (T[k] === WATER && q < 26 && !L.glowWater && !L.ice && r() < .7) { px('#2f7a48', a, b, 5, 3); px('#5fb058', a, b, 4, 2); px(L.w[0], a + 2, b, 1, 1); if (q < 8) { px('#ffb0d0', a + 3, b - 2, 2, 2); px('#ffffff', a + 3, b - 2); } }
  }
}
/** Stíny stromů a domů padají doprava dolů a jsou zapečené v zemi. */
function shadows(m, g) {
  const cache = new Map(), sh = c => { if (!cache.has(c)) cache.set(c, tint(c, '#1c1230')); return cache.get(c); }; g.imageSmoothingEnabled = false;
  for (const p of m.props) { const c = sh(p.c), w = c.width, h = c.height, dark = m.L.amb ? .3 : .26; g.globalAlpha = dark; g.save(); g.transform(1, 0, -.62, -.34, p.x, p.y - 1); g.drawImage(c, -w / 2 | 0, -h); g.restore(); g.fillStyle = '#1c1230'; g.globalAlpha = .2; if (!p.house) { g.beginPath(); g.ellipse(p.x, p.y - 1, Math.min(w * .3, 11), Math.min(w * .13, 5), 0, 0, 7); g.fill(); } } g.globalAlpha = 1;
}
/** Zmenšenina mapy pro přehled. */
export function mini(m) {
  const { T, W, H, L } = m, c = cv(W, H), g = c.getContext('2d'); for (let k = 0; k < T.length; k++) { const t = T[k]; g.fillStyle = t === PATH || t === GATE ? L.p[0] : t === WATER ? L.w[0] : t === WALL ? (L.cliff ? L.cliff[0] : L.under[0]) : t === STONE ? '#b8b0b8' : L.g[0]; g.fillRect(k % W, k / W | 0, 1, 1); } return c;
}
