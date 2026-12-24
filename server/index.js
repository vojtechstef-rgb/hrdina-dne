// Server upozornění (Cloudflare Workers). Ve smluvený čas pošle do telefonu zapečetěnou obálku.
// Text si telefon šifruje sám pro sebe, server zná jen adresu telefonu a časy. Po posledním zazvonění vše smaže,
// nejvýš měsíc si nechá důvod, proč zvonění neprošlo.

/** Kam se smí posílat: jen opravdové služby pro upozornění (Apple, Google, Mozilla, Microsoft). */
const HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const MAX = 64, AHEAD = 31 * 864e5, LATE = 36e5, TRIES = 5, BIG = 96e3;
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const utf = s => new TextEncoder().encode(s);
const keys = (env, path, body) => env.KEYS.get(env.KEYS.idFromName('vapid')).fetch('https://keys' + path, { method: 'POST', body }).then(r => r.text());

/** Přečte rozvrh z telefonu. Cokoli podezřelého odmítne. */
export function read(text, now = Date.now()) {
  let d, u; try { d = JSON.parse(text); u = new URL(d.to); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || u.username || !HOSTS.test(u.hostname) || u.href.length > 1500 || !Array.isArray(d.list) || d.list.length > MAX) return null;
  const list = []; for (const q of d.list) { const [at, b] = Array.isArray(q) ? q : []; if (!Number.isSafeInteger(at) || at > now + AHEAD || typeof b !== 'string' || !/^[\w-]{138,5462}$/.test(b)) return null; if (at > now - 6e4) list.push({ at, b, t: at, n: 0 }); }
  return { to: u.href, list };
}
/** Pošle jednu obálku. Vrací [stav, důvod]: 201 převzato, 404 a 410 telefon už upozornění nechce, 0 bez spojení. */
async function ring(to, b, env) {
  try {
    const r = await fetch(to, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(2e4), headers: { Authorization: await keys(env, '/sign', new URL(to).origin), TTL: '10800', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' }, body: bytes(b) });
    const why = r.ok ? '' : (await r.text()).slice(0, 160); if (why || !r.ok) console.warn('push', r.status, why); else await r.body?.cancel(); return [r.status, why];
  } catch (e) { console.warn('push', String(e)); return [0, '']; }
}

/** Budík jednoho telefonu. */
export class Bell {
  constructor(ctx, env) { this.db = ctx.storage; this.env = env; }
  /** Uloží nový rozvrh. Když se poslední zvonění nepovedlo, odpoví proč: [kdy, stav, důvod]. */
  async fetch(req) { const last = await this.db.get('last'); await this.keep(await req.json()); return Response.json({ last }); }
  async keep(d) { if (!d.list.length) { await this.db.deleteAlarm(); await this.db.deleteAll(); return; } await this.db.put('plan', d); await this.db.setAlarm(Math.min(...d.list.map(r => r.at))); }
  async alarm() {
    const d = await this.db.get('plan'), had = await this.db.get('last'), now = Date.now(); if (!d) return this.db.deleteAll(); const due = d.list.filter(r => r.at <= now), again = []; let last = null;
    await this.keep({ to: d.to, list: d.list.filter(r => r.at > now) }); // nejdřív škrtnout, pak zvonit: radši nic než dvakrát
    for (const r of due) {
      if (now - r.t > LATE) continue; const [s, why] = await ring(d.to, r.b, this.env); last = [Date.now(), s, why];
      if (s === 404 || s === 410) { again.length = 0; await this.keep({ to: d.to, list: [] }); break; }
      if ((!s || s === 429 || s >= 500) && r.n < TRIES) again.push({ ...r, n: r.n + 1, at: Date.now() + 3e4 * 2 ** r.n });
    }
    if (again.length) { const p = await this.db.get('plan') || { to: d.to, list: [] }; await this.keep({ to: d.to, list: [...p.list, ...again] }); }
    if (!last || last[1] >= 200 && last[1] < 300) { if (last && had) await this.db.delete('last'); return; }
    await this.db.put('last', last); if (await this.db.getAlarm() === null) await this.db.setAlarm(now + AHEAD); // důvod počká na telefon, nejdéle měsíc
  }
}

/** Jediný klíč serveru. Vznikne při prvním dotazu a nikdy neopustí tenhle objekt. */
export class Keys {
  constructor(ctx, env) {
    this.env = env; this.had = new Map();
    ctx.blockConcurrencyWhile(async () => {
      let k = await ctx.storage.get('key');
      if (!k) { const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); k = { pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)), jwk: await crypto.subtle.exportKey('jwk', p.privateKey) }; await ctx.storage.put('key', k); }
      this.pub = k.pub; this.key = await crypto.subtle.importKey('jwk', k.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    });
  }
  async fetch(req) { return new Response(new URL(req.url).pathname === '/sign' ? await this.sign(await req.text()) : this.pub); }
  /** Podpis pro službu upozornění. Platí 12 hodin, hodinu před koncem se vymění. */
  async sign(aud) {
    const now = Math.floor(Date.now() / 1000), old = this.had.get(aud); if (old?.till > now + 3600) return old.v;
    const part = o => b64(utf(JSON.stringify(o))), till = now + 12 * 3600, body = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud, exp: till, sub: this.env.GAME })}`;
    const v = `vapid t=${body}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, this.key, utf(body)))}, k=${this.pub}`; this.had.set(aud, { v, till }); return v;
  }
}

const page = game => `<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Server upozornění</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:20px;text-align:center;background:#14343c;color:#fff6e0;font:20px/1.4 ui-monospace,monospace;padding:24px}h1{font-size:26px;margin:0;color:#ffc83d}a{color:#fff6e0}</style><h1>Server upozornění běží</h1><a href="${game}">Hrdina dne</a></html>`;

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url), home = new URL(env.GAME).origin, say = (status, body = null) => new Response(body, { status, headers: { 'Access-Control-Allow-Origin': home, Vary: 'Origin', 'Cache-Control': 'no-store' } });
    if (pathname === '/' && req.method === 'GET') return new Response(page(env.GAME), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    if (req.headers.get('Origin') !== home) return say(403);
    if (pathname === '/key' && req.method === 'GET') return say(200, await keys(env, '/pub'));
    if (pathname !== '/plan' || req.method !== 'POST') return say(404);
    const text = +req.headers.get('Content-Length') > BIG ? '' : await req.text(); if (!text || text.length > BIG) return say(413); const plan = read(text); if (!plan) return say(400);
    const id = b64(await crypto.subtle.digest('SHA-256', utf(plan.to))); const r = await env.BELL.get(env.BELL.idFromName(id)).fetch('https://bell/', { method: 'POST', body: JSON.stringify(plan) }); return say(200, await r.text());
  },
};
