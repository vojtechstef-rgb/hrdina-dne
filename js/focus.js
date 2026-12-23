// Soustředěný režim: časovač, u kterého roste oheň. Počítá se podle hodin, takže funguje i po zamčení telefonu.
import * as Scene from './scene.js';
import * as St from './state.js';
import { esc } from './ui.js';
import { sfx } from './audio.js';
let tm = 0, el = null, lock = null, done = null;
const keepAwake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } };
export const active = () => !!St.S?.focus;
export function begin(h, minutes, onDone) { St.S.focus = { id: h.id, from: Date.now(), end: Date.now() + minutes * 6e4, min: minutes }; h.focus = minutes; St.saveNow(); open(h, onDone); }
export function open(h, onDone) {
  close(); done = onDone; const f = St.S.focus, prog = { now: 0, from: 0 }; el = document.createElement('div'); el.className = 'fight focus'; el.innerHTML = `<div class="scene"><canvas></canvas></div><h2>${esc(h.name)}</h2><b class="time" role="timer"></b><p>Odlož telefon. Oheň hlídám já.</p><button class="btn night" data-end>Přestat dřív</button>`; document.body.append(el); keepAwake(); Scene.start(el.querySelector('canvas'), prog);
  let sure = 0; const b = el.querySelector('[data-end]'); b.onclick = () => { if (!sure) { sure = 1; b.textContent = 'Opravdu přestat?'; setTimeout(() => { sure = 0; if (b.isConnected) b.textContent = 'Přestat dřív'; }, 3000); return; } St.S.focus = null; St.save(1); const g = done; close(); g(false); };
  const step = () => { const left = f.end - Date.now(); prog.now = Math.min(1, Math.max(0, 1 - left / (f.end - f.from))); const s = Math.max(0, Math.ceil(left / 1000)); el.querySelector('.time').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; if (left <= 0) { St.S.focus = null; const g = done; close(); sfx('win'); g(true, f); } }; step(); if (el) tm = setInterval(step, 500);
}
export function close() { clearInterval(tm); lock?.release?.().catch(() => { }); lock = null; if (el) { el.remove(); el = null; Scene.stop(); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && el) keepAwake(); });
