// Obchody v městečku: kovář, čaroobchod, kupec a zvěřinec. Všude je vidět, co má hrdina právě na sobě.
import * as R from './rules.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import { S } from './state.js';
import * as World from './world.js';
import { sfx, haptic } from './audio.js';
import { esc, toast, short } from './ui.js';
import { A, open, after, ico, pl, petImg, spriteImg } from './core.js';
import { box, versus, change, diff, gives, bonus, price, UP } from './items.js';
const SHOPS = { smith: ['Kovář', 'anvil'], magic: ['Čaroobchod', 'cauldron'], shop: ['Kupec', 'bag'], pets: ['Zvěřinec', 'paw'] };
let cur = 'smith', sel = 'weapon';
const draw = keep => {
  const n = SHOPS[cur][0]; open(`<div class="row head"><span class="who">${spriteImg(Sp.heroSprite(...World.WHO[cur]).di, 3)}</span><h2 class="grow">${n}</h2><span class="pill">${ico('coin', 2)}${short(S.coins)}</span><button class="x" data-a="close" aria-label="Zavřít">×</button></div>
  <div class="seg tabs4">${Object.entries(SHOPS).map(([k, [t, i]]) => `<button class="${k === cur ? 'on' : ''}" data-a="shop:${k}" aria-label="${t}">${ico(i, 2)}</button>`).join('')}</div>${{ smith, magic, shop, pets }[cur]()}`, { label: n, keep });
};
A.shop = k => { const inside = document.querySelector('.tabs4'); cur = k; draw(!!inside); };
const redo = () => { after(); draw(1); };

// ---------- Kovář: moje výbava, u vybraného kusu vylepšení a výroba ----------
function smith() {
  const t = St.craftTier(), ok = k => (S.gear[k] && St.canUpgrade(S.gear[k])) || (St.canCraft(k, t) && St.better(St.craftItem(k, t))), it = S.gear[sel], made = St.craftItem(sel, t), cc = R.craftCost(sel, t), uc = it?.tier && it.plus < R.MAX_PLUS ? R.upgradeCost(it) : null, own = S.mats.map((n, i) => [i, n]).filter(([i, n]) => i && (n || i === t));
  return `<div class="grid5">${R.SLOT_KEYS.map(k => box(S.gear[k], { slot: k, a: `smith-s:${k}`, on: k === sel, val: 1, mark: ok(k) ? UP : '' })).join('')}</div><div class="mats">${own.map(([i, n]) => `<span>${ico(Sp.matIcon(i), 2)}${n}</span>`).join('')}</div>
  <div class="well"><div class="row"><h3 class="grow" ${it ? `style="color:${R.RAR[it.rar].ink}"` : ''}>${it ? esc(it.name) + (it.plus ? ` +${it.plus}` : '') : R.SLOTS[sel].name}</h3>${it ? `<div class="chips">${gives(it)}</div>` : '<span class="muted">nic</span>'}</div>
  ${uc ? `<button class="btn blue wide deal" data-a="smith-up" ${St.canUpgrade(it) ? '' : 'disabled'}><span>Vylepšit<span class="chips">${change({ ...it, plus: (it.plus || 0) + 1 })}</span></span><span class="pr">${price(uc.coins, uc.mat, it.tier)}</span></button>` : it?.plus >= R.MAX_PLUS ? '<p class="center muted">Lepší už to nejde.</p>' : ''}
  ${St.better(made) ? `<button class="btn green wide deal" data-a="smith-make" ${St.canCraft(sel, t) ? '' : 'disabled'}>${box(made, { k: 2 })}<span>${esc(made.name)}<span class="chips">${change(made)}</span></span><span class="pr">${price(cc.coins, cc.mat, t)}</span></button>` : ''}</div>`;
}
A['smith-s'] = k => { sel = k; sfx('tap'); draw(1); };
A['smith-up'] = () => { if (St.upgrade(S.gear[sel])) { haptic(); sfx('crit'); redo(); } };
A['smith-make'] = () => { const it = St.craft(sel, St.craftTier()); if (it) { haptic(); sfx('chest'); toast(it.name, { icon: it.icon, tier: it.tier }); redo(); } };
A.smith = k => { if (k) sel = k; cur = 'smith'; draw(); };

// ---------- Čaroobchod ----------
const ware = (img, name, sub, btn) => `<div class="ware"><span class="im">${img}</span><div class="grow"><h3>${name}</h3><div class="chips">${sub}</div></div>${btn}</div>`, buy = (a, p, no) => `<button class="btn gold small" data-a="${a}" ${no || S.coins < p ? 'disabled' : ''}>${ico('coin', 2)}${p}</button>`, done = t => `<span class="own">${ico('check', 2)}${t}</span>`;
function magic() {
  const l = St.level(), left = St.potionsLeft(), T = St.today(), full = S.potions >= R.POTION_MAX;
  return `<div class="list">${ware(ico('potion', 3), `Lektvar <small>${S.potions}/${R.POTION_MAX}</small>`, `<span class="chip up">${ico('heart', 1)}+${Math.round(St.stats().hp * R.POTION_HEAL)}</span><span class="muted">${left ? `dnes ještě ${left}` : 'zase zítra'}</span>`, buy('buy-po', R.potionPrice(l), !left || full))}
  ${Object.entries(R.ELIXIR).map(([k, e]) => ware(ico(e.icon, 3), e.name, S.elix[k] === T ? '<span class="muted">do konce dne</span>' : `${diff(R.heroStats({ ...S, elix: { ...S.elix, [k]: T } }, T))}<span class="muted">na den</span>`, S.elix[k] === T ? done('') : buy(`buy-el:${k}`, R.elixirPrice(l)))).join('')}
  ${ware(ico('shield', 3), `Štít série <small>${S.shields}/${R.SHIELDS_MAX}</small>`, '<span class="muted">zachrání jeden den</span>', S.shields >= R.SHIELDS_MAX ? done('') : buy('buy-sh', R.shieldPrice(l)))}</div>`;
}
A['buy-po'] = () => { if (St.buyPotion()) { sfx('coin'); redo(); } };
A['buy-el'] = k => { if (St.buyElixir(k)) { sfx('heal'); redo(); } };
A['buy-sh'] = () => { if (St.buyShield()) { sfx('coin'); redo(); } };

// ---------- Kupec: každý den čtyři jiné kusy ----------
function shop() {
  const o = St.shop().items, j = St.junk(), full = S.bag.length >= St.BAG;
  return `<div class="list">${o.map(it => versus(it, buy(`buy-it:${it.id}`, R.offerPrice(it), full))).join('') || '<p class="center muted">Vyprodáno. Zítra bude nové zboží.</p>'}</div><button class="btn plain wide" data-a="junk" ${j.length ? '' : 'disabled'}><span>Prodat slabší${j.length ? ` (${j.length})` : ''}</span>${j.length ? `<span class="pr">${price('+' + j.reduce((a, it) => a + R.sellPrice(it), 0))}</span>` : ''}</button>`;
}
A['buy-it'] = id => { const it = St.buyItem(id); if (!it) return; sfx('coin'); if (St.usable(it)) { St.equip(it.id); toast('Nasazeno', { icon: it.icon, tier: it.tier }); } else toast('V batohu', { icon: it.icon, tier: it.tier }); redo(); };
A.junk = () => { const r = St.sellJunk(); if (!r.n) return; sfx('coin'); toast(`+${r.p}`, { icon: 'coin' }); if (document.querySelector('.tabs4')) redo(); else after(); };

// ---------- Zvěřinec ----------
function pets() {
  const top = R.topZone(S), good = St.goodDays(), st = R.petStage(good), nx = R.PET_STAGES[st + 1];
  return `<div class="list">${R.PETS.map(p => { const own = S.pets.includes(p.id), egg = p.id === 'egg', shut = !own && top < p.zone, b = bonus(R.petBonus(p.id, good)); return `<div class="ware ${S.pet === p.id ? 'sel' : ''}"><span class="im ${shut ? 'dark1' : ''}">${petImg(p.id, 2)}</span><div class="grow"><h3>${egg ? R.PET_STAGES[st].name : p.name}</h3><div class="chips">${b}${egg && nx ? `<span class="muted">poroste za ${pl(nx.days - good, 'den', 'dny', 'dní')}</span>` : ''}</div></div>${S.pet === p.id ? done('') : own ? `<button class="btn plain small" data-a="pet:${p.id}">Vzít</button>` : shut ? `<span class="muted lockz">${ico('lock', 2)}${R.ZONES[p.zone].name}</span>` : buy(`buy-pet:${p.id}`, p.cost)}</div>`; }).join('')}</div>`;
}
A.pet = id => { St.setPet(id); sfx('loot'); redo(); };
A['buy-pet'] = id => { if (St.buyPet(id)) { haptic(); sfx('win'); redo(); } };
