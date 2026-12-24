// Přehrání automatického souboje (podzemí, denní boss, přátelé) a kulisy k němu.
import * as Sp from './sprites.js';
import { LOOK, pool } from './map.js';
import * as P from './props.js';
import { cv, mix, dark, noise } from './pixel.js';
import { rngFrom } from './rules.js';
import { glow, isWinter } from './view.js';
import { sfx } from './audio.js';
import { backs } from './stage.js';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Kulisa: krajina dané oblasti, nebo kamenná chodba s loučemi (cave). gy = kde začíná zem. */
export function backdrop(w, h, zone, cave, gy = Math.round(h * .5)) {
  const c = cv(w, h), g = c.getContext('2d'), L = LOOK[cave ? 7 : zone], r = rngFrom(31 + zone * 7), px = (col, x, y, a = 1, b = 1) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); }, inside = cave || zone === 3 || zone === 7;
  if (inside) { const C = L.cliff || LOOK[3].cliff; for (let y = 0; y < gy; y += 6) for (let x = -(y / 6 % 2) * 5; x < w; x += 11) { const n = noise(x, y), b = n < .2 ? C[2] : n > .85 ? C[1] : C[0]; px(dark(b, .62 + .3 * y / gy), x, y, 11, 6); px(dark(C[2], .5 + .3 * y / gy), x, y + 5, 11, 1); px(dark(C[2], .5 + .3 * y / gy), x + 10, y, 1, 6); } px(dark(C[2], .55), 0, gy - 1, w, 2); }
  else {
    const top = mix(L.sky, '#1c2a6a', zone === 6 ? .3 : .18), low = mix(L.sky, zone === 6 ? '#ff8a3d' : '#ffffff', .5), S = [0, 1, 2, 3, 4].map(i => mix(top, low, i / 4)); for (let y = 0; y < gy; y++) { const t = Math.min(3.99, y / gy * 4), i = t | 0; for (let x = 0; x < w; x++) px(S[i + ((t - i) * 16 > BAYER[(y % 4) * 4 + x % 4] + .5 ? 1 : 0)], x, y); }
    if (zone !== 6) for (const [cx, cy, n] of [[w * .1, h * .09, 5], [w * .56, h * .05, 6], [w * .82, h * .17, 4]]) for (let i = 0; i < n; i++) px(mix(low, '#ffffff', .6), cx + i * 4, cy - Math.sin(i / (n - 1) * 3.14) * 4, 7, 5);
    for (const [o, am, f, t] of [[16, 6, .07, .55], [7, 4, .11, .25]]) for (let x = 0; x < w; x++) { const y = gy - o - Math.sin(x * f + zone * 2) * am; px(mix(dark(L.g[1], .8), low, t), x, y, 1, gy - y); }
  }
  for (let y = gy; y < h; y++) for (let x = 0; x < w; x++) { const n = noise(x >> 2, y >> 1), q = noise(x, y * 3); px(n < .28 ? L.g[1] : n > .82 || q < .04 ? L.g[2] : L.g[0], x, y); } px(L.g[3], 0, gy, w, 1);
  const T = [...new Set((inside ? pool(zone === 3 && !cave ? 3 : 7).trees : pool(zone, zone === 0 && isWinter()).trees).map(t => t.c))]; if (!inside) for (let i = 0; i < 5; i++) { const t = T[(i * 2 + 1) % T.length], x = i * w / 4 + (r() - .5) * 8, y = gy + 2 + r() * 3; px('rgba(28,18,48,.25)', x - t.width * .3, y - 2, t.width * .7, 3); g.drawImage(t, Math.round(x - t.width / 2), Math.round(y - t.height)); }
  else for (const x of [w * .04, w * .96]) { const t = T[0]; g.drawImage(t, Math.round(x - t.width / 2), gy + 8 - t.height); }
  g.fillStyle = L.p[1]; g.beginPath(); g.ellipse(w / 2, gy + (h - gy) * .47, w * .56, (h - gy) * .3 + 1.5, 0, 0, 7); g.fill(); g.fillStyle = L.p[0]; g.beginPath(); g.ellipse(w / 2, gy + (h - gy) * .45, w * .55, (h - gy) * .3, 0, 0, 7); g.fill(); for (let i = 0; i < 40; i++) { const a = r() * 6.28, q = r() ** .5; px(i % 2 ? L.p[2] : L.p[1], w / 2 + Math.cos(a) * w * .5 * q, gy + (h - gy) * .45 + Math.sin(a) * (h - gy) * .26 * q, 2); }
  for (let i = 0; i < 16; i++) { const x = r() * w, y = i % 2 ? gy + 4 + r() * 5 : h - 1 - r() * 7; px(L.tuft[0], x, y - 3, 1, 3); px(L.tuft[1], x + 1, y - 4, 1, 4); px(L.tuft[0], x + 2, y - 2, 1, 2); if (r() < .4) px(L.fl[i % L.fl.length], x + 4, y - 2, 2, 2); }
  if (inside) { const lamps = [w * .22, w * .78], n = cv(w, h), q = n.getContext('2d'); q.fillStyle = cave ? 'rgb(120,104,166)' : 'rgb(150,144,200)'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'lighten'; for (const x of lamps) q.drawImage(glow([255, 214, 150]), x - w * .5, gy * .5 - w * .5, w, w); g.globalCompositeOperation = 'multiply'; g.drawImage(n, 0, 0); g.globalCompositeOperation = 'source-over'; c.lamps = lamps.map(x => [Math.round(x), Math.round(gy * .56)]); for (const [x, y] of c.lamps) { px('#2b1b2e', x - 2, y, 5, 8); px('#8a5238', x - 1, y, 3, 7); } }
  c.gy = gy; return c;
}
for (let z = 0; z < 8; z++) backs.set(z, (w, h, y) => backdrop(w, h, z, 0, y - 15));
const pics = {};
/** Malý obrázek soupeře na pozadí jeho oblasti. */
export function foePic(sprite, zone, { cave, key, w = 56, h = 50, k = 2, dim } = {}) {
  return pics[key + (dim ? '-' : '')] ||= (() => { const c = backdrop(w, h, zone, cave, Math.round(h * .55)), g = c.getContext('2d'), y = h - 7; g.fillStyle = 'rgba(28,18,48,.32)'; g.beginPath(); g.ellipse(w / 2, y, sprite.width * .4, 3, 0, 0, 7); g.fill(); g.drawImage(dim ? Sp.tint(sprite, '#1c1230', .86) : sprite, Math.round((w - sprite.width) / 2), y + 1 - sprite.height); return `<img class="px pic" src="${c.toDataURL()}" width="${w * k}" height="${h * k}" alt="">`; })();
}

/** a, b: { hp, now } a k tomu buď fig (postava s výbavou), nebo img a hit (příšera); log z rules.fight. Skončí po přehrání nebo přeskočení. */
export function play(el, a, b, log, zone, cave) {
  const c = el.querySelector('canvas'), g = c.getContext('2d'), D = Math.min(3, devicePixelRatio || 1), box = c.getBoundingClientRect(); c.width = Math.round(box.width * D); c.height = Math.round(box.height * D); const k = Math.max(2, Math.round(c.width / 98)), w = Math.ceil(c.width / k), h = Math.ceil(c.height / k), art = cv(w, h), q = art.getContext('2d'), bg = backdrop(w, h, zone, cave), fy = bg.gy + Math.round((h - bg.gy) * .5), fire = bg.lamps && P.flames(7, 10); g.imageSmoothingEnabled = q.imageSmoothingEnabled = false;
  const F = [a, b], X0 = [w * .27, w * .73], bars = el.querySelectorAll('.hpb'); let hp = [a.now ?? a.hp, b.now ?? b.hp], i = -1, t0 = 0, sp = 1, done = false, over = false, fl = [0, 0], parts = [], tx = [], raf = 0, shake = 0, end0 = 0, hit = false, lt = 0;
  const set = () => hp.forEach((v, n) => { bars[n].firstElementChild.style.width = 100 * v / F[n].hp + '%'; bars[n].lastElementChild.textContent = Math.ceil(v); }), puff = (x, y, col, n, v) => { for (let j = 0; j < n; j++) { const an = Math.random() * 6.28, s = v * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(an) * s, vy: Math.sin(an) * s - 20, l: .3 + Math.random() * .4, c: col[Math.random() * col.length | 0] }); } }; set();
  return new Promise(end => {
    const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); if (log.length) { hp = log.at(-1).hp; set(); } end(); }; el.querySelector('[data-skip]').onclick = finish; const sb = el.querySelector('[data-speed]'); sb.onclick = () => { sp = sp === 1 ? 2.6 : 1; sb.classList.toggle('green', sp > 1); };
    const step = 500, loop = t => {
      raf = requestAnimationFrame(loop); const dt = Math.min(50, t - lt || 16) * sp; lt = t; t0 += dt; if (over) { end0 += dt; if (end0 > 1300) return finish(); } else if (i < 0 ? t0 > 650 : t0 > step) { i++; t0 = 0; hit = false; if (i >= log.length) { over = true; const x = hp[0] <= 0 ? 0 : 1; puff(X0[x], fy - 8, ['#fff6e0', '#c9c3d4', '#8a8498'], 26, 80); sfx('die'); } }
      const e = over ? null : log[i], p = e ? Math.min(1, t0 / (step * .72)) : 0, lunge = e ? Math.sin(p * Math.PI) : 0, T = t / 1000;
      if (e && p > .45 && !hit) { hit = true; const o = 1 - e.t, x = X0[o]; hp = e.hp; set(); if (e.miss) tx.push({ x, y: fy - 28, s: 'vedle', c: '#c9c3d4', t: 0 }); else { fl[o] = 130; shake = e.c ? 4 : 1.6; sfx(e.c ? 'crit' : 'hit'); tx.push({ x: x + Math.random() * 8 - 4, y: fy - 28, s: e.dmg, c: e.c ? '#ffd23e' : '#fff6e0', t: 0, b: e.c }); puff(x, fy - 10, e.c ? ['#ffd23e', '#fff6e0', '#ff9a2d'] : ['#fff6e0', '#ffd23e'], e.c ? 16 : 7, e.c ? 90 : 60); } }
      shake = Math.max(0, shake - dt * .02); q.drawImage(bg, 0, 0); if (fire) for (const [x, y] of bg.lamps) { q.drawImage(fire[Math.floor(T * 10 + x) % 6], x - 4, y - 10); q.globalCompositeOperation = 'lighter'; q.globalAlpha = .3 + Math.sin(T * 9 + x) * .04; q.drawImage(glow([255, 170, 80]), x - 26, y - 34, 53, 53); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; }
      F.forEach((f, n) => {
        const lost = over && hp[n] <= 0, won = over && !lost, white = fl[n] > 0 && Math.floor(fl[n] / 45) % 2 === 0, im = white ? f.hit : f.img, d = n ? -1 : 1, x = X0[n] + (e?.t === n ? lunge * d * w * .27 : 0) - (fl[n] > 0 ? d * 2 : 0), hop = won ? Math.abs(Math.sin(T * 9)) * 5 : e?.t === n ? lunge * 4 : 0, br = !hop && Math.sin(T * 3.4 + n * 2) > .3 ? 1 : 0, y = fy + 6 - hop + (lost ? Math.min(6, end0 / 50) : 0);
        const al = lost ? Math.max(0, 1 - end0 / 500) : 1; q.fillStyle = 'rgba(28,18,48,.32)'; q.globalAlpha = al; q.beginPath(); q.ellipse(x, fy + 6, im ? im.width * .38 : 9, 3, 0, 0, 7); q.fill();
        if (im) q.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height + br), im.width, im.height - br);
        else { const hitting = e?.t === n && p > .18 && p < .72, u = (p - .18) / .54, turn = hitting ? d * (-1.5 + u * 2.3) + (n ? Math.PI : 0) : null; Sp.paint(q, f.fig, (n ? 'l' : 'r') + 'i' + Math.floor(T * 5 + n) % 4, Math.round(x), Math.round(y), 1, { t: T, hit: white, turn, alpha: al }); if (hitting && u > .25) { q.strokeStyle = f.fig.wp.rar > 2 ? Sp.TRIM[f.fig.wp.rar][0] : '#fff6e0'; q.lineWidth = 2; q.beginPath(); const c0 = turn - d * .9, c1 = turn; q.arc(x, y - 9, 12 + f.fig.wp.len * .55, Math.min(c0, c1), Math.max(c0, c1)); q.stroke(); } } q.globalAlpha = 1;
      });
      fl = fl.map(v => Math.max(0, v - dt)); for (const u of parts) { u.x += u.vx * dt / 1000; u.y += u.vy * dt / 1000; u.vy += .16 * dt; u.l -= dt / 1000; q.fillStyle = u.c; q.fillRect(Math.round(u.x), Math.round(u.y), 1, 1); } parts = parts.filter(u => u.l > 0);
      const sx = Math.round((Math.random() - .5) * shake) * k, sy = Math.round((Math.random() - .5) * shake) * k; g.drawImage(art, sx, sy, w * k, h * k); g.textAlign = 'center'; g.lineJoin = 'round'; for (const u of tx) { u.t += dt / 1000; g.font = `${(u.b ? 15 : 11) * k}px Jersey10`; g.lineWidth = k * 1.6; g.strokeStyle = '#2b1b2e'; g.globalAlpha = Math.min(1, Math.max(0, (1 - u.t) * 2.5)); const y = (u.y - (1 - (1 - Math.min(1, u.t)) ** 3) * 16) * k; g.strokeText(u.s, u.x * k, y); g.fillStyle = u.c; g.fillText(u.s, u.x * k, y); } g.globalAlpha = 1; tx = tx.filter(u => u.t < 1);
    }; raf = requestAnimationFrame(loop);
  });
}
