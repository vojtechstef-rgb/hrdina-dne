// Foto jako důkaz. Ověření je zatím místní: tmavá nebo opakovaná fotka neprojde.
// Až přibude server, stačí doplnit kontrolu obsahu do funkce verify().
import * as St from './state.js';
import { uid, dayKey } from './rules.js';
import { $, esc, sheet, closeSheet } from './ui.js';
import { sfx } from './audio.js';
const urls = new Map();
export const albumURL = p => { if (!urls.has(p.id)) urls.set(p.id, URL.createObjectURL(p.blob)); return urls.get(p.id); };
const pickFile = () => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.style.display = 'none'; i.id = 'cam'; document.getElementById('cam')?.remove(); document.body.append(i); i.onchange = () => { ok(i.files[0] || null); i.remove(); }; i.oncancel = () => { ok(null); i.remove(); }; i.click(); });
const decode = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('decode')); }; im.src = u; });
const square = (im, n) => { const c = document.createElement('canvas'); c.width = c.height = n; const s = Math.min(im.naturalWidth || im.width, im.naturalHeight || im.height), g = c.getContext('2d', { willReadFrequently: n < 20 }); g.drawImage(im, ((im.naturalWidth || im.width) - s) / 2, ((im.naturalHeight || im.height) - s) / 2, s, s, 0, 0, n, n); return c; };
export function verify(im) {
  const d = square(im, 9).getContext('2d').getImageData(0, 0, 9, 9).data, l = []; for (let i = 0; i < d.length; i += 4) l.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); const avg = l.reduce((a, b) => a + b, 0) / l.length; if (avg < 12) return { ok: false, why: 'Fotka je skoro černá. Zkus to s lepším světlem.' };
  let h = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) h += l[y * 9 + x] > l[y * 9 + x + 1] ? 1 : 0; if (Math.max(...l) - Math.min(...l) > 6 && St.S.hashes.some(o => { let n = 0; for (let i = 0; i < 64; i++) if (o[i] !== h[i]) n++; return n <= 3; })) return { ok: false, why: 'Tuhle fotku už kronika zná. Vyfoť novou, dnešní.' }; return { ok: true, h };
}
/** Vyfotí, zkontroluje a uloží. Vrátí id fotky, nebo null. */
export async function photoFlow(h) {
  const f = await pickFile(); if (!f) return null; let im; try { im = await decode(f); } catch { return retry('Tenhle obrázek neumím přečíst.', h); }
  const el = sheet(`<h2 class="center">${esc(h.name)}</h2><div class="proof"><canvas width="640" height="640"></canvas><span class="scan"></span></div><p class="center" id="pr-t">Zapisuju důkaz do kroniky…</p>`, { mid: 1, label: 'Důkaz' }), c = $('canvas', el), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  for (const n of [12, 24, 48, 96]) { g.drawImage(square(im, n), 0, 0, 640, 640); sfx('tap'); await new Promise(r => setTimeout(r, 190)); if (!el.isConnected) return null; } g.imageSmoothingEnabled = true; const full = square(im, 640); g.drawImage(full, 0, 0); await new Promise(r => setTimeout(r, 260));
  const v = verify(im); if (!v.ok) { closeSheet(); return retry(v.why, h); } const blob = await new Promise(r => full.toBlob(r, 'image/jpeg', .72)), id = uid(); try { await St.savePhoto({ id, name: h.name, day: dayKey(), at: Date.now(), blob }); } catch { closeSheet(); return retry('V telefonu není místo na další fotku.', h); }
  St.S.hashes.push(v.h); if (St.S.hashes.length > 300) St.S.hashes.shift(); $('.scan', el)?.remove(); $('.proof', el)?.insertAdjacentHTML('beforeend', '<span class="stamp">SPLNĚNO</span>'); $('#pr-t').textContent = 'Důkaz přijat.'; sfx('crit'); await new Promise(r => setTimeout(r, 950)); if (el.isConnected) closeSheet(); return id;
}
const retry = (why, h) => new Promise(ok => { let used = false; const el = sheet(`<h2>Tohle neprošlo</h2><p>${esc(why)}</p><button class="btn blue wide" id="pr-again">Vyfotit znovu</button><button class="btn plain wide" data-a="close">Teď ne</button>`, { mid: 1, close: () => { if (!used) ok(null); } }); $('#pr-again', el).onclick = e => { e.stopPropagation(); used = true; const p = photoFlow(h); closeSheet(); p.then(ok); }; });
