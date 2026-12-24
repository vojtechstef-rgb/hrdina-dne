// Upozornění: co a kdy zazvoní a jestli zprávu přečte jen telefon.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, hkdfSync } from 'node:crypto';
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) }; globalThis.indexedDB = undefined;
const R = await import('../js/rules.js'), St = await import('../js/state.js'), Push = await import('../js/push.js');
const RealDate = Date; let now = 0; globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
const at = (d, h = 6, m = 0) => { now = new RealDate(2026, 11, d, h, m).getTime(); }, clock = r => { const d = new RealDate(r.at); return `${d.getDate()}. ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const start = async (names = ['Voda', 'Běh', 'Kniha', 'Úklid', 'Zuby'], o = {}) => { mem.clear(); at(14); await St.load(); const S = St.S; S.name = 'Test'; S.shields = 0; S.push.on = 1; S.habits = names.map((name, i) => ({ id: 'h' + i, name, icon: 'star', cat: 'kaz', diff: 2, days: [0, 1, 2, 3, 4, 5, 6], from: '', to: '', target: 1, created: St.today(), ...o })); return S; };
const texts = (d, tag) => Push.plan().filter(r => clock(r).startsWith(`${d}. `) && (!tag || r.tag === tag)).map(r => [clock(r).split(' ')[1], r.title, r.body]);

test('ráno přehled, večer co zbývá, a čím déle bez hry, tím méně', async () => {
  await start(); assert.deepEqual(texts(14), [['8:00', 'Dnes 5 úkolů', 'Voda, Běh, Kniha, Úklid, Zuby'], ['20:00', 'Zbývá 5 úkolů', 'Voda, Běh, Kniha, Úklid, Zuby']]);
  const days = {}; for (const r of Push.plan()) (days[clock(r).split('.')[0]] ||= []).push(r.title); assert.deepEqual(Object.entries(days).map(([d, l]) => [+d - 14, l.length]), [[0, 2], [1, 2], [2, 2], [3, 1], [5, 1], [7, 1], [10, 1], [13, 1]]); assert.equal(days[17][0], 'Hrdina čeká u ohně');
});
test('večerní text podle toho, co je ve hře: série, truhla, nebo nic', async () => {
  const S = await start(); S.streak = 9; assert.equal(texts(14)[1][1], 'Série 9 dní: ještě 3 úkoly'); St.tick(S.habits[0]); St.tick(S.habits[1]); assert.deepEqual(texts(14), [['20:00', 'Série 9 dní: ještě 1 úkol', 'Kniha, Úklid, Zuby']]); St.tick(S.habits[2]); assert.deepEqual(texts(14), [['20:00', 'Zbývají 2 úkoly do truhly', 'Úklid, Zuby']]);
  assert.equal(texts(15)[1][1], 'Série 10 dní: ještě 3 úkoly'); assert.equal(texts(16)[1][1], 'Zbývá 5 úkolů'); assert.equal(texts(16)[0][2].startsWith('První úkol +50 %: Voda'), true); St.tick(S.habits[3]); St.tick(S.habits[4]); assert.deepEqual(texts(14), []); assert.deepEqual(Push.summary(), ['Dnes splněno', 'Hrdina odpočívá u ohně.']);
});
test('štít sérii podrží i v předpovědi na další dny', async () => { const S = await start(); S.streak = 5; S.shields = 1; assert.equal(texts(15)[1][1], 'Série 5 dní: ještě 3 úkoly'); assert.equal(texts(16)[1][1], 'Zbývá 5 úkolů'); });
test('úkol s časem zvoní jen se zapnutým zvonkem a nahradí blízký ranní přehled', async () => {
  const S = await start(['Léky', 'Běh']); Object.assign(S.habits[0], { from: '06:00', to: '10:00' }); assert.equal(texts(15, 't06:00').length, 0); S.habits[0].bell = 1; assert.deepEqual(texts(15), [['6:00', 'Léky', 'Do 10:00 odměna +20 %.'], ['8:00', 'Dnes 2 úkoly', 'První úkol +50 %: Léky, Běh'], ['20:00', 'Zbývají 2 úkoly', 'Léky, Běh']]);
  Object.assign(S.habits[1], { from: '08:05', to: '09:00', bell: 1 }); assert.deepEqual(texts(15).map(t => t[0]), ['6:00', '8:05', '20:00']); S.habits[1].from = '06:00'; assert.deepEqual(texts(15)[0], ['6:00', 'Teď 2 úkoly', 'Léky, Běh']); St.tick(S.habits[0]); assert.deepEqual(texts(14, 't06:00')[0], ['6:00', 'Běh', 'Do 9:00 odměna +20 %.']);
});
test('jednorázový úkol se ozve jen ve svůj den a po splnění mlčí', async () => {
  const S = await start(['Voda']); St.saveTask({ rep: 'once', name: 'Zavolat do banky', icon: 'work', cat: 'kaz', diff: 1, due: '2026-12-15', at: '14:00', from: '', to: '', bell: 0, days: [0] }); assert.equal(S.todos[0].at, '14:00'); assert.equal('bell' in S.todos[0], false); assert.deepEqual(texts(15, 't14:00'), [['14:00', 'Zavolat do banky', 'Čas na úkol.']]); assert.equal(texts(16, 't14:00').length, 0); assert.ok(texts(16, 'den')[1][2].includes('banky')); St.tick(S.todos[0]); assert.equal(texts(15, 't14:00').length, 0);
});
test('vypnuté části, volné dny a hodiny po půlnoci', async () => {
  const S = await start(['Běh'], { days: [2] }); assert.deepEqual([...new Set(Push.plan().map(r => clock(r).split('.')[0]))], ['16']); S.habits[0].days = [0, 1, 2, 3, 4, 5, 6]; S.push.pm = 0; assert.deepEqual(texts(14).map(t => t[0]), ['8:00']); assert.equal(texts(17)[0][0], '8:00'); S.push.am = 0; assert.equal(Push.plan().length, 0);
  Object.assign(S.push, { pm: 1, pmAt: '00:30' }); assert.equal(clock(Push.plan()[0]), '15. 0:30'); at(15, 1); assert.equal(St.today(), '2026-12-14'); St.tick(S.habits[0]); assert.equal(clock(Push.plan()[0]), '16. 0:30');
});
test('dlouhý seznam se zkrátí a číslo na ikoně jde jen se zapnutou volbou', async () => { const S = await start(Array.from({ length: 12 }, (_, i) => `Docela dlouhý název úkolu ${i + 1}`)); assert.match(texts(14)[0][2], /^Docela .* a ještě 10$/); assert.equal(Push.plan()[0].n, undefined); S.set.badge = 1; assert.equal(Push.plan()[0].n, 12); });

const dec = s => Buffer.from(s, 'base64url'), utf = s => Buffer.from(s);
/** Rozbalí zprávu tak, jak to dělá telefon. */
function unseal(box, key, auth) {
  const b = dec(box), salt = b.subarray(0, 16), rs = b.readUInt32BE(16), as = b.subarray(21, 21 + b[20]), data = b.subarray(21 + b[20]), me = key.getPublicKey(), ikm = Buffer.from(hkdfSync('sha256', key.computeSecret(as), auth, Buffer.concat([utf('WebPush: info\0'), me, as]), 32)), k = Buffer.from(hkdfSync('sha256', ikm, salt, utf('Content-Encoding: aes128gcm\0'), 16)), iv = Buffer.from(hkdfSync('sha256', ikm, salt, utf('Content-Encoding: nonce\0'), 12));
  assert.equal(rs, 4096); assert.equal(b[20], 65); const d = createDecipheriv('aes-128-gcm', k, iv); d.setAuthTag(data.subarray(-16)); const t = Buffer.concat([d.update(data.subarray(0, -16)), d.final()]), end = t.lastIndexOf(2); assert.ok(t.subarray(end + 1).every(x => x === 0)); return t.subarray(0, end).toString();
}
test('zapečetění sedí na kontrolní příklad z RFC 8291', async () => {
  const pub = dec('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8'), EC = { name: 'ECDH', namedCurve: 'P-256' }, jwk = { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }, me = { publicKey: await crypto.subtle.importKey('jwk', jwk, EC, true, []), privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, EC, true, ['deriveBits']) };
  assert.equal(await Push.seal('When I grow up, I want to be a watermelon', { p256dh: dec('BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4'), auth: dec('BTBZMqHH6r4Tts7J_aSIgg') }, { pad: 0, salt: dec('DGv6ra1nlYgDCS1FRnbzlw'), me }), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('telefon zprávu přečte, délka obálky nic neprozradí', async () => {
  const key = createECDH('prime256v1'); key.generateKeys(); const auth = Buffer.alloc(16, 5), one = q => Push.seal(q, { p256dh: key.getPublicKey(), auth }), r = { id: '2026-12-14/pm', at: 1, title: 'Zbývají 2 úkoly', body: 'Voda, Běh', tag: 'den' }, l = Push.letter(r, 'https://hra.example/'), a = await one(l), b = await one(Push.letter({ ...r, body: '' }, 'https://hra.example/'));
  assert.equal(unseal(a, key, auth), l); assert.equal(a.length, b.length); assert.notEqual(a, await one(l)); const m = JSON.parse(l); assert.equal(m.web_push, 8030); assert.equal(m.notification.navigate, 'https://hra.example/'); assert.equal(m.mutable && m.notification.mutable, true); assert.equal(m.notification.data.id, r.id); assert.ok(a.length < 5462);
});
test('čas se správnou předložkou', () => { for (const [h, t] of [['08:00', 'v 8:00'], ['14:30', 've 14:30'], ['20:00', 've 20:00'], ['12:05', 've 12:05'], ['00:30', 'v 0:30'], ['02:00', 've 2:00'], ['19:00', 'v 19:00']]) assert.equal(Push.atHour(h), t); });
test('bez adresy serveru hra upozornění nenabízí', () => { if (!Push.SERVER) assert.equal(Push.support(), ''); else assert.match(Push.SERVER, /^https:\/\/[\w.-]+$/); });
