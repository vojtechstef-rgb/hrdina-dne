// Souboje: denní boss, podzemí a aréna přátel.
import * as R from './rules.js';
import * as Sp from './sprites.js';
import * as St from './state.js';
import { S } from './state.js';
import { play, foePic } from './battle.js';
import { sfx } from './audio.js';
import { $, esc, title, toast, gainList, closeSheet } from './ui.js';
import { A, views, app, show, open, ask, after, ico, pl, heroImg, spriteImg } from './core.js';
import { lootSheet } from './items.js';
import { shareHero, shareText } from './share.js';
const boss = () => R.dailyBoss(St.today(), St.stats()), me = () => { const h = St.stats(); return { ...h, hpNow: St.life(h).hp }; }, pic = (f, o) => foePic(Sp.MOB[f.id].side ? Sp.MOB[f.id].l : Sp.MOB[f.id].c, o.zone, { key: `${f.id}|${o.zone}|${o.cave || 0}`, ...o });
/** Šance na výhru s tolika životy, kolik jich hrdina zrovna má. */
const chance = f => { const p = R.odds(me(), f); return `<span class="odds ${p > .66 ? 'up' : p > .33 ? 'mid' : 'dn'}">${p > .97 ? 'jistota' : p < .03 ? 'bez šance' : `šance ${Math.round(p * 100)} %`}</span>`; };
const prizes = (r, item) => `<div class="prize">${gainList(r).map(([i, n]) => `<span>${ico(i, 2)}${n}</span>`).join('')}${r.heal ? `<span>${ico('heart', 2)}</span>` : ''}${item ? `<span>${ico('chest1', 2)}</span>` : ''}</div>`;

views.souboje = {
  draw(m) {
    const d = boss(), z = R.topZone(S), p = St.progress(), openB = St.bossOpen(), beat = St.bossBeaten(), left = R.needForGood(p.total) - p.done, t = R.towerEnemy(S.tower), tw = R.towerReward(S.tower), dw = { ...R.dailyReward(St.level()), tier: St.tierNow() };
    m.innerHTML = `<div class="pad"><div class="panel stack"><div class="foe">${pic(d, { zone: z, dim: !openB && !beat })}<div><h3>${d.name}</h3>${beat ? `<p class="muted">${ico('check', 2)}zítra přijde další</p>` : openB ? chance(d) : `<span class="muted">denní boss</span>`}${beat ? '' : prizes(dw)}</div></div>
    ${beat ? '' : openB ? `<button class="btn wide" data-a="daily">${ico('duel', 2)}Bojovat</button>` : `<button class="btn plain wide" data-a="tab:ukoly">${ico('lock', 2)}${p.total ? `Ještě ${pl(left, 'úkol', 'úkoly', 'úkolů')}` : 'Přidej si úkoly'}</button>`}</div>
    <div class="panel stack"><div class="foe">${pic(t, { zone: t.zone, cave: 1 })}<div><span class="tag">Podzemí ${S.tower}</span><h3>${t.name}</h3>${chance(t)}${prizes(tw, tw.item)}</div></div><button class="btn blue wide" data-a="tower">${ico('stairs', 2)}Sestoupit</button></div>
    <div class="panel stack"><div class="row"><h3 class="grow">Aréna přátel</h3><button class="btn plain small" data-a="addfriend">Vložit kód</button><button class="btn gold small" data-a="share">Pozvat</button></div>${S.friends.map((f, i) => `<div class="row"><button class="who" data-a="friend:${i}" aria-label="${esc(f.name)}">${spriteImg(Sp.heroSprite(f.look, f.gear).di, 3)}</button><button class="grow" data-a="friend:${i}"><h3>${esc(f.name)}</h3><span class="muted">úroveň ${f.level}${f.w || f.l ? ` · ${f.w || 0}:${f.l || 0}` : ''}</span></button><button class="btn small" data-a="duel:${i}">Souboj</button></div>`).join('')}</div></div>`;
  },
};

/** Odehraje souboj. real = bere skutečné životy; výsledek se uloží hned, aby nešlo utéct zavřením hry. */
async function battle(foe, { zone, cave, real, win, lose }) {
  if (app.fighting) return; const h = St.stats(), now = St.life(h).hp, res = R.fight(real ? me() : h, foe), hero = Sp.heroSprite(S.look, S.gear), F = foe.look && Sp.heroSprite(foe.look, foe.gear), M = !F && Sp.MOB[foe.id], el = document.createElement('div');
  if (real) { if (res.win) S.hp = Math.max(1, res.left) / h.hp; else St.fall(); } const out = res.win ? win() : lose?.(); St.saveNow();
  views[app.tab].leave?.(); app.fighting = true; $('#toasts').innerHTML = ''; el.className = 'fight'; const bar = (n, r) => `<div class="${r}"><div class="nm">${esc(n)}</div><div class="hpb"><i></i><b></b></div></div>`; el.innerHTML = `<div class="vs">${bar(S.name, '')}${bar(foe.name, 'r')}</div><canvas></canvas><div class="row"><button class="btn night grow" data-speed>Rychleji</button><button class="btn night grow" data-skip>Přeskočit</button></div>`; document.body.append(el); sfx('boss');
  const side = M && M.side; await play(el, { hp: h.hp, now: real ? now : h.hp, img: hero.ri, hit: hero.hit.ri, weapon: Sp.heldWeapon(S.gear) }, { hp: foe.hp, img: F ? F.li : side ? M.l : M.c, hit: F ? F.hit.li : side ? M.hitl : M.hit, weapon: F ? Sp.iconCanvas(foe.weapon, Math.max(0, foe.gear.weapon ?? 0)) : null }, res.log, zone, cave);
  el.remove(); app.fighting = false; sfx(res.win ? 'win' : 'lose'); show(app.tab, true); out?.(); after();
}
const lost = () => () => lootSheet({ name: 'Tentokrát ne', img: ico('skull', 7), bad: 1, text: 'Zbyl ti poslední život.', btn: `<button class="btn gold wide" data-a="smith">Ke kováři</button>` });
A.daily = () => { if (!St.bossOpen() || St.bossBeaten()) return; const d = boss(); battle(d, { zone: R.topZone(S), real: 1, win: () => { const r = St.dailyWin(); return () => lootSheet({ name: `${d.name} poražen`.replace(/^(\S+ (?:Únava|Nuda)) poražen$/, '$1 poražena'), img: ico('trophy', 7), r }); }, lose: lost }); };
A.tower = () => { const f = S.tower, t = R.towerEnemy(f); closeSheet(); battle(t, { zone: t.zone, cave: 1, real: 1, win: () => { const r = St.towerWin(); return () => lootSheet({ name: `Patro ${f} hotovo`, img: ico('trophy', 7), r, btn: '<button class="btn blue wide" data-a="tower">Další patro</button>' }); }, lose: lost }); };

// ---------- Aréna přátel ----------
A.duel = i => { const f = S.friends[i]; closeSheet(); battle(f, { zone: R.topZone(S), win: () => { f.w = (f.w || 0) + 1; S.stats.duels++; return () => lootSheet({ name: 'Vítězství!', img: ico('trophy', 7), text: `${esc(f.name)} · ${f.w}:${f.l || 0}` }); }, lose: () => { f.l = (f.l || 0) + 1; return () => lootSheet({ name: 'Tentokrát ne', img: ico('skull', 7), bad: 1, text: `${esc(f.name)} · ${f.w || 0}:${f.l}` }); } }); };
A.friend = i => { const f = S.friends[i]; open(`${title(esc(f.name), `úroveň ${f.level}, série ${f.streak}`)}<div class="hero-pick">${heroImg(f.look, f.gear, 6)}</div><div class="nums"><div><b>${f.atk}</b><span>Útok</span></div><div><b>${f.hp}</b><span>Životy</span></div><div><b>${Math.round(f.red * 100)} %</b><span>Obrana</span></div><div><b>${Math.round(f.crit * 100)} %</b><span>Kritický</span></div></div><button class="btn wide" data-a="duel:${i}">Souboj</button><button class="btn plain wide" data-a="unfriend:${i}">Odebrat</button>`, { label: f.name }); };
A.unfriend = i => ask('Odebrat z arény?', '', 'Odebrat', () => { S.friends.splice(i, 1); St.save(); });
A.addfriend = () => { open(`${title('Kód přítele')}<textarea id="f-code" rows="3" placeholder="HD2.…" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Kód"></textarea><button class="btn green wide" data-a="f-save">Přidat</button>`, { label: 'Kód přítele' }); };
A['f-save'] = () => { const f = R.readCode($('#f-code').value); if (!f) return toast('Tohle není platný kód.', { icon: 'skull' }); const i = S.friends.findIndex(x => x.name === f.name); if (i >= 0) S.friends[i] = { ...f, w: S.friends[i].w, l: S.friends[i].l }; else S.friends.push(f); closeSheet(); St.save(); after(); };
A.share = () => open(`${title('Moje karta')}<div class="hero-pick">${heroImg(S.look, S.gear, 6)}</div><button class="btn gold wide" data-a="shareapp">Poslat pozvánku</button><button class="btn blue wide" data-a="sharego">Poslat obrázek</button><button class="btn plain wide" data-a="copycode">Zkopírovat kód</button>`, { label: 'Moje karta' });
A.sharego = () => shareHero(S, Sp.heroFull(S.look, S.gear));
A.shareapp = () => shareText(`Pojď do arény! Hrdina dne je RPG, které pohánějí skutečné úkoly: ${location.origin + location.pathname}\n\nMůj kód: ${R.heroCode(S)}`, toast);
A.copycode = async () => { try { await navigator.clipboard.writeText(R.heroCode(S)); toast('Zkopírováno', { icon: 'check' }); } catch { open(`${title('Můj kód')}<textarea rows="8" readonly aria-label="Můj kód">${R.heroCode(S)}</textarea>`, { label: 'Můj kód' }); $('.sheet textarea').select(); } };
