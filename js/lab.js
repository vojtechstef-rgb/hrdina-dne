// Zkušební hra na obrazovce: kód v nastavení, výběr mapy a výbavy, pruh pod horní lištou a zkratky.
import * as R from './rules.js';
import * as St from './state.js';
import { S } from './state.js';
import * as World from './world.js';
import * as T from './trial.js';
import { sfx } from './audio.js';
import { A, $, app, open, show, after, ico, title, toast, closeSheet, sheetOpen, heroView, levelSoon } from './core.js';

/** Pruh, podle kterého se zkušební hra pozná od té opravdové. */
export function banner() { const b = $('#lab'); b.hidden = !St.inTrial(); if (!b.hidden) b.innerHTML = '<span>Zkušební hra</span><b>Možnosti</b>'; }
/** Uloží současnou hru, přepne na druhou a načte ji. */
function swap(d) { World.stop(); try { St.switchTo(d); } catch { return toast('V telefonu není místo.', { icon: 'skull' }); } location.reload(); }

// ---------- Kód ----------
const plain = s => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toUpperCase();
A.code = () => { if (S.seen.code) return A['lab-pick'](); open(`${title('Kód')}<input type="text" id="code" maxlength="20" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Kód"><button class="btn green wide" data-a="code-ok">Odemknout</button>`, { mid: 1, label: 'Kód' }); const i = $('#code'); i.focus(); i.onkeydown = e => { if (e.key === 'Enter') A['code-ok'](); }; };
A['code-ok'] = () => { if (plain($('#code').value) !== T.CODE) { sfx('undo'); return toast('Tenhle kód nic neotevírá.', { icon: 'lock' }); } S.seen.code = 1; St.save(1); sfx('level'); A['lab-pick'](); };

// ---------- Kam a v čem ----------
let z = 4, kit = 1;
A['lab-pick'] = (_, __, keep) => {
  const t = T.trialState(S, z, kit), end = z === T.END, arw = (d, n, off) => `<button class="arw" data-a="lab-z:${d}" ${off ? 'disabled' : ''} aria-label="${n}">${d < 0 ? '‹' : '›'}</button>`;
  open(`${title('Zkušební hra')}<div class="hero-pick">${heroView(t.look, t.gear, { k: 4, h: 40 })}</div><div class="row mhead">${arw(-1, 'Předchozí mapa', !z)}<div class="grow center"><h2>${end ? 'Všechno odemčené' : R.ZONES[z].name}</h2><p class="muted">${end ? 'po dohrání' : `${z + 1}. mapa z 8`}, úroveň ${R.levelOf(t.xp).level}</p></div>${arw(1, 'Další mapa', end)}</div><div class="seg">${T.KITS.map((n, i) => `<button class="${i === kit ? 'on' : ''}" data-a="lab-kit:${i}" aria-pressed="${i === kit}">${n}</button>`).join('')}</div><button class="btn green wide" data-a="lab-go">Hrát</button>${!St.inTrial() && St.savedTrial() ? '<button class="btn plain wide" data-a="lab-back">Pokračovat v rozehrané</button>' : ''}<p class="muted center">Tvoje hra zůstane beze změny.</p>`, { label: 'Zkušební hra', keep });
};
A['lab-z'] = d => { z = R.clamp(z + +d, 0, T.END); sfx('tap'); A['lab-pick'](0, 0, 1); };
A['lab-kit'] = i => { kit = +i; sfx('tap'); A['lab-pick'](0, 0, 1); };
A['lab-go'] = () => swap(T.trialState(S, z, kit));
A['lab-back'] = () => swap(St.savedTrial());
A['lab-end'] = () => swap();

// ---------- Zkratky ve zkušební hře ----------
A.lab = () => { if (!app.fighting) open(`${title('Zkušební hra')}<div>${[['lab-tasks', 'Splnit dnešní úkoly', 'check'], ['lab-day', 'Přeskočit na další den', 'sun'], ['lab-camp', 'Dobýt další tábor', 'flag'], ['lab-coins', 'Přidat 5 000 coinů', 'coin'], ['lab-full', 'Doplnit životy, lektvary i pokusy', 'heart'], ['lab-pick', 'Jiná mapa nebo výbava', 'map']].map(([a, t, i]) => `<button class="set" data-a="${a}"><span class="grow">${t}</span>${ico(i, 2)}</button>`).join('')}</div><button class="btn green wide" data-a="lab-end">${ico('home', 2)}Zpět do mé hry</button>`, { label: 'Zkušební hra' }); };
A['lab-tasks'] = () => {
  const l0 = St.level(), c0 = S.coins; let xp = 0; for (const t of [...St.habitsOn(), ...St.todosOn()]) for (let i = 0; i < 30 && !St.isDone(t); i++) xp += St.tick(t)?.xp || 0;
  closeSheet(); if (!xp) return toast('Dnes už je všechno splněné.', { icon: 'check' }); show('ukoly'); sfx('chest'); toast('', { html: `<span>${ico('xp', 1)}+${xp}</span><span>${ico('coin', 1)}+${S.coins - c0}</span>`, icon: 'check' }); levelSoon({ up: St.level() - l0, level: St.level() }); after();
};
A['lab-camp'] = () => {
  const g = R.nextGoal(S), on = World.isRunning(); closeSheet(); if (!g) return toast('Všechno je dobyté.', { icon: 'flag' });
  const r = St.conquer(g.z, g.c), to = R.topZone(S); if (on) World.go(to); else { Object.assign(S.world, { zone: to, x: 0, y: 0 }); World.reset(); }
  setTimeout(() => sheetOpen() || World.hooks.camp({ ...g, ...r }), on ? 1300 : 0); if (!on) levelSoon(r); after();
};
A['lab-coins'] = () => { S.coins += 5000; St.save(1); closeSheet(); sfx('coin'); toast('+5 000', { icon: 'coin' }); after(); };
A['lab-full'] = () => { S.hp = 1; S.potions = R.POTION_MAX; delete St.dayLog().lost; St.save(1); closeSheet(); sfx('heal'); toast('Všechno doplněno', { icon: 'heart' }); after(); };
