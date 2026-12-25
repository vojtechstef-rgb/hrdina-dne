// Hrdina: výbava kolem postavy, hodnoty, vlastnosti a batoh.
import * as R from './rules.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import { S } from './state.js';
import { sfx } from './audio.js';
import { $, esc, title, toast, closeSheet } from './ui.js';
import { A, views, open, after, ico, pl, faceImg, heroView, heroImg } from './core.js';
import { box, itemSheet, bonus, lasts, UP } from './items.js';
import { itemIco } from './sprites.js';
import './battle.js';
const LEFT = ['helm', 'armor', 'gloves', 'belt', 'boots'], RIGHT = ['weapon', 'shield', 'amulet', 'ring', 'talisman'];
/** Hrdina s mazlíčkem v krajině, kde zrovna bojuje. */
const portrait = () => heroView(S.look, S.gear, { w: 46, h: 60, x: -1, y: 26, zone: R.topZone(S), turn: 1, pet: [S.pet, R.petStage(St.goodDays())] });
const best = () => S.bag.some(St.usable);
/** Zvětšení, které na tomhle displeji vyjde na celé body. */
const crisp = k => { const D = Math.max(1, Math.round(devicePixelRatio || 1)); return Math.max(1, Math.round(k * D)) / D; };
/** Celá sada z jednoho materiálu na vlastním hrdinovi: na co se dá těšit. */
const kit = (tier, rar) => Object.fromEntries(R.SLOT_KEYS.map(k => [k, { tier, rar, icon: k === 'weapon' && S.gear.weapon?.tier ? S.gear.weapon.icon : 'sword' }])), has = t => St.level() >= R.TIERS[t].lv && t <= R.topZone(S) + 1;
views.hrdina = {
  draw(m) {
    const h = St.stats(), l = St.life(h), slot = k => box(S.gear[k], { slot: k, a: `worn:${k}`, mark: S.bag.some(it => it.slot === k && St.usable(it)) ? UP : '' }), bag = [...S.bag].sort((a, b) => St.usable(b) - St.usable(a) || b.tier - a.tier || b.rar - a.rar), j = St.junk(), mats = S.mats.map((n, i) => [i, n]).filter(([i, n]) => i && n);
    m.innerHTML = `<div class="pad"><div class="doll"><div class="col">${LEFT.map(slot).join('')}</div><button class="stand" data-a="look" aria-label="Upravit vzhled">${portrait()}<b>${esc(S.name)}</b></button><div class="col">${RIGHT.map(slot).join('')}</div></div>
    <div class="panel dark nums5">${Object.entries(R.STAT).map(([k, s]) => `<button data-a="stat:${k}">${ico(s.icon, 2)}<b>${k === 'hp' ? h.hp : k === 'crit' || k === 'luck' ? R.statText(k, h[k] * 100) : h[k]}</b><span>${s.short || s.name}</span></button>`).join('')}</div>
    <div class="section"><h2>Vlastnosti</h2></div><div class="panel attrs">${Object.entries(R.ATTR).map(([k, a]) => { const t = R.training(S.attr[k]), v = h.attr[k]; return `<button class="attr" data-a="attr:${k}" style="--fill:${a.color}">${ico(a.icon, 2)}<span class="grow">${a.name}</span><em>${R.STAT[a.stat].short || R.STAT[a.stat].name} +${R.statText(a.stat, R.attrGives(k, v))}</em><b>${v}</b><span class="track"><i style="width:${100 * t.have / t.need}%"></i></span></button>`; }).join('')}</div>
    <div class="section"><h2>Batoh <span>${S.bag.length}/${St.BAG}</span></h2>${mats.length ? `<div class="mats on">${mats.map(([i, n]) => `<span>${ico(Sp.matIcon(i), 2)}${n}</span>`).join('')}</div>` : ''}</div>
    ${bag.length ? `<div class="panel"><div class="bag">${bag.map(it => box(it, { a: `item:${it.id}`, mark: St.usable(it) ? UP : it.fresh ? '<i class="new"></i>' : '' })).join('')}</div></div>` : ''}
    <div class="row">${best() ? '<button class="btn green grow" data-a="best">Nasadit nejlepší</button>' : ''}${j.length ? `<button class="btn plain grow" data-a="junk">Prodat slabší (${j.length})</button>` : ''}<button class="btn night grow" data-a="smith">${ico('anvil', 2)}Kovář</button></div>
    <div class="section"><h2>Zbroje</h2></div><div class="panel sets">${R.TIERS.slice(1).map((t, i) => `<button class="${has(i + 1) ? '' : 'no'}" data-a="set-of:${i + 1}" aria-label="${t.mat}">${heroImg(S.look, kit(i + 1, 3), crisp(1.7))}<span>${has(i + 1) ? t.mat : `${ico('lock', 1)}${t.lv}`}</span></button>`).join('')}</div></div>`;
  },
};
A.worn = k => { const it = S.gear[k], b = S.bag.filter(x => x.slot === k && St.usable(x)).sort((x, y) => R.itemScore(y) - R.itemScore(x))[0]; if (b) return itemSheet(b); it ? itemSheet(it) : A.smith(k); };
let look = 4;
/** Pravítko síly: materiály vedle sebe podle map a šipka, kam mezi nimi patří zvolená kvalita. */
const ruler = (t, rar) => { const from = R.TIERS[1].ilvl, at = v => `left:${(100 * (v - from) / (R.TIERS[8].ilvl + R.RAR[5].q - from)).toFixed(1)}%`; return `<div class="ruler" aria-hidden="true">${R.TIERS.slice(1).map((m, i) => `<i class="${i + 1 === t ? 'on' : ''}" style="${at(m.ilvl)}">${ico(Sp.matIcon(i + 1), 2)}</i>`).join('')}<b class="q${rar}" style="${at(R.TIERS[t].ilvl + R.RAR[rar].q)}"></b></div>`; };
A['set-of'] = (v, _, keep) => { const t = +v, T = R.TIERS[t], z = R.ZONES[t - 1]; open(`${title(T.mat, `${z.name}, od úrovně ${T.lv}`)}<div class="hero-pick tall">${heroView(S.look, kit(t, look), { w: 58, h: 58, y: 10, zone: t - 1, turn: 1 })}</div><div class="seg qs">${[1, 3, 4, 5].map(q => `<button class="${q === look ? 'on' : ''}" data-a="set-q:${t}:${q}">${R.RAR[q].name}</button>`).join('')}</div>${ruler(t, look)}<p class="muted center">${lasts({ tier: t, rar: look }) || '&nbsp;'}</p>`, { label: T.mat, keep: keep === 1 }); };
A['set-q'] = v => { const [t, q] = v.split(':').map(Number); look = q; sfx('tap'); A['set-of'](t, 0, 1); };
A.best = () => { const n = St.equipBest(); if (n) { sfx('loot'); toast(`Nasazeno ${pl(n, 'kus', 'kusy', 'kusů')}`, { icon: 'armor' }); after(); } };

// ---------- Odkud se hodnota bere ----------
A.stat = k => {
  const s = R.STAT[k], h = St.stats(), T = St.today(), at = Object.entries(R.ATTR).find(([, a]) => a.stat === k), f = v => '+' + R.statText(k, v), base = { atk: 16, hp: 60, def: 0, crit: 4, luck: 0 }[k], rows = [], n = it => St.upOf(it.slot), nm = it => esc(it.name) + (n(it) ? ` +${n(it)}` : '');
  if (base) rows.push(['Základ', f(base), ico('hero', 2)]); rows.push([`${at[1].name} ${h.attr[at[0]]}`, f(R.attrGives(at[0], h.attr[at[0]])), ico(at[1].icon, 2)]);
  for (const it of Object.values(S.gear)) if (it && R.SLOTS[it.slot].stat === k) rows.push([nm(it), f(R.itemValue(it, n(it))), itemIco(it, 26)]); for (const it of Object.values(S.gear)) if (it?.af?.[k]) rows.push([nm(it), `+${it.af[k]} %`, itemIco(it, 26)]);
  const p = R.petBonus(S.pet, S.stats.good)[k]; if (p) rows.push(['Mazlíček', `+${p} %`, ico('paw', 2)]); if (S.elix[k] === T) rows.push([R.ELIXIR[k].name, `+${R.ELIXIR[k].add} %`, ico(R.ELIXIR[k].icon, 2)]);
  const note = { def: `Sníží každé zranění o ${Math.round(h.red * 100)} %.`, crit: 'Šance na zásah 1,75×.', luck: `Lepší kořist a coiny +${Math.round((h.coin - 1) * 100)} %.` }[k];
  open(`${title(s.name, '', ico(s.icon, 4))}<div class="list sum">${rows.map(([n, v, i]) => `<div><i>${i}</i><span class="grow">${n}</span><b>${v}</b></div>`).join('')}<div class="all">${ico(s.icon, 2)}<span class="grow">Celkem</span><b>${k === 'crit' || k === 'luck' ? R.statText(k, h[k] * 100) : h[k]}</b></div></div>${note ? `<p class="muted center">${note}</p>` : ''}`, { mid: 1, label: s.name });
};
A.attr = k => { const a = R.ATTR[k], v = St.stats().attr[k], t = R.training(S.attr[k]), l = St.level(); open(`${title(a.name, '', ico(a.icon, 4))}<div class="list sum"><div>${ico('xp', 2)}<span class="grow">Úroveň</span><b>${l}</b></div><div>${ico('list', 2)}<span class="grow">Trénink</span><b>+${t.plus}</b></div><div class="all">${ico(a.icon, 2)}<span class="grow">Celkem</span><b>${v}</b></div></div><p class="muted center">Každou úroveň +1. Navíc ji trénují úkoly: ${a.from}.</p>`, { mid: 1, label: a.name }); };

// ---------- Vzhled ----------
let lk = null;
export const lookForm = (l, hats) => `${hats ? `<div class="hats">${[{ id: '', name: 'Bez čepice' }, ...R.HATS].map(h => { const own = !h.id || (S.seen.hats || []).includes(h.id); return `<button class="${(l.hat || '') === h.id ? 'on' : ''} ${own ? '' : 'lock'}" data-a="${own ? `lk:hat:${h.id}` : `hat-how:${h.id}`}" aria-label="${h.name}">${faceImg({ ...l, hat: h.id }, S.gear, 2.5)}</button>`; }).join('')}</div>` : ''}
  <div class="sw-row">${Sp.HAIR.map((c, i) => `<button class="${i === l.hair ? 'on' : ''}" style="background:${c}" data-a="lk:hair:${i}" aria-label="Barva vlasů ${i + 1}"></button>`).join('')}</div><div class="seg">${['Krátké', 'Dlouhé'].map((n, i) => `<button class="${i === (l.long || 0) ? 'on' : ''}" data-a="lk:long:${i}">${n} vlasy</button>`).join('')}</div><div class="sw-row">${Sp.SKIN.map((c, i) => `<button class="${i === l.skin ? 'on' : ''}" style="background:${c}" data-a="lk:skin:${i}" aria-label="Barva pleti ${i + 1}"></button>`).join('')}</div><div class="sw-row">${Sp.CLOTH.map((c, i) => `<button class="${i === l.cloth ? 'on' : ''}" style="background:${c}" data-a="lk:cloth:${i}" aria-label="Barva oblečení ${i + 1}"></button>`).join('')}</div>`;
const drawLook = keep => open(`${title('Vzhled')}<div class="hero-pick">${heroView(lk, S.gear, { k: 4, h: 40 })}</div><input type="text" id="l-name" maxlength="16" value="${esc(lk.name)}" autocomplete="off" enterkeyhint="done" aria-label="Jméno">${lookForm(lk, 1)}<button class="btn green wide" data-a="lk-save">Uložit</button>`, { label: 'Vzhled', keep });
A.look = () => { lk = { ...S.look, name: S.name }; drawLook(); };
/** Úvodní obrazovka si formulář půjčuje, proto jde změna přesměrovat. */
export const lookTo = { f: null };
A.lk = v => { const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1), q = k === 'hat' ? x : +x; sfx('tap'); if (lookTo.f) return lookTo.f(k, q); lk.name = $('#l-name').value; lk[k] = q; drawLook(1); };
A['hat-how'] = id => { const h = R.HATS.find(q => q.id === id); toast(h.how, { icon: 'lock' }); };
A['lk-save'] = () => { const n = $('#l-name').value.trim().slice(0, 16); if (!n) return toast('Hrdina potřebuje jméno.', { icon: 'edit' }); const { name, ...look } = lk; S.name = n; S.look = look; St.save(); closeSheet(); after(); };
