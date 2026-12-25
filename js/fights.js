// Souboje: denní boss, podzemí a aréna přátel.
import * as R from './rules.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import { S } from './state.js';
import { play, foePic } from './battle.js';
import { sfx } from './audio.js';
import { $, esc, title, toast, gainList, closeSheet } from './ui.js';
import { A, views, app, show, open, ask, after, ico, pl, heroView, faceImg, spriteImg } from './core.js';
import { lootSheet } from './items.js';
import { shareHero, shareText } from './share.js';
const boss = () => R.dailyBoss(St.today(), St.stats()), pic = (f, o) => foePic(Sp.MOB[f.id].side ? Sp.MOB[f.id].l : Sp.MOB[f.id].c, o.zone, { key: `${f.id}|${o.zone}|${o.cave || 0}`, ...o });
/** Šance na výhru. Podzemí i denní boss jsou čistá zkouška výbavy: bojuje se vždy s plnými životy a životů ve světě se to netýká. */
const chance = f => { const p = R.odds(St.stats(), f); return `<span class="odds ${p > .66 ? 'up' : p > .33 ? 'mid' : 'dn'}">${p > .97 ? 'jistota' : p < .03 ? 'bez šance' : `šance ${Math.round(p * 100)} %`}</span>`; };
const prizes = (r, item) => `<div class="prize">${gainList(r).map(([i, n]) => `<span>${ico(i, 2)}${n}</span>`).join('')}${item ? `<span>${ico('chest1', 2)}</span>` : ''}</div>`;
/** Zbývající pokusy na dnešek. Ubírá je jen prohra. */
const pips = k => { const n = St.tries(k); return `<span class="pips" role="img" aria-label="Zbývá ${n} z ${R.TRIES} pokusů">${Array.from({ length: R.TRIES }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; };
const fightBtn = (k, cls, icon, label) => St.tries(k) ? `<button class="btn ${cls} wide" data-a="${k}">${ico(icon, 2)}${label}${pips(k)}</button>` : `<button class="btn plain wide" disabled>${ico('moon', 2)}Další pokus zítra</button>`;

views.souboje = {
  draw(m) {
    const d = boss(), z = R.topZone(S), p = St.progress(), openB = St.bossOpen(), beat = St.bossBeaten(), left = R.needForGood(p.total) - p.done, t = R.towerEnemy(S.tower), tw = R.towerReward(S.tower), dw = { ...R.dailyReward(St.level()), tier: St.tierNow() };
    m.innerHTML = `<div class="pad"><div class="panel stack"><div class="foe">${pic(d, { zone: z, dim: !openB && !beat })}<div><h3>${d.name}</h3>${beat ? `<p class="muted">${ico('check', 2)}zítra přijde další</p>` : openB ? chance(d) : `<span class="muted">denní boss</span>`}${beat ? '' : prizes(dw)}</div></div>
    ${beat ? '' : openB ? fightBtn('daily', '', 'duel', 'Bojovat') : `<button class="btn plain wide" data-a="tab:ukoly">${ico('lock', 2)}${p.total ? `Ještě ${pl(left, 'úkol', 'úkoly', 'úkolů')}` : 'Přidej si úkoly'}</button>`}</div>
    <div class="panel stack"><div class="foe">${pic(t, { zone: t.zone, cave: 1 })}<div><span class="tag">Podzemí ${S.tower}</span><h3>${t.name}</h3>${chance(t)}${prizes(tw, tw.item)}</div></div>${fightBtn('tower', 'blue', 'stairs', 'Sestoupit')}</div>
    <div class="panel stack"><div class="row"><h3 class="grow">Aréna přátel</h3><button class="btn plain small" data-a="addfriend">Vložit kód</button><button class="btn gold small" data-a="share">Pozvat</button></div>${S.friends.map((f, i) => `<div class="row"><button class="who" data-a="friend:${i}" aria-label="${esc(f.name)}">${faceImg(f.look, f.gear)}</button><button class="grow" data-a="friend:${i}"><h3>${esc(f.name)}</h3><span class="muted">úroveň ${f.level}${f.w || f.l ? ` · ${f.w || 0}:${f.l || 0}` : ''}</span></button><button class="btn small" data-a="duel:${i}">Souboj</button></div>`).join('')}</div></div>`;
  },
};

/** Odehraje souboj. Výsledek se uloží hned, aby nešlo utéct zavřením hry. */
async function battle(foe, { zone, cave, win, lose }) {
  if (app.fighting) return; const h = St.stats(), res = R.fight(h, foe), F = foe.look && Sp.figure(foe.look, foe.gear), M = !F && Sp.MOB[foe.id], el = document.createElement('div');
  const out = res.win ? win() : lose?.(res.log.at(-1).hp[1] / foe.hp); St.saveNow();
  views[app.tab].leave?.(); app.fighting = true; $('#toasts').innerHTML = ''; el.className = 'fight'; const bar = (n, r) => `<div class="${r}"><div class="nm">${esc(n)}</div><div class="hpb"><i></i><b></b></div></div>`; el.innerHTML = `<div class="vs">${bar(S.name, '')}${bar(foe.name, 'r')}</div><canvas></canvas><div class="row"><button class="btn night grow" data-speed>Rychleji</button><button class="btn night grow" data-skip>Přeskočit</button></div>`; document.body.append(el); sfx('boss');
  await play(el, { hp: h.hp, fig: Sp.figure(S.look, S.gear) }, { hp: foe.hp, ...(F ? { fig: F } : { img: M.side ? M.l : M.c, hit: M.side ? M.hitl : M.hit }) }, res.log, zone, cave);
  el.remove(); app.fighting = false; sfx(res.win ? 'win' : 'lose'); show(app.tab, true); out?.(); after();
}
/** Prohra stojí jeden ze tří denních pokusů. Ukáže, kolik soupeři zbývalo, a nabídne další pokus. */
const lost = (k, f) => left => {
  St.lose(k); const n = St.tries(k), p = Math.max(1, Math.round(100 * left)), sp = Sp.MOB[f.id];
  return () => open(`<div class="loot"><div class="pale">${spriteImg(sp.side ? sp.l : sp.c, 5)}</div><h2>${left < .2 ? 'Skoro!' : 'Tentokrát ne'}</h2><div class="remain"><span>${f.name}</span><span class="track"><i style="width:${p}%"></i></span><b>zbývalo ${p} %</b></div></div>${n ? `<button class="btn green wide" data-a="${k}">Zkusit znovu${pips(k)}</button>` : `<button class="btn plain wide" disabled>${ico('moon', 2)}Další pokus zítra</button>`}<div class="row"><button class="btn plain grow" data-a="close">Zavřít</button><button class="btn gold grow" data-a="smith">${ico('anvil', 2)}Kovář</button></div>`, { mid: 1, label: 'Konec souboje' });
};
A.daily = () => { if (!St.bossOpen() || St.bossBeaten() || !St.tries('daily')) return; const d = boss(); closeSheet(); battle(d, { zone: R.topZone(S), win: () => { const r = St.dailyWin(); return () => lootSheet({ name: `${d.name} poražen`.replace(/^(\S+ (?:Únava|Nuda)) poražen$/, '$1 poražena'), img: ico('trophy', 7), r }); }, lose: lost('daily', d) }); };
A.tower = () => { if (!St.tries('tower')) return; const f = S.tower, t = R.towerEnemy(f); closeSheet(); battle(t, { zone: t.zone, cave: 1, win: () => { const r = St.towerWin(); return () => lootSheet({ name: `Patro ${f} hotovo`, img: ico('trophy', 7), r, btn: '<button class="btn blue wide" data-a="tower">Další patro</button>' }); }, lose: lost('tower', t) }); };

// ---------- Aréna přátel ----------
A.duel = i => { const f = S.friends[i]; closeSheet(); battle(f, { zone: R.topZone(S), win: () => { f.w = (f.w || 0) + 1; S.stats.duels++; return () => lootSheet({ name: 'Vítězství!', img: ico('trophy', 7), text: `${esc(f.name)} · ${f.w}:${f.l || 0}` }); }, lose: () => { f.l = (f.l || 0) + 1; return () => lootSheet({ name: 'Tentokrát ne', img: ico('skull', 7), bad: 1, text: `${esc(f.name)} · ${f.w || 0}:${f.l}` }); } }); };
A.friend = i => { const f = S.friends[i]; open(`${title(esc(f.name), `úroveň ${f.level}, série ${f.streak}`)}<div class="hero-pick">${heroView(f.look, f.gear, { k: 4, h: 40 })}</div><div class="nums"><div><b>${f.atk}</b><span>Útok</span></div><div><b>${f.hp}</b><span>Životy</span></div><div><b>${Math.round(f.red * 100)} %</b><span>Obrana</span></div><div><b>${Math.round(f.crit * 100)} %</b><span>Kritický</span></div></div><button class="btn wide" data-a="duel:${i}">Souboj</button><button class="btn plain wide" data-a="unfriend:${i}">Odebrat</button>`, { label: f.name }); };
A.unfriend = i => ask('Odebrat z arény?', '', 'Odebrat', () => { S.friends.splice(i, 1); St.save(); });
A.addfriend = () => { open(`${title('Kód přítele')}<textarea id="f-code" rows="3" placeholder="HD3.…" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Kód"></textarea><button class="btn green wide" data-a="f-save">Přidat</button>`, { label: 'Kód přítele' }); };
A['f-save'] = () => { const f = R.readCode($('#f-code').value); if (!f) return toast('Tohle není platný kód.', { icon: 'skull' }); const i = S.friends.findIndex(x => x.name === f.name); if (i >= 0) S.friends[i] = { ...f, w: S.friends[i].w, l: S.friends[i].l }; else S.friends.push(f); closeSheet(); St.save(); after(); };
A.share = () => open(`${title('Moje karta')}<div class="hero-pick">${heroView(S.look, S.gear, { k: 4, h: 40 })}</div><button class="btn gold wide" data-a="shareapp">Poslat pozvánku</button><button class="btn blue wide" data-a="sharego">Poslat obrázek</button><button class="btn plain wide" data-a="copycode">Zkopírovat kód</button>`, { label: 'Moje karta' });
A.sharego = () => shareHero(S);
A.shareapp = () => shareText(`Pojď do arény! Hrdina dne je RPG, které pohánějí skutečné úkoly: ${location.origin + location.pathname}\n\nMůj kód: ${R.heroCode(S)}`, toast);
A.copycode = async () => { try { await navigator.clipboard.writeText(R.heroCode(S)); toast('Zkopírováno', { icon: 'check' }); } catch { open(`${title('Můj kód')}<textarea rows="8" readonly aria-label="Můj kód">${R.heroCode(S)}</textarea>`, { label: 'Můj kód' }); $('.sheet textarea').select(); } };
