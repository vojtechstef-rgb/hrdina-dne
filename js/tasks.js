// Úkoly: seznam na dnešek, nový úkol, série a denní truhla.
import * as R from './rules.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import { S } from './state.js';
import * as Scene from './scene.js';
import * as Focus from './focus.js';
import * as Push from './push.js';
import { sfx, haptic } from './audio.js';
import { $, esc, title, toast, fly, soon, gainList } from './ui.js';
import { A, views, show, open, ask, after, ico, pl, levelSoon, closeSheet } from './core.js';
import { lootSheet } from './items.js';
import { heroView } from './stage.js';
const prog = { now: 0, from: 0, party: false }, dm = k => { const d = R.parseDay(k); return `${d.getDate()}. ${d.getMonth() + 1}.`; };

// ---------- Seznam ----------
function scene() {
  const c = $('#scene'), p = St.progress(); prog.now = p.total ? p.done / p.total : 0; prog.party = p.total > 0 && p.done === p.total; if (!c) return;
  const k = JSON.stringify([S.look, Sp.wearing(S.gear), S.gear.weapon?.icon, S.pet, R.petStage(St.goodDays()), new Date().getHours(), St.giftReady(), c.clientWidth]); if (c.dataset.k !== k) { c.dataset.k = k; Scene.start(c, prog); prog.from = prog.now; }
}
/** Jediné místo s odměnou za den: plamínek série, kolik je hotovo, a truhla za všechno. */
function strip() {
  const p = St.progress(), c = St.chest(), good = St.todayGood(), st = St.streakNow(), pct = p.total ? 100 * p.done / p.total : 0, at = p.total ? 100 * R.needForGood(p.total) / p.total : 60;
  return `<button class="fl ${good ? '' : 'dim'}" data-a="streak" aria-label="Série ${pl(st, 'den', 'dny', 'dní')}">${ico(fire(st), 3)}<b>${st}</b></button><div class="dtrack" role="img" aria-label="Splněno ${p.done} z ${p.total}"><i style="width:${pct}%"></i>${p.total > 1 && at < 100 ? `<span class="${good ? '' : 'dim'}" style="left:${at}%">${ico(St.potionDue() && !good ? 'potion' : 'flame', 1)}</span>` : ''}</div><button class="chb ${c.ready ? 'ready' : ''}" data-a="chest" aria-label="${R.CHEST[c.kind].name}">${ico(c.open ? 'open' : R.CHEST[c.kind].icon, 3, c.ready || c.open || c.kind ? '' : 'dim')}${c.open || c.kind ? '' : `<small>${percent(R.epicChance(0, S.dry, St.stats().luck))}</small>`}</button>`;
}
/** Šance v procentech, malá s jedním desetinným místem. */
const percent = v => v >= .1 ? `${Math.round(v * 100)} %` : `${(v * 100).toFixed(1).replace('.', ',')} %`;
/** Plamínek série má barvu ohně, který už hrdina nechává za patami. */
const fire = st => R.trailOf(st) > 0 ? 'trail' + R.trailOf(st) : 'flame';
const due = t => { const T = St.today(); return !t.due ? '' : t.due < T ? '<span class="hot">po termínu</span>' : t.due === T ? '' : t.due === R.addDays(T, 1) ? '<span>zítra</span>' : `<span>${dm(t.due)}</span>`; };
function card(t) {
  const todo = St.isTodo(t), done = St.isDone(t), n = St.countOf(t), tg = t.target || 1, st = todo ? 0 : St.habitStreak(t), meta = done ? '' : [t.after ? `<span class="cue">${esc(t.after)}</span>` : '', t.from ? R.inWindow(t) ? `<span class="ok">teď +20 %</span>` : `<span>${Push.hour(t.from)}–${Push.hour(t.to)}</span>` : '', todo ? due(t) + (t.at && t.due >= St.today() ? `<span>${Push.hour(t.at)}</span>` : '') : '', Push.isOn() && Push.bellOf(t) ? ico('bell', 1) : '', st > 1 ? `<span class="fire">${ico('flame', 1)}${st}</span>` : ''].join('');
  return `<div class="panel task ${done ? 'done' : ''}" style="--cat:${R.ATTR[t.cat]?.color || '#c28569'}" data-id="${t.id}"><button class="ic" data-a="task:${t.id}" aria-label="Podrobnosti: ${esc(t.name)}">${ico(t.icon, done ? 2 : 3)}${t.medal >= 0 && !done ? ico('medal' + t.medal, 1, 'md') : ''}</button><button class="tx" data-a="task:${t.id}"><div class="nm">${esc(t.name)}</div>${meta ? `<div class="mt">${meta}</div>` : ''}</button><button class="tick" data-a="tick:${t.id}" aria-label="${done ? 'Vrátit zpět' : 'Splnit'}: ${esc(t.name)}" aria-pressed="${done}">${done ? ico('check', 2) : tg > 1 ? `<span class="part" style="height:${100 * n / tg}%"></span><span>${n}/${tg}</span>` : ''}</button></div>`;
}
const rank = t => St.isTodo(t) ? 1 : R.inWindow(t) ? 0 : t.from ? 2 : 1;
function list() {
  const T = St.today(), on = St.habitsOn(), open_ = S.todos.filter(t => !t.done), isNow = t => t.due && t.due <= T, now = [...on.filter(h => !St.isDone(h)), ...open_.filter(isNow)].sort((a, b) => rank(a) - rank(b)), later = open_.filter(t => !isNow(t)).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')), done = [...on.filter(h => St.isDone(h)), ...S.todos.filter(t => t.done === T)], off = S.habits.filter(h => !h.archived && !on.includes(h)), p = St.progress(), c = St.chest();
  return `<div class="section"><h2>Dnes${p.total ? ` <span>${p.done}/${p.total}</span>` : ''}</h2>${St.comeback() ? '<b class="tag" style="background:#8a3fc4">návrat +50 %</b>' : ''}<button class="btn gold small" data-a="new">${ico('plus', 2)}Úkol</button></div>
  ${c.ready ? `<button class="btn wide" data-a="chest">${ico(R.CHEST[c.kind].icon, 2)}Otevřít truhlu</button>` : ''}${now.map(card).join('')}${!now.length && !done.length ? `<button class="empty" data-a="new">${ico('list', 4)}<span>${S.habits.length ? 'Dnes nic. Volno!' : 'Přidej první úkol'}</span></button>` : ''}
  ${done.map(card).join('')}${later.length ? `<div class="section"><h2>Později</h2></div>${later.map(card).join('')}` : ''}${off.length ? `<button class="more" data-a="off">Jiné dny (${off.length})</button>` : ''}`;
}
views.ukoly = {
  draw(m, keep) { if (!keep || !$('#scene')) m.innerHTML = '<div class="scene"><canvas id="scene" data-a="fire"></canvas></div><div class="day"></div><div class="pad" id="list"></div>'; $('.day', m).innerHTML = strip(); $('#list', m).innerHTML = list(); scene(); },
  leave() { Scene.stop(); prog.from = prog.now; },
};
A.fire = () => { if (St.giftReady()) return A.gift(); Scene.cheer(); };
A.off = () => { const on = St.habitsOn(); open(`${title('Jiné dny')}${S.habits.filter(h => !h.archived && !on.includes(h)).map(h => `<button class="row" data-a="task:${h.id}">${ico(h.icon, 3)}<span class="grow">${esc(h.name)}<br><span class="muted">${daysText(h.days)}</span></span></button>`).join('')}`); };

// ---------- Splnění ----------
let offered = 0;
/** Upozornění se nabídnou jednou, po prvním povedeném dni a až po všech oslavách. */
function offer() { if (offered || S.seen.bell || S.push.on || Push.support() !== 'ok' || Notification.permission === 'denied') return; offered = 1; soon(() => { S.seen.bell = 1; St.save(1); A.bell(); }, 3200); }
const tag = (t, c) => `<b class="tag" style="background:${c}">${t}</b>`;
function finish(t, r, el, wasGood) {
  if (r.partial) { sfx('part'); return after(); } sfx('done'); Scene.cheer(); const from = document.querySelector(`[data-a="tick:${t.id}"]`) || el; if (from?.isConnected) { fly(from, 'xp', 4, '.xpb'); fly(from, 'coin', 4, '#p-co'); if (r.potions) fly(from, 'potion', r.potions, '#p-po'); }
  toast('', { html: gainList(r).map(([i, n]) => `<span>${ico(i, 1)}+${n}</span>`).join('') + (r.back ? tag('návrat', '#8a3fc4') : r.focus ? tag('soustředění', '#2a6fc0') : r.onTime ? tag('včas', '#2f8a34') : ''), tag: 'r', ms: 2400 });
  if (!wasGood && St.todayGood()) setTimeout(() => { const st = St.streakNow(), i = R.TRAILS.findIndex(q => q.at === st), n = pl(st, 'den', 'dny', 'dní'); toast(i < 0 ? `Série ${n}` : `${R.TRAILS[i].name} za ${n}`, { icon: i < 0 ? fire(st) : 'trail' + i, color: '#ffd98a' }); }, 1300);
  if (r.medal !== null) soon(() => medal(t, r.medal), 900); levelSoon(r); if (St.todayGood()) offer(); after(); requestAnimationFrame(() => requestAnimationFrame(() => { document.querySelector(`.task[data-id="${t.id}"] .tick`)?.classList.add('pop'); if (St.chest().ready) $('#main').scrollTo({ top: 0, behavior: 'smooth' }); }));
}
A.tick = (id, el) => { const t = St.findTask(id); if (!t) return; haptic(); if (St.isDone(t)) return ask('Vrátit zpět?', 'Odměna se odečte.', 'Vrátit', () => { St.untick(t); sfx('undo'); }); const g = St.todayGood(), r = St.tick(t); if (r) finish(t, r, el, g); };
A.minus = id => { const t = St.findTask(id); if (t) St.untick(t); closeSheet(); after(); };
const medal = (t, m) => { sfx('win'); open(`<div class="loot"><div class="rays">${ico('medal' + m, 9)}</div><h2>${R.MEDALS[m][1]}</h2><p>${esc(t.name)}, ${R.MEDALS[m][0]}×</p></div><button class="btn gold wide" data-a="close">Super</button>`, { mid: 1, label: 'Medaile' }); };
A.chest = () => { haptic(); const c = St.chest(), r = St.openChest(); if (r) { lootSheet({ name: R.CHEST[r.kind].name, r, kind: r.kind }); after(); } else inside(); };
/** Co v nejbližší truhle může být: šance podle kvality a jak den po dni roste, dokud nepadne něco epického. Po otevření ukazuje tu zítřejší. */
function inside() {
  const p = St.progress(), done = St.chest().open, days = St.chestAhead(), { kind } = days[0], C = R.CHEST[kind], q = R.chestOdds(kind, { dry: S.dry, luck: St.stats().luck }), day = (k, i) => i > 1 || (i && done) ? R.DAYS[R.dow(k)].toLowerCase() : i || done ? 'zítra' : 'dnes';
  open(`<div class="loot"><div class="pale">${ico(C.icon, 7)}</div><h2>${C.name}</h2><p>${done ? 'Zítra, až bude hotovo všechno.' : !p.total ? 'Přidej si na dnešek úkoly.' : p.total > 4 ? `Až bude hotovo všech ${p.total} úkolů.` : p.total > 1 ? `Až budou hotové všechny ${p.total} úkoly.` : 'Až bude úkol hotový.'}</p></div>
  <div class="oddsl">${q.map((v, i) => v > .001 ? `<span><i class="b${i}"></i>${R.RAR[i].name}<b>${percent(v)}</b></span>` : '').join('')}</div>
  ${days.length > 1 ? `<div><p class="center"><b class="ql q4">Epický</b> nebo <b class="ql q5">legendární</b> kus</p><div class="climb">${days.map((d, i) => `<span class="${i ? '' : 'now'}"><b>${d.p < 1 ? Math.round(d.p * 100) + ' %' : d.kind ? ico(R.CHEST[d.kind].icon, 2) : 'jistě'}</b><i class="${d.kind ? 'au' : ''}" style="height:${Math.max(4, Math.round(74 * d.p))}px"></i><em>${day(d.k, i)}</em></span>`).join('')}</div></div>` : ''}<button class="btn gold wide" data-a="close">Jasně</button>`, { mid: 1, label: C.name });
}
A.gift = () => { const r = St.openGift(); if (r) { lootSheet({ name: 'Veselé Vánoce!', r, kind: 3 }); after(); } };
A.streak = () => {
  const st = St.streakNow(), now = St.today(), mon = R.addDays(now, -R.dow(now)), gold = R.daysToGold(st), tr = R.trailOf(st);
  open(`${title('Série')}<div class="loot"><div class="bigfl ${St.todayGood() ? '' : 'dim'}">${ico(fire(st), 9)}<b>${st}</b></div></div><div class="wk">${R.DAYS.map((d, i) => { const k = R.addDays(mon, i), p = St.progress(k), ok = k <= now && R.goodDay(p.done, p.total); return `<span class="${ok ? 'ok' : ''} ${k === now ? 'now' : ''}">${ico('flame', 2)}${d}</span>`; }).join('')}</div>
  <div class="nums"><div><b>${S.best}</b><span>nejdelší</span></div><div><b>${S.shields}/${R.SHIELDS_MAX}</b><span>štíty</span></div><div><b>+${Math.round(R.streakBonus(S.streak) * 100)} %</b><span>odměny</span></div><div><b>${gold}</b><span>${gold === 1 ? 'den' : gold < 5 ? 'dny' : 'dní'} do zlaté</span></div></div><div class="trl">${R.TRAILS.map((q, i) => `<button class="${i <= tr ? 'ok' : ''}" data-a="trail:${i}" aria-label="${q.name}, ${pl(q.at, 'den', 'dny', 'dní')}">${ico('trail' + i, 3)}<span>${pl(q.at, 'den', 'dny', 'dní')}</span></button>`).join('')}</div><p class="muted center">Den platí od 60 % úkolů a dá lektvar. Štít sérii jednou zachrání.</p>`, { mid: 1, label: 'Série' });
};
/** Ukázka ohně, který hrdina za takovou sérii nechává ve světě za patami. */
A.trail = v => { const i = +v, q = R.TRAILS[i], st = St.streakNow(); open(`${title(q.name, st >= q.at ? 'hoří za hrdinou, dokud drží série' : `ještě ${pl(q.at - st, 'den', 'dny', 'dní')} v řadě`, ico('trail' + i, 3))}<div class="hero-pick tall">${heroView(S.look, S.gear, { w: 66, h: 54, y: 12, zone: Math.max(0, S.world.zone), trail: i })}</div><button class="btn gold wide" data-a="streak">Zpět</button>`, { label: q.name }); };

// ---------- Podrobnosti ----------
const daysText = d => d.length === 7 ? 'každý den' : d.join() === '0,1,2,3,4' ? 've všední dny' : d.join() === '5,6' ? 'o víkendu' : d.map(i => R.DAYS[i]).join(', ');
A.task = id => {
  const t = St.findTask(id); if (!t) return; if (St.isTodo(t)) return t.done ? open(`${title(esc(t.name), 'splněno')}<button class="btn plain wide" data-a="tick:${id}">Vrátit zpět</button><button class="btn plain wide" data-a="remove:${id}">Smazat</button>`, { label: t.name }) : A.edit(id);
  const T = St.today(), first = R.addDays(T, -20 - R.dow(T)), n = St.timesDone(t), m = R.medalOf(n), nx = R.MEDALS[m + 1], done = St.isDone(t), on = St.isOn(t, T);
  open(`${title(esc(t.name), daysText(t.days) + (t.from ? `, ${t.from}–${t.to}` : ''), `<span class="ic" style="--cat:${R.ATTR[t.cat].color}">${ico(t.icon, 3)}</span>`)}<div class="heat">${Array.from({ length: 21 + R.dow(T) }, (_, i) => { const k = R.addDays(first, i); return `<i class="${St.isDone(t, k) && St.isOn(t, k) ? 'ok' : St.isOn(t, k) ? 'on' : ''} ${k === T ? 'now' : ''}">${R.parseDay(k).getDate()}</i>`; }).join('')}</div>
  <div class="nums"><div><b>${St.habitStreak(t)}</b><span>v řadě</span></div><div><b>${n}×</b><span>splněno</span></div><div><b class="mdl">${ico(`medal${Math.max(0, m)}`, 2, m < 0 ? 'dim' : '')}</b><span>${nx ? `další za ${nx[0] - n}×` : 'nejvyšší'}</span></div></div>
  ${on && !done ? `<button class="btn blue wide" data-a="focus:${id}">${ico('timer', 2)}Časovač +20 %</button>` : ''}${St.countOf(t) && !done ? `<button class="btn plain wide" data-a="minus:${id}">Ubrat jedno</button>` : ''}<button class="btn plain wide" data-a="edit:${id}">${ico('edit', 2)}Upravit</button>`, { label: t.name });
};
A.remove = id => { const t = St.findTask(id); if (t) ask('Smazat úkol?', St.isTodo(t) ? '' : 'Historie i odměny zůstanou.', 'Smazat', () => St.removeTask(t)); };

// ---------- Nový úkol a úprava ----------
let ed = null; const ALL = [0, 1, 2, 3, 4, 5, 6];
A.new = () => { ed = { name: '', icon: 'star', diff: 2, rep: 'day', days: ALL, when: 'today', due: St.today(), at: '', target: 1, from: '', to: '', bell: 0, after: '' }; form(); };
A.edit = id => { const t = St.findTask(id); if (!t) return; const T = St.today(), todo = St.isTodo(t); ed = { days: ALL, at: '', target: 1, from: '', to: '', bell: 0, after: '', ...t, own: 1, rep: todo ? 'once' : t.days.length === 7 ? 'day' : 'days', when: !todo || t.due === T ? 'today' : !t.due ? 'any' : t.due === R.addDays(T, 1) ? 'tom' : 'date', due: t.due || T, more: !!(t.from || t.after || t.target > 1) }; form(); };
const seg = (k, v, o, cls = '') => `<div class="seg ${cls}">${o.map(([i, n]) => `<button class="${i === v ? 'on' : ''}" data-a="e:${k}:${i}">${n}</button>`).join('')}</div>`;
function form(keep) {
  const e = ed, s = R.coinScale(St.level()), fresh = !e.id;
  open(`${title(fresh ? 'Nový úkol' : 'Upravit')}<div class="row"><button class="ic pickic" data-a="e:icons" aria-label="Změnit ikonu">${ico(e.icon, 3)}</button><input type="text" id="e-name" class="grow" maxlength="60" value="${esc(e.name)}" placeholder="Co chceš dělat?" autocomplete="off" enterkeyhint="done" aria-label="Název úkolu"></div>
  ${e.icons ? `<div class="icons">${Sp.HABIT_ICONS.map(i => `<button class="${i === e.icon ? 'on' : ''}" data-a="e:icon:${i}" aria-label="Ikona ${i}">${ico(i, 2)}</button>`).join('')}</div>` : ''}
  ${fresh && !e.name ? `<div class="chipsx">${R.TEMPLATES.map((t, i) => S.habits.some(h => h.name === t[0] && !h.archived) ? '' : `<button data-a="tpl:${i}">${ico(t[1], 2)}${t[0]}</button>`).join('')}</div>` : ''}
  ${seg('rep', e.rep, [['once', 'Jednou'], ['day', 'Každý den'], ['days', 'Některé dny']])}
  ${e.rep === 'once' ? seg('when', e.when, [['today', 'Dnes'], ['tom', 'Zítra'], ['any', 'Kdykoli'], ['date', ico('cal', 2)]], 'sub') + (e.when === 'date' ? `<input type="date" id="e-due" value="${e.due}" min="${St.today()}" aria-label="Datum">` : '') + (e.when !== 'any' && Push.support() ? `<div class="row"><button class="row grow" data-a="e:rem"><span class="grow">Upozornit</span>${e.at ? '' : '<span class="sw"></span>'}</button>${e.at ? `<input type="time" id="e-at" class="tm" value="${e.at}" aria-label="V kolik upozornit"><button class="swb" data-a="e:rem" aria-label="Neupozorňovat"><span class="sw on"></span></button>` : ''}</div>` : '') : e.rep === 'days' ? `<div class="seg sub">${R.DAYS.map((d, i) => `<button class="${e.days.includes(i) ? 'on' : ''}" data-a="e:day:${i}">${d}</button>`).join('')}</div>` : ''}
  ${seg('diff', e.diff, [1, 2, 3].map(d => [d, `<b>${R.DIFF[d].name}</b><span class="gn">${ico('xp', 1)}${R.DIFF[d].xp} ${ico('coin', 1)}${Math.round(R.DIFF[d].coins * s)}</span>`]), 'diff')}
  ${e.rep === 'once' ? '' : e.more ? `<div class="row"><span class="grow">Kolikrát denně</span><button class="btn plain sq" data-a="e:n:-1" aria-label="Méně">−</button><b class="cnt">${e.target}×</b><button class="btn plain sq" data-a="e:n:1" aria-label="Více">+</button></div><button class="row" data-a="e:win"><span class="grow">Ve stejný čas <span class="muted">+20 %</span></span><span class="sw ${e.from ? 'on' : ''}"></span></button>${e.from ? `<div class="row"><input type="time" id="e-from" value="${e.from}" aria-label="Od"><span>–</span><input type="time" id="e-to" value="${e.to}" aria-label="Do"></div>${Push.support() ? `<button class="row" data-a="e:bell"><span class="grow">Upozornit na začátku</span><span class="sw ${e.bell ? 'on' : ''}"></span></button>` : ''}` : ''}<input type="text" id="e-after" maxlength="40" value="${esc(e.after)}" placeholder="Po čem? Třeba po ranní kávě" autocomplete="off" enterkeyhint="done" aria-label="Po čem to uděláš">` : `<button class="more in" data-a="e:more">Počet, čas…</button>`}
  <button class="btn green wide" data-a="e-save">${fresh ? 'Přidat' : 'Uložit'}</button>${fresh ? '' : `<button class="btn plain wide" data-a="remove:${e.id}">Smazat</button>`}`, { label: 'Úkol', keep });
  const n = $('#e-name'); n.oninput = () => { if (e.own) return; const g = R.guessIcon(n.value) || 'star'; if (g !== e.icon) { e.icon = g; $('.pickic').innerHTML = ico(g, 3); } }; n.onkeydown = q => { if (q.key === 'Enter') n.blur(); };
}
const pull = () => { ed.name = $('#e-name').value.trim(); for (const k of ['due', 'at', 'from', 'to', 'after']) { const i = $('#e-' + k); if (i) ed[k] = i.value.trim(); } };
A.e = v => {
  pull(); const [k, x] = v.split(':'), e = ed, i = +x; if (k === 'icons') e.icons = !e.icons; else if (k === 'icon') { e.icon = x; e.own = 1; e.icons = 0; } else if (k === 'rep') { e.rep = x; if (x === 'days' && e.days.length === 7) e.days = [0, 1, 2, 3, 4]; } else if (k === 'when') e.when = x; else if (k === 'day') e.days = e.days.includes(i) ? e.days.filter(d => d !== i) : [...e.days, i].sort(); else if (k === 'diff') e.diff = i; else if (k === 'n') e.target = R.clamp(e.target + i, 1, 30); else if (k === 'more') e.more = 1; else if (k === 'win') { if (e.from) e.from = e.to = ''; else { e.from = '07:00'; e.to = '09:00'; e.bell = 1; } } else if (k === 'bell') e.bell = e.bell ? 0 : 1; else if (k === 'rem') e.at = e.at ? '' : e.when === 'today' ? `${String(Math.min(23, new Date().getHours() + 1)).padStart(2, '0')}:00` : '09:00'; sfx('tap'); form(1);
};
A.tpl = i => { const [name, icon, diff, , , target] = R.TEMPLATES[i]; Object.assign(ed, { name, icon, diff, target: target || 1, own: 1, more: target > 1 }); sfx('tap'); form(1); };
A['e-save'] = () => {
  pull(); const e = ed, T = St.today(); if (!e.name) { toast('Napiš, co chceš dělat.', { icon: 'edit' }); return $('#e-name').focus(); } if (e.rep === 'days' && !e.days.length) return toast('Vyber aspoň jeden den.', { icon: 'cal' }); if (e.from && !e.to) e.to = '23:59';
  St.saveTask({ id: e.id, rep: e.rep, name: e.name, icon: e.icon, cat: R.ICON_CAT[e.icon] || 'kaz', diff: e.diff, target: e.target, from: e.from, to: e.to, bell: e.from && e.bell ? 1 : 0, after: e.after, at: e.when === 'any' ? '' : e.at, days: e.rep === 'day' ? ALL : e.days, due: { any: '', today: T, tom: R.addDays(T, 1), date: e.due }[e.when] }); closeSheet(); sfx('part'); after();
  const hm = e.rep !== 'once' ? e.bell && e.from : e.when !== 'any' && e.at, w = hm && Push.support(); if (!w) return;
  if (e.rep === 'once' && e.when === 'today' && Push.when(T, hm) < Date.now()) toast('Ten čas už dnes minul.', { icon: 'bell' }); else if (Push.isOn()) toast(`Zazvoní ${Push.atHour(hm)}`, { icon: 'bell' }); else if (w === 'install') A.bell(); else toast('Upozornění jsou vypnutá.', { icon: 'bell', btn: 'Zapnout', act: () => A['bell-on'](), ms: 6000 });
};

// ---------- Časovač ----------
A.focus = id => { const t = St.findTask(id); open(`${title('Časovač', esc(t.name))}<div class="seg">${[5, 10, 25, 45].map(m => `<button class="${m === (t.focus || 25) ? 'on' : ''}" data-a="focus-go:${id}:${m}"><b>${m}</b><span>min</span></button>`).join('')}</div>`, { mid: 1, label: 'Časovač' }); };
A['focus-go'] = v => { const [id, m] = v.split(':'), t = St.findTask(id); closeSheet(); Scene.stop(); Focus.begin(t, +m, ok => focusEnd(t, ok)); };
export function focusEnd(t, ok) { if (!ok) return show('ukoly'); S.stats.focus++; if (St.isDone(t) || (!St.isTodo(t) && !St.isOn(t, St.today()))) { St.save(1); show('ukoly'); return toast('Čas vypršel', { icon: 'timer' }); } (St.dayLog().f ||= {})[t.id] = 1; const g = St.todayGood(), r = St.tick(t); show('ukoly'); if (r) finish(t, r, $('#hud'), g); }
