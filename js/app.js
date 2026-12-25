// Start aplikace: načtení hry, první spuštění, nový den a aktualizace.
import * as R from './rules.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import { S } from './state.js';
import * as World from './world.js';
import * as View from './view.js';
import * as Scene from './scene.js';
import * as Focus from './focus.js';
import * as Push from './push.js';
import { sfx, unlock, setSound, music } from './audio.js';
import { $, esc, toast, soon, sheetOpen, closeSheet } from './ui.js';
import { A, app, show, refresh, open, hud, badge, ico, pl, heroView } from './core.js';
import { focusEnd } from './tasks.js';
import './shops.js';
import './fights.js';
import './play.js';
import './wins.js';
import { banner } from './lab.js';
import { box } from './items.js';
import { lookForm, lookTo } from './hero.js';

// ---------- První spuštění: jméno, vzhled, první úkoly ----------
const ob = { look: { hair: 0, skin: 0, cloth: 0, long: 0, hat: '' }, name: '', pick: new Set([0, 3, 4]), own: '' };
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const hint = () => !ios || installed ? '' : `<div class="panel row">${ico('home', 3)}<p class="grow">Nejdřív <b class="tag">Sdílet</b> › <b class="tag">Přidat na plochu</b>. Pak hraj z ikony.</p></div>`;
function onboard(step, keep) {
  Scene.stop(); $('#hud').hidden = $('#nav').hidden = true; const m = $('#main'), y = keep ? m.scrollTop : 0; m.className = 'intro';
  m.innerHTML = [() => `<div class="scene"><canvas id="scene"></canvas></div><div class="pad"><h1>Hrdina dne</h1><p class="lead">Plň skutečné úkoly. Tvůj hrdina díky nim sílí.</p>${hint()}<button class="btn wide huge" data-a="on:1">Začít</button></div>`,
  () => `<div class="pad"><h2>Tvůj hrdina</h2><div class="panel stack"><div class="hero-pick">${heroView(ob.look, St.S.gear, { k: 4, h: 40 })}</div><input type="text" id="o-name" maxlength="16" value="${esc(ob.name)}" placeholder="Jméno" autocomplete="off" enterkeyhint="done" aria-label="Jméno">${lookForm(ob.look)}</div><button class="btn wide" data-a="on:2">Pokračovat</button></div>`,
  () => `<div class="pad"><h2>Co chceš dělat každý den?</h2>${R.TEMPLATES.map((t, i) => `<button class="panel tpl ${ob.pick.has(i) ? 'on' : ''}" data-a="on-t:${i}" aria-pressed="${ob.pick.has(i)}">${ico(t[1], 3)}<span>${t[0]}</span><span class="c">${ob.pick.has(i) ? ico('check', 2) : ''}</span></button>`).join('')}<div class="stick"><button class="btn green wide" data-a="on-go">Vyrazit (${ob.pick.size})</button></div></div>`][step]();
  m.scrollTop = y; if (step === 0) Scene.start($('#scene'), { now: 1, from: 0 }); lookTo.f = step === 1 ? (k, v) => { ob.name = $('#o-name').value; ob.look[k] = v; onboard(1, 1); } : null;
}
A.on = s => { if (s === '2') { const n = $('#o-name').value.trim(); if (!n) { toast('Jak se jmenuje?', { icon: 'edit' }); return $('#o-name').focus(); } ob.name = n.slice(0, 16); } sfx('tap'); onboard(+s); };
A['on-t'] = i => { i = +i; ob.pick.has(i) ? ob.pick.delete(i) : ob.pick.add(i); sfx('tap'); onboard(2, 1); };
A['on-go'] = () => {
  if (!ob.pick.size) return toast('Vyber aspoň jeden.', { icon: 'list' }); lookTo.f = null; S.name = ob.name; S.look = ob.look; for (const i of ob.pick) { const [name, icon, diff, from, to, target] = R.TEMPLATES[i]; S.habits.push({ id: R.uid() + i, name, icon, cat: R.ICON_CAT[icon] || 'kaz', diff, days: [0, 1, 2, 3, 4, 5, 6], from: from || '', to: to || '', target: target || 1, after: '', created: St.today() }); }
  St.saveNow(); sfx('level'); $('#main').className = ''; show('ukoly'); later();
};

// ---------- Nový den ----------
let lastDay = '';
function newDay() {
  if (!S?.name) return; const old = S.lastDay, rep = St.rollover(), T = St.today(); if (lastDay && lastDay !== T && !World.isRunning() && !app.fighting && !Focus.active()) show(app.tab, true); lastDay = T; if (!rep) return;
  const away = Math.round((R.parseDay(T) - R.parseDay(old)) / 864e5) > 2, ok = R.goodDay(rep.done, rep.total), all = rep.total && rep.done === rep.total; if (!rep.total && !away) return hud();
  soon(() => open(`<div class="loot"><div class="rays">${ico(ok ? 'flame' : rep.shield ? 'shield' : 'sun', 7)}</div><h2>${away ? 'Vítej zpátky' : 'Nový den'}</h2><div class="nums"><div><b>${rep.done}/${rep.total}</b><span>${away ? 'naposledy' : 'včera'}</span></div><div><b>${S.streak}</b><span>série</span></div><div><b class="ht">${ico('heart', 2)}</b><span>plné životy</span></div></div>${rep.shield && S.streak ? '<p>Štít zachránil sérii.</p>' : rep.lost ? `<p>Série ${pl(rep.lost, 'den', 'dny', 'dní')} skončila. Dnes začíná nová.</p>` : ''}${St.comeback() ? '<p><b class="tag" style="background:#8a3fc4">První úkol +50 %</b></p>' : all ? '<p>Včera perfektně!</p>' : ''}</div><button class="btn wide" data-a="close">Jdeme na to</button>`, { mid: 1, label: 'Nový den' }));
}
/** Ve zkušební hře jde den přeskočit, ať se nemusí čekat na ráno. */
A['lab-day'] = () => { closeSheet(); S.trial.day++; show('ukoly'); newDay(); hud(); };
/** Jednou po přechodu ze starší verze: co je jinak. */
function whatsNew() {
  const { v4, v5, pay, up } = S.seen; if (v4 !== 0 && v5 !== 0) return; S.seen.v4 = S.seen.v5 = 1; delete S.seen.pay; delete S.seen.up; St.save(1); if (v4 !== 0) return betterLoot();
  soon(() => open(`<div class="loot"><div class="rays">${heroView(S.look, S.gear, { k: 3, h: 40, joy: 1 })}</div><h2>Co je nového</h2>${pay ? `<div class="prize">${up ? `<span class="tag big">${ico('star', 2)}+${pl(up, 'úroveň', 'úrovně', 'úrovní')}</span>` : ''}<span class="tag big">${ico('coin', 2)}+${pay}</span></div>` : ''}</div><div class="steps">${[['heart', 'Dobytý tábor ti doplní životy a už zůstane tvůj.'], ['potion', 'Po pádu tě vrátí do hry lektvar. Jeden denně je za úkoly.'], ['stairs', 'Podzemí a denní boss životy neberou. Máš tři pokusy denně.'], ['coin', 'Tlačítko Farmit vrátí příšery do dobytých táborů. A coinů je víc.']].map(([i, t]) => `<div><span class="ic">${ico(i, 3)}</span><p>${t}</p></div>`).join('')}</div><button class="btn green wide" data-a="close">Vyrazit</button>`, { mid: 1, label: 'Co je nového' }));
}
/** Novinka v5: dobrá výbava padá častěji a déle vydrží. */
function betterLoot() {
  const sword = (tier, rar) => box({ slot: 'weapon', icon: 'sword', name: '', tier, rar }); soon(() => open(`<div class="loot"><div class="rays">${ico('chest2', 7)}</div><h2>Lepší kořist</h2></div><div class="steps">${[[ico('chest1', 3), 'Epické a legendární kusy padají častěji. Šanci vidíš na truhle.'], [ico('chest2', 3), 'Zlatá truhla má dobrý kus jistý a počká na tebe.']].map(([i, t]) => `<div><span class="ic">${i}</span><p>${t}</p></div>`).join('')}</div><div class="beats">${sword(1, 5)}<b>›</b>${sword(3, 1)}<p>Legendární kus z 1. mapy porazí i obyčejný ze 3. mapy.</p></div><button class="btn green wide" data-a="close">Super</button>`, { mid: 1, label: 'Lepší kořist' }));
}
/** Svět se připraví na pozadí, aby se otevřel hned. */
const later = () => setTimeout(() => World.isRunning() || World.prepare(), 1200);

// ---------- Události ----------
document.addEventListener('click', e => {
  if (e.target.id === 'veil') return A.close(); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const i = b.dataset.a.indexOf(':'), k = i < 0 ? b.dataset.a : b.dataset.a.slice(0, i); if (A[k]) { unlock(); A[k](i < 0 ? undefined : b.dataset.a.slice(i + 1), b); }
});
document.addEventListener('pointerdown', unlock, { passive: true }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => { if (!e.target.matches('input,textarea')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (World.isRunning()) World.pause(true); music(false); if (S?.name) { badge(); St.saveNow(); } return; }
  newDay(); if (World.isRunning()) { if (!sheetOpen()) World.pause(false); music(S.set.music, Math.max(0, World.w.zone)); } else if (S?.name) refresh();
});
addEventListener('pagehide', () => S?.name && St.saveNow()); addEventListener('resize', () => { if (World.isRunning()) World.resize(); else if (S?.name) refresh(); }); setInterval(() => { newDay(); hud(); }, 20000);

async function boot() {
  const known = await St.load(); Sp.buildMobs(); setSound(S.set.sound); await Promise.race([Promise.all(['20px Jersey', '20px Jersey10'].map(f => document.fonts.load(f, 'Aě'))), new Promise(r => setTimeout(r, 1500))]).catch(() => { }); St.onChange(refresh);
  banner(); if (known) { const to = S.trial?.go ? 'svet' : 'ukoly'; if (S.trial) delete S.trial.go; show(to); whatsNew(); newDay(); badge(); later(); const f = S.focus, t = f && St.findTask(f.id); if (f && !t) S.focus = null; else if (f) Focus.open(t, ok => focusEnd(t, ok)); } else onboard(0);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const had = !!navigator.serviceWorker.controller, t0 = Date.now(); let done = false; navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => document.hidden || r.update().catch(() => { }))).catch(() => { }); if (!St.inTrial()) Push.watch();
    navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'ukoly' && S?.name && !app.fighting && !Focus.active()) { closeSheet(); show('ukoly'); } }); // klepnutí na upozornění
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || done) return; done = true; if (Date.now() - t0 < 6000 && !World.isRunning() && !sheetOpen() && !app.fighting) return location.reload(); toast('Je tu nová verze.', { icon: 'star', btn: 'Načíst', act: () => { St.saveNow(); location.reload(); }, ms: 9000 }); });
  }
}
window.__hd = { R, St, World, View, Sp, A, show, get S() { return St.S; } };
boot().catch(e => { console.error(e); $('#main').innerHTML = '<div class="boot"><p>Něco se pokazilo. Zavři hru a otevři ji znovu.</p></div>'; });
