// Úspěchy: co už je za hrdinou. A nastavení se zálohou.
import * as R from './rules.js';
import * as St from './state.js';
import { S } from './state.js';
import * as World from './world.js';
import { setSound, sfx } from './audio.js';
import { $, esc, cap, title, toast } from './ui.js';
import { A, views, open, ask, badge, refresh, ico, pl, mobImg, petImg } from './core.js';
const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'], date = k => { const d = R.parseDay(k); return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`; };
const BADGE = { first: 'check', h: 'list', s: 'flame', p1: 'chest2', p10: 'chest2', back: 'sun', c: 'flag', b1: 'skull', b4: 'skull', b8: 'skull', k: 'sword', bst: 'paw', t: 'stairs', set: 'armor', p5: 'anvil', p10x: 'anvil', leg: 'star', pet: 'paw', duel: 'duel', focus: 'timer' }, icon = id => BADGE[id] || BADGE[id[0]] || 'star', num = id => ({ p5: '+5', p10x: '+10', set: '' })[id] ?? R.achGoal(S, id)?.[1] ?? '';
let mon = 0;

/** Kalendář měsíce: oranžová = den platí do série, zlatá = splněno všechno. */
function calendar() {
  const now = St.today(), [y, m] = now.split('-').map(Number), a = new Date(y, m - 1 + mon, 1, 12), n = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate(), pad = (a.getDay() + 6) % 7, key = d => `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, first = key(1) <= S.created;
  return `<div class="row"><button class="arw" data-a="mon:-1" ${first ? 'disabled' : ''} aria-label="Předchozí měsíc">‹</button><h3 class="grow center">${cap(MONTHS[a.getMonth()])}</h3><button class="arw" data-a="mon:1" ${mon ? '' : 'disabled'} aria-label="Další měsíc">›</button></div><div class="heat">${R.DAYS.map(d => `<span>${d}</span>`).join('')}${'<b></b>'.repeat(pad)}${Array.from({ length: n }, (_, i) => { const k = key(i + 1), p = k <= now && k >= S.created ? St.progress(k) : { total: 0 }; return `<i class="${!p.total ? '' : p.done === p.total ? 'all' : R.goodDay(p.done, p.total) ? 'ok' : p.done ? 'on' : ''} ${k === now ? 'now' : ''}">${i + 1}</i>`; }).join('')}</div>`;
}
views.uspechy = {
  draw(m) {
    const top = R.topZone(S), down = R.bossesDown(S), got = R.ACH.filter(a => S.ach[a[0]]).length, seen = Object.keys(S.stats.mobs).length;
    m.innerHTML = `<div class="pad"><div class="panel dark stack"><div class="nums"><div><b>${St.streakNow()}</b><span>série</span></div><div><b>${S.best}</b><span>nejdelší</span></div><div><b>${S.stats.done}</b><span>splněno</span></div><div><b>${S.stats.perfect + (St.allDone() ? 1 : 0)}</b><span>perfektně</span></div></div>${calendar()}</div>
    <div class="section"><h2>Odznaky <span>${got}/${R.ACH.length}</span></h2></div><div class="panel badges">${R.ACH.map(([id, n]) => `<button class="${S.ach[id] ? '' : 'no'}" data-a="ach:${id}" aria-label="${n}">${ico(icon(id), 2)}${num(id) ? `<em>${num(id)}</em>` : ''}</button>`).join('')}</div>
    <div class="section"><h2>Zlozvyky <span>${down}/8</span></h2></div><div class="panel vices">${R.ZONES.map((z, i) => `<button class="${S.world.prog[i] > R.CAMPS ? '' : 'no'}" data-a="vice:${i}" aria-label="${R.BOSSES[z.boss].name}">${mobImg(z.boss, 2)}</button>`).join('')}</div>
    <div class="section"><h2>Příšery <span>${seen}/48</span></h2></div><div class="panel beasts">${R.ZONES.slice(0, top + 1).flatMap(z => z.mobs).map(id => `<button class="${S.stats.mobs[id] ? '' : 'no'}" data-a="mob:${id}" aria-label="${S.stats.mobs[id] ? R.MOBS[id].name : 'Neznámá příšera'}">${mobImg(id, 2)}</button>`).join('')}</div>
    <button class="btn night wide" data-a="settings">${ico('gear', 2)}Nastavení</button></div>`;
  },
};
A.mon = d => { mon = Math.min(0, mon + +d); refresh(); };
A.ach = id => { const [, n, t] = R.ACH.find(a => a[0] === id), q = !S.ach[id] && R.achGoal(S, id); open(`<div class="loot"><div class="${S.ach[id] ? 'rays' : 'pale'}">${ico(icon(id), 6)}</div><h2>${n}</h2><p>${t}</p>${S.ach[id] ? `<p class="muted">${date(S.ach[id])}</p>` : q ? `<span class="track goalbar"><i style="width:${100 * q[0] / q[1]}%"></i></span><p class="muted">${q[0]}/${q[1]}</p>` : ''}</div><button class="btn plain wide" data-a="close">Zavřít</button>`, { mid: 1, label: n }); };
A.vice = i => { const z = R.ZONES[i], b = R.BOSSES[z.boss], ok = S.world.prog[i] > R.CAMPS; open(`<div class="loot"><div class="${ok ? '' : 'pale'}">${mobImg(z.boss, 4)}</div><h2>${b.name}</h2><p>${b.vice}</p><p class="muted">${ok ? `„${b.end}“` : `${z.name}, úroveň ${z.bossLv}`}</p></div><button class="btn plain wide" data-a="close">Zavřít</button>`, { mid: 1, label: b.name }); };
A.mob = id => { const n = S.stats.mobs[id] || 0, z = R.ZONES.find(q => q.mobs.includes(id)), c = z.mobs.indexOf(id); open(`<div class="loot"><div class="${n ? '' : 'pale'}">${mobImg(id, 6)}</div><h2>${n ? R.MOBS[id].name : '???'}</h2><p>${z.name}, úroveň ${z.lv[c]}</p><p class="muted">poraženo ${n}×</p></div><button class="btn plain wide" data-a="close">Zavřít</button>`, { mid: 1, label: 'Příšera' }); };

// ---------- Nastavení ----------
const sw = (a, t, on) => `<button class="set" data-a="${a}"><span class="grow">${t}</span><span class="sw ${on ? 'on' : ''}"></span></button>`, go = (a, t, i, d) => `<button class="set" data-a="${a}"><span class="grow">${t}${d ? `<br><span class="muted">${d}</span>` : ''}</span>${ico(i, 2)}</button>`;
A.settings = (_, __, keep) => open(`${title('Nastavení')}<div>${sw('set:sound', 'Zvuky', S.set.sound)}${sw('set:music', 'Hudba ve světě', S.set.music)}${'setAppBadge' in navigator ? sw('badge', 'Číslo na ikoně', S.set.badge) : ''}<a class="set" href="pripominka.ics" target="_blank" rel="noopener"><span class="grow">Připomínky do Kalendáře</span>${ico('cal', 2)}</a>${go('export', 'Zálohovat', 'chest1', S.backup ? date(S.backup) : 'Postup je jen v tomhle telefonu')}${go('import', 'Obnovit ze zálohy', 'open')}${go('howto', 'Jak se hraje', 'scroll')}${go('wipe', 'Začít znovu', 'skull')}</div><p class="muted center">Nový den začíná ve 4:00.</p>`, { label: 'Nastavení', keep });
A.set = k => { S.set[k] = S.set[k] ? 0 : 1; setSound(S.set.sound); sfx('tap'); St.save(1); A.settings(0, 0, 1); };
A.badge = async () => { if (!S.set.badge) { let ok = 'granted'; if ('Notification' in window) ok = await Notification.requestPermission().catch(() => 'denied'); if (ok !== 'granted') return toast('Povol oznámení v Nastavení iPhonu.', { ms: 4000 }); } S.set.badge = S.set.badge ? 0 : 1; St.save(1); badge(); A.settings(0, 0, 1); };
A.export = async () => {
  const f = new File([St.exportData()], `hrdina-dne-${St.today()}.json`, { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } S.backup = St.today(); St.save(); toast('Záloha hotová', { icon: 'check' }); } catch (e) { if (e.name !== 'AbortError') toast('Zálohu se nepodařilo uložit.', { icon: 'skull' }); }
};
A.import = () => { open(`${title('Obnovit ze zálohy')}<p>Současný postup se přepíše.</p><input type="file" id="imp" accept=".json,application/json,text/plain" hidden><button class="btn wide" data-a="imp-pick">Vybrat soubor</button>`, { label: 'Obnovit' }); $('#imp').onchange = async e => { try { St.importData(await e.target.files[0].text()); location.reload(); } catch (x) { toast(x instanceof SyntaxError ? 'Soubor nejde přečíst.' : x.message, { icon: 'skull' }); } }; };
A['imp-pick'] = () => $('#imp').click();
A.wipe = () => ask('Začít úplně znovu?', 'Smaže se hrdina, úkoly i historie.', 'Smazat vše', async () => { World.stop(); await St.wipe(); location.reload(); });
export const howto = () => `<div class="steps">${[['check', 'Splň úkol. Hrdina dostane zkušenosti, coiny a lektvar.'], ['heart', 'Životy se samy nedoplní. Léčí lektvary a nový den.'], ['flag', 'Poraž náčelníka a otevře se další tábor.'], ['chest0', 'Splň všechno a vezmi si denní truhlu.']].map(([i, t]) => `<div><span class="ic">${ico(i, 3)}</span><p>${t}</p></div>`).join('')}</div>`;
A.howto = () => open(`${title('Jak se hraje')}${howto()}<button class="btn green wide" data-a="close">Jasně</button>`, { label: 'Jak se hraje' });
