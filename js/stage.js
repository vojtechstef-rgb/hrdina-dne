// Živý hrdina na obrazovkách: dýchá, vlaje mu plášť a září. Kreslí se, jen dokud je na stránce.
import * as Sp from './sprites.js';
import { cv } from './pixel.js';
import { esc } from './ui.js';
import { burning } from './view.js';
const all = new Set(); let raf = 0, last = 0;
const still = matchMedia('(prefers-reduced-motion:reduce)');
class Hero extends HTMLElement {
  connectedCallback() { const d = this.d = JSON.parse(this.dataset.h), c = document.createElement('canvas'); c.className = 'px'; this.replaceChildren(c); this.F = Sp.figure(d.look, d.gear); this.fit(); all.add(this); if (!raf) raf = requestAnimationFrame(tick); this.paint(performance.now() / 1000); }
  disconnectedCallback() { all.delete(this); }
  /** Velikost: buď pevná (k = bodů obrazovky na pixel), nebo podle místa, kam se má vejít. */
  fit() {
    const D = Math.min(3, devicePixelRatio || 1), c = this.firstChild, d = this.d; let s; if (d.k) { s = Math.round(d.k * D); this.W = d.w; this.H = d.h; c.width = d.w * s; c.height = d.h * s; c.style.width = c.width / D + 'px'; c.style.height = c.height / D + 'px'; }
    else { const b = this.getBoundingClientRect(); if (!b.width || !b.height) return; c.width = Math.round(b.width * D); c.height = Math.round(b.height * D); s = Math.max(1, Math.floor(Math.min(c.width / d.w, c.height / d.h))); this.W = Math.ceil(c.width / s); this.H = Math.ceil(c.height / s); c.style.width = c.style.height = '100%'; } this.s = s; this.bg = null;
  }
  paint(t) {
    const c = this.firstChild, g = c.getContext('2d'), { s, W, H, F, d } = this; if (!s) return void this.fit(); const x = Math.round(W / 2 + (d.x || 0)), y = H - (d.y ?? 6), hop = d.joy ? Math.max(0, Math.sin(t * 5)) * 4 : 0; g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0);
    if (d.zone !== undefined) { this.bg ||= backs.get(d.zone)?.(W, H, y) || cv(W, H); g.drawImage(this.bg, 0, 0, W * s, H * s); } else g.clearRect(0, 0, c.width, c.height);
    const shadow = (X, Y, r) => { g.fillStyle = 'rgba(28,18,48,.32)'; g.beginPath(); g.ellipse(X * s, Y * s, r * s, r * .32 * s, 0, 0, 7); g.fill(); }; if (d.trail !== undefined) return this.run(g, t, y, shadow); if (d.zone !== undefined) shadow(x, y, 9); const p = Math.floor(t * 2.4) % 4, look = d.turn && !still.matches ? ['d', 'd', 'd', 'r', 'd', 'd', 'l', 'u'][Math.floor(t / 1.6) % 8] : 'd';
    Sp.paint(g, F, look + 'i' + p, x * s, y * s, s, { t, hop, breath: Math.sin(t * 2.4) > .2 ? 1 : 0, arm: d.gear.weapon ? 1 : 0 });
    if (d.pet) { const q = Sp.petSprite(...d.pet), X = x + (d.px || 17), Y = y + 9, egg = d.pet[0] === 'egg' && !d.pet[1], b = egg ? 0 : Math.abs(Math.sin(t * 3.4)) * 2, j = egg && t % 4 < .4 ? Math.sin(t * 50) : 0; shadow(X, Y, q.c.width * .38); g.drawImage(q.l, Math.round(X - q.c.width / 2 + j) * s, Math.round(Y + 1 - q.c.height - b) * s, q.c.width * s, q.c.height * s); }
  }
  /** Hrdina běhá po scéně sem a tam a nechává za sebou oheň podle stupně série. */
  run(g, t, y, shadow) {
    const { s, W, F, d } = this, v = 46, len = W - 40; if (still.matches) t = len * .8 / v;
    const way = q => { const u = ((q * v) % (2 * len) + 2 * len) % (2 * len); return u < len ? [20 + u, 'r'] : [20 + 2 * len - u, 'l']; }, [X0, dir] = way(t), x = Math.round(X0), step = Math.floor(t * 7) % 4;
    for (let n = Math.floor(t / .19), i = n; i > n - 6; i--) {
      const q = 1 - (t - i * .19) * .95, X = way(i * .19)[0]; if (q <= 0 || q > .93) continue;
      if (d.trail) { const f = burning(d.trail)[q > .62 ? 0 : q > .3 ? 1 : 2][Math.floor(t * 11 + i * 2.7) % 6]; g.globalAlpha = Math.min(1, q * 3.5); g.drawImage(f, Math.round(X - f.width / 2) * s, Math.round(y - f.height + 2) * s, f.width * s, f.height * s); }
      else for (let k = 0; k < 4; k++) { g.globalAlpha = Math.min(1, q * 2); g.fillStyle = ['#ff9a2d', '#ffe27a', '#f0503a'][(i + k) % 3]; g.fillRect(Math.round(X + Math.sin(i * 5 + k * 2.1) * 6) * s, Math.round(y - 1 - (1 - q) * (9 + k * 6)) * s, s, s); }
    } g.globalAlpha = 1; shadow(x, y, 9); Sp.paint(g, F, dir + 'aibi'[step] + step, x * s, y * s, s, { t, hop: step % 2 ? 0 : 1, arm: d.gear.weapon ? 1 : 0 });
  }
}
function tick(now) { raf = all.size ? requestAnimationFrame(tick) : 0; if (now - last < 30 || document.hidden) return; last = now; if (still.matches) return; for (const e of all) if (e.offsetParent !== null) e.paint(now / 1000); }
/** Kulisy dodá battle.js: číslo oblasti → funkce, která ji namaluje. */
export const backs = new Map();
customElements.define('x-hero', Hero);
addEventListener('resize', () => { for (const e of all) if (!e.d.k) e.fit(); });
/** Živá postava. k = zvětšení a w × h = velikost v pixelech kresby; bez k vyplní celé místo a w × h je nejmenší výřez. */
export const heroView = (look, gear, o = {}) => `<x-hero data-h="${esc(JSON.stringify({ look, gear: Object.fromEntries(Object.entries(Sp.wearing(gear)).filter(e => e[1])), w: 58, h: 52, ...o }))}"></x-hero>`;
