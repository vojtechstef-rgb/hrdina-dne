// Předměty: rámeček, co kus dává, srovnání s tím, co má hrdina na sobě, a co se s ním dá dělat.
import * as R from './rules.js';
import * as St from './state.js';
import { S } from './state.js';
import * as World from './world.js';
import { matIcon } from './sprites.js';
import { sfx, haptic } from './audio.js';
import { gains, toast } from './ui.js';
import { A, open, after, ico, esc, title, levelSoon, closeSheet } from './core.js';
/** Obrys pro prázdné místo ve výbavě. */
export const SHAPE = { weapon: 'sword', shield: 'buckler', gloves: 'gloves', ring: 'ring', amulet: 'amulet', helm: 'helm', armor: 'armor', belt: 'belt', boots: 'boots', talisman: 'talisman' };
/** Rámeček s předmětem. opt: a = akce, mark = značka v rohu, on = vybraný, val = hodnota pod ikonou. */
export function box(it, { slot = it?.slot, a, mark = '', on, val, k = 3 } = {}) {
  const T = a ? 'button' : 'span', s = R.SLOTS[slot]; return `<${T} class="slot ${it ? 'r' + it.rar : 'none'} ${on ? 'on' : ''}" ${a ? `data-a="${a}"` : ''} aria-label="${esc(it ? it.name : s.name)}">${ico(it ? it.icon : SHAPE[slot], k, '', it ? it.tier : 3)}${it?.plus ? `<small>+${it.plus}</small>` : ''}${mark}${val && it ? `<em>${R.statText(s.stat, R.itemValue(it))}</em>` : ''}</${T}>`;
}
export const UP = `<i class="mk">${ico('up', 1)}</i>`;
const chip = (k, t, c = '') => `<span class="chip ${c}">${ico(R.STAT[k]?.icon || 'coin', 1)}${String(t).replace(/ %/g, '\u00a0%')}</span>`, sign = (k, v) => (v > 0 ? '+' : '−') + R.statText(k, Math.abs(v));
/** Co předmět dává: hlavní hodnota a přídavky. */
export const gives = it => chip(R.SLOTS[it.slot].stat, `${R.STAT[R.SLOTS[it.slot].stat].name.toLowerCase()} +${R.statText(R.SLOTS[it.slot].stat, R.itemValue(it))}`) + bonus(it.af || {});
const V = { atk: q => q.atk, hp: q => q.hp, def: q => q.def, crit: q => q.crit * 100, luck: q => q.luck * 100 };
/** Rozdíl mezi hrdinou teď a hrdinou b. */
export function diff(b) { const a = St.stats(); return Object.entries(V).map(([k, f]) => [k, f(b) - f(a)]).filter(([k, d]) => Math.abs(d) >= (R.STAT[k].pct ? .05 : 1)).map(([k, d]) => chip(k, sign(k, d), d > 0 ? 'up' : 'dn')).join('') || '<span class="muted">beze změny</span>'; }
/** O kolik se hrdina změní, když si ten kus vezme místo toho svého. */
export const change = (it, slot = it.slot) => diff(R.heroStats({ ...S, gear: { ...S.gear, [slot]: it } }, St.today()));
export const bonus = b => Object.entries(b).map(([k, v]) => chip(k, `${R.AFFIX[k]} +${v} %`)).join('');
export const price = (coins, mat, tier) => `${ico('coin', 2)}${coins}${mat ? ` ${ico(matIcon(tier), 2)}${mat}` : ''}`;
/** Můj kus → nový kus, vedle toho jméno a co se změní. */
export const versus = (it, btn) => `<div class="vsi">${box(S.gear[it.slot], { slot: it.slot, k: 2 })}<b>›</b>${box(it, { k: 2 })}<div class="grow"><h3 style="color:${R.RAR[it.rar].ink}">${esc(it.name)}</h3><div class="chips">${St.level() < R.TIERS[it.tier].lv ? `<span class="chip dn">${ico('lock', 1)}od úrovně ${R.TIERS[it.tier].lv}</span>` : change(it)}</div></div>${btn}</div>`;

/** Detail předmětu se vším, co se s ním dá udělat. */
export function itemSheet(it, keep) {
  const worn = Object.values(S.gear).includes(it), s = R.SLOTS[it.slot], c = R.upgradeCost(it), max = (it.plus || 0) >= R.MAX_PLUS, next = { ...it, plus: (it.plus || 0) + 1 }; if (it.fresh) { delete it.fresh; St.save(1); }
  open(`${title(esc(it.name) + (it.plus ? ` +${it.plus}` : ''), `<b style="color:${R.RAR[it.rar].ink}">${R.RAR[it.rar].name} kus</b>`, box(it, { k: 4 }))}<div class="chips big">${gives(it)}</div>
  ${worn ? '' : `<div class="vsi">${box(S.gear[it.slot], { slot: it.slot, k: 2 })}<b>›</b>${box(it, { k: 2 })}<div class="grow chips big">${change(it)}</div></div>`}
  ${worn ? '' : R.canWear(it, St.level()) ? `<button class="btn ${St.better(it) ? 'green' : 'plain'} wide" data-a="equip:${it.id}">Nasadit</button>` : `<button class="btn wide" disabled>${ico('lock', 2)}Od úrovně ${R.TIERS[it.tier].lv}</button>`}
  ${it.tier && !max ? `<button class="btn blue wide" data-a="upg:${it.id}" ${St.canUpgrade(it) ? '' : 'disabled'}><span>Vylepšit na ${R.statText(s.stat, R.itemValue(next))}</span><span class="pr">${price(c.coins, c.mat, it.tier)}</span></button>` : ''}
  ${worn ? `<button class="btn plain wide" data-a="unequip:${it.slot}">Sundat</button>` : `<button class="btn plain wide" data-a="sell:${it.id}"><span>Prodat</span><span class="pr">${price(R.sellPrice(it))}</span></button>`}`, { label: it.name, keep });
}
A.item = id => { const it = St.byId(id); if (it) itemSheet(it); };
A.equip = id => { if (!St.equip(id)) return; sfx('loot'); closeSheet(); if (World.isRunning()) World.refresh(); after(); };
A.unequip = slot => { St.unequip(slot); closeSheet(); after(); };
A.sell = id => { const p = St.sell(id); sfx('coin'); closeSheet(); toast(`+${p}`, { icon: 'coin' }); after(); };
A.upg = id => { const it = St.byId(id); if (!it || !St.upgrade(it)) return; haptic(); sfx('crit'); itemSheet(it, 1); after(); };

/** Odměna: jediné okno pro truhlu, tábor, bosse i podzemí. */
export function lootSheet({ name, img, r, text = '', btn = '', bad }) {
  const it = r?.item, wear = it && !r.sold && St.usable(it); if (!bad) sfx('chest');
  open(`<div class="loot"><div class="${bad ? 'pale' : 'rays'}">${img}</div><h2>${name}</h2>${text ? `<p>${text}</p>` : ''}${r ? gains(r) : ''}</div>${it ? versus(it, '') + (r.sold ? `<p class="center muted">Batoh je plný, kus se prodal za ${r.sold}.</p>` : '') : ''}${wear ? `<button class="btn green wide" data-a="equip:${it.id}">Nasadit</button>` : ''}${btn}<button class="btn ${wear || btn ? 'plain' : 'gold'} wide" data-a="close">${bad ? 'Zavřít' : wear ? 'Do batohu' : 'Super'}</button>`, { mid: 1, label: name }); if (r) levelSoon(r);
}
