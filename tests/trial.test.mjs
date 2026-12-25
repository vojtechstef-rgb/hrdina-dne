// Zkušební hra: rozumný hrdina na každé mapě a nedotčená opravdová hra.
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) }; globalThis.indexedDB = undefined;
const RealDate = Date; let now = new RealDate(2026, 11, 26, 9).getTime();
globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
const R = await import('../js/rules.js'), St = await import('../js/state.js'), T = await import('../js/trial.js');
const own = async () => { mem.clear(); now = new RealDate(2026, 11, 26, 9).getTime(); await St.load(); const S = St.S; S.name = 'Test'; S.coins = 77; S.habits = [{ id: 'a', name: 'Moje', icon: 'star', cat: 'kaz', diff: 2, days: [0, 1, 2, 3, 4, 5, 6], target: 1, created: St.today() }]; St.saveNow(); return S; };
const every = f => { for (let z = 0; z <= T.END; z++) for (let k = 0; k < T.KITS.length; k++) f(z, k); };

test('hrdina na každé mapě odpovídá postupu: unese svou výbavu a nic mu nenaskočí najednou', async () => {
  const me = await own();
  every((z, k) => {
    const s = T.trialState(me, z, k), h = R.heroStats(s), at = `mapa ${z + 1}, ${T.KITS[k]}`; assert.equal(R.topZone(s), Math.min(z, 7), at); assert.equal(R.nextGoal(s) === null, z === T.END, at); assert.ok(R.SLOT_KEYS.every(n => !s.gear[n] || R.canWear(s.gear[n], h.level)), at);
    assert.ok(Object.values(s.up).every(n => n <= h.level + R.UP_OVER), at); assert.equal(R.ACH.filter(([id, , , f]) => f(s) && !s.ach[id]).length, 0, at); assert.equal(R.HATS.filter(q => q.f(s) && !s.seen.hats.includes(q.id)).length, 0, at); assert.ok(!k || Object.values(s.gear).every(it => it.rar === k + 3), at);
  });
});
test('s obvyklou výbavou čeká na každé mapě výzva, s legendární to jde lehce', async () => {
  const me = await own(), q = (z, k) => R.standing(R.heroStats(T.trialState(me, z, k)), z, 0);
  for (let z = 1; z < 8; z++) { assert.ok(q(z, 0) > .55 && q(z, 0) < 1, `mapa ${z + 1}: ${q(z, 0).toFixed(2)}`); assert.ok(q(z, 1) > q(z, 0) * .85 && q(z, 2) > 1.1 && q(z, 2) > q(z, 0) * 1.4, `mapa ${z + 1}: ${q(z, 1).toFixed(2)} a ${q(z, 2).toFixed(2)}`); }
});
test('po dohrání jsou odemčené všechny mapy, čepice i zvířata', async () => { const s = T.trialState(await own(), T.END, 2); assert.ok(s.world.prog.every(p => p === 7)); assert.equal(s.seen.hats.length, R.HATS.length); assert.equal(s.pets.length, R.PETS.length); assert.equal(Object.keys(s.ach).length, R.ACH.length); });
test('zkušební hra se té opravdové nedotkne a po návratu je všechno při starém', async () => {
  const me = await own(), before = mem.get('hrdina-dne'); St.switchTo(T.trialState(me, 4, 2)); me.coins = 1; St.saveNow(); assert.equal(mem.get('hrdina-dne'), before, 'po přepnutí už se neukládá');
  assert.equal(await St.load(), true); assert.equal(St.inTrial(), true); const S = St.S; assert.equal(S.name, 'Test'); assert.equal(R.topZone(S), 4); S.habits.forEach(h => St.tick(h)); S.coins += 5000; St.conquer(4, 0); St.saveNow(); assert.equal(mem.get('hrdina-dne'), before);
  await St.load(); assert.equal(St.S.world.prog[4], 1, 'zkušební hra si postup pamatuje'); St.switchTo(); await St.load(); assert.equal(St.inTrial(), false); assert.equal(St.S.coins, 77); assert.equal(St.S.habits[0].name, 'Moje'); St.saveNow(); assert.deepEqual(JSON.parse(mem.get('hrdina-dne')), JSON.parse(before)); assert.equal(St.savedTrial().world.prog[4], 1);
});
test('den jde přeskočit jen ve zkušební hře a druhý den se sama otevře ta opravdová', async () => {
  const me = await own(); St.switchTo(T.trialState(me, 2)); await St.load(); const S = St.S, st = S.streak; S.habits.forEach(h => St.tick(h)); S.trial.day++; assert.equal(St.today(), '2026-12-27'); assert.equal(St.rollover().done, S.habits.length); assert.equal(S.streak, st + 1); assert.equal(St.progress().done, 0); St.saveNow();
  now += 864e5; await St.load(); assert.equal(St.inTrial(), false); assert.equal(St.today(), '2026-12-27'); assert.equal(St.S.coins, 77);
});
test('poškozená zkušební hra otevře tu opravdovou a smazání smaže obě', async () => {
  const me = await own(); St.switchTo(T.trialState(me, 1)); mem.set('hrdina-dne-zk', '{"tri'); await St.load(); assert.equal(St.inTrial(), false); assert.equal(St.S.coins, 77); assert.equal(St.savedTrial(), null);
  St.switchTo(T.trialState(St.S, 1)); St.switchTo(); await St.load(); await St.wipe(); assert.equal([...mem.keys()].filter(k => k.startsWith('hrdina-dne')).length, 0);
});
