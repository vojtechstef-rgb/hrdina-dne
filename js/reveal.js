// Otevírání truhly: světlo v barvě kvality prosvítá už předem, kus vyletí ven a po nasazení ho má hrdina hned na sobě.
import * as Sp from './sprites.js';
import { AURA, halo } from './figure.js';
import { cv, dark, glow, noise, tint } from './pixel.js';
import { backs } from './stage.js';
import { sfx, haptic } from './audio.js';
import { esc } from './ui.js';
const OUT = '#2b1b2e', slow = matchMedia('(prefers-reduced-motion:reduce)');
/** Barva světla podle kvality: brak nesvítí skoro vůbec. */
const LIGHT = [[150, 140, 130], [235, 226, 206], [120, 220, 110], AURA[3], AURA[4], AURA[5]], BITS = [['#8a7f74', '#6b625a'], ['#fff6e0', '#d9d2c4'], ['#b8f58a', '#4db84a'], ['#d8efff', '#6eb4ff'], ['#f4e0ff', '#be60ff', '#8a3fe0'], ['#fff6c0', '#ffd23e', '#ff9a2d']];
// Truhly podle druhu: [světlá, střední, tmavá, kov, stín kovu, drahokam]
const KIND = [['#d89a5a', '#a86a3c', '#74462c', '#c6ccda', '#7d8398', '#ffd23e'], ['#ffe58a', '#f2b53c', '#b87620', '#fff6d0', '#d18e25', '#ff5a6a'], ['#a678f4', '#6a3fc8', '#40247e', '#ffd860', '#c08a24', '#7ff0ff'], ['#ff7a7a', '#d8344a', '#94203a', '#a8f05a', '#3a9a3a', '#fff6e0']];
const arts = {}, W0 = 30, H0 = 32;
/** Truhla 26 bodů široká, zavřená nebo otevřená. Druh 3 je vánoční dárek. */
export function chestArt(kind, open) {
  return arts[kind + (open ? 'o' : '')] ||= (() => {
    const c = cv(W0, H0), g = c.getContext('2d'), [L, M, D, A, B, G] = KIND[kind], px = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x + 2, y, w, h); }, top = 17;
    px(M, 0, top, 26, 13); px(L, 0, top, 26, 2); px(D, 0, 27, 26, 3); for (const y of [21, 24]) px(D, 1, y, 24, 1); for (const [x, y] of [[4, 19], [15, 22], [9, 25], [20, 19]]) px(L, x, y, 3, 1); px(D, 25, top, 1, 13);
    if (!open) { const row = [7, 3, 1, 1, 0, 0, 0, 0, 0]; row.forEach((q, i) => { const y = top - 9 + i; px(i < 2 ? L : i < 6 ? M : D, q, y, 26 - q * 2, 1); px(L, q, y, 2, 1); px(D, 25 - q, y, 1, 1); }); px(L, 8, 9, 8, 1); px(D, 3, 13, 20, 1); px(OUT, 0, top - 1, 26, 1); }
    else { const row = [5, 2, 1, 0, 0, 0, 0]; row.forEach((q, i) => { const y = 5 + i; px(i < 2 ? M : D, q, y, 26 - q * 2, 1); px(L, q, y, 2, 1); }); px(dark(D, .6), 2, 8, 22, 6); px(dark(D, .4), 0, 13, 26, 4); px(OUT, 0, 12, 26, 1); }
    for (const x of [3, 20]) { px(A, x, open ? top : 9, 3, open ? 13 : 21); px(B, x + 2, open ? top : 9, 1, open ? 13 : 21); if (open) { px(A, x, 5, 3, 3); px(B, x + 2, 5, 1, 3); } else px(OUT, x, top - 1, 3, 1); }
    if (kind === 3) { px(A, 11, open ? top : 8, 4, open ? 13 : 22); px(B, 14, open ? top : 8, 1, open ? 13 : 22); if (!open) for (const [x, y, w, h] of [[7, 4, 5, 4], [14, 4, 5, 4], [11, 5, 4, 3]]) { px(A, x, y, w, h); px(B, x, y + h - 1, w, 1); } }
    else { const y = open ? top : 14; px(A, 10, y, 6, 7); px(B, 10, y + 6, 6, 1); px(OUT, 12, y + 2, 2, 3); px(G, 12, y + 2, 2, 1); }
    // obrys kolem celé kresby
    const I = g.getImageData(0, 0, W0, H0).data, on = (x, y) => x >= 0 && y >= 0 && x < W0 && y < H0 && I[(y * W0 + x) * 4 + 3] > 0; g.fillStyle = OUT; for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1); return c;
  })();
}
const ease = p => 1 - (1 - p) ** 3, back = p => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;

/** Scéna s hrdinou a truhlou. Události: „pop“ = kus je venku, „worn“ = hrdina ho má na sobě. */
class Loot extends HTMLElement {
  connectedCallback() {
    this.d = JSON.parse(this.dataset.h); this.c = document.createElement('canvas'); this.replaceChildren(this.c); this.t = 0; this.pop = this.wear0 = 0; this.bits = []; this.addEventListener('click', () => { if (!this.pop) this.t = Math.max(this.t, this.wait - .05); });
    let last = 0; const loop = now => { this.raf = requestAnimationFrame(loop); if (!this.s) { if (!this.clientWidth) return; this.fit(); last = now; } const dt = Math.min(.05, (now - last) / 1000); last = now; this.step(dt); this.paint(); }; this.raf = requestAnimationFrame(loop);
  }
  fit() {
    const { d, c } = this, D = Math.min(3, devicePixelRatio || 1), s = this.s = Math.round(3 * D), w = this.clientWidth, h = this.clientHeight;
    this.W = Math.ceil(w * D / s); this.H = Math.ceil(h * D / s); c.width = this.W * s; c.height = this.H * s; c.style.width = c.width / D + 'px'; c.style.height = c.height / D + 'px'; this.low = cv(this.W, this.H); this.F = Sp.figure(d.look, d.gear); this.wait = [.55, .6, .75, 1, 1.45, 1.9][d.it.rar]; this.item = Sp.itemCanvas(d.it); this.ring = d.it.rar > 3 ? halo(this.item, AURA[d.it.rar], d.it.rar - 3) : null;
    const gy = this.H - 13, bg = this.bg = cv(this.W, this.H), g = bg.getContext('2d'); g.drawImage(backs.get(d.zone || 0)?.(this.W, this.H, gy + 3) || bg, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#4c4a8c'; g.fillRect(0, 0, this.W, this.H); g.fillStyle = '#8a86b8'; g.fillRect(0, 0, this.W, this.H); this.gy = gy; if (slow.matches) this.t = this.wait - .02;
  }
  disconnectedCallback() { cancelAnimationFrame(this.raf); }
  burst(x, y, n, v, up = 20) { const col = BITS[this.d.it.rar]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (.25 + Math.random()); this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - up, l: .4 + Math.random() * .7, c: col[Math.random() * col.length | 0], b: this.d.it.rar > 3 && Math.random() < .3 ? 2 : 1 }); } }
  get cx() { return Math.round(this.W * .7); } get hx() { return Math.round(this.W * .27); }
  step(dt) {
    const q = this.d.it.rar; this.t += dt; if (!this.pop && this.t >= this.wait) { this.pop = this.t; this.burst(this.cx, this.gy - 13, [6, 10, 16, 24, 44, 70][q], [26, 34, 46, 56, 76, 92][q]); this.shake = [0, 0, 1, 1.6, 3, 4.5][q]; sfx(['junk', 'part', 'loot', 'chest', 'epic', 'legend'][q]); if (q > 2) haptic(); this.dispatchEvent(new Event('pop')); }
    if (this.wear0 && !this.on && this.t - this.wear0 > .38) { this.on = this.t; this.F = Sp.figure(this.d.look, this.next); this.burst(this.hx, this.gy - 10, 18 + q * 8, 50 + q * 8); sfx(q > 3 ? 'win' : 'loot'); haptic(); this.dispatchEvent(new Event('worn')); }
    if (this.pop && q > 2 && Math.random() < dt * (q - 1) * 5) this.bits.push({ x: this.cx + (Math.random() - .5) * 26, y: this.gy - 12, vx: 0, vy: -14 - Math.random() * 16, l: 1 + Math.random() * .6, c: BITS[q][Math.random() * BITS[q].length | 0], b: 1, up: 1 });
    this.shake = Math.max(0, (this.shake || 0) - dt * 9); for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; if (!b.up) { b.vy += 120 * dt; if (b.y > this.gy + 4) { b.y = this.gy + 4; b.vy *= -.35; b.vx *= .6; } } b.l -= dt; } this.bits = this.bits.filter(b => b.l > 0);
  }
  /** Hrdina si kus vezme na sebe. */
  wear(gear) { if (!this.pop) this.step(9); this.next = gear; this.wear0 = this.t; }
  paint() {
    const { c, s, W, H, gy, t, d, low } = this, g = c.getContext('2d'), q = d.it.rar, col = LIGHT[q], cx = this.cx, hx = this.hx, po = this.pop ? t - this.pop : 0, r = low.getContext('2d'), wear = this.wear0 ? Math.min(1, (t - this.wear0) / .38) : 0, sh = this.shake ? Math.round((Math.random() - .5) * this.shake) * s : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(this.bg, 0, 0, W * s, H * s); g.setTransform(1, 0, 0, 1, sh, sh);
    // světlo: před otevřením jen prosvítá škvírou, potom paprsky a sloup
    r.setTransform(1, 0, 0, 1, 0, 0); r.clearRect(0, 0, W, H); r.globalCompositeOperation = 'lighter'; const css = `rgb(${col})`, lead = this.pop ? 0 : Math.max(0, t / this.wait) ** 2, k = this.pop ? Math.min(1, po * 4) * (this.on ? Math.max(.25, 1 - (t - this.on)) : 1) : 0, iy = this.pop ? Math.max(gy - 20 - 24 * ease(Math.min(1, po / .5)), this.item.height / 2 + 4) : gy - 14, pw = [.12, .3, .45, .7, 1, 1.15][q];
    if (lead) { r.globalAlpha = lead * pw * .9; r.drawImage(glow(col), cx - 30, gy - 42, 60, 60); }
    if (k) { if (q > 1) { r.save(); r.translate(cx, iy); const n = q > 3 ? 12 : 9; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * .35, w = (.1 + (i % 2) * .05) * (q > 3 ? 1.25 : 1); r.globalAlpha = .16 * pw * k; r.fillStyle = css; r.beginPath(); r.moveTo(0, 0); r.lineTo(Math.cos(a - w) * 90, Math.sin(a - w) * 90); r.lineTo(Math.cos(a + w) * 90, Math.sin(a + w) * 90); r.fill(); } r.restore(); } if (q > 2) { const bw = q > 3 ? 13 : 9; for (const [w, a] of [[bw, .16], [bw * .62, .2], [bw * .3, .3]]) { r.globalAlpha = a * k * pw * (.9 + Math.sin(t * 7) * .1); r.fillStyle = css; r.fillRect(Math.round(cx - w), 0, Math.round(w * 2), gy - 12); } } const R = (q > 3 ? 40 : 30) * (1 + Math.sin(t * 3) * .04); r.globalAlpha = .62 * k * pw; r.drawImage(glow(col), cx - R, iy - R, R * 2, R * 2); }
    if (this.on) { const a = Math.max(0, 1 - (t - this.on) / 1.1); r.globalAlpha = a * .9; const R = 26 + (1 - a) * 22; r.drawImage(glow(q > 2 ? col : [255, 246, 224]), hx - R, gy - 10 - R, R * 2, R * 2); }
    g.globalCompositeOperation = 'lighter'; g.drawImage(low, 0, 0, W * s, H * s); g.globalCompositeOperation = 'source-over';
    // truhla: poskakuje čím dál víc
    const A = chestArt(d.kind || 0, !!this.pop), ph = t / this.wait, hop = this.pop ? po < .12 ? 2 : 0 : Math.max(0, Math.sin(ph * ph * 22)) * (1 + ph * 3.2), tilt = this.pop ? 0 : Math.sin(ph * ph * 44) * .05 * ph; shadow(g, s, cx, gy + 1, 14, .4); g.save(); g.translate(cx * s, (gy + 2 - hop) * s); g.rotate(tilt); g.drawImage(A, -15 * s, -31 * s, 30 * s, 32 * s); if (this.pop && q > 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .75 * pw * (this.on ? .5 : 1); g.fillStyle = css; g.fillRect(-12 * s, -18 * s, 24 * s, 3 * s); g.globalAlpha = 1; } g.restore();
    // hrdina
    const joy = (this.on ? t - this.on < 1.3 : q > 3 && this.pop && po < 1.2) ? Math.abs(Math.sin(t * 9)) * 4 : 0, flash = this.on && t - this.on < .14, key = (this.on || (this.pop && po > .25 && q > 3) ? 'd' : 'r') + 'i' + Math.floor(t * 2.4) % 4; shadow(g, s, hx, gy + 1, 9, .38); Sp.paint(g, this.F, key, hx * s + sh, (gy + 2) * s + sh, s, { t, hop: joy, breath: Math.sin(t * 2.4) > .2 ? 1 : 0, hit: flash ? 1 : 0, arm: this.F.G.weapon ? 1 : 0 }); g.setTransform(1, 0, 0, 1, sh, sh);
    // kus výbavy: vyletí, vznáší se a při nasazení přiletí k hrdinovi
    if (this.pop && !this.on) { const p = Math.min(1, po / .5), z = Math.max(.2, back(p)) * (1 - wear * .45), bob = p < 1 ? 0 : Math.round(Math.sin(t * 2.6) * 2), x = cx + (hx - cx) * ease(wear), y = iy + bob + (gy - 11 - iy) * wear - Math.sin(wear * 3.14) * 16, I = this.item, w = I.width * z, h = I.height * z, put = (q, a) => { g.globalAlpha = a; g.drawImage(q, Math.round((x - w / 2) * s), Math.round((y - h / 2) * s), Math.round(w * s), Math.round(h * s)); g.globalAlpha = 1; }; if (this.ring) put(this.ring, .65 + Math.sin(t * 5) * .25); put(po < .1 ? this.white ||= tint(I, '#ffffff') : I, 1); if (q > 2 && !wear) for (let i = 0; i < q; i++) { const u = t * .8 + i * .37, n = Math.floor(u), a = Math.sin((u - n) * 3.14); star(g, s, x + (noise(n * 7 + i, 3) - .5) * (I.width + 10), y + (noise(n, i * 9 + 1) - .5) * (I.height + 8), a, BITS[q][1]); } }
    for (const b of this.bits) { g.globalAlpha = Math.min(1, b.l * 3); g.fillStyle = b.c; g.fillRect(Math.round(b.x) * s, Math.round(b.y) * s, b.b * s, b.b * s); } g.globalAlpha = 1;
    if (this.pop && po < .16 && q > 1) { g.globalAlpha = (1 - po / .16) * [0, 0, .3, .5, .75, .9][q]; g.fillStyle = q > 2 ? css : '#ffffff'; g.fillRect(-9 * s, -9 * s, (W + 18) * s, (H + 18) * s); g.globalAlpha = 1; }
  }
}
const shadow = (g, s, x, y, r, a) => { g.fillStyle = `rgba(12,8,30,${a})`; g.beginPath(); g.ellipse(x * s, y * s, r * s, r * .3 * s, 0, 0, 7); g.fill(); };
function star(g, s, x, y, a, col) { if (a <= .05) return; const X = Math.round(x) * s, Y = Math.round(y) * s; g.globalAlpha = a; g.fillStyle = col; g.fillRect(X - s, Y, s * 3, s); g.fillRect(X, Y - s, s, s * 3); if (a > .7) { g.fillRect(X - 2 * s, Y, s * 5, s); g.fillRect(X, Y - 2 * s, s, s * 5); } g.fillStyle = '#ffffff'; g.fillRect(X, Y, s, s); g.globalAlpha = 1; }
customElements.define('x-loot', Loot);
/** Scéna s truhlou. o: { look, gear, it, kind, zone } */
export const lootView = o => `<x-loot data-h="${esc(JSON.stringify({ ...o, gear: Object.fromEntries(Object.entries(Sp.wearing(o.gear)).filter(e => e[1])), it: { slot: o.it.slot, tier: o.it.tier, rar: o.it.rar, icon: o.it.icon } }))}"></x-loot>`;
