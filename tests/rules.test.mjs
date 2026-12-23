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
