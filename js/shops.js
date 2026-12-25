// Obchody v městečku: kovář, čaroobchod, kupec a zvěřinec. Všude je vidět, co má hrdina právě na sobě.
import * as R from './rules.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import { S } from './state.js';
import * as World from './world.js';
import { sfx, haptic } from './audio.js';
import { esc, toast, short } from './ui.js';
import { A, open, after, ico, pl, petImg, faceImg, heroView } from './core.js';
import { box, versus, change, diff, gives, bonus, price, quality, upBtn, workBtn, lootSheet, UP } from './items.js';
const SHOPS = { smith: ['Kovář', 'anvil'], magic: ['Čaroobchod', 'cauldron'], shop: ['Kupec', 'bag'], pets: ['Zvěřinec', 'paw'] };
let cur = 'smith', sel = 'weapon';
const draw = keep => {
  const n = SHOPS[cur][0]; open(`<div class="row head"><span class="who">${faceImg(...World.WHO[cur])}</span><h2 class="grow">${n}</h2><span class="pill">${ico('coin', 2)}${short(S.coins)}</span><button class="x" data-a="close" aria-label="Zavřít">×</button></div>
  <div class="seg tabs4">${Object.entries(SHOPS).map(([k, [t, i]]) => `<button class="${k === cur ? 'on' : ''}" data-a="shop:${k}" aria-label="${t}">${ico(i, 2)}</button>`).join('')}</div>${{ smith, magic, shop, pets }[cur]()}`, { label: n, keep });
};
A.shop = k => { const inside = document.querySelector('.tabs4'); cur = k; draw(!!inside); };
const redo = () => { after(); draw(1); };

// ---------- Kovář: moje výbava, u vybraného místa vylepšení a práce s materiálem ----------
function smith() {
  const t = St.craftTier(), it = S.gear[sel], n = St.upOf(sel), own = S.mats.map((n, i) => [i, n]).filter(([i, n]) => i && (n || i === t)), all = St.upPlan();
  return `<div class="grid5">${R.SLOT_KEYS.map(k => box(S.gear[k], { slot: k, a: `smith-s:${k}`, on: k === sel, val: 1, mark: St.work(k)?.ok ? UP : '' })).join('')}</div><div class="mats">${own.map(([i, n]) => `<span>${ico(Sp.matIcon(i), 2)}${n}</span>`).join('')}</div>
  <div class="well"><div class="row"><h3 class="grow">${it ? `${esc(it.name)}${n ? ` +${n}` : ''}` : R.SLOTS[sel].name}</h3>${it ? quality(it) : '<span class="muted">nic</span>'}</div>${it ? `<div class="chips">${gives(it)}</div>` : ''}${workBtn(sel)}${upBtn(sel)}</div>${all.n > 1 ? `<button class="btn plain wide deal" data-a="up-all"><span>Vylepšit všude ${all.n}×</span><span class="pr">${price(all.coins)}</span></button>` : ''}`;
}
/** Všechno najednou: utratí coiny rovnoměrně za nejlevnější vylepšení a ukáže, o kolik hrdina zesílil. */
A['up-all'] = () => { const a = St.stats(); if (!St.upgradeAll()) return; const b = St.stats(); haptic(); sfx('crit'); redo(); document.querySelectorAll('.sheet .slot').forEach((e, i) => { e.style.animationDelay = `${i * 45}ms`; e.classList.add('hitit'); }); toast('', { html: `${ico('sword', 2)}+${b.atk - a.atk} ${ico('heart', 2)}+${b.hp - a.hp}` }); };
A['smith-s'] = k => { sel = k; sfx('tap'); draw(1); };
A.smith = k => { const inside = document.querySelector('.tabs4'); if (k) sel = k; cur = 'smith'; draw(!!inside); };

// ---------- Čaroobchod ----------
const ware = (img, name, sub, btn) => `<div class="ware"><span class="im">${img}</span><div class="grow"><h3>${name}</h3><div class="chips">${sub}</div></div>${btn}</div>`, buy = (a, p, no) => `<button class="btn gold small" data-a="${a}" ${no || S.coins < p ? 'disabled' : ''}>${ico('coin', 2)}${p}</button>`, done = t => `<span class="own">${ico('check', 2)}${t}</span>`;
function magic() {
  const l = St.level(), left = St.potionsLeft(), T = St.today(), full = S.potions >= R.POTION_MAX;
  return `<div class="list">${ware(ico('potion', 3), `Lektvar <small>${S.potions}/${R.POTION_MAX}</small>`, `<span class="chip up">${ico('heart', 1)}plné životy</span><span class="muted">${left ? `dnes ještě ${left}` : 'zase zítra'}</span>`, buy('buy-po', St.potionCost(), !left || full))}
  ${Object.entries(R.ELIXIR).map(([k, e]) => ware(ico(e.icon, 3), e.name, S.elix[k] === T ? '<span class="muted">do konce dne</span>' : `${diff(R.heroStats({ ...S, elix: { ...S.elix, [k]: T } }, T))}<span class="muted">na den</span>`, S.elix[k] === T ? done('') : buy(`buy-el:${k}`, R.elixirPrice(l)))).join('')}
  ${ware(ico('shield', 3), `Štít série <small>${S.shields}/${R.SHIELDS_MAX}</small>`, '<span class="muted">zachrání jeden den</span>', S.shields >= R.SHIELDS_MAX ? done('') : buy('buy-sh', R.shieldPrice(l)))}</div>`;
}
A['buy-po'] = () => { if (St.buyPotion()) { sfx('coin'); redo(); } };
A['buy-el'] = k => { if (St.buyElixir(k)) { sfx('heal'); redo(); } };
A['buy-sh'] = () => { if (St.buyShield()) { sfx('coin'); redo(); } };

// ---------- Kupec: epický kousek týdne a každý den čtyři jiné kusy ----------
function shop() {
  const Q = St.shop(), j = St.junk(), full = S.bag.length >= St.BAG, e = Q.epic, left = 7 - R.dow(St.today());
  return `${e ? `<div class="prime"><div class="who2">${heroView(S.look, { ...S.gear, [e.slot]: e }, { k: 3, w: 40, h: 42, y: 5 })}</div><div class="grow">${quality(e)}<h3>${esc(e.name)}</h3><div class="chips">${change(e)}</div><div class="row"><span class="muted grow">ještě ${pl(left, 'den', 'dny', 'dní')}</span>${buy(`buy-it:${e.id}`, R.offerPrice(e), full)}</div></div></div>` : ''}
  <div class="list">${Q.items.map(it => versus(it, buy(`buy-it:${it.id}`, R.offerPrice(it), full))).join('') || '<p class="center muted">Zítra bude nové zboží.</p>'}</div><button class="btn plain wide" data-a="junk" ${j.length ? '' : 'disabled'}><span>Prodat slabší${j.length ? ` (${j.length})` : ''}</span>${j.length ? `<span class="pr">${price('+' + j.reduce((a, it) => a + R.sellPrice(it), 0))}</span>` : ''}</button>`;
}
A['buy-it'] = id => { const it = St.buyItem(id); if (!it) return; if (it.rar >= R.EPIC) { lootSheet({ name: 'Je tvůj', r: { item: it }, kind: 1 }); return after(); } sfx('coin'); if (St.usable(it)) { St.equip(it.id); toast('Nasazeno', { it }); if (World.isRunning()) World.refresh(); } else toast('V batohu', { it }); redo(); };
A.junk = () => { const r = St.sellJunk(); if (!r.n) return; sfx('coin'); toast(`+${r.p}`, { icon: 'coin' }); if (document.querySelector('.tabs4')) redo(); else after(); };

// ---------- Zvěřinec ----------
function pets() {
  const top = R.topZone(S), good = St.goodDays(), st = R.petStage(good), nx = R.PET_STAGES[st + 1];
  return `<div class="list">${R.PETS.map(p => { const own = S.pets.includes(p.id), egg = p.id === 'egg', shut = !own && top < p.zone, b = bonus(R.petBonus(p.id, good)); return `<div class="ware ${S.pet === p.id ? 'sel' : ''}"><span class="im ${shut ? 'dark1' : ''}">${petImg(p.id, 2)}</span><div class="grow"><h3>${egg ? R.PET_STAGES[st].name : p.name}</h3><div class="chips">${b}${egg && nx ? `<span class="muted">poroste za ${pl(nx.days - good, 'den', 'dny', 'dní')}</span>` : ''}</div></div>${S.pet === p.id ? done('') : own ? `<button class="btn plain small" data-a="pet:${p.id}">Vzít</button>` : shut ? `<span class="muted lockz">${ico('lock', 2)}${R.ZONES[p.zone].name}</span>` : buy(`buy-pet:${p.id}`, p.cost)}</div>`; }).join('')}</div>`;
}
A.pet = id => { St.setPet(id); sfx('loot'); redo(); };
A['buy-pet'] = id => { if (St.buyPet(id)) { haptic(); sfx('win'); redo(); } };
