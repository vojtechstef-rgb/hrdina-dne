// Základní stavebnice rozhraní: listy, hlášky, létající odměny.
import { ico, itemIco, iconURL, matIcon } from './sprites.js';
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const cap = s => s[0].toUpperCase() + s.slice(1);
/** 12 300 → 12,3 tis. */
export const short = n => n < 10000 ? `${Math.floor(n)}` : n < 1e6 ? (n / 1000).toFixed(n < 1e5 ? 1 : 0).replace('.', ',') + ' tis.' : (n / 1e6).toFixed(1).replace('.', ',') + ' mil.';

// ---------- Listy ----------
let onClose = null;
export const sheetOpen = () => !$('#veil').hidden;
/** Otevře list. mid = uprostřed obrazovky, keep = jen překreslí ten otevřený (bez animace, na stejném místě). */
export function sheet(html, { mid = 0, close, label = 'Okno', keep = 0 } = {}) {
  const v = $('#veil'), y = keep && !v.hidden ? $('.sheet', v)?.scrollTop : null, old = onClose; onClose = null; old?.(); if (!keep) $('#toasts').innerHTML = '';
  v.className = mid ? 'mid' : ''; v.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`; v.hidden = false; onClose = close || null; const el = v.firstChild; if (y !== null) { el.style.animation = v.style.animation = 'none'; el.scrollTop = y; } else v.style.animation = ''; return el;
}
export function closeSheet() { const v = $('#veil'); if (v.hidden) return; v.hidden = true; v.innerHTML = ''; const f = onClose; onClose = null; f?.(); flush(); }
export const title = (t, sub = '', icon = '') => `<div class="row head">${icon}<div class="grow"><h2>${t}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div><button class="x" data-a="close" aria-label="Zavřít">×</button></div>`;

// ---------- Oslavy jdou po jedné: další se ukáže, až když je předchozí zavřená ----------
const queue = [];
export const flow = { busy: () => false };
export const soon = (f, ms = 0) => { queue.push(f); setTimeout(flush, ms); };
let lastTap = 0, waiting = 0; document.addEventListener('pointerdown', () => { lastTap = Date.now(); }, { passive: true, capture: true });
/** Neruší uprostřed odklikávání: počká vteřinu od posledního klepnutí. */
export function flush() { clearTimeout(waiting); if (!queue.length) return; waiting = setTimeout(() => { if (!queue.length || sheetOpen() || flow.busy()) return; if (Date.now() - lastTap < 950) return flush(); queue.shift()(); }, 200); }

// ---------- Hlášky ----------
/** it = kus výbavy, který se má ukázat místo ikony. */
export function toast(text, { icon, it, color, btn, act, ms = 2600, html, tag } = {}) {
  const t = document.createElement('div'), box = $('#toasts'); t.className = btn ? 'toast tap' : 'toast'; t.innerHTML = `${it ? itemIco(it, 30) : icon ? ico(icon, 2) : ''}<span${html ? ' class="gn"' : ''}${color ? ` style="color:${color}"` : ''}>${html || esc(text)}</span>`;
  if (tag) { $(`[data-t=${tag}]`, box)?.remove(); t.dataset.t = tag; } if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = () => { t.remove(); act(); }; t.append(b); }
  while (box.children.length > 1) box.firstChild.remove(); box.append(t); setTimeout(() => t.remove(), ms);
}
/** Ikonky odměn vyletí z místa klepnutí do horní lišty. */
export function fly(from, kind, n, to) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const a = from.getBoundingClientRect(), b = $(to)?.getBoundingClientRect(); if (!b?.width) return; const box = $('#fly');
  for (let i = 0; i < n; i++) { const im = document.createElement('img'); im.src = iconURL(kind); im.className = 'px'; im.width = 22; const x = a.left + a.width / 2 - 11, y = a.top + a.height / 2 - 11, sx = (Math.random() - .5) * 130, sy = -30 - Math.random() * 70; im.style.left = x + 'px'; im.style.top = y + 'px'; box.append(im);
    im.animate([{ transform: 'translate(0,0) scale(.4)' }, { transform: `translate(${sx}px,${sy}px) scale(1.25)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${b.left + b.width / 2 - 11 - x}px,${b.top + b.height / 2 - 11 - y}px) scale(.8)` }], { duration: 620 + i * 55 + Math.random() * 120, easing: 'ease-out', fill: 'forwards' }).onfinish = () => im.remove(); }
}
/** Řádek odměn: zkušenosti, coiny, lektvary, surovina. */
export const gainList = r => [['xp', r.xp && Math.round(r.xp)], ['coin', r.coins], ['potion', r.potions], [matIcon(r.tier || 1), r.mat]].filter(q => q[1]);
export const gains = (r, cls = '') => `<div class="gains ${cls}">${gainList(r).map(([i, n]) => `<span>${ico(i, 2)}+${n}</span>`).join('')}${r.heal ? `<span>${ico('heart', 2)}plné životy</span>` : ''}</div>`;
