// Základ kreslení: obrázky ze znaků (písmeno = pixel, barvu určuje paleta) a pár pomůcek.
export const OUT = '#2b1b2e';
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** m = levá polovina se zrcadlí, obrys se přidá sám. */
export function draw(rows, pal, { m = 0, out = OUT, w } = {}) {
  if (typeof rows === 'string') rows = rows.trim().split('\n').map(r => r.trim());
  const half = w || Math.max(...rows.map(r => r.length));
  rows = rows.map(r => { r = r.padEnd(half, '.').slice(0, half); return m ? r + [...r].reverse().join('') : r; });
  const W = rows[0].length, H = rows.length, o = out ? 1 : 0, c = cv(W + 2 * o, H + 2 * o), g = c.getContext('2d');
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && rows[y][x] !== '.';
  if (out) { g.fillStyle = out; for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x + 1, y + 1, 1, 1); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) { g.fillStyle = pal[rows[y][x]] || '#f0f'; g.fillRect(x + o, y + o, 1, 1); }
  return c;
}
export const flip = c => { const r = cv(c.width, c.height), g = r.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return r; };
export const tint = (c, col, a = 1) => { const r = cv(c.width, c.height), g = r.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, r.width, r.height); return r; };
export const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
export const dark = (c, k = .72) => hex(rgb(c).map(v => v * k));
/** Náhodné číslo 0–1 pro daný bod, pokaždé stejné. */
export const noise = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Doplní tmavý obrys kolem všeho, co je v obrázku. */
export function outline(c, col = OUT) {
  const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), D = im.data, [R, G, B] = rgb(col), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && D[(y * w + x) * 4 + 3] > 200, add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) add.push((y * w + x) * 4);
  for (const i of add) { D[i] = R; D[i + 1] = G; D[i + 2] = B; D[i + 3] = 255; } g.putImageData(im, 0, 0); return c;
}
/** Měkká kulatá záře dané barvy [r, g, b]. */
const glows = {};
export function glow(col) { const k = col.join(); return glows[k] ||= (() => { const c = cv(64, 64), x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32), a = v => `rgba(${k},${v})`; for (const [s, v] of [[0, 1], [.2, .82], [.45, .42], [.7, .14], [1, 0]]) q.addColorStop(s, a(v)); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return c; })(); }
