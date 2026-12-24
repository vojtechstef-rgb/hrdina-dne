// Server upozornění: rozvrh, podpis, opakování a úklid. Místo Cloudflare běží jednoduchá náhrada.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { Bell, Keys, read } from '../server/index.js';
const GAME = 'https://hra.example/hrdina/', ORIGIN = 'https://hra.example', TO = 'https://web.push.apple.com/QAbc-123', BOX = 'A'.repeat(200);
const RealDate = Date, realFetch = globalThis.fetch; let now = RealDate.UTC(2026, 11, 24, 9);
globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };

/** Náhrada úložiště s budíkem, jaké má na serveru každý objekt. */
class Store { m = new Map(); bell = null; async get(k) { return structuredClone(this.m.get(k)); } async put(k, v) { this.m.set(k, structuredClone(v)); } async delete(k) { return this.m.delete(k); } async getAlarm() { return this.bell; } async setAlarm(t) { this.bell = t; } async deleteAlarm() { this.bell = null; } async deleteAll() { this.m.clear(); } }
function world(answer = () => 201) {
  const sent = [], env = { GAME }, all = [], space = C => { const o = new Map(); return { idFromName: n => n, get: n => { if (!o.has(n)) { const st = new Store(), ctx = { storage: st, blockConcurrencyWhile: f => { ctx.ready = f(); } }, it = new C(ctx, env); o.set(n, { fetch: async (u, i) => { await ctx.ready; return it.fetch(new Request(u, i)); }, it, st }); all.push(o.get(n)); } return o.get(n); }, o }; };
  env.BELL = space(Bell); env.KEYS = space(Keys);
  globalThis.fetch = async (to, i) => { const s = answer(sent.length); sent.push({ to, ...i, at: now }); if (!s) throw new Error('bez spojení'); return new Response(s < 300 ? null : `{"reason":"Duvod${s}"}`, { status: s }); };
  const call = (path, { method = 'POST', body, origin = ORIGIN } = {}) => worker.fetch(new Request('https://server.example' + path, { method, body, headers: origin ? { Origin: origin } : {} }), env);
  /** Posune čas k dalšímu budíku a nechá ho zazvonit. */
  const next = async () => { const q = all.filter(o => o.st.bell !== null).sort((a, b) => a.st.bell - b.st.bell)[0]; if (!q) return false; now = Math.max(now, q.st.bell); q.st.bell = null; await q.it.alarm(); return true; };
  return { env, sent, call, next, bell: () => [...env.BELL.o.values()][0] };
}
const plan = (...at) => JSON.stringify({ to: TO, list: at.map(t => [now + t * 6e4, BOX]) });
test.after(() => { globalThis.fetch = realFetch; globalThis.Date = RealDate; });

test('zazvoní ve smluvený čas, každé jednou, a pak po sobě uklidí', async () => {
  const w = world(), t0 = now; const r = await w.call('/plan', { body: plan(60, 5) }); assert.equal(r.status, 200); assert.deepEqual(await r.json(), {}); while (await w.next());
  assert.deepEqual(w.sent.map(s => (s.at - t0) / 6e4), [5, 60]); assert.equal(w.sent[0].to, TO); assert.equal(w.sent[0].body.length, 150); assert.equal(w.sent[0].headers['Content-Encoding'], 'aes128gcm'); assert.equal(w.bell().st.m.size, 0);
});
test('nový rozvrh nahradí starý a prázdný ho zruší', async () => {
  const w = world(), t0 = now; await w.call('/plan', { body: plan(5, 60) }); await w.call('/plan', { body: plan(30) }); await w.next(); assert.deepEqual(w.sent.map(s => (s.at - t0) / 6e4), [30]); await w.call('/plan', { body: plan(5) }); await w.call('/plan', { body: plan() }); assert.equal(await w.next(), false); assert.equal(w.bell().st.m.size, 0);
});
test('podpis platí pro danou službu a sedí k veřejnému klíči', async () => {
  const w = world(), key = await (await w.call('/key', { method: 'GET' })).text(); await w.call('/plan', { body: plan(1) }); await w.next();
  const [, jwt, k] = w.sent[0].headers.Authorization.match(/^vapid t=([^,]+), k=(.+)$/), [h, c, s] = jwt.split('.'), dec = q => Buffer.from(q, 'base64url'); assert.equal(k, key); assert.equal(dec(key).length, 65);
  const claims = JSON.parse(dec(c)); assert.equal(claims.aud, 'https://web.push.apple.com'); assert.equal(claims.sub, GAME); assert.ok(claims.exp > now / 1000 && claims.exp <= now / 1000 + 86400); assert.equal(JSON.parse(dec(h)).alg, 'ES256');
  const pub = await crypto.subtle.importKey('raw', dec(key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); assert.equal(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, dec(s), Buffer.from(`${h}.${c}`)), true);
});
test('odhlášený telefon se smaže, výpadek služby se zkusí znovu a pak vzdá', async () => {
  const gone = world(() => 410); await gone.call('/plan', { body: plan(1, 60) }); await gone.next(); assert.equal(gone.sent.length, 1); assert.deepEqual([...gone.bell().st.m.keys()], ['last']); await gone.next(); assert.equal(gone.sent.length, 1); assert.equal(gone.bell().st.m.size, 0); assert.equal(await gone.next(), false);
  const back = world(i => [503, 0, 201][i] ?? 201); await back.call('/plan', { body: plan(1, 600) }); while (await back.next()); assert.equal(back.sent.length, 4); assert.equal(back.bell().st.m.size, 0);
  const dead = world(() => 500); await dead.call('/plan', { body: plan(1) }); while (await dead.next()); assert.equal(dead.sent.length, 6); const bad = world(() => 400); await bad.call('/plan', { body: plan(1) }); while (await bad.next()); assert.equal(bad.sent.length, 1);
});
test('telefon se při dalším rozvrhu dozví, proč zvonění neprošlo', async () => {
  const w = world(i => [403, 201][i] ?? 201), say = async (...at) => (await (await w.call('/plan', { body: plan(...at) })).json()).last; assert.equal(await say(1, 90, 200), undefined); await w.next(); const l = await say(60, 90); assert.equal(l[1], 403); assert.match(l[2], /Duvod403/); await w.next(); assert.equal(await say(60), undefined);
  const g = world(() => 410); await g.call('/plan', { body: plan(1) }); await g.next(); assert.equal((await (await g.call('/plan', { body: plan(5) })).json()).last[1], 410); await g.call('/plan', { body: plan() }); assert.equal(g.bell().st.m.size, 0);
});
test('zmeškané o víc než hodinu už nezvoní', async () => { const w = world(); await w.call('/plan', { body: plan(1, 200) }); now += 100 * 6e4; w.bell().st.bell = null; await w.bell().it.alarm(); assert.equal(w.sent.length, 0); await w.next(); assert.equal(w.sent.length, 1); });
test('cizí stránky, cizí cíle a nesmysly server odmítne', async () => {
  const w = world(), st = async (body, o) => (await w.call('/plan', { body, ...o })).status, q = (to, list = [[now + 6e4, BOX]]) => JSON.stringify({ to, list });
  assert.equal(await st(plan(1), { origin: 'https://jina.example' }), 403); assert.equal(await st(plan(1), { origin: '' }), 403);
  for (const to of ['http://web.push.apple.com/x', 'https://example.com/x', 'https://web.push.apple.com.example.com/x', 'https://zlypush.apple.com/x', 'https://web.push.apple.com:8443/x', 'https://a@web.push.apple.com/x', 'nic', null, 7]) assert.equal(await st(q(to)), 400, String(to));
  for (const l of [null, 'x', [[now, 'krátké']], [[now + 40 * 864e5, BOX]], [['zítra', BOX]], [null], Array(65).fill([now + 6e4, BOX]), [[now + 6e4, BOX + '<']]]) assert.equal(await st(q(TO, l)), 400, JSON.stringify(l)?.slice(0, 40)); assert.equal(await st('{'), 400); assert.equal(await st('x'.repeat(97e3)), 413);
  assert.equal(w.env.BELL.o.size, 0); for (const to of ['https://fcm.googleapis.com/fcm/send/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-am3p.notify.windows.com/w/?token=x']) assert.equal(await st(q(to)), 200, to); assert.equal((await w.call('/jinam', { method: 'GET' })).status, 404); assert.equal((await w.call('/', { method: 'GET', origin: '' })).status, 200); assert.equal(read(plan(1)).list.length, 1);
});
