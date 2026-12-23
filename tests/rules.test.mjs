// Spuštění: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
globalThis.indexedDB = undefined;
const R = await import('../js/rules.js'); const St = await import('../js/state.js');
const RealDate = Date; let now = new RealDate(2026, 11, 24, 9, 0).getTime();
globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
const at = (y, m, d, h = 9) => { now = new RealDate(y, m - 1, d, h).getTime(); };
const start = async (n = 5) => { mem.clear(); at(2026, 12, 24); try { await St.load(); } catch { } const S = St.S; Object.assign(S, JSON.parse(JSON.stringify(St.fresh()))); S.name = 'Test'; S.habits = Array.from({ length: n }, (_, i) => ({ id: 'h' + i, name: 'N' + i, icon: 'star', cat: 'kaz', diff: 2, days: [0, 1, 2, 3, 4, 5, 6], from: '', to: '', target: 1, photo: 'opt', created: St.today() })); return S; };

test('den začíná ve 4 ráno', () => { at(2026, 12, 25, 3); assert.equal(R.dayKey(), '2026-12-24'); at(2026, 12, 25, 4); assert.equal(R.dayKey(), '2026-12-25'); });
test('splnění dá odměnu a vrácení ji přesně odečte', async () => { const S = await start(), b = [S.xp, S.coins, S.energy, S.stats.done]; const r = St.tick(S.habits[0]); assert.ok(r.xp > 0 && r.coins > 0 && r.energy > 0); assert.ok(S.xp > b[0]); St.untick(S.habits[0]); assert.deepEqual([S.xp, S.coins, S.energy, S.stats.done], b); });
test('fotka zvýší odměnu', () => { const a = { diff: 2, level: 5, streak: 0, onTime: false, doneToday: 0 }; assert.ok(R.habitReward({ ...a, photo: true }).xp > R.habitReward({ ...a, photo: false }).xp * 1.3); });
test('od 60 % se den počítá, pod tím ne', () => { assert.equal(R.goodDay(3, 5), true); assert.equal(R.goodDay(2, 5), false); assert.equal(R.goodDay(0, 0), false); });
test('série roste, štít ji jednou zachrání, podruhé skončí', async () => {
  const S = await start(); S.shields = 1; for (const h of S.habits) St.tick(h); at(2026, 12, 25); St.rollover(); assert.equal(S.streak, 1); for (const h of S.habits) St.tick(h); at(2026, 12, 26); St.rollover(); assert.equal(S.streak, 2);
  at(2026, 12, 27); St.rollover(); assert.equal(S.streak, 2); assert.equal(S.shields, 0); at(2026, 12, 28); St.rollover(); assert.equal(S.streak, 0);
});
test('truhla se otevře jen jednou a jen když je zasloužená', async () => { const S = await start(4); assert.equal(St.openChest(2), null); for (const h of S.habits) St.tick(h); assert.ok(St.openChest(2)); assert.equal(St.openChest(2), null); });
test('první denní boss je pro nováčka bez výbavy skoro jistá výhra', async () => { const S = await start(); for (const h of S.habits) St.tick(h); const l = R.levelOf(S.xp).level; let w = 0; const r = R.rngFrom(5); for (let i = 0; i < 200; i++) if (R.fight(R.heroStats(S), R.dailyBoss(St.today(), l, true), r).win) w++; assert.ok(w > 180, `vyhrál jen ${w}/200`); });
test('kód hrdiny projde tam i zpět a nesmysly odmítne', async () => { const S = await start(); S.name = 'Žížala <b>'; const c = R.heroCode(S), f = R.readCode(`ahoj ${c} měj se`); assert.equal(f.name, 'Žížala <b>'); assert.equal(R.readCode('nic tu není'), null); assert.equal(R.readCode('HD1.abc'), null); });
test('záloha se dá obnovit, cizí soubor ne', async () => { const S = await start(); St.tick(S.habits[0]); const d = St.exportData(), xp = S.xp; S.xp = 0; St.importData(d); assert.equal(St.S.xp, xp); assert.throws(() => St.importData('{"a":1}')); });
test('každá oblast má silnější příšery než ta předchozí', () => { for (let i = 1; i < R.ZONES.length; i++) { assert.ok(R.ZONES[i].lv[0] > R.ZONES[i - 1].lv[1] - 1); assert.ok(R.ZONES[i].key > R.ZONES[i - 1].key); } });
test('po nepovedeném dni má první úkol bonus za návrat, druhý už ne', async () => {
  const S = await start(); S.shields = 0; for (const h of S.habits) St.tick(h); at(2026, 12, 25); St.rollover(); at(2026, 12, 26); St.rollover(); assert.equal(St.comeback(), true);
  const a = St.tick(S.habits[0]), b = St.tick(S.habits[1]); assert.equal(a.back, true); assert.equal(b.back, false); assert.ok(a.xp > b.xp * 1.4);
});
test('nový hráč ani hráč po dobrém dni bonus za návrat nemá', async () => { const S = await start(); assert.equal(St.comeback(), false); for (const h of S.habits) St.tick(h); at(2026, 12, 25); St.rollover(); assert.equal(St.comeback(), false); });
test('slib vyplatí dvojnásobek, přerušená série ho zruší', async () => {
  let S = await start(); S.coins = 500; assert.equal(St.makeVow(7), true); const bet = S.vow.bet; for (let d = 24; d < 31; d++) { at(2026, 12, d); St.rollover(); for (const h of S.habits) St.tick(h); } assert.equal(St.vowNow(), 7); const r = St.claimVow(); assert.equal(r.coins, bet * 2); assert.equal(St.S.vow, null);
  S = await start(); S.coins = 500; S.shields = 0; St.makeVow(7); for (const h of S.habits) St.tick(h); at(2026, 12, 26); const rep = St.rollover(); assert.equal(S.vow, null); assert.ok(rep.vowLost > 0);
});
test('medaile přijde po 7 splněních a jen jednou', async () => { const S = await start(1); let got = 0; for (let d = 1; d <= 8; d++) { at(2027, 1, d); St.rollover(); const r = St.tick(S.habits[0]); if (r.medal) got++; } St.untick(S.habits[0]); assert.equal(St.tick(S.habits[0]).medal, null); assert.equal(got, 1); assert.equal(S.habits[0].medal, 0); });
test('stavba stojí coiny, chce splněné úkoly a zvedne odměny', async () => { const S = await start(); S.coins = 1000; assert.equal(St.build('bench'), false); S.stats.done = 3; const a = R.habitReward({ diff: 2, level: 1, streak: 0, doneToday: 0 }); assert.equal(St.build('bench'), true); assert.equal(St.build('bench'), false); assert.equal(S.coins, 940); assert.ok(R.habitReward({ diff: 2, level: 1, streak: 0, doneToday: 0, village: 8 }).xp > a.xp); });
test('první kroky jdou po jednom a třetí dá zbraň', async () => { const S = await start(); assert.equal(St.claimGuide(), null); St.tick(S.habits[0]); assert.ok(St.claimGuide()); assert.equal(St.claimGuide(), null); S.seen.chest = 1; St.claimGuide(); S.stats.kills = 3; assert.equal(St.claimGuide().item.slot, 'weapon'); });
test('týdenní ohlédnutí najde nejtěžší návyk', async () => { const S = await start(3); at(2026, 12, 21); S.habits.forEach(h => { h.created = '2026-12-21'; }); S.lastDay = '2026-12-21'; for (let d = 21; d < 28; d++) { at(2026, 12, d); St.rollover(); St.tick(S.habits[0]); if (d < 26) St.tick(S.habits[1]); if (d < 23) St.tick(S.habits[2]); } at(2026, 12, 28); St.rollover(); const w = St.weekReport(); assert.equal(w.plan, 21); assert.equal(w.done, 14); assert.equal(w.best.h.id, 'h0'); assert.equal(w.hard.h.id, 'h2'); });
test('pokrývka hlavy se ohlásí jednou a kód kamaráda ji ověří', async () => { const S = await start(); assert.equal(St.newHats().length, 0); S.best = 7; assert.deepEqual(St.newHats().map(h => h.id), ['straw']); assert.equal(St.newHats().length, 0); S.look.hat = 'straw'; assert.equal(R.readCode(R.heroCode(S)).look.hat, 'straw'); S.look.hat = '<img>'; assert.equal(R.readCode(R.heroCode(S)).look.hat, ''); });
