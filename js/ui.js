// Základní stavebnice rozhraní: listy, hlášky, létající odměny.
import { ico, iconURL } from './sprites.js';
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const cap = s => s[0].toUpperCase() + s.slice(1);
let onClose = null;
export function sheet(html, { mid = 0, close, label = 'Okno' } = {}) { $('#toasts').innerHTML = ''; const v = $('#veil'), old = onClose; onClose = null; old?.(); v.className = mid ? 'mid' : ''; v.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`; v.hidden = false; onClose = close || null; return v.firstChild; }
export function closeSheet() { const v = $('#veil'); if (v.hidden) return; v.hidden = true; v.innerHTML = ''; const f = onClose; onClose = null; f?.(); flush(); }
// Oslavy jdou po jedné: další se ukáže, až když hráč zavře tu předchozí.
const queue = []; export const flow = { busy: () => false };
export const soon = (f, ms = 0) => { queue.push(f); setTimeout(flush, ms); };
let lastTap = 0, waiting = 0; document.addEventListener('pointerdown', () => { lastTap = Date.now(); }, { passive: true, capture: true });
/** Neruší uprostřed odklikávání: počká vteřinu od posledního klepnutí. */
export function flush() { clearTimeout(waiting); if (!queue.length) return; waiting = setTimeout(() => { if (!queue.length || sheetOpen() || flow.busy()) return; if (Date.now() - lastTap < 950) return flush(); queue.shift()(); }, 200); }
export const sheetOpen = () => !$('#veil').hidden;
export const title = (t, sub = '') => `<div class="row"><div class="grow"><h2>${t}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div><button class="x" data-a="close" aria-label="Zavřít">×</button></div>`;
export function toast(text, { icon, color, btn, act, ms = 2600, html, tag } = {}) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `${icon ? ico(icon, 2) : ''}<span${html ? ' class="gn"' : ''}${color ? ` style="color:${color}"` : ''}>${html || esc(text)}</span>`; if (tag) { document.querySelector(`#toasts [data-t=${tag}]`)?.remove(); t.dataset.t = tag; } if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = () => { t.remove(); act(); }; t.append(b); } const box = $('#toasts'); while (box.children.length > 1) box.firstChild.remove(); box.append(t); setTimeout(() => t.remove(), ms);
}
export function fly(from, kind, n, to) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const a = from.getBoundingClientRect(), b = $(to)?.getBoundingClientRect(); if (!b) return; const box = $('#fly');
  for (let i = 0; i < n; i++) { const im = document.createElement('img'); im.src = iconURL(kind); im.className = 'px'; im.width = 22; const x = a.left + a.width / 2 - 11, y = a.top + a.height / 2 - 11, sx = (Math.random() - .5) * 130, sy = -30 - Math.random() * 70; im.style.left = x + 'px'; im.style.top = y + 'px'; box.append(im);
    im.animate([{ transform: 'translate(0,0) scale(.4)' }, { transform: `translate(${sx}px,${sy}px) scale(1.25)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${b.left + b.width / 2 - 11 - x}px,${b.top + b.height / 2 - 11 - y}px) scale(.8)` }], { duration: 620 + i * 55 + Math.random() * 120, easing: 'ease-out', fill: 'forwards' }).onfinish = () => im.remove(); }
}
export const gains = r => `<div class="gains">${r.xp ? `<span>${ico('xp', 2)}+${Math.round(r.xp)} XP</span>` : ''}${r.coins ? `<span>${ico('coin', 2)}+${r.coins}</span>` : ''}${r.energy ? `<span>${ico('energy', 2)}+${r.energy}</span>` : ''}${r.potion ? `<span>${ico('potion', 2)}+${r.potion}</span>` : ''}</div>`;
