// Předměty: rámeček, co kus dává, srovnání s tím, co má hrdina na sobě, a co se s ním dá dělat.
import * as R from './rules.js';
import * as St from './state.js';
import { S } from './state.js';
import * as World from './world.js';
import { matIcon, itemIco } from './sprites.js';
import { sfx, haptic } from './audio.js';
import { gains, toast } from './ui.js';
import { lootView } from './reveal.js';
import { A, open, after, ico, $, esc, title, levelSoon, closeSheet } from './core.js';
const worn = it => !!it && S.gear[it.slot] === it, EMPTY = { weapon: 'sword' };
/** Rámeček s předmětem. opt: a = akce, mark = značka v rohu, on = vybraný, val = hodnota pod ikonou, fit = velikost ikony. */
export function box(it, { slot = it?.slot, a, mark = '', on, val, fit = 46 } = {}) {
  const T = a ? 'button' : 'span', s = R.SLOTS[slot], n = worn(it) ? St.upOf(slot) : 0; return `<${T} class="slot ${it ? 'r' + it.rar : 'none'} ${on ? 'on' : ''}" ${a ? `data-a="${a}"` : ''} aria-label="${esc(it ? `${it.name}${n ? ` +${n}` : ''}, ${R.RAR[it.rar].name.toLowerCase()}` : s.name)}">${itemIco(it || { slot, tier: 1, rar: 1, icon: EMPTY[slot] }, fit)}${n ? `<small>+${n}</small>` : ''}${mark}${val && it ? `<em>${R.statText(s.stat, R.itemValue(it, n))}</em>` : ''}</${T}>`;
}
export const UP = `<i class="mk">${ico('up', 1)}</i>`;
const chip = (k, t, c = '') => `<span class="chip ${c}">${ico(R.STAT[k]?.icon || 'coin', 1)}${String(t).replace(/ %/g, '\u00a0%')}</span>`, sign = (k, v) => (v > 0 ? '+' : '−') + R.statText(k, Math.abs(v));
/** Co předmět dává na svém místě i s vylepšením: hlavní hodnota a přídavky. */
export const gives = (it, n = St.upOf(it.slot)) => chip(R.SLOTS[it.slot].stat, `${R.STAT[R.SLOTS[it.slot].stat].name.toLowerCase()} +${R.statText(R.SLOTS[it.slot].stat, R.itemValue(it, n))}`) + bonus(it.af || {});
const V = { atk: q => q.atk, hp: q => q.hp, def: q => q.def, crit: q => q.crit * 100, luck: q => q.luck * 100 };
/** Rozdíl mezi hrdinou teď a hrdinou b. */
export function diff(b) { const a = St.stats(); return Object.entries(V).map(([k, f]) => [k, f(b) - f(a)]).filter(([k, d]) => Math.abs(d) >= (R.STAT[k].pct ? .05 : 1)).map(([k, d]) => chip(k, sign(k, d), d > 0 ? 'up' : 'dn')).join('') || '<span class="muted">beze změny</span>'; }
/** O kolik se hrdina změní s jiným kusem, nebo s jiným vylepšením místa. */
export const change = (it, slot = it.slot, n = St.upOf(slot)) => diff(R.heroStats({ ...S, gear: { ...S.gear, [slot]: it }, up: { ...S.up, [slot]: n } }, St.today()));
export const bonus = b => Object.entries(b).map(([k, v]) => chip(k, `${R.AFFIX[k]} +${v} %`)).join('');
export const price = (coins, mat, tier) => `${ico('coin', 2)}${coins}${mat ? ` ${ico(matIcon(tier), 2)}${mat}` : ''}`;
export const quality = it => `<b class="ql q${it.rar}">${R.RAR[it.rar].name}</b>`;
/** Jak daleko dobrý kus vydrží: epický porazí obyčejný z další mapy, legendární i ten o dvě mapy dál. */
export const lasts = it => { const m = it.tier + it.rar - 3; return it.rar < R.EPIC || m > 8 ? '' : `Silnější než obyčejný ${m === 5 || m === 8 ? 'z' : 'ze'} ${m}. mapy`; };
const lasting = it => lasts(it) ? `<p class="muted center">${lasts(it)}</p>` : '';
const lock = it => `<span class="chip dn">${ico('lock', 1)}od úrovně ${R.TIERS[it.tier].lv}</span>`;
/** Můj kus → nový kus, vedle toho jméno a co se změní. */
export const versus = (it, btn = '') => `<div class="vsi">${box(S.gear[it.slot], { slot: it.slot, fit: 34 })}<b>›</b>${box(it, { fit: 34 })}<div class="grow"><h3>${esc(it.name)}</h3><div class="chips">${St.level() < R.TIERS[it.tier].lv ? lock(it) : change(it)}</div></div>${btn}</div>`;

// ---------- Práce kováře: stejná tlačítka v kovárně i v detailu nošeného kusu ----------
export function upBtn(slot) {
  const it = S.gear[slot], n = St.upOf(slot); if (!it) return ''; if (n >= St.level() + R.UP_OVER) return `<button class="btn wide" disabled>${ico('lock', 2)}+${n + 1} od úrovně ${n + 1 - R.UP_OVER}</button>`;
  return `<button class="btn blue wide deal" data-a="up:${slot}" ${St.canUp(slot) ? '' : 'disabled'}><span>Vylepšit na +${n + 1}<span class="chips">${change(it, slot, n + 1)}</span></span><span class="pr">${price(R.upCost(slot, n))}</span></button>`;
}
export function workBtn(slot) {
  const w = St.work(slot); if (!w) return ''; return `<button class="btn green wide deal" data-a="forge:${slot}" ${w.ok ? '' : 'disabled'}>${box(w.item, { fit: 34 })}<span>${w.make ? 'Vyrobit' : 'Překovat'}<span class="chips">${change(w.item)}</span></span><span class="pr">${price(w.coins, w.mat, w.tier)}</span></button>`;
}
/** Po práci překreslí list, ze kterého se klepalo. */
const redo = slot => { after(); if ($('.tabs4')) A.smith(slot); else itemSheet(S.gear[slot], 1); };
A.up = slot => { if (!St.upgrade(slot)) return; haptic(); sfx('crit'); redo(slot); $(`.sheet .slot.on,.sheet .head .slot`)?.classList.add('hitit'); };
A.forge = slot => { const make = !S.gear[slot], it = St.forge(slot); if (!it) return; haptic(); sfx('chest'); toast(make ? it.name : `Překováno: ${it.name}`, { it }); if (World.isRunning()) World.refresh(); redo(slot); };

/** Detail předmětu se vším, co se s ním dá udělat. */
export function itemSheet(it, keep) {
  const mine = worn(it), n = St.upOf(it.slot), three = St.trio(it), can = R.canWear(it, St.level()), left = `<button class="btn plain grow" data-a="`; if (it.fresh) { delete it.fresh; St.save(1); }
  open(`${title(esc(it.name) + (mine && n ? ` +${n}` : ''), quality(it), box(it, { fit: 46 }))}<div class="chips big">${gives(it)}</div>${lasting(it)}${mine ? `${workBtn(it.slot)}${upBtn(it.slot)}<button class="btn plain wide" data-a="unequip:${it.slot}">Sundat</button>` : `<div class="vsi">${box(S.gear[it.slot], { slot: it.slot, fit: 34 })}<b>›</b>${box(it, { fit: 34 })}<div class="grow chips big">${change(it)}</div></div>
  ${can ? `<button class="btn ${St.better(it) ? 'green' : 'plain'} wide" data-a="equip:${it.id}">Nasadit</button>` : `<button class="btn wide" disabled>${ico('lock', 2)}Od úrovně ${R.TIERS[it.tier].lv}</button>`}
  ${St.canSwap(it) || three.length ? `<div class="row">${St.canSwap(it) ? `${left}swap:${it.id}">${ico('swap', 2)}Vyměnit</button>` : ''}${three.length ? `${left}fuse:${it.id}" ${three.length < 3 ? 'disabled' : ''}>${ico('merge', 2)}Spojit ${three.length}/3</button>` : ''}</div>` : ''}
  <button class="btn plain wide" data-a="sell:${it.id}"><span>Prodat</span><span class="pr">${price(R.sellPrice(it))}</span></button>`}`, { label: it.name, keep });
}
A.item = id => { const it = St.byId(id); if (it) itemSheet(it); };
A.equip = id => { if (!St.equip(id)) return; sfx('loot'); closeSheet(); if (World.isRunning()) World.refresh(); after(); };
A.unequip = slot => { St.unequip(slot); closeSheet(); if (World.isRunning()) World.refresh(); after(); };
A.sell = id => { const p = St.sell(id); if (!p) return; sfx('coin'); closeSheet(); toast(`+${p}`, { icon: 'coin' }); after(); };

// ---------- Výměna a spojení: vybere se místo, na které má nový kus padnout ----------
const places = (act, id, no) => `<div class="grid5">${R.SLOT_KEYS.map(k => k === no ? `<span class="off">${box(S.gear[k], { slot: k })}</span>` : box(S.gear[k], { slot: k, a: `${act}:${id}:${k}`, val: 1 })).join('')}</div>`;
A.swap = id => { const it = St.byId(id); if (!it || !St.canSwap(it)) return; const p = R.swapPrice(it); open(`${title('Vyměnit', `za ${R.RAR[it.rar].name.toLowerCase()} kus na jiné místo`, box(it))}<div class="row"><span class="grow">Na které místo?</span><span class="pill ${S.coins < p ? 'no' : ''}">${price(p)}</span></div>${places('swap-to', id, it.slot)}`, { label: 'Vyměnit' }); };
A['swap-to'] = v => { const [id, slot] = v.split(':'), it = St.byId(id), n = it && St.swap(id, slot); if (!n) return toast('Na to je potřeba víc coinů.', { icon: 'coin' }); lootSheet({ name: 'Vyměněno', r: { item: n } }); after(); };
A.fuse = id => { const it = St.byId(id), a = it ? St.trio(it) : []; if (a.length < 3) return; const p = R.mergePrice(it.rar, St.mergeTier(a)), q = R.RAR[it.rar + 1]; open(`${title('Spojit', 'tři kusy v jeden lepší')}<div class="row trio">${a.map(x => box(x)).join('')}<b>›</b><span class="slot r${it.rar + 1}"><b>?</b></span></div><div class="row"><span class="grow">Na které místo bude ${q.name.toLowerCase()} kus?</span><span class="pill ${S.coins < p ? 'no' : ''}">${price(p)}</span></div>${places('fuse-to', id)}`, { label: 'Spojit' }); };
A['fuse-to'] = v => { const [id, slot] = v.split(':'), n = St.fuse(id, slot); if (!n) return toast('Na to je potřeba víc coinů.', { icon: 'coin' }); lootSheet({ name: 'Spojeno', r: { item: n }, kind: 1 }); after(); };

// ---------- Odměna: jediné okno pro truhlu, tábor, bosse i podzemí ----------
export function lootSheet({ name, img, r, text = '', btn = '', bad, kind = 0 }) {
  if (r?.item) return unbox({ name, r, text, btn, kind }); if (!bad) sfx('chest');
  open(`<div class="loot"><div class="${bad ? 'pale' : 'rays'}">${img}</div><h2>${name}</h2>${text ? `<p>${text}</p>` : ''}${r ? gains(r) : ''}</div>${btn}<button class="btn ${btn ? 'plain' : 'gold'} wide" data-a="close">${bad ? 'Zavřít' : 'Super'}</button>`, { mid: 1, label: name }); if (r) levelSoon(r);
}
/** Truhla s kusem výbavy. Co v ní je, se ukáže, až když se otevře. */
function unbox({ name, r, text, btn, kind }) {
  const it = r.item, use = !r.sold && St.usable(it), junk = !r.sold && !use && it.rar < 3 && !St.better(it), close = (t, c) => `<button class="btn ${c} wide" data-a="close">${t}</button>`;
  const el = open(`<h2 class="center">${name}</h2>${lootView({ look: S.look, gear: S.gear, it, kind, zone: R.topZone(S) })}<div class="loot rvt">${quality(it)}<h3>${esc(it.name)}</h3><div class="chips big">${R.canWear(it, St.level()) ? change(it) : lock(it)}</div>${lasting(it)}${gains(r)}${text ? `<p>${text}</p>` : ''}${r.sold ? `<p class="muted">Batoh je plný, kus se prodal za ${r.sold}.</p>` : ''}</div>
  <div class="rvt rvb">${use ? `<button class="btn green wide" data-a="wear:${it.id}">Nasadit</button>${close('Do batohu', 'plain')}` : junk ? `<button class="btn gold wide" data-a="sell:${it.id}"><span>Prodat</span><span class="pr">${price(R.sellPrice(it))}</span></button>${close('Nechat', 'plain')}` : close(r.sold ? 'Super' : 'Do batohu', 'gold')}${btn}</div>`, { mid: 1, label: name });
  el.classList.add('rv', 'rv' + it.rar); const v = $('x-loot', el); v.addEventListener('pop', () => el.classList.add('shown')); levelSoon(r);
}
A.wear = id => {
  const v = $('.sheet x-loot'), it = St.byId(id); if (!v || !it || !St.equip(id)) return; const rb = $('.sheet .rvb'); v.wear(S.gear); rb.style.minHeight = rb.offsetHeight + 'px'; rb.innerHTML = '<button class="btn gold wide" data-a="close">Super</button>'; if (World.isRunning()) World.refresh();
  v.addEventListener('worn', () => { after(); setTimeout(() => v.isConnected && A.close(), it.rar > 3 ? 3400 : 1700); });
};
