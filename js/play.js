// Svět na obrazovce: ovládání, mapa a hlášky nad ním.
import * as R from './rules.js';
import * as M from './map.js';
import * as St from './state.js';
import { S } from './state.js';
import * as World from './world.js';
import * as View from './view.js';
import { sfx } from './audio.js';
import { $, esc, title, toast, sheetOpen, closeSheet } from './ui.js';
import { A, views, open, hud, nav, awards, ico, pl, mobImg } from './core.js';
import { lootSheet } from './items.js';
const { w } = World, el = () => $('#world'); let near = null, tick = 0;

views.svet = {
  draw(m, keep) {
    if (keep && World.isRunning()) return; const c = el(); m.hidden = true; c.hidden = false; c.innerHTML = `<canvas></canvas><button class="goal" data-a="map"></button><button class="btn night sq wmap" data-a="map" aria-label="Mapa">${ico('map', 2)}</button><div class="wshops">${[['smith', 'anvil', 'Kovář'], ['magic', 'cauldron', 'Čaroobchod'], ['shop', 'bag', 'Kupec'], ['pets', 'paw', 'Zvěřinec']].map(([k, i, n]) => `<button class="sk" data-a="shop:${k}" aria-label="${n}">${ico(i, 2)}</button>`).join('')}</div><div class="wdo"></div><button class="btn night wauto" data-a="auto">Auto</button><div class="wact">${Object.entries(World.SKILLS).map(([k, s]) => `<button class="sk" data-a="sk:${k}" aria-label="${s.name}">${ico(s.icon, 3)}<i></i></button>`).join('')}<button class="sk" data-a="drink" aria-label="Lektvar">${ico('potion', 3)}<small></small></button></div>`;
    const v = $('canvas', c); View.setQuality(S.set.q ?? 2); World.start(v); World.setHudTop(66); joystick(v); if (!S.seen.move) c.insertAdjacentHTML('beforeend', `<div class="tip">${ico('hero', 2)}Táhni prstem kamkoli</div>`); clearInterval(tick); tick = setInterval(cool, 120); over(); if (sheetOpen()) World.pause(true);
  },
  leave() { clearInterval(tick); World.stop(); S.set.q = View.info().quality; const c = el(); c.hidden = true; c.innerHTML = ''; near = null; $('#main').hidden = false; awards(); },
};
/** Tlačítka nad světem podle toho, kde hrdina je a co umí. */
function over() {
  const c = el(); if (c.hidden || !w.hero) return; const town = w.zone < 0; c.classList.toggle('town', town); for (const n in World.SKILLS) $(`[data-a="sk:${n}"]`, c).hidden = town || !World.has(n); $('.wact small', c).textContent = S.potions; $('.wact [data-a=drink]', c).hidden = town; $('.wauto', c).hidden = town; $('.wauto', c).classList.toggle('on', World.input.auto); hud();
}
function cool() { const c = el(); if (!World.isRunning()) return; c.classList.toggle('duel', !!w.foe && !w.foe.dead); for (const n in World.SKILLS) $(`[data-a="sk:${n}"] i`, c).style.height = 100 * World.cds[n] / World.SKILLS[n].cd + '%'; }
/** Joystick vznikne tam, kde prst dopadne. Krátké klepnutí v městečku otevře dům. */
function joystick(c) {
  let id = null, ox = 0, oy = 0, j = null, t0 = 0, far = 0; const I = World.input, box = el(), end = e => { if (e.pointerId !== id) return; id = null; I.dx = I.dy = 0; j?.remove(); j = null; if (e.type === 'pointerup' && far < 9 && performance.now() - t0 < 350) { const b = c.getBoundingClientRect(), p = World.tapAt(e.clientX - b.left, e.clientY - b.top); if (p) visit(p); } };
  c.onpointerdown = e => { if (id !== null) return; id = e.pointerId; try { c.setPointerCapture(id); } catch { } const b = box.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; t0 = performance.now(); far = 0; j = document.createElement('div'); j.className = 'joy'; j.innerHTML = '<i></i>'; j.style.left = ox - b.left + 'px'; j.style.top = oy - b.top + 'px'; box.append(j); };
  c.onpointermove = e => {
    if (e.pointerId !== id) return; const b = box.getBoundingClientRect(); let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy), m = Math.min(l, 44); far = Math.max(far, l); if (l > 74) { ox += dx * (1 - 74 / l); oy += dy * (1 - 74 / l); j.style.left = ox - b.left + 'px'; j.style.top = oy - b.top + 'px'; }
    if (l > 6) { I.dx = dx / l * Math.min(1, l / 34); I.dy = dy / l * Math.min(1, l / 34); } else I.dx = I.dy = 0; j.firstChild.style.transform = l ? `translate(${dx / l * m}px,${dy / l * m}px)` : ''; if (l > 30 && !S.seen.move) { S.seen.move = 1; St.save(1); $('.tip', box)?.remove(); }
  };
  c.onpointerup = c.onpointercancel = end;
}
const keys = new Set(), dir = () => { if (!World.isRunning()) return; const k = (a, b) => keys.has(a) || keys.has(b) ? 1 : 0; World.input.dx = k('arrowright', 'd') - k('arrowleft', 'a'); World.input.dy = k('arrowdown', 's') - k('arrowup', 'w'); };
addEventListener('keydown', e => { if (e.target.matches?.('input,textarea')) return; if (e.key === 'Escape') return A.close(); keys.add(e.key.toLowerCase()); dir(); }); addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); dir(); });

// ---------- Co se dá dělat na místě ----------
function visit(p) { sfx('tap'); if (p.id === 'gift') A.gift(); else if (p.id === 'gate') A.map(); else if (p.id === 'town') World.go(-1); else if (p.id === 'arena' || p.id === 'tower') A.tab('souboje'); else if (p.id === 'home') A.tab('hrdina'); else A.shop(p.id); }
A.use = () => near && visit(near);
A.auto = () => { World.input.auto = !World.input.auto; $('.tip')?.remove(); over(); };
A.sk = n => { World.skill(n); };
const calm = () => w.zone < 0 || !w.act.some(m => !m.dead && m.st !== 'idle' && m.st !== 'sleep' && m.st !== 'back' && m.st !== 'home');

// ---------- Mapa ----------
let mz = 0; const minis = {};
A.map = () => { mz = w.zone >= 0 ? w.zone : R.topZone(S); drawMap(); };
A.mz = z => { mz = +z; sfx('tap'); drawMap(1); };
function drawMap(keep) {
  const top = R.topZone(S), prog = S.world.prog, Z = R.ZONES[mz], m = minis[mz] ||= M.zoneMap(mz), P = prog[mz], here = w.zone === mz && w.hero, at = (x, y) => `left:${100 * x / (m.W * 16)}%;top:${100 * y / (m.H * 16)}%`;
  open(`${title(Z.name, `úroveň ${Z.lv[0]}–${Z.bossLv}`, ico('map', 3))}<div class="mapv"><canvas></canvas>${m.camps.map(c => `<button style="${at(c.X, c.Y)}" class="${c.c < P ? 'won' : c.c === P ? 'nx' : ''}" ${c.c < P ? `data-a="go:${mz}:${c.c}"` : 'disabled'} aria-label="Tábor ${c.c + 1}">${c.c < P ? ico('flag', 2) : `<b>${Z.lv[c.c]}</b>`}</button>`).join('')}<button style="${at(m.arena[0] * 16, m.arena[1] * 16)}" class="${P > R.CAMPS ? 'won' : P === R.CAMPS ? 'nx' : ''}" disabled aria-label="Boss">${ico('skull', 2)}</button>${here ? `<i style="${at(w.hero.x, w.hero.y)}"></i>` : ''}</div>
  <div class="row">${w.zone >= 0 ? `<button class="btn plain grow" data-a="go:-1">${ico('home', 2)}Městečko</button>` : ''}${w.zone !== mz ? `<button class="btn green grow" data-a="go:${mz}">${ico('map', 2)}Vyrazit</button>` : ''}</div>
  <div class="zones">${R.ZONES.map((q, i) => `<button class="${i === mz ? 'on' : ''}" ${i > top ? 'disabled' : `data-a="mz:${i}"`}>${i > top ? ico('lock', 2) : ico(prog[i] > R.CAMPS ? 'check' : 'flag', 2)}<span>${q.name}<small>${q.lv[0]}–${q.bossLv}</small></span></button>`).join('')}</div>`, { label: 'Mapa', keep });
  const c = $('.mapv canvas'), g = c.getContext('2d'), mini = M.mini(m); c.width = m.W; c.height = m.H; g.drawImage(mini, 0, 0); if (P <= R.CAMPS) { g.fillStyle = '#0d252cb0'; for (let k = 0; k < m.reg.length; k++) if (m.reg[k] > P + 1 && m.reg[k] < 8) g.fillRect(k % m.W, k / m.W | 0, 1, 1); }
}
A.go = v => { const [z, c] = v.split(':').map(Number); if (!calm()) return toast('V boji cestovat nejde.', { icon: 'sword' }); closeSheet(); World.go(z, c); };

// ---------- Hlášky ze světa ----------
Object.assign(World.hooks, {
  hud: over, auto(t) { over(); if (t) toast(t, { icon: 'hero' }); },
  action(p) { near = p = p?.id === 'gate' && w.zone >= 0 ? null : p; const b = $('.wdo'); if (b) b.innerHTML = p ? `<button class="btn gold" data-a="use">${p.label}</button>` : ''; },
  title(n, s, big) { const c = el(); $('.wname', c)?.remove(); c.insertAdjacentHTML('beforeend', `<div class="wname ${big ? 'big' : ''}">${esc(n)}${s ? `<small>${esc(s)}</small>` : ''}</div>`); const e = $('.wname', c); setTimeout(() => e.remove(), 2700); },
  goal(g) { const b = $('.goal'); if (!b) return; b.hidden = !g; if (g) b.innerHTML = `${ico(g.boss ? 'skull' : 'flag', 2)}<span>${g.name}</span><b class="d${R.danger(g.lv, St.level())}">${g.lv}</b>`; },
  level(l) { const s = Object.values(World.SKILLS).find(q => q.lv === l); if (s) toast(`Umíš ${s.name}`, { icon: s.icon, color: '#ffe27a', ms: 3600 }); over(); },
  loot(it, sold) { const wear = !sold && St.usable(it); toast(sold ? `${it.name}: prodáno, batoh je plný` : it.name, { icon: it.icon, tier: it.tier, color: R.RAR[it.rar].color, ...(wear ? { btn: 'Nasadit', act: () => A.equip(it.id) } : {}), ms: 4200 }); nav(); },
  camp(r) {
    const z = R.ZONES[r.z]; nav(); awards(); if (!r.first) return toast('', { html: `<span>${ico('coin', 1)}+${r.coins}</span><span>${ico('mat' + r.tier, 1)}+${r.mat}</span><span>${ico('xp', 1)}+${r.xp}</span>`, icon: 'flag' });
    lootSheet({ name: r.boss ? r.name : `Tábor ${r.c + 1} je tvůj`, img: r.boss ? mobImg(r.id, 4) : ico('flag', 7), r, text: r.boss ? `„${R.BOSSES[r.id].end}“${r.z < 7 ? `<br><b class="tag">Otevřeno: ${R.ZONES[r.z + 1].name}</b>` : ''}` : '' });
  },
  died() { const p = St.progress(), l = p.total - p.done; open(`<div class="loot"><div class="pale">${ico('skull', 7)}</div><h2>Tentokrát ne</h2><div class="hearts">${ico('heart', 3)}<b>1/${St.life().max}</b></div></div>${S.potions ? `<button class="btn wide" data-a="revive">${ico('potion', 2)}Vypít lektvar (${S.potions})</button>` : ''}${l ? `<button class="btn ${S.potions ? 'plain' : 'green'} wide" data-a="tab:ukoly">${ico('list', 2)}Splnit úkol</button>` : ''}<button class="btn plain wide" data-a="shop:smith">${ico('anvil', 2)}Kovář</button>${!l && !S.potions ? '<p class="center muted">Zítra máš zase plné životy.</p>' : ''}`, { mid: 1, label: 'Konec souboje' }); },
});
A.revive = () => { World.drink() || St.drink(); sfx('heal'); World.hooks.died(); if (S.hp >= 1 || !S.potions) closeSheet(); };
