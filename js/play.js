// Svět na obrazovce: ovládání, mapa a hlášky nad ním.
import * as R from './rules.js';
import * as M from './map.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import { S } from './state.js';
import * as World from './world.js';
import * as View from './view.js';
import { sfx } from './audio.js';
import { $, esc, toast, sheetOpen, closeSheet } from './ui.js';
import { A, views, open, hud, nav, awards, ico, dawn, cures, potionNow, mobImg, faceImg } from './core.js';
import { lootSheet } from './items.js';
import { foePic } from './battle.js';
const { w } = World, el = () => $('#world'); let near = null, tick = 0;

views.svet = {
  draw(m, keep) {
    if (keep && World.isRunning()) return; const c = el(); m.hidden = true; c.hidden = false; c.innerHTML = `<canvas></canvas><button class="goal" data-a="map"></button><button class="btn night sq wmap" data-a="map" aria-label="Mapa">${ico('map', 2)}</button><div class="wshops">${[['smith', 'anvil', 'Kovář'], ['magic', 'cauldron', 'Čaroobchod'], ['shop', 'bag', 'Kupec'], ['pets', 'paw', 'Zvěřinec']].map(([k, i, n]) => `<button class="sk" data-a="shop:${k}" aria-label="${n}">${ico(i, 2)}</button>`).join('')}</div><div class="wdo"></div><button class="btn night wauto" data-a="auto">Auto</button><button class="btn night wauto wfarm" data-a="farm" hidden>${ico('coin', 2)}Farmit</button><div class="wact">${Object.entries(World.SKILLS).map(([k, s]) => `<button class="sk" data-a="sk:${k}" aria-label="${s.name}">${ico(s.icon, 3)}<i></i></button>`).join('')}<button class="sk" data-a="drink" aria-label="Lektvar">${ico('potion', 3)}<i></i><small></small></button></div>`;
    const v = $('canvas', c); View.setQuality(S.set.q ?? 2); World.start(v); World.setHudTop(66); joystick(v); if (!S.seen.move) c.insertAdjacentHTML('beforeend', `<div class="tip">${ico('hero', 2)}Táhni prstem kamkoli</div>`); clearInterval(tick); tick = setInterval(cool, 120); over(); if (sheetOpen()) World.pause(true);
  },
  leave() { clearInterval(tick); World.stop(); S.set.q = View.info().quality; const c = el(); c.hidden = true; c.innerHTML = ''; near = null; $('#main').hidden = false; awards(); },
};
/** Tlačítka nad světem podle toho, kde hrdina je a co umí. */
function over() {
  const c = el(); if (c.hidden || !w.hero) return; const town = w.zone < 0; c.classList.toggle('town', town); c.classList.toggle('left', S.set.hand !== 'r'); for (const n in World.SKILLS) $(`[data-a="sk:${n}"]`, c).hidden = town || !World.has(n); $('.wact small', c).textContent = S.potions; $('.wact [data-a=drink]', c).hidden = town; $('.wauto', c).hidden = town || w.ghost; $('.wauto', c).classList.toggle('on', World.input.auto); const f = $('.wfarm', c), on = !!S.world.farm; f.hidden = town || w.ghost || !on && !St.farmable(w.zone).length; f.classList.toggle('on', on); act(); hud();
}
/** Tlačítko uprostřed: co se dá dělat na místě, a bez životů lektvar. */
function act() {
  const b = $('.wdo', el()); if (!b) return; const q = !near && w.ghost && !w.hero.dead && !w.fade ? potionNow() : null, t = near ? `<button class="btn gold" data-a="use">${near.label}</button>` : q && !q.no ? `<button class="btn green" data-a="${q.a}">${ico('potion', 2)}${q.label}${q.cost ? ` ${ico('coin', 2)}${q.cost}` : ''}</button>` : w.ghost && !w.hero.dead && !w.fade ? `<button class="btn plain" data-a="life">${ico('heart', 2)}Bez životů</button>` : '';
  if (b.dataset.t !== t) { b.dataset.t = t; b.innerHTML = t; }
}
function cool() { const c = el(); if (!World.isRunning()) return; c.classList.toggle('duel', World.duel()); for (const n in World.SKILLS) $(`[data-a="sk:${n}"] i`, c).style.height = 100 * World.cds[n] / World.SKILLS[n].cd + '%'; act(); }
/** Joystick vznikne tam, kde prst dopadne. Krátké klepnutí v městečku otevře dům, ťuknutí druhým prstem je úskok. */
function joystick(c) {
  let id = null, ox = 0, oy = 0, j = null, t0 = 0, far = 0; const I = World.input, box = el(), end = e => { if (e.pointerId !== id) return; id = null; I.dx = I.dy = 0; j?.remove(); j = null; if (e.type === 'pointerup' && far < 9 && performance.now() - t0 < 350) { const b = c.getBoundingClientRect(), p = World.tapAt(e.clientX - b.left, e.clientY - b.top); if (p) visit(p); } };
  c.onpointerdown = e => { if (id !== null) return void (w.zone >= 0 && World.has('dash') && World.skill('dash')); id = e.pointerId; try { c.setPointerCapture(id); } catch { } const b = box.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; t0 = performance.now(); far = 0; j = document.createElement('div'); j.className = 'joy'; j.innerHTML = '<i></i>'; j.style.left = ox - b.left + 'px'; j.style.top = oy - b.top + 'px'; box.append(j); };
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
/** Bez životů se nikam nevyráží a z boje se neutíká. */
const ready = () => S.hp <= 0 ? (A.life(), false) : calm() || (toast('Nejdřív dobojuj.', { icon: 'sword' }), false);
/** Přepínač farmení: do dobytých táborů se vrátí příšery i náčelníci. Začne se u třetího od konce, odtud se to vyplácí nejvíc. */
A.farm = () => { if (S.world.farm) return World.farm(0); const f = St.farmable(w.zone); if (f.length && ready()) World.farm(1, w.zone, f[Math.max(0, f.length - 3)]); };

// ---------- Mapa ----------
let mz = 0, mc = 0; const minis = {};
/** Který tábor se na mapě ukáže jako první: další v pořadí, na dobyté mapě ten, který se dá nejlíp farmit. */
const pick = z => { const p = S.world.prog[z]; return p <= R.CAMPS ? p : St.farmable(z).at(-1) ?? R.CAMPS; };
A.map = () => { const g = w.goal; mz = w.zone >= 0 ? w.zone : R.topZone(S); mc = g?.z === mz ? g.c : pick(mz); drawMap(); };
A.mz = d => { mz = R.clamp(mz + +d, 0, 7); mc = pick(mz); sfx('tap'); drawMap(1); };
A.mc = c => { mc = +c; sfx('tap'); drawMap(1); };
/** Panel pod mapou: kdo v táboře sedí, jak je na hrdinu těžký, co dá a co se s tím dá dělat. */
function campCard() {
  const Z = R.ZONES[mz], P = S.world.prog[mz], shut = !R.zoneOpen(S, mz), boss = mc === R.CAMPS, id = boss ? Z.boss : Z.mobs[mc], won = !shut && mc < P, next = !shut && mc === P, lv = boss ? Z.bossLv : Z.lv[mc] + 1, h = St.stats(), grit = R.gritOf(S), q = R.hardness(R.standing(h, mz, mc, next ? grit : 0)), K = boss ? R.BOSS : R.CHIEF, sp = Sp.MOB[id], slot = Z.loot[mc];
  const prize = won ? `<span>${ico('coin', 2)}${St.campPay(mz, mc, h)}</span><span>${ico(Sp.matIcon(Z.tier), 2)}${boss ? 8 : 4}</span>` : `<span>${ico('coin', 2)}${Math.round(K.prize * R.coinScale(lv) * h.coin)}</span><span>${ico(Sp.matIcon(Z.tier), 2)}${boss ? 14 : 8}</span><span>${boss ? `${ico('chest1', 2)}<b class="ql q4">epický</b>` : ico(slot === 'weapon' ? 'sword' : slot, 2)}</span>`;
  const sip = next && S.hp > 0 && S.hp < .75 && !World.duel() ? potionNow() : null, heal = sip && !sip.no ? `<button class="btn green wide" data-a="go-heal:${mz}">${ico('potion', 2)}Vypít a vyrazit${sip.cost ? `<span class="pr">${ico('coin', 2)}${sip.cost}</span>` : ` (${sip.n})`}</button>` : '';
  const btn = next ? `${heal}<button class="btn ${heal ? 'plain' : 'green'} wide" data-a="go:${mz}">${ico('sword', 2)}Vyrazit</button>` : won ? St.isDown(mz, mc) ? `<button class="btn plain wide" disabled>${ico('check', 2)}Zase zítra</button>` : `<button class="btn gold wide" data-a="farm-at:${mc}">${ico('coin', 2)}Farmit</button>` : `<button class="btn plain wide" disabled>${ico('lock', 2)}${shut ? `Nejdřív ${R.BOSSES[R.ZONES[mz - 1].boss].name}` : `Nejdřív tábor ${P + 1}`}</button>`;
  return `<div class="foe">${foePic(sp.side ? sp.l : sp.c, mz, { key: `${id}|${mz}|0`, dim: !won && !next })}<div><h3>${boss ? R.BOSSES[id].name : Z.chiefs[mc]}</h3><p class="lvl"><span>úroveň ${lv}</span>${shut ? '' : `<b class="odds ${['', 'up', 'mid', 'dn'][q.d]}">${q.name}</b>`}</p><div class="prize">${prize}</div>${next && grit ? `<span class="chip up">${ico('rage', 1)}odhodlání +${Math.round(grit * 100)} %</span>` : ''}</div></div>${btn}`;
}
function drawMap(keep) {
  const Z = R.ZONES[mz], m = minis[mz] ||= M.zoneMap(mz), P = S.world.prog[mz], shut = !R.zoneOpen(S, mz), here = w.zone === mz && w.hero, at = (x, y) => `left:${100 * x / (m.W * 16)}%;top:${100 * y / (m.H * 16)}%`, arw = (d, t) => `<button class="arw" data-a="mz:${d}" ${mz + d < 0 || mz + d > 7 ? 'disabled' : ''} aria-label="${t}">${d < 0 ? '‹' : '›'}</button>`;
  const node = (c, x, y) => { const won = !shut && c < P, nx = !shut && c === P, face = c === R.CAMPS ? ico('skull', 2) : `<b>${c + 1}</b>`; return `<button style="${at(x, y)}" class="${won ? 'won' : nx ? 'nx' : 'no'} ${c === mc ? 'on' : ''}" data-a="mc:${c}" aria-label="${c === R.CAMPS ? 'Boss' : `Tábor ${c + 1}`}"><u>${won ? ico(St.isDown(mz, c) ? 'flag' : 'coin', 2) : face}</u></button>`; };
  open(`<div class="row head mhead">${arw(-1, 'Předchozí mapa')}<div class="grow center"><h2>${Z.name}</h2><p class="muted">${mz + 1}. mapa z 8</p></div>${arw(1, 'Další mapa')}<button class="x" data-a="close" aria-label="Zavřít">×</button></div><div class="mapv ${shut ? 'shut' : ''}"><canvas></canvas>${m.camps.map(c => node(c.c, c.X, c.Y)).join('')}${node(R.CAMPS, m.arena[0] * 16 + 8, m.arena[1] * 16 + 8)}${here ? `<i style="${at(w.hero.x, w.hero.y)}">${faceImg(S.look, S.gear, 1)}</i>` : ''}</div>${campCard()}${w.zone >= 0 ? `<button class="btn plain wide" data-a="go:-1">${ico('home', 2)}Městečko</button>` : ''}`, { label: 'Mapa', keep });
  const c = $('.mapv canvas'), g = c.getContext('2d'), mini = M.mini(m); c.width = m.W; c.height = m.H; g.drawImage(mini, 0, 0); if (P <= R.CAMPS) { g.fillStyle = '#0d252cb0'; for (let k = 0; k < m.reg.length; k++) if (shut || m.reg[k] > P + 1 && m.reg[k] < 8) g.fillRect(k % m.W, k / m.W | 0, 1, 1); }
}
A.go = v => { const z = +v; if (z < 0 ? !calm() && (toast('Nejdřív dobojuj.', { icon: 'sword' }), 1) : !ready()) return; closeSheet(); if (z >= 0) St.setFarm(0); World.go(z); };
/** Po farmení s ubranými životy: nejdřív lektvar, pak rovnou na nového náčelníka. */
A['go-heal'] = z => { if (!ready() || !S.potions && !St.buyPotion()) return; World.drink(); A.go(z); };
A['farm-at'] = c => { if (!ready()) return; closeSheet(); World.farm(1, mz, +c); };

// ---------- Hlášky ze světa ----------
Object.assign(World.hooks, {
  hud: over, auto(t) { over(); if (t) toast(t, { icon: 'hero' }); },
  action(p) { near = p?.id === 'gate' && w.zone >= 0 ? null : p; act(); },
  title(n, s, big) { const c = el(); $('.wname', c)?.remove(); c.insertAdjacentHTML('beforeend', `<div class="wname ${big ? 'big' : ''}">${esc(n)}${s ? `<small>${esc(s)}</small>` : ''}</div>`); const e = $('.wname', c); setTimeout(() => e.remove(), 2700); },
  goal(g) { const b = $('.goal'); if (!b) return; b.hidden = !g; if (g) b.innerHTML = g.farm ? `${ico('coin', 2)}<span>${g.name}</span><b class="cn">+${g.farm}</b>` : `${ico(g.boss ? 'skull' : 'flag', 2)}<span>${g.name}</span><b class="d${R.hardness(R.standing(w.stats, g.z, g.c, R.gritOf(S))).d}">${g.lv}</b>`; },
  farm(done) { over(); toast(done ? 'Vyfarmeno. Zítra znovu.' : 'Farmení vypnuto', { icon: done ? 'check' : 'coin' }); },
  level(l) { const s = Object.values(World.SKILLS).find(q => q.lv === l); if (s) toast(`Umíš ${s.name}`, { icon: s.icon, color: '#ffe27a', ms: 3600 }); over(); },
  loot(it, sold) { const wear = !sold && St.usable(it); toast(sold ? `${it.name}: prodáno, batoh je plný` : it.name, { it, color: R.RAR[it.rar].color, ...(wear ? { btn: 'Nasadit', act: () => A.equip(it.id) } : {}), ms: 4200 }); nav(); },
  camp(r) {
    const z = R.ZONES[r.z]; nav(); awards(); if (!r.first) return toast('', { html: `<span>${ico('coin', 1)}+${r.coins}</span><span>${ico('mat' + r.tier, 1)}+${r.mat}</span><span>${ico('xp', 1)}+${r.xp}</span>`, icon: 'flag' });
    lootSheet({ name: r.boss ? r.name : `Tábor ${r.c + 1} je tvůj`, img: ico('flag', 7), r, kind: r.boss ? 1 : 0, text: r.boss ? `„${R.BOSSES[r.id].end}“${r.z < 7 ? `<br><b class="tag">Otevřeno: ${R.ZONES[r.z + 1].name}</b>` : ''}` : '' });
  },
  /** Po pádu: kdo to byl, kolik mu zbývalo, a jak se dá zkusit to znovu. */
  died(l) {
    const left = l ? Math.max(1, Math.round(100 * l.left)) : 0, fix = cures(), g = R.gritOf(S), fresh = l?.fresh && g;
    open(`<div class="loot"><div class="pale">${l ? mobImg(l.id, l.big ? 5 : 6) : ico('skull', 7)}</div><h2>${l?.big && l.left < .2 ? 'Skoro!' : 'Tentokrát ne'}</h2>${l?.big ? `<div class="remain"><span>${esc(l.name)}</span><span class="track"><i style="width:${left}%"></i></span><b>zbývalo ${left} %</b></div>` : ''}${fresh ? `<span class="chip up">${ico('rage', 1)}odhodlání +${Math.round(g * 100)} % k útoku</span>` : ''}</div>${fix}${fix ? '' : dawn()}<div class="row"><button class="btn plain grow" data-a="shop:smith">${ico('anvil', 2)}Kovář</button>${St.tries('tower') ? `<button class="btn plain grow" data-a="tab:souboje">${ico('stairs', 2)}Podzemí</button>` : ''}</div>`, { mid: 1, label: 'Konec souboje' });
  },
});
