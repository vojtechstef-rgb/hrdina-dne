// Souvislá mapa 160×80 dlaždic: 8 oblastí po 40×40, spojených branami, které hlídají bossové.
import { rngFrom, clamp } from './rules.js';
import { prop, draw } from './sprites.js';
export const TS = 16, W = 160, H = 80, ZS = 40;
export const zonePos = i => i < 4 ? [i, 0] : [7 - i, 1];
export const zoneAt = (tx, ty) => { const zx = clamp(Math.floor(tx / ZS), 0, 3); return ty < ZS ? zx : 7 - zx; };
export const G = 0, PATH = 1, WALL = 2, WATER = 3, GATE = 4, HOUSE = 5;
export const LOOK = [
  { g: ['#8ccf5a', '#7dc04f', '#a2dd6c'], p: ['#e2c48c', '#d4b278'], w: ['#4fa8e8', '#7cc6f5'], fl: ['#ffffff', '#ffd23e', '#f68fbe'], props: [['tree', { g: '#4f9a3c', h: '#7fc24f', d: '#2f6e3a' }, 5], ['bush', { g: '#5aa844', h: '#8fd060', d: '#357a3c' }, 2], ['rock', { s: '#a9a5b4', h: '#d4d0dc', d: '#7a7488' }, 1]], air: ['#fff6e0', 'float'] },
  { g: ['#4f9a55', '#448b4c', '#62ad60'], p: ['#b8935f', '#a47f50'], w: ['#3a86b8', '#5ea8d4'], fl: ['#e8455a', '#c8f07a', '#a8e0ff'], props: [['pine', { g: '#2f7a4a', h: '#56a85a', d: '#1d5238' }, 6], ['tree', { g: '#3a8045', h: '#5fa850', d: '#235636' }, 3], ['rock', { s: '#7d8a80', h: '#a4b4a4', d: '#56605a' }, 1]], air: ['#e8ff8a', 'fly'] },
  { g: ['#7f8c4c', '#717d43', '#94a05a'], p: ['#94754e', '#836642'], w: ['#48785e', '#5f9474'], fl: ['#c8a0e8', '#d6dc8a', '#5a6a3a'], props: [['dead', { b: '#5a4638' }, 3], ['reed', { b: '#7a5238', g: '#4f7a3c' }, 3], ['bush', { g: '#5a7038', h: '#7c9248', d: '#3f5230' }, 2]], air: ['#b8ffd0', 'fly'] },
  { g: ['#5c567c', '#504a6e', '#6b6590'], p: ['#807aa0', '#726c92'], w: ['#2f5ca8', '#4f86d0'], fl: ['#6ff0ff', '#f07af0', '#8a84ac'], props: [['rock', { s: '#454062', h: '#6a648c', d: '#2f2b48' }, 5], ['crystal', { c: '#4fc0e8', w: '#d8fbff', s: '#454062', d: '#2f2b48' }, 2], ['crystal', { c: '#d86af0', w: '#ffe0ff', s: '#454062', d: '#2f2b48' }, 1]], air: ['#a8f0ff', 'float'] },
  { g: ['#eccb7c', '#e0bb68', '#f6da94'], p: ['#d8a65c', '#c9954c'], w: ['#3fb0b8', '#74d4d4'], fl: ['#c2643a', '#fff6e0', '#a8b85a'], props: [['cactus', { g: '#4f9a4c', h: '#86c860', d: '#2f6e3a' }, 4], ['rock', { s: '#c98f54', h: '#ecc088', d: '#94603a' }, 4]], air: ['#fff0b8', 'wind'] },
  { g: ['#e6f3fb', '#d2e6f3', '#ffffff'], p: ['#b9d0e3', '#a8c2d8'], w: ['#6fb8e8', '#b4e2ff'], fl: ['#a8d8f5', '#ffffff', '#8ab8e0'], props: [['pine', { g: '#7fb0c8', h: '#ffffff', d: '#4f7f9e' }, 6], ['rock', { s: '#9db8d0', h: '#ffffff', d: '#6a8aa8' }, 2], ['crystal', { c: '#8fdcff', w: '#ffffff', s: '#9db8d0', d: '#6a8aa8' }, 1]], air: ['#ffffff', 'snow'] },
  { g: ['#5e3c3e', '#503236', '#70494a'], p: ['#80605a', '#70524e'], w: ['#ff7a2d', '#ffd23e'], fl: ['#ff9a4a', '#3a2428', '#8a5a54'], props: [['rock', { s: '#3e2a30', h: '#63464a', d: '#281a20' }, 6], ['dead', { b: '#2e2024' }, 2]], air: ['#ff9a3d', 'ember'] },
  { g: ['#4c3c6a', '#42335e', '#5a487c'], p: ['#735f94', '#665286'], w: ['#8a2f9e', '#c25ad0'], fl: ['#f07ac8', '#2e2246', '#7a66a0'], props: [['pillar', { s: '#6e6490', h: '#9a90bc', d: '#453c64' }, 4], ['torch', { y: '#fff0a0', o: '#ff8ad0', s: '#6e6490' }, 1], ['rock', { s: '#3a2e56', h: '#5e4e84', d: '#261d3c' }, 4]], air: ['#e08af0', 'float'] },
];
export const VILLAGE = { x: 8, y: 20 };
export const HOUSES = [{ x: 3, y: 13, roof: '#e8455a', wall: '#fff0cc', sign: 'coin' }, { x: 9, y: 13, roof: '#5a5470', wall: '#d8c8b8', sign: 'hammer' }, { x: 3, y: 22, roof: '#3b8fe8', wall: '#fff0cc', sign: 'home' }];

export function house({ roof, wall, sign }, lit) {
  const c = document.createElement('canvas'); c.width = 48; c.height = 46; const g = c.getContext('2d'), r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, O = '#2b1b2e';
  r(O, 3, 20, 42, 26); r(wall, 4, 20, 40, 25); r('#00000022', 4, 38, 40, 7); r('#00000018', 4, 20, 40, 5);
  for (let i = 0; i < 20; i++) { const x = Math.max(0, 10 - i / 1.9 | 0); r(O, x, i + 2, 48 - 2 * x, 1); r(roof, x + 1, i + 2, 46 - 2 * x, 1); if (i % 5 === 4) r('#0000002e', x + 1, i + 2, 46 - 2 * x, 1); else if (i % 5 < 3) for (let k = x + 2 + (i / 5 | 0) % 2 * 3; k < 46 - x; k += 6) r('#ffffff1c', k, i + 2, 1, 1); }
  r(O, 10, 1, 28, 1); r(O, 0, 22, 48, 1); r('#8a5238', 32, 0, 6, 8); r(O, 31, 0, 1, 8); r(O, 38, 0, 1, 8);
  r(O, 20, 29, 11, 17); r('#8a5238', 21, 30, 9, 16); r('#6a3c28', 25, 30, 1, 16); r('#ffc83d', 28, 38, 1, 2);
  for (const x of [7, 34]) { r(O, x, 28, 9, 9); r(lit ? '#ffe27a' : '#a8d8f0', x + 1, 29, 7, 7); r(O, x + 4, 29, 1, 7); r(O, x + 1, 32, 7, 1); r('#8a5238', x - 1, 37, 11, 2); }
  return c;
}

export function generate() {
  const T = new Uint8Array(W * H), V = new Uint8Array(W * H), reach = new Uint8Array(W * H), I = (x, y) => y * W + x, zones = [];
  for (let z = 0; z < 8; z++) {
    const [zx, zy] = zonePos(z), ox = zx * ZS, oy = zy * ZS, r = rngFrom(9001 + z * 77);
    const set = (x, y, v) => { if (x >= ox + 1 && y >= oy + 1 && x < ox + ZS - 1 && y < oy + ZS - 1) T[I(x, y)] = v; };
    // hodnotový šum
    const N = s => { const n = Math.ceil(ZS / s) + 2, a = Array.from({ length: n * n }, () => r()); return (x, y) => { const fx = x / s, fy = y / s, x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0, S = t => t * t * (3 - 2 * t), l = (p, q, t) => p + (q - p) * S(t); return l(l(a[y0 * n + x0], a[y0 * n + x0 + 1], u), l(a[(y0 + 1) * n + x0], a[(y0 + 1) * n + x0 + 1], u), v); }; };
    const n1 = N(5), n2 = N(8), n3 = N(3);
    for (let y = 0; y < ZS; y++) for (let x = 0; x < ZS; x++) {
      const e = Math.min(x, y, ZS - 1 - x, ZS - 1 - y), k = I(ox + x, oy + y);
      T[k] = e < 2 || (e < 3 && r() < .5) ? WALL : n1(x, y) * .65 + n3(x, y) * .35 > (z === 3 || z === 7 ? .56 : .6) ? WALL : n2(x, y) > .72 ? WATER : r() < .03 ? WALL : G;
      V[k] = r() * 256;
    }
    // vchod, cesta a aréna bosse
    const right = z < 3, left = z > 3, mid = 20, entry = z === 0 ? [VILLAGE.x, VILLAGE.y] : z < 4 ? [ox + 2, oy + mid] : z === 4 ? [ox + mid, oy + 2] : [ox + ZS - 3, oy + mid];
    const arena = z === 3 ? [ox + mid, oy + 30] : z === 7 ? [ox + 9, oy + mid] : right ? [ox + 30, oy + mid] : left ? [ox + 9, oy + mid] : [ox + 30, oy + mid];
    const blob = (cx, cy, R, v) => { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R + 1) set(cx + x, cy + y, v); };
    const carve = (a, b) => { let [x, y] = a; let g = 0; while ((x !== b[0] || y !== b[1]) && g++ < 400) { const dx = b[0] - x, dy = b[1] - y; if (r() < .22) { if (r() < .5) x += r() < .5 ? 1 : -1; else y += r() < .5 ? 1 : -1; } else if (r() < Math.abs(dx) / (Math.abs(dx) + Math.abs(dy))) x += Math.sign(dx); else y += Math.sign(dy); x = clamp(x, ox + 3, ox + ZS - 4); y = clamp(y, oy + 3, oy + ZS - 4); for (const [i, j] of [[0, 0], [1, 0], [0, 1]]) set(x + i, y + j, PATH); for (const [i, j] of [[-1, 0], [0, -1], [2, 0], [0, 2], [1, -1], [-1, 1]]) if (T[I(x + i, y + j)] !== PATH) set(x + i, y + j, G); } };
    const up = r() < .5, way = z === 0 ? [[ox + 20, oy + 9], [ox + 24, oy + 31]] : z === 4 || z === 3 ? [[ox + 9, oy + 14], [ox + 31, oy + 18]] : [[ox + 12 + (r() * 6 | 0), oy + (up ? 8 : 31)], [ox + 24, oy + (up ? 31 : 8)]];
    const pts = [entry, ...way, arena]; for (let i = 1; i < pts.length; i++) carve(pts[i - 1], pts[i]); carve(way[0], [way[1][0], way[0][1]]);
    blob(arena[0], arena[1], 5, PATH);
    const camp = z === 0 ? [VILLAGE.x + 2, VILLAGE.y + 1] : z < 4 ? [ox + 6, oy + mid] : z === 4 ? [ox + mid, oy + 6] : [ox + ZS - 7, oy + mid];
    blob(camp[0], camp[1], 2, PATH);
    if (z === 0) { for (let y = 12; y <= 27; y++) for (let x = 2; x <= 14; x++) set(x, y, (x + y * 3) % 7 && y > 16 && y < 22 ? PATH : G); for (const h of HOUSES) for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) T[I(h.x + x, h.y + 1 + y)] = HOUSE; carve([13, 19], way[0]); }
    // brány
    let gate = null;
    if (z === 3) { gate = [ox + mid, oy + ZS - 1]; for (let y = oy + 34; y < oy + ZS + 3; y++) for (let x = -1; x <= 1; x++) T[I(ox + mid + x, y)] = PATH; }
    zones.push({ z, ox, oy, entry, arena, camp, right, left, mid });
  }
  // průchody mezi oblastmi až po vygenerování obou stran
  for (let z = 0; z < 7; z++) {
    const Z = zones[z], tiles = [];
    if (z === 3) { for (let y = Z.oy + 34; y < Z.oy + ZS + 5; y++) for (let x = -1; x <= 1; x++) T[I(Z.ox + 20 + x, y)] = PATH; for (let x = -1; x <= 1; x++) tiles.push(I(Z.ox + 20 + x, Z.oy + ZS - 1)); }
    else { const x0 = z < 3 ? Z.ox + ZS : Z.ox; for (let x = x0 - 6; x < x0 + 6; x++) for (let y = -1; y <= 1; y++) T[I(x, Z.oy + 20 + y)] = PATH; for (let y = -1; y <= 1; y++) tiles.push(I(z < 3 ? x0 - 1 : x0, Z.oy + 20 + y)); }
    Z.gate = tiles;
  }
  // dosažitelnost, truhly a místa pro příšery
  for (const Z of zones) {
    const q = [I(...Z.entry)], dist = new Map([[q[0], 0]]), inZ = k => { const x = k % W, y = k / W | 0; return x >= Z.ox && x < Z.ox + ZS && y >= Z.oy && y < Z.oy + ZS; };
    for (let h = 0; h < q.length; h++) { const k = q[h]; for (const d of [1, -1, W, -W]) { const n = k + d; if (!dist.has(n) && inZ(n) && (T[n] === G || T[n] === PATH)) { dist.set(n, dist.get(k) + 1); q.push(n); } } }
    for (let y = 0; y < ZS; y++) for (let x = 0; x < ZS; x++) { const k = I(Z.ox + x, Z.oy + y); if ((T[k] === G || T[k] === PATH) && !dist.has(k)) T[k] = WALL; reach[k] = dist.has(k) ? 1 : 0; }
    const r = rngFrom(4242 + Z.z), far = (k, [x, y], d) => Math.hypot(k % W - x, (k / W | 0) - y) > d;
    const ok = q.filter(k => T[k] === G && far(k, Z.arena, 7) && far(k, Z.camp, 6) && !(Z.z === 0 && k % W < 17 && Math.abs((k / W | 0) - 20) < 9));
    Z.maxD = Math.max(...ok.map(k => dist.get(k))); Z.dist = dist; Z.spots = ok;
    Z.chests = []; let g = 0; while (Z.chests.length < 3 && g++ < 500) { const k = ok[r() * ok.length | 0]; if (dist.get(k) > 14 && Z.chests.every(c => Math.hypot(c % W - k % W, (c / W | 0) - (k / W | 0)) > 9) && [1, -1, W, -W].filter(d => T[k + d] === WALL || T[k + d] === WATER).length >= (g < 300 ? 1 : 0)) Z.chests.push(k); }
  }
  return { T, V, reach, zones };
}

const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export function paint({ T, V }) {
  const c = document.createElement('canvas'); c.width = W * TS; c.height = H * TS; const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), D = im.data, w = c.width, h = c.height;
  const P = LOOK.map(l => ({ g: l.g.map(hex), p: l.p.map(hex), w: l.w.map(hex), fl: l.fl.map(hex) })), kind = new Uint8Array(w * h);
  const wob = (a, b) => Math.sin(a * .31 + b * .17) * 2.2 + Math.sin(a * .13 - b * .29) * 2 + Math.sin(a * .71 + b * .53) * .9;
  const R = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const tx = clamp((x + wob(x, y)) / TS | 0, 0, W - 1), ty = clamp((y + wob(y + 91, x)) / TS | 0, 0, H - 1), t = T[ty * W + tx]; kind[y * w + x] = t === PATH || t === GATE ? 1 : t === WATER ? 3 : 0; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, kd = kind[k], z = P[zoneAt(x / TS | 0, y / TS | 0)], r = R(x, y), up = y > 1 ? kind[k - 2 * w] : kd, dn = y < h - 1 ? kind[k + w] : kd; let q;
    if (kd === 1) q = up !== 1 ? z.p[1] : r < .05 ? z.p[1] : z.p[0];
    else if (kd === 3) q = up !== 3 ? z.w[1] : (R(x >> 2, y) < .05 ? z.w[1] : z.w[0]);
    else { const big = R(x >> 1, y >> 1); q = dn === 3 || dn === 1 && r < .5 ? z.g[1] : big < .06 ? z.g[1] : big > .95 ? z.g[2] : z.g[0]; }
    const i = k * 4; D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (let k = 0; k < T.length; k++) if (T[k] === G && V[k] < 46) { const x = k % W * TS, y = (k / W | 0) * TS, l = LOOK[zoneAt(k % W, k / W | 0)], q = V[k]; g.fillStyle = l.g[1]; for (let i = 0; i < 3; i++) { const a = x + (q * (i + 3)) % 13, b = y + 3 + (q * (i + 7)) % 11; g.fillRect(a, b, 1, 2); g.fillRect(a + 2, b, 1, 2); g.fillRect(a + 1, b + 1, 1, 2); } if (q < 16) { const a = x + 4 + q % 7, b = y + 5 + q % 5; g.fillStyle = l.fl[q % 3]; g.fillRect(a - 1, b, 3, 1); g.fillRect(a, b - 1, 1, 3); g.fillStyle = '#ffc83d'; g.fillRect(a, b, 1, 1); } }
  return c;
}
export function propSet() { return LOOK.map(l => { const out = []; for (const [n, p, w] of l.props) { const c = prop(n, p); for (let i = 0; i < w; i++) out.push(c); } return out; }); }
export function mini({ T }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  for (let k = 0; k < T.length; k++) { const l = LOOK[zoneAt(k % W, k / W | 0)], t = T[k]; g.fillStyle = t === PATH ? l.p[0] : t === WATER ? l.w[0] : t === WALL ? l.props[0][1].d || l.props[0][1].b || l.props[0][1].s : t === HOUSE ? '#e8455a' : l.g[0]; g.fillRect(k % W, k / W | 0, 1, 1); }
  return c;
}
export const campSprite = lit => draw(lit ? `
.....r.....
....rrr....
....ror.r..
..r.rorrr..
..rrroorr..
..rroyoor..
...royyor..
...oyyyo...
.bbboyobbb.
bsbsbbbsbsb
.s.s.s.s.s.` : `
...........
.bbb...bbb.
bsbsbbbsbsb
.s.s.s.s.s.`, { r: '#f0503a', o: '#ff9a2d', y: '#ffe27a', b: '#8a5238', s: '#8a8498' });
export const boardSprite = () => draw(`
rrrrrrrrrrrrrr
brrrrrrrrrrrrb
bpppbpppppbppb
bpkpbpkkkpbpkb
bpkpbpppppbppb
bpppbpkkkpbpkb
bbbbbpppppbbbb
.b..........b.
.b..........b.
.b..........b.`, { r: '#c2453a', b: '#8a5238', p: '#fff0cc', k: '#a87a58' });
