// Jádro rozhraní: záložky, horní lišta, akce tlačítek a kousky, které používá víc obrazovek.
import * as R from './rules.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import * as World from './world.js';
import { S } from './state.js';
import { sfx } from './audio.js';
import { $, esc, sheet, closeSheet, sheetOpen, toast, soon, flush, flow, short, title } from './ui.js';
import * as Focus from './focus.js';
import { heroView } from './stage.js';
export const { ico, iconURL } = Sp, pl = R.plural;
/** Akce tlačítek: data-a="jméno:hodnota". Každá obrazovka si přidá svoje. */
export const A = {};
/** Obrazovky podle záložky: { draw(main, keep), leave() }. */
export const views = {};
export const app = { tab: 'ukoly', fighting: false };
flow.busy = () => app.fighting || World.isRunning() || Focus.active();

// ---------- Obrázky ----------
export const heroImg = (look, gear, k = 2, cls = '') => { const q = Sp.heroURL(look, gear); return `<img class="px ${cls}" src="${q.u}" width="${q.w * k}" height="${q.h * k}" alt="">`; };
export const faceImg = (look, gear, k = 2.5) => `<img class="px" src="${Sp.faceURL(look, gear)}" width="${20 * k}" height="${19 * k}" alt="">`;
export const spriteImg = (c, k = 4, cls = '') => `<img class="px ${cls}" src="${c.toDataURL()}" width="${c.width * k}" height="${c.height * k}" alt="">`;
export const mobImg = (id, k = 4, cls = '') => spriteImg(Sp.MOB[id].c, k, cls);
export const petImg = (id, k = 4, stage = R.petStage(St.goodDays())) => spriteImg(Sp.petSprite(id, stage).c, k);

// ---------- Horní lišta: na všech záložkách stejná ----------
let faceKey = '';
export function hud() {
  const h = $('#hud'); if (h.hidden || !S?.name) return; const l = R.levelOf(S.xp), v = St.life();
  if (!h.firstChild) { faceKey = ''; h.innerHTML = `<button class="face" data-a="tab:hrdina" aria-label="Hrdina"><span></span><b></b></button><button class="grow bars" data-a="life" aria-label="Životy"><span class="hpb"><i></i><b></b><em>${ico('moon', 1)}<u></u></em></span><span class="xpb"><i></i></span></button><button class="pill" id="p-po" data-a="drink" aria-label="Vypít lektvar">${ico('potion', 2)}<b></b></button><div class="pill" id="p-co">${ico('coin', 2)}<b></b></div>`; }
  const k = JSON.stringify([S.look, Sp.wearing(S.gear)]); if (k !== faceKey) { faceKey = k; $('.face span', h).innerHTML = faceImg(S.look, S.gear); }
  const set = (s, t) => { const e = $(s, h); if (e.textContent !== t) e.textContent = t; }; set('.face b', `${l.level}`); set('.hpb b', `${v.hp}/${v.max}`); set('#p-po b', `${S.potions}`); set('#p-co b', short(S.coins)); $('.hpb i', h).style.width = 100 * v.hp / v.max + '%'; $('.xpb i', h).style.width = 100 * l.have / l.need + '%'; $('.hpb', h).classList.toggle('low', S.hp < .3); $('#p-po', h).classList.toggle('off', !S.potions || S.hp >= 1); $('.hpb', h).classList.toggle('hurt', v.hp < v.max); set('.hpb u', clock(St.untilDawn()));
}
/** Zbývající čas jako 6:12. */
const clock = ms => { const m = Math.ceil(ms / 6e4); return `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`; };
/** Kdy budou životy zase plné: ve 4 ráno začíná nový den. */
export const dawn = () => { const m = Math.ceil(St.untilDawn() / 6e4), h = m / 60 | 0; return `<div class="dawn">${ico('moon', 2)}<span>Plné za</span><b>${h ? `${h} h ` : ''}${m % 60} min</b></div>`; };
/** Jak se dají doplnit životy hned: lektvar, nebo další splněný úkol. */
export const cures = (drink = 'cure') => { const p = St.progress(), l = p.total - p.done; return `${S.potions ? `<button class="btn wide" data-a="${drink}">${ico('potion', 2)}Vypít lektvar (${S.potions})</button>` : ''}${l ? `<button class="btn ${S.potions ? 'plain' : 'green'} wide" data-a="tab:ukoly">${ico('list', 2)}Splnit úkol<span class="pr">${ico('potion', 2)}+1</span></button>` : !S.potions ? `<button class="btn plain wide" data-a="shop:magic">${ico('cauldron', 2)}Čaroobchod</button>` : ''}`; };
A.life = (_, __, keep) => { const v = St.life(), full = v.hp >= v.max; open(`<div class="loot"><div class="bigheart ${full ? '' : 'low'}">${ico('heart', 9)}<b>${v.hp}</b></div><h2>${full ? 'Plné životy' : `${v.hp} z ${v.max}`}</h2>${full ? '' : dawn()}</div>${full ? '' : cures()}<button class="btn ${full ? 'gold' : 'plain'} wide" data-a="close">Zavřít</button>`, { mid: 1, label: 'Životy', keep }); };
/** Lektvar z listu. Uprostřed boje pro něj platí stejná prodleva jako pro tlačítko ve světě. */
A.cure = () => { const run = World.isRunning(), duel = run && World.w.foe && !World.w.foe.dead, f = run ? World.drink() || (!duel && St.drink()) : St.drink(); if (!f) return toast('Chvilku vydrž.', { icon: 'potion' }); if (!run) sfx('heal'); hud(); A.life(0, 0, 1); };
A.drink = () => { const f = World.isRunning() ? World.drink() : St.drink(); if (!f) return void (World.isRunning() && World.cds.drink > 0 || toast(S.potions ? 'Životy máš plné.' : 'Lektvary došly.', S.potions ? { icon: 'heart' } : { icon: 'potion', btn: 'Koupit', act: () => A.shop('magic') })); if (!World.isRunning()) sfx('heal'); hud(); };

// ---------- Záložky ----------
const TABS = [['ukoly', 'Úkoly', 'list'], ['svet', 'Svět', 'map'], ['souboje', 'Souboje', 'duel'], ['hrdina', 'Hrdina', 'hero'], ['uspechy', 'Úspěchy', 'trophy']];
export function nav() {
  const p = St.progress(), dots = { ukoly: p.total - p.done || '', souboje: St.bossOpen() && !St.bossBeaten() ? '!' : '', hrdina: S.bag.some(St.usable) ? '!' : '' };
  $('#nav').innerHTML = TABS.map(([id, n, ic]) => `<button data-a="tab:${id}" class="${app.tab === id ? 'on' : ''}" ${app.tab === id ? 'aria-current="page"' : ''}>${ico(ic, 2)}<span>${n}</span>${dots[id] ? `<i class="dot">${dots[id]}</i>` : ''}</button>`).join('');
}
export function show(t, keep) {
  const m = $('#main'), same = keep && t === app.tab, y = same ? m.scrollTop : 0; if (t !== app.tab || !same) views[app.tab]?.leave?.(); app.tab = t; document.body.dataset.tab = t; $('#hud').hidden = $('#nav').hidden = false;
  views[t].draw(m, same); m.scrollTop = y; hud(); nav(); if (t !== 'svet') flush();
}
let pend = 0;
/** Překreslí otevřenou záložku, nejvýš jednou za snímek. */
export const refresh = () => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; if (!S?.name || app.fighting || document.body.dataset.tab === undefined) return; if (World.isRunning()) { hud(); nav(); } else show(app.tab, true); }); };
A.tab = t => { closeSheet(); if (t === app.tab) { if (World.isRunning()) return; $('#main').scrollTo({ top: 0, behavior: 'smooth' }); return; } sfx('tap'); show(t); };
A.close = () => { closeSheet(); refresh(); };

// ---------- Listy ----------
/** Otevře list; svět se pod ním zastaví a po zavření zase rozběhne. */
export function open(html, o = {}) { const el = sheet(html, { ...o, close: () => { o.close?.(); if (World.isRunning()) { World.refresh(); World.pause(false); hud(); } } }); if (World.isRunning()) World.pause(true); return el; }
export function ask(t, text, btn, f) { open(`${title(t)}${text ? `<p>${text}</p>` : ''}<div class="row"><button class="btn plain grow" data-a="close">Ne</button><button class="btn grow" data-ok>${btn}</button></div>`, { mid: 1, label: t }); $('#veil [data-ok]').onclick = () => { closeSheet(); f(); after(); }; }

// ---------- Úspěchy a číslo na ikoně ----------
// Hlášky jdou po jedné a počkají, až skončí souboj nebo se zavře okno, aby nic nezakrývaly.
const notes = []; let pumping = 0;
const pump = () => { if (!notes.length) return void (pumping = 0); if (app.fighting || Focus.active() || sheetOpen()) return void (pumping = setTimeout(pump, 600)); notes.shift()(); pumping = setTimeout(pump, 1700); };
const note = (f, ms) => { notes.push(f); pumping ||= setTimeout(pump, ms); };
export function awards() {
  for (const a of St.checkAch()) note(() => toast(a.name, { icon: 'trophy', color: '#ffe27a', ms: 3400 }), 700);
  for (const b of St.newBuilds()) note(() => toast(`V městečku: ${b.name}`, { icon: 'home', color: '#ffe27a', ms: 3400 }), 2300);
  for (const h of St.newHats()) note(() => toast(`Nová čepice: ${h.name}`, { icon: 'star', btn: 'Nasadit', act: () => { S.look.hat = h.id; St.save(); }, ms: 5200 }), 1500);
}
export function badge() { if (!S?.set.badge || !('setAppBadge' in navigator)) return void navigator.clearAppBadge?.().catch(() => { }); const p = St.progress(), n = p.total - p.done; (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => { }); }
/** Po každé akci, která něco změnila. */
export const after = () => { awards(); badge(); hud(); refresh(); };

// ---------- Nová úroveň ----------
export function levelUp(l) {
  sfx('level'); const now = St.stats(), was = R.heroStats({ ...S, xp: R.xpTotal(l - 1) }), sk = Object.values(World.SKILLS).find(q => q.lv === l), tier = R.TIERS.findIndex((t, i) => i > 1 && t.lv === l), row = (k, ic) => `<span>${ico(ic, 2)}${now[k]} <em>+${now[k] - was[k]}</em></span>`;
  open(`<div class="loot"><div class="rays">${heroView(S.look, S.gear, { k: 4, joy: 1 })}</div><h2>Úroveň ${l}</h2><div class="gains">${row('atk', 'sword')}${row('hp', 'heart')}</div>${sk ? `<div class="tag big">${ico(sk.icon, 2)}Nová schopnost: ${sk.name}</div>` : ''}${tier > 0 ? `<div class="tag big">${ico(Sp.matIcon(tier), 2)}Odemčená výbava: ${R.TIERS[tier].mat}</div>` : ''}</div><button class="btn green wide" data-a="close">Pokračovat</button>`, { mid: 1, label: 'Nová úroveň' });
}
export const levelSoon = r => { if (r.up > 0) soon(() => levelUp(r.level), 500); };
export { $, esc, closeSheet, sheetOpen, toast, soon, title, heroView };
