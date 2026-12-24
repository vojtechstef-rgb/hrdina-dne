// Spuštění: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
globalThis.indexedDB = undefined;
const R = await import('../js/rules.js'); const St = await import('../js/state.js');
const RealDate = Date; let now = new RealDate(2026, 11, 24, 9, 0).getTime();
globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
const at = (y, m, d, h = 9) => { now = new RealDate(y, m - 1, d, h).getTime(); };
const start = async (n = 5) => { mem.clear(); at(2026, 12, 24); await St.load(); const S = St.S; S.name = 'Test'; S.habits = Array.from({ length: n }, (_, i) => ({ id: 'h' + i, name: 'N' + i, icon: 'star', cat: 'kaz', diff: 2, days: [0, 1, 2, 3, 4, 5, 6], from: '', to: '', target: 1, created: St.today() })); return S; };
const all = S => S.habits.map(h => St.tick(h));
const money = S => [S.xp, S.coins, S.potions, S.stats.done, S.attr.kaz];

test('den začíná ve 4 ráno', () => { at(2026, 12, 25, 3); assert.equal(R.dayKey(), '2026-12-24'); at(2026, 12, 25, 4); assert.equal(R.dayKey(), '2026-12-25'); });

// ---------- Úkoly ----------
test('splnění dá odměnu a vrácení ji přesně odečte', async () => { const S = await start(), b = money(S), r = St.tick(S.habits[0]); assert.ok(r.xp > 0 && r.coins > 0 && r.potions > 0); assert.notDeepEqual(money(S), b); St.untick(S.habits[0]); assert.deepEqual(money(S), b); });
test('vypitý lektvar se nedá získat odklikáním a vracením dokola', async () => { const S = await start(); S.potions = 0; S.hp = .1; for (let i = 0; i < 5; i++) { St.tick(S.habits[0]); St.drink(); St.untick(S.habits[0]); } St.tick(S.habits[0]); assert.equal(S.potions, 0); assert.ok(S.hp < .1 + R.POTION_HEAL + .01, `životy ${S.hp}`); });
test('jednorázový úkol s termínem se počítá do dne, bez termínu až po splnění', async () => {
  const S = await start(2); St.saveTask({ rep: 'once', name: 'Dnes', icon: 'once', cat: 'kaz', diff: 1, due: St.today() }); St.saveTask({ rep: 'once', name: 'Někdy', icon: 'once', cat: 'kaz', diff: 1, due: '' }); St.saveTask({ rep: 'once', name: 'Zítra', icon: 'once', cat: 'kaz', diff: 1, due: '2026-12-25' });
  assert.deepEqual(St.progress(), { done: 0, total: 3 }); St.tick(S.todos[1]); assert.deepEqual(St.progress(), { done: 1, total: 4 }); all(S); St.tick(S.todos[0]); assert.equal(St.allDone(), true); at(2026, 12, 25); St.rollover(); assert.deepEqual(St.progress('2026-12-24'), { done: 4, total: 4 }); assert.equal(St.progress().total, 3);
});
test('úkol jde změnit z jednorázového na opakovaný', async () => { const S = await start(0); St.saveTask({ rep: 'once', name: 'Běh', icon: 'walk', cat: 'sil', diff: 2, due: '' }); const t = S.todos[0]; St.saveTask({ ...t, rep: 'days', days: [0, 2] }); assert.equal(S.todos.length, 0); assert.deepEqual(S.habits[0].days, [0, 2]); assert.equal('due' in S.habits[0], false); });
test('úprava úkolu nechá datum založení, medaili i místo v seznamu', async () => {
  const S = await start(1), h = S.habits[0], form = (id, rep, name) => ({ id, rep, name, icon: 'star', cat: 'kaz', diff: 3, target: 1, from: '', to: '', after: '', days: [0, 1, 2, 3, 4, 5, 6], due: St.today() }); h.medal = 1; h.focus = 10; St.tick(h);
  St.saveTask(form(h.id, 'day', 'Jinak')); assert.equal(S.habits[0].name, 'Jinak'); assert.equal(h.created, '2026-12-24'); assert.equal(h.medal, 1); assert.equal(St.habitsOn().length, 1); assert.equal(St.isDone(h), true);
  St.saveTask({ ...form('', 'once', 'Banka'), id: undefined }); const t = S.todos[0]; St.saveTask(form(t.id, 'once', 'Pošta')); assert.equal(t.name, 'Pošta'); assert.equal(St.todosOn().length, 1); assert.deepEqual(St.progress(), { done: 1, total: 2 });
});
test('úkoly poškozené dřívější úpravou se po načtení vrátí do seznamu', async () => {
  const S = await start(2); all(S); S.log['2026-12-22'] = { h: { h0: { n: 1, r: [1, 1, 1, 1] } }, n: 1 }; delete S.habits[0].created; delete S.habits[1].created; S.todos.push({ id: 't', name: 'Banka', icon: 'once', cat: 'kaz', diff: 1, due: '2026-12-24' }); St.saveNow();
  await St.load(); assert.deepEqual(St.S.habits.map(h => h.created), ['2026-12-22', '2026-12-24']); assert.equal(St.habitsOn().length, 2); assert.equal(St.todosOn().length, 1);
});
test('počet za den: odměna přijde až po poslední části', async () => { const S = await start(1); S.habits[0].target = 3; assert.equal(St.tick(S.habits[0]).partial, true); St.tick(S.habits[0]); assert.ok(St.tick(S.habits[0]).xp > 0); assert.equal(St.tick(S.habits[0]), null); });
test('od osmého úkolu za den je odměna čtvrtinová a bez lektvarů', async () => { const S = await start(9), r = all(S); assert.ok(r[8].xp < r[7].xp / 3); assert.equal(r[8].potions, 0); });
test('ikona a vlastnost se poznají z názvu', () => { for (const [n, i] of [['Jít běhat', 'walk'], ['Číst knihu', 'book'], ['Vyčistit zuby', 'tooth'], ['Zavolat mámě', 'people'], ['Posilovna', 'gym'], ['Xyz', '']]) assert.equal(R.guessIcon(n), i, n); for (const t of R.TEMPLATES) assert.ok(R.ATTR[R.ICON_CAT[t[1]]], t[0]); });

// ---------- Série a truhla ----------
test('od 60 % se den počítá, pod tím ne', () => { assert.equal(R.goodDay(3, 5), true); assert.equal(R.goodDay(2, 5), false); assert.equal(R.goodDay(0, 0), false); assert.equal(R.needForGood(5), 3); });
test('série roste, štít ji jednou zachrání, podruhé skončí', async () => {
  const S = await start(); S.shields = 1; all(S); at(2026, 12, 25); St.rollover(); assert.equal(S.streak, 1); all(S); at(2026, 12, 26); St.rollover(); assert.equal(S.streak, 2);
  at(2026, 12, 27); St.rollover(); assert.equal(S.streak, 2); assert.equal(S.shields, 0); at(2026, 12, 28); St.rollover(); assert.equal(S.streak, 0);
});
test('truhla se otevře jednou a jen po splnění všeho', async () => { const S = await start(4); assert.equal(St.openChest(), null); St.tick(S.habits[0]); assert.equal(St.openChest(), null); all(S); assert.ok(St.openChest()); assert.equal(St.openChest(), null); });
test('sedmý den je truhla zlatá, třicátý dá legendu', async () => { const S = await start(1); S.streak = 6; all(S); const a = St.openChest(); assert.equal(a.kind, 1); assert.ok(a.item.rar >= 1); at(2026, 12, 25); St.rollover(); S.streak = 29; all(S); const b = St.openChest(); assert.equal(b.kind, 2); assert.equal(b.item.rar, 4); });
test('po nepovedeném dni má první úkol bonus za návrat, druhý už ne', async () => { const S = await start(); S.shields = 0; all(S); at(2026, 12, 25); St.rollover(); at(2026, 12, 26); St.rollover(); assert.equal(St.comeback(), true); const a = St.tick(S.habits[0]), b = St.tick(S.habits[1]); assert.equal(a.back, true); assert.equal(b.back, false); assert.ok(a.xp > b.xp * 1.4); });
test('medaile přijde po 7 splněních a jen jednou', async () => { const S = await start(1); let got = 0; for (let d = 1; d <= 8; d++) { at(2027, 1, d); St.rollover(); const r = St.tick(S.habits[0]); if (r.medal !== null) got++; } St.untick(S.habits[0]); assert.equal(St.tick(S.habits[0]).medal, null); assert.equal(got, 1); });

// ---------- Životy ----------
test('životy doplní lektvar, nová úroveň a ráno, smrt nechá jeden', async () => {
  const S = await start(); St.fall(); assert.equal(St.life().hp, 1); S.potions = 1; assert.ok(St.drink() > .3); assert.equal(St.drink(), 0); S.hp = .2; St.gain({ xp: 60 }); assert.equal(S.hp, 1); S.hp = .2; at(2026, 12, 25); St.rollover(); assert.equal(S.hp, 1);
});
test('lektvary jdou koupit jen třikrát denně', async () => { const S = await start(); S.coins = 999; S.potions = 0; for (let i = 0; i < 5; i++) St.buyPotion(); assert.equal(S.potions, R.POTIONS_PER_DAY); at(2026, 12, 25); assert.equal(St.buyPotion(), true); });

// ---------- Hrdina a výbava ----------
test('každá úroveň přidá všem vlastnostem 1 a úkoly trénují navíc', async () => { const S = await start(); const a = St.stats().attr; S.xp = R.xpTotal(4); const b = St.stats().attr; for (const k in a) assert.equal(b[k], a[k] + 3); S.attr.sil = 20; assert.equal(St.stats().attr.sil, b.sil + 2); });
test('lepší materiál je silnější než vylepšený předchozí a chce vyšší úroveň', () => { for (let t = 1; t < 8; t++) for (const slot of R.SLOT_KEYS) { const a = R.makeItem(t, { slot, rar: 0 }), b = R.makeItem(t + 1, { slot, rar: 0 }); a.plus = 5; assert.ok(R.itemValue(b) > R.itemValue(a), slot + t); assert.ok(R.TIERS[t + 1].lv > R.TIERS[t].lv); } });
test('legendární kus na začátku z příšer nepadá', () => { const r = R.rngFrom(1); for (let i = 0; i < 4000; i++) assert.ok(R.makeItem(1, { r, luck: 3 }).rar <= 2); });
test('kovář vyrobí a vylepší jen za coiny i surovinu, těžší kus počká na úroveň', async () => {
  const S = await start(); assert.equal(St.craft('weapon', 1), null); S.coins = 500; S.mats[1] = 100; S.mats[2] = 100; const it = St.craft('weapon', 1); assert.equal(S.gear.weapon, it); const v = R.itemValue(it); assert.equal(St.upgrade(it), true); assert.ok(R.itemValue(it) > v);
  const c = St.craft('weapon', 2); assert.notEqual(S.gear.weapon, c); assert.equal(St.equip(c.id), false); S.xp = R.xpTotal(10); assert.equal(St.equip(c.id), true); assert.equal(S.gear.weapon, c);
});
test('mazlíček dá bonus a stojí coiny', async () => { const S = await start(); assert.equal(St.buyPet('dog'), false); S.coins = 5000; S.gear = Object.fromEntries(R.SLOT_KEYS.map(k => [k, R.makeItem(3, { slot: k, rar: 0 })])); const a = St.stats().atk; assert.equal(St.buyPet('dog'), true); assert.ok(St.stats().atk > a); assert.equal(St.buyPet('dog'), false); assert.equal(St.buyPet('dragon'), false); });

// ---------- Svět ----------
test('tábory jdou po sobě za sebou a poslední boss otevře další mapu', async () => {
  const S = await start(); assert.equal(R.topZone(S), 0); for (let c = 0; c < 6; c++) { const r = St.conquer(0, c); assert.equal(r.first, true); assert.equal(r.item.slot, R.ZONES[0].loot[c]); assert.equal(St.isDown(0, c), true); } assert.equal(R.nextGoal(S).boss, 1); assert.equal(R.topZone(S), 0); St.conquer(0, 6); assert.equal(R.topZone(S), 1);
  assert.equal(St.conquer(0, 0).first, false); at(2026, 12, 25); assert.equal(St.isDown(0, 0), false);
});
test('příšery sílí tábor od tábora přes všechny mapy', () => { let lv = 0, hp = 0; for (const z of R.ZONES) { assert.equal(z.lv.length, R.CAMPS); assert.equal(z.loot.length, R.CAMPS); for (const l of [...z.lv, z.bossLv]) { assert.ok(l > lv, `${z.name} ${l}`); lv = l; const m = R.mobStats(l); assert.ok(m.hp > hp); hp = m.hp; } for (const m of z.mobs) assert.ok(R.MOBS[m], m); } });
test('na třetí úrovni bez výbavy hrdina neporazí třetí tábor ani třetí patro', async () => { const S = await start(); S.xp = R.xpTotal(3); const h = St.stats(), lv = R.ZONES[0].lv[2], m = R.mobStats(lv), e = R.edge(3, lv), rany = m.hp / (h.atk * e.deal), vydrzi = h.hp / (m.dmg * e.take * (1 - h.red)); assert.ok(rany > 9, `rány ${rany}`); assert.ok(vydrzi < 8, `vydrží ${vydrzi}`); assert.ok(R.odds(h, R.towerEnemy(3)) < .1); });
test('první patro a denní boss jsou pro nováčka fér souboj', async () => { const S = await start(); assert.ok(R.odds(St.stats(), R.towerEnemy(1)) > .5); for (const l of [1, 5, 12, 30]) { S.xp = R.xpTotal(l); const o = R.odds(St.stats(), R.dailyBoss(St.today(), St.stats()), 300); assert.ok(o > .55 && o < .92, `lv ${l}: ${o}`); } });
test('denní boss přijde, když se den počítá, a výhra vyléčí', async () => { const S = await start(); assert.equal(St.bossOpen(), false); for (const h of S.habits.slice(0, 3)) St.tick(h); assert.equal(St.bossOpen(), true); S.hp = .1; St.dailyWin(); assert.equal(S.hp, 1); assert.equal(St.bossBeaten(), true); });

// ---------- Přátelé, zálohy, převod ----------
test('kód hrdiny projde tam i zpět a nesmysly odmítne', async () => { const S = await start(); S.name = 'Žížala <b>'; const f = R.readCode(`ahoj ${R.heroCode(S)} měj se`); assert.equal(f.name, 'Žížala <b>'); assert.equal(f.gear.weapon, 0); S.look.hat = '<img>'; assert.equal(R.readCode(R.heroCode(S)).look.hat, ''); assert.equal(R.readCode('nic tu není'), null); assert.equal(R.readCode('HD2.abc.1'), null); });
test('záloha se dá obnovit, cizí soubor ne', async () => { const S = await start(); St.tick(S.habits[0]); S.gear.boots = null; const d = St.exportData(), xp = S.xp; S.xp = 0; St.importData(d); assert.equal(St.S.xp, xp); assert.equal(St.S.gear.boots, null); assert.throws(() => St.importData('{"a":1}')); });
test('pokrývka hlavy se ohlásí jednou', async () => { const S = await start(); assert.equal(St.newHats().length, 0); S.best = 7; assert.deepEqual(St.newHats().map(h => h.id), ['straw']); assert.equal(St.newHats().length, 0); });
test('postup k odznaku odpovídá jeho podmínce', async () => {
  const S = await start(3); S.stats.done = 60; S.best = 9; S.stats.kills = 100; S.tower = 6; S.stats.perfect = 10; S.world.prog = [7, 2, 0, 0, 0, 0, 0, 0];
  for (const [id, , , f] of R.ACH) { const g = R.achGoal(S, id); if (g) assert.equal(g[0] >= g[1], !!f(S), id); }
  assert.deepEqual(R.achGoal(S, 'h100'), [60, 100]); assert.deepEqual(R.achGoal(S, 'c24'), [8, 24]); assert.equal(R.achGoal(S, 'leg'), null); assert.equal(R.achGoal(S, 'b1'), null);
});
test('nová stavba v městečku se ohlásí jednou', async () => { const S = await start(4); assert.equal(St.newBuilds().length, 0); all(S); assert.deepEqual(St.newBuilds().map(b => b.id), ['bench']); St.untick(S.habits[0]); St.untick(S.habits[1]); assert.equal(St.newBuilds().length, 0); all(S); assert.equal(St.newBuilds().length, 0); });
test('hra z první verze se převede a původní zůstane uložená', async () => {
  mem.clear(); at(2026, 12, 24); const day = '2026-12-23', v1 = { v: 1, name: 'Starý', look: { hair: 2 }, created: day, lastDay: day, xp: 180, coins: 412, energy: 267, potions: 2, attr: { sil: 4, vit: 1, mys: 0, kaz: 2, srd: 0 }, habits: [{ id: 'a', name: 'Běh', icon: 'walk', cat: 'sil', diff: 2, days: [0, 1, 2, 3, 4, 5, 6], target: 1, photo: 'req', created: day }], todos: [{ id: 't', name: 'Banka', icon: 'once', cat: 'kaz', diff: 1, due: '', created: day, done: '', photo: null }],
    log: { [day]: { h: { a: { n: 1, r: [30, 14, 36, 2, 0, 0], at: 1 } }, c: [1, 1, 1], boss: 1, n: 1 } }, streak: 0, best: 1, shields: 3, gear: { weapon: { id: 'x', slot: 'weapon', i: 3, rar: 1, plus: 2, name: 'Meč', icon: 'sword' }, helm: null, armor: { id: 'y', slot: 'armor', i: 4, rar: 4, plus: 0, name: 'Kyrys', icon: 'armor' }, boots: null, amulet: null }, bag: [], world: { x: 1, y: 1, hp: 1, bosses: [], camps: [0] }, tower: 10, vow: { days: 7, bet: 60, got: 0 }, friends: [{ name: 'Kája', level: 4, atk: 30, hp: 200, def: .1, look: {} }], ach: { first: day, b1: day }, stats: { done: 1, good: 0, perfect: 0, kills: 80, legend: 1, mobs: { hare: 30, slime: 2 } }, set: { sound: 0 }, seen: { move: 1 } };
  mem.set('hrdina-dne', JSON.stringify(v1)); assert.equal(await St.load(), true); const S = St.S; assert.equal(S.v, 2); assert.equal(St.level(), 3); assert.equal(S.habits[0].name, 'Běh'); assert.equal('photo' in S.habits[0], false); assert.equal(S.todos.length, 1); assert.equal(S.gear.weapon.name, 'Klacek'); assert.equal(S.stats.legend, 0); assert.equal(S.tower, 1); assert.ok(S.coins <= 380 && S.coins > 100); assert.equal(S.set.sound, 0); assert.equal(S.friends[0].name, 'Kája');
  assert.deepEqual(St.progress(day), { done: 1, total: 1 }); St.rollover(); assert.equal(S.streak, 1); assert.equal(JSON.parse(mem.get('hrdina-dne-v1')).tower, 10); assert.equal(await St.load(), true); assert.equal(St.S.v, 2); for (const f of Object.values(R.heroStats(St.S))) if (typeof f === 'number') assert.ok(Number.isFinite(f)); assert.ok(R.odds(R.heroStats(St.S), St.S.friends[0]) >= 0);
});
