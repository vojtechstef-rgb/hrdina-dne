// Živý obrázek nahoře na obrazovce Dnes: oheň roste s každým splněným úkolem.
import * as Sp from './sprites.js';
import { HOUSES, house, LOOK } from './map.js';
import { petStage, rngFrom } from './rules.js';
import * as St from './state.js';
import { plan } from './village.js';
let raf = 0, parts = [], snow = null, cache = {};
const SKY = [[5, ['#3a4a8a', '#7a6ab0', '#e89a9a', '#ffd0a0']], [8, ['#5ab4f0', '#86cdf7', '#b4e4fa', '#e2f6f0']], [17, ['#4a6ac0', '#a07ac8', '#f09a8a', '#ffc87a']], [20, ['#141a44', '#1f2a5e', '#33427e', '#4a5a96']]];
export function start(c, prog, hero) {
  stop(); const g = c.getContext('2d'), d = Math.min(3, devicePixelRatio || 1), b = c.getBoundingClientRect(); c.width = b.width * d; c.height = b.height * d; const k = Math.max(1, Math.round(c.width / (b.width > 600 ? 260 : 158))), w = Math.ceil(c.width / k), h = Math.ceil(c.height / k); g.imageSmoothingEnabled = false;
  const hr = new Date().getHours(), sky = [...SKY].reverse().find(s => hr >= s[0])?.[1] || SKY[3][1], dark = hr >= 20 || hr < 5, x = St.xmas(), gy = h - 30, r = rngFrom(5);
  const base = document.createElement('canvas'); base.width = w; base.height = h; const q = base.getContext('2d'), R = (col, a, y, W, H) => { q.fillStyle = col; q.fillRect(Math.round(a), Math.round(y), W, H); };
  for (let y = 0; y < h; y++) { const t = Math.min(3, y / gy * 3.4), i = t | 0, f = t - i; for (let a = 0; a < w; a += 2) R(sky[Math.min(3, i + ((f > .75 || (f > .4 && (a / 2 + y) % 2)) ? 1 : 0))], a, y, 2, 1); }
  if (dark) { for (let i = 0; i < 46; i++) R(i % 5 ? '#c8d4ff' : '#fff6c0', r() * w, r() * gy * .7, 1, 1); q.fillStyle = '#fff2c8'; q.beginPath(); q.arc(w - 34, 30, 9, 0, 7); q.fill(); q.fillStyle = sky[1]; q.beginPath(); q.arc(w - 30, 27, 8, 0, 7); q.fill(); }
  else { q.fillStyle = hr < 8 || hr >= 17 ? '#fff0b0' : '#fff6c8'; q.beginPath(); q.arc(w - 36, hr < 8 || hr >= 17 ? gy - 26 : 28, 10, 0, 7); q.fill(); for (const [cx, cy, n] of [[30, 44, 5], [w * .55, 26, 6], [w - 70, 56, 4]]) for (let i = 0; i < n; i++) { R('#ffffffcc', cx + i * 5, cy - (i % 2) * 3, 8, 5); } }
  const hill = (o, amp, col, f) => { for (let a = 0; a < w; a++) { const y = gy - o - Math.sin(a * f) * amp - Math.sin(a * f * 2.7 + 1) * amp * .4; R(col, a, y, 1, h - y); } };
  const mix = dark ? ['#22305e', '#1f4a52'] : x ? ['#a8c4dc', '#c8dcec'] : ['#7fb8a8', '#6aae6a']; hill(18, 8, mix[0], .035); hill(7, 5, mix[1], .06);
  const G = x ? ['#eef6fc', '#d4e4f0'] : dark ? ['#3a7a4a', '#2f6a42'] : LOOK[0].g; R(G[0], 0, gy, w, h - gy); for (let i = 0; i < 130; i++) R(G[1], r() * w, gy + 1 + r() * (h - gy), 2, 1); R(G[1], 0, gy, w, 1);
  for (let a = 0; a < w; a++) { const y = gy + 13 + Math.sin(a * .05) * 2; R(x ? '#c8d8e6' : dark ? '#8a7a5a' : '#e2c48c', a, y, 1, 9); R(x ? '#b4c8da' : dark ? '#7a6a4e' : '#d4b278', a, y, 1, 1); }
  const HS = Sp.heroSprite(St.S.look, { helm: St.S.gear.helm?.rar ?? -1, armor: St.S.gear.armor?.rar ?? -1, boots: St.S.gear.boots?.rar ?? -1 }), V = plan(St.S.village, { w, h, gy, dark, x, hero: HS.di }); for (const f of V.back) f(q);
  const pal = x ? { g: '#5f9a8a', h: '#ffffff', d: '#3f7468' } : { g: '#4f9a3c', h: '#7fc24f', d: '#2f6e3a' }; const tr = Sp.prop('pine', pal), tr2 = x ? tr : Sp.prop('tree', pal);
  const put = (im, a, y) => q.drawImage(im, Math.round(a), Math.round(y - im.height)); put(tr, 44, gy + 3); put(tr2, w - 62, gy + 2); put(house(HOUSES[0], dark), -5, gy + 7); put(house(HOUSES[2], dark), w - 45, gy + 7);
  if (x) { for (const a of [-5, w - 45]) for (let i = 0; i < 9; i++) R('#ffffff', a + 10 - i / 1.9, gy + 7 - 46 + 2 + i, 28 + i, 1); }
  for (const f of V.front) f(q);
  const pet = Sp.petSprite(petStage(St.goodDays())), stage = petStage(St.goodDays()), awake = St.petAwake(), tree = Sp.iconCanvas('xmas'), gift = Sp.iconCanvas('gift');
  const fx = Math.round(w / 2 + 4), fy = gy + 20; snow ||= Array.from({ length: 44 }, () => [Math.random(), Math.random(), Math.random()]); parts = []; let last = 0, cur = prog.from ?? prog.now; const wood = Sp.draw(`bbb.....bbb\nbsbbb.bbbsb\n.bbsbbbsbb.\nsss.sss.sss`, { b: '#8a5238', s: '#8a8498' });
  const loop = t => {
    raf = requestAnimationFrame(loop); if (t - last < 40) return; last = t; cur += (prog.now - cur) * .08; g.drawImage(base, 0, 0, w * k, h * k); const D = (im, a, y, s = 1) => g.drawImage(im, Math.round(a) * k, Math.round(y - im.height * s) * k, im.width * s * k, im.height * s * k), P = (col, a, y, W, H) => { g.fillStyle = col; g.fillRect(Math.round(a) * k, Math.round(y) * k, W * k, H * k); }, glow = (a, y, r, al) => { const q2 = g.createRadialGradient(a * k, y * k, 0, a * k, y * k, r * k); q2.addColorStop(0, `rgba(255,216,96,${al})`); q2.addColorStop(1, 'rgba(255,216,96,0)'); g.fillStyle = q2; g.fillRect((a - r) * k, (y - r) * k, 2 * r * k, 2 * r * k); };
    for (const f of V.live) f(D, t, P, glow);
    if (prog.party) party(P, t, w, gy);
    if (x) { D(tree, fx + 17, gy + 13, 1.5); if ((t / 400 | 0) % 2) for (const [a, y] of [[8, 14], [16, 20], [11, 25], [20, 12]]) P('#fff6c0', fx + 17 + a * 1.2, gy + 13 - 40 + y, 1, 1); if (St.giftReady()) D(gift, fx + 25, gy + 21 + Math.round(Math.sin(t / 300)), 1); }
    const gl = 14 + cur * 34; { const G2 = g.createRadialGradient(fx * k, (fy - 5) * k, 0, fx * k, (fy - 5) * k, gl * 1.3 * k); G2.addColorStop(0, `rgba(255,190,80,${.25 + cur * .35 + Math.sin(t / 130) * .03})`); G2.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = G2; g.fillRect(0, 0, c.width, c.height); }
    D(HS[(t / 700 | 0) % 6 === 5 ? 'ri' : 'di'], fx - 36, fy + 5 + ((t / 500 | 0) % 2 ? 0 : 0)); { const bob = awake ? Math.abs(Math.sin(t / 260)) * 3 : 0; if (!awake && stage) g.globalAlpha = .65; D(pet.l, fx - 17, fy + 7 - bob); g.globalAlpha = 1; }
    D(wood, fx - 6, fy + 3); const n = cur < .01 ? .4 : 1.5 + cur * 6; for (let i = 0; i < n; i++) if (Math.random() < n - i) parts.push({ x: fx + (Math.random() - .5) * (4 + cur * 15), y: fy - 1, v: .45 + cur * .85 + Math.random() * .5, l: 1, d: .085 - cur * .04 + Math.random() * .025, s: Math.random() < cur ? 4 : cur > .3 ? 3 : 2 });
    for (const p of parts) { p.y -= p.v; p.x += (fx - p.x) * .05 + (Math.random() - .5) * .8; p.l -= p.d; P(cur < .01 ? '#8a7a80' : p.l > .72 ? '#fff0a0' : p.l > .45 ? '#ffb03d' : p.l > .22 ? '#f0602d' : '#a83a3a', p.x - p.s / 2, p.y, p.s, p.s); } parts = parts.filter(p => p.l > 0);
    if (x) for (const s of snow) { s[1] += .004 + s[2] * .005; if (s[1] > 1) s[1] = 0; P('#fff', ((s[0] + Math.sin(t / 1500 + s[2] * 9) * .02) % 1) * w, s[1] * h, s[2] > .7 ? 2 : 1, s[2] > .7 ? 2 : 1); }
  }; raf = requestAnimationFrame(loop);
}
// Ohňostroj za perfektní den.
let rockets = [];
function party(P, t, w, gy) {
  if (Math.random() < .045 && rockets.length < 4) rockets.push({ x: 20 + Math.random() * (w - 40), y: gy, top: 12 + Math.random() * 22, c: ['#ffc83d', '#ff7ab8', '#7fe0ff', '#a8f05a', '#ff8a5a'][Math.random() * 5 | 0], n: 0 });
  for (const r of rockets) { if (r.y > r.top) { r.y -= 2.4; P('#fff6c0', r.x, r.y, 1, 2); continue; } r.n++; const d = 3 + r.n * 1.1; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; if (r.n < 15 || i % 2) { P(r.n < 5 ? '#ffffff' : r.c, r.x + Math.cos(a) * d, r.y + Math.sin(a) * d + r.n * r.n * .02, r.n < 12 ? 2 : 1, r.n < 12 ? 2 : 1); if (r.n < 14) P(r.c, r.x + Math.cos(a + .2) * d * .55, r.y + Math.sin(a + .2) * d * .55, 1, 1); } } }
  rockets = rockets.filter(r => r.n < 22);
}
export const stop = () => cancelAnimationFrame(raf);
