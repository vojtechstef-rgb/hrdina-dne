// Hrdina po vrstvách: křídla, plášť, tělo, zbroj, helma, štít a zbraň. Čím lepší kvalita, tím víc září.
import { PAL, TRIM, BODY, HELM, CHEST, SHIELD, WEAPON, GRIP, HAT, gradeOf } from './wear.js';
import { OUT, cv, flip, tint, dark, mix, noise, glow, rgb } from './pixel.js';
const CW = 48, CH = 48, CX = 24, BY = 23, FY = BY + 21, TAU = Math.PI * 2; // střed postavy, řádek temene a řádek pod nohama
const GLOW = 0x2000000, ints = new Map(), toInt = c => { let v = ints.get(c); if (!v) ints.set(c, v = parseInt(c.slice(1), 16) | 0x1000000); return v; }, dim = (v, k) => 0x1000000 | Math.round((v >> 16 & 255) * k) << 16 | Math.round((v >> 8 & 255) * k) << 8 | Math.round((v & 255) * k);
export const HAIR = ['#5a3425', '#2e2338', '#e8b04a', '#c2452d', '#b8b4c4', '#3f7fd0', '#e070a8', '#5aa84a'];
export const SKIN = ['#f5c49c', '#ffdcc0', '#d99a6a', '#a86a45', '#74462f'];
export const CLOTH = ['#3b8fe8', '#e8455a', '#4db84a', '#8a4fc0', '#f7922d', '#2f8f86'];
/** Barva záře podle kvality: vzácná modrá, epická fialová, legendární zlatá. */
export const AURA = [null, null, null, [110, 180, 255], [190, 96, 255], [255, 170, 60]];

/** Barvy jednoho kusu: podle materiálu, a podle kvality buď zašlé, nebo s lemem, který svítí. */
const pals = {};
export function palette(t, q) {
  return pals[t + '|' + q] ||= (() => {
    const p = { ...PAL[t], b: GRIP[t], d: dark(GRIP[t], .7) }; if (q === 0) { for (const k in p) p[k] = mix(dark(p[k], .84), '#7a6c5c', .38); p.H = p.L; } if (q >= 4) for (const k of ['L', 'M']) p[k] = mix(p[k], '#ffffff', .1);
    const T = TRIM[q], lit = { T: q > 2, U: q > 2, e: q > 2 || t > 6, G: t > 3, g: t > 3 }, o = {}; p.T = T ? T[0] : q ? p.M : p.D; p.U = T ? T[1] : p.D; p.K = '#1a1024'; p.e = T && q > 2 ? T[0] : '#f4f0ff'; for (const k in p) o[k] = toInt(p[k]) | (lit[k] ? GLOW : 0); return o;
  })();
}
// ---------- Pole bodů: 0 = nic, jinak barva a příznak, že bod svítí ----------
const dot = (B, x, y, v) => { x += CX; y += BY; if (v && x >= 0 && y >= 0 && x < CW && y < CH) B[y * CW + x] = v; };
function stamp(B, { r, x, y, m }, P, dx = 0, dy = 0, seen) { r.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const v = P[row[i]]; if (!v) continue; if (m) { dot(B, i - row.length + dx, y + j + dy, v); dot(B, row.length - 1 - i + dx, y + j + dy, v); } else dot(B, x + i + dx, y + j + dy, v); if (seen) for (const X of m ? [i - row.length + dx, row.length - 1 - i + dx] : [x + i + dx]) seen[X + CX] = Math.max(seen[X + CX] ?? -99, y + j + dy); } }); }
/** Plášť: zepředu vykukuje po stranách, zezadu zakrývá záda, zboku vlaje. */
function cape(B, d, t, P, ph, run) {
  const end = t ? 19 : 16, wave = [0, 1, 0, -1][ph % 4], torn = t < 1, hem = b => b === end && !torn, fold = (x, b) => ((x * 2 + (b >> 2) + ph) % 7 + 7) % 7 < 2;
  if (d === 'r') { for (let b = 10; b <= end; b++) { const k = (b - 10) / (end - 10), l = Math.round(-4 - k * (run ? 9 : 4) - Math.sin(k * 3 + ph * 1.6) * (run ? 1.3 : .8)), r = Math.round(-2 - k * (run ? 4 : 0)), Y = b - Math.round(run ? k * k * 3 : 0); for (let x = l; x <= r; x++) if (!(torn && b > end - 2 && noise(x + 40, b) < .4)) dot(B, x, Y, hem(b) ? P.T : x === l ? P.C : fold(x, b) ? P.c : P.C); } return; }
  for (let b = 9; b <= end; b++) { const k = (b - 9) / (end - 9), h = d === 'u' ? 6 + k * 3.4 : 6 + k * 5, l = Math.round(-h + wave * k), r = Math.round(h - 1 + wave * k); for (let x = l; x <= r; x++) { if (torn && b > end - 2 && noise(x + 40, b) < .4) continue; dot(B, x, b, hem(b) || (t > 2 && d === 'u' && b === end - 1 && (x + 40) % 2) ? P.T : d === 'd' ? (x === l || x === r ? P.C : P.c) : x === l || fold(x, b) ? P.c : t === 8 && noise(x * 7, b * 3) < .13 ? P.G : P.C); } }
  if (d === 'u' && t === 6) for (let x = -7; x < 7; x++) { dot(B, x, 9, P.A); dot(B, x, 10, x % 3 ? P.A : P.B); }
}
// Křídla má jen hrdina, který nosí všech deset kusů aspoň epických. Číslo = vzdálenost od páteře.
const TOP = [9, 7, 5, 3, 1, 0, -1, -3, -4, -5, -6, -7, -7, -8, -8, -8, -7, -6, -4], END = [13, 14, 16, 15, 17, 18, 16, 17, 17, 14, 15, 15, 12, 12, 11, 8, 7, 4, 0];
const WING = [['#f4e6ff', '#c79cf6', '#9a5cf0', '#d58aff', '#fbe0ff'], ['#fffbe6', '#ffd880', '#f5a53a', '#ffb52e', '#fff6b0']].map(a => a.map((c, i) => toInt(c) | (i > 2 ? GLOW : 0)));
function wings(B, d, gold, ph) {
  const [W, S, D, T, G] = WING[gold ? 1 : 0], f = [0, 1, 2, 1][ph % 4], side = d === 'r', n = side ? 15 : 19;
  for (let i = 0; i < n; i++) { const q = side ? Math.min(18, Math.round(i * 1.28)) : i, up = Math.round(-f * q / 9), a = TOP[q] + up, b = END[q] + up; for (let y = a; y <= b; y++) { const k = y - a, v = k < 1 ? G : k < 2 ? T : k < 6 ? (k === 5 && q % 3 !== 1 ? D : W) : y === b ? S : q % 3 === 0 ? D : q % 3 === 1 ? W : S; if (side) dot(B, -3 - i, y, v); else { dot(B, -4 - i, y, v); dot(B, 3 + i, y, v); } } }
}
/** Štít zepředu, nebo užší zboku a zezadu. */
function shield(B, r, P, x, y, narrow) { r.forEach((row, j) => { const n = narrow ? 6 : 10; for (let i = 0; i < n; i++) dot(B, x + i, y + j, P[row[narrow ? [0, 2, 4, 5, 7, 9][i] : i]]); }); }

// ---------- Hotové obrázky ----------
function bake(B, W = CW, H = CH) {
  const c = cv(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), D = im.data, o = toInt(OUT), on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && B[y * W + x], L = []; let e = null;
  const put = (I, i, v) => { I[i * 4] = v >> 16 & 255; I[i * 4 + 1] = v >> 8 & 255; I[i * 4 + 2] = v & 255; I[i * 4 + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, v = B[i]; if (v) { put(D, i, v); if (v & GLOW) L.push(i, v); } else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) put(D, i, o); }
  g.putImageData(im, 0, 0); if (L.length) { e = cv(W, H); const h = e.getContext('2d'), q = h.createImageData(W, H); for (let i = 0; i < L.length; i += 2) put(q.data, L[i], L[i + 1]); h.putImageData(q, 0, 0); } return { c, e };
}
/** Prstenec záře kolem obrázku, n bodů silný. */
export function halo(c, col, n = 1) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, r = cv(w, h), g = r.getContext('2d'), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && s[(y * w + x) * 4 + 3] > 0; g.fillStyle = `rgb(${col})`;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (on(x, y)) continue; let d = 9; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.abs(i) + Math.abs(j) <= n && on(x + i, y + j)) d = Math.min(d, Math.abs(i) + Math.abs(j)); if (d <= n) { g.globalAlpha = 1 / d; g.fillRect(x, y, 1, 1); } } return r;
}
/** key = směr (d, u, r, l) + krok (i, a, b) + fáze pláště 0–3. */
function build(look, gear, key, fx) {
  const left = key[0] === 'l', d = left ? 'r' : key[0], s = key[1] || 'i', ph = +key[2] || 0, B = new Uint32Array(CW * CH), T = k => gear[k]?.tier ?? -1, P = k => palette(T(k), gear[k].rar), sw = s === 'a' ? 1 : s === 'b' ? -1 : 0, hat = HAT[look.hat];
  const hair = HAIR[(look.hair || 0) % HAIR.length], skin = SKIN[(look.skin || 0) % SKIN.length], cl = CLOTH[(look.cloth || 0) % CLOTH.length], helm = !hat && T('helm') > 0, chest = T('armor') > 0, bp = T('boots') >= 0 ? P('boots') : null, gp = T('gloves') >= 0 ? P('gloves') : null, ap = chest ? P('armor') : null;
  const N = Object.fromEntries(Object.entries({ h: hair, j: mix(hair, '#ffffff', .22), n: dark(hair, .74), s: skin, S: dark(skin, .82), k: OUT, a: cl, b: dark(cl, .76), d: '#6a4030', p: '#4a4468', o: '#5a3a30', O: '#432a22', q: '#4a4468', v: skin, V: skin }).map(([k, v]) => [k, toInt(v)]));
  if (ap) Object.assign(N, { a: ap.C, b: ap.c, d: ap.D, p: dim(ap.c, .8), q: dim(ap.c, .8) }); if (bp) { Object.assign(N, { o: bp.M, O: bp.D }); if (T('boots') > 0) N.t = bp.T; if (T('boots') > 2) N.q = bp.L; } N.t ||= N.o; if (gp) Object.assign(N, { v: gp.M, V: gp.T });
  const S = { ...N, ...(helm ? P('helm') : {}), s: N.s, S: N.S, k: N.k }, cp = T('belt') >= 0;
  if (fx.wings && d !== 'u') wings(B, d, fx.wings > 1, ph); if (cp && d !== 'u') cape(B, d, T('belt'), P('belt'), ph, sw);
  const sh = T('shield') > 0 && P('shield'); if (sh && d === 'u') shield(B, SHIELD[T('shield')], sh, -13, 9, 1); if (sh && d === 'r' && !left) shield(B, SHIELD[T('shield')], sh, 2, 9, 1);
  stamp(B, { x: -5, y: 15, r: BODY.legs[d === 'r' ? 'r' : 'd'][s] }, N); stamp(B, BODY.torso[d], N);
  if (d === 'r') stamp(B, { x: -2, y: 10, r: BODY.arm.r }, N, sw); else { stamp(B, { x: -9, y: 10, r: BODY.arm.d }, N, 0, Math.min(0, sw)); stamp(B, { x: 6, y: 10, r: BODY.arm.d.map(q => [...q].reverse().join('')) }, N, 0, Math.min(0, -sw)); }
  if (chest) stamp(B, CHEST[T('armor')][d], ap); if (T('amulet') > 0 && d !== 'u') { const A = P('amulet'), g = gear.amulet.rar > 2 ? A.T : A.G; if (d === 'd') { dot(B, -3, 10, A.L); dot(B, 2, 10, A.L); for (const [x, y] of [[-2, 11], [1, 11]]) dot(B, x, y, A.L); for (const x of [-1, 0]) { dot(B, x, 11, g); dot(B, x, 12, A.U); } } else { dot(B, 2, 11, g); dot(B, 2, 12, A.U); } }
  if (cp && d === 'u') cape(B, d, T('belt'), P('belt'), ph, sw); if (fx.wings && d === 'u') wings(B, d, fx.wings > 1, ph);
  const low = {}, H = new Uint32Array(CW * CH); stamp(H, BODY.head[d], N, 0, 0, low); if (look.long) stamp(H, BODY.long[d], N); if (helm) stamp(H, HELM[T('helm')][d], S, 0, 0, low);
  if (hat) stamp(H, { x: -8, y: hat[0], r: hat[1] }, Object.fromEntries(Object.entries(hat[2]).map(([k, v]) => [k, toInt(v) | (hat[3] ? GLOW : 0)])));
  for (const x in low) if (low[x] > 5) { const i = (low[x] + 1 + BY) * CW + +x; if (B[i]) B[i] = dim(B[i], .62); } for (let i = 0; i < H.length; i++) if (H[i]) B[i] = H[i];
  if (sh && d === 'd') shield(B, SHIELD[T('shield')], sh, 4, 9 + Math.min(0, -sw)); if (sh && left) shield(B, SHIELD[T('shield')], sh, -4 + sw, 9, 1);
  const o = bake(B); if (left) { o.c = flip(o.c); if (o.e) o.e = flip(o.e); } return o;
}
/** Zbraň i se zrcadlovou kopií, ať jde držet v obou rukou. hx, hy = kde ji ruka drží. */
const arms = {};
export function weapon(it) {
  const t = it?.tier ?? 0, q = it?.rar ?? 1, name = WEAPON[it?.icon] ? it.icon : 'stick'; return arms[[name, t, q]] ||= (() => {
    const set = WEAPON[name], a = set[Math.min(set.length - 1, gradeOf(t))], P = { ...palette(t === 8 ? 9 : t, q) }; if (name === 'stick') P.A = toInt('#7fc24f');
    const W = a.r[0].length + 6, H = a.r.length + 6, B = new Uint32Array(W * H); a.r.forEach((row, y) => [...row].forEach((ch, x) => { if (P[ch]) B[(y + 3) * W + x + 3] = P[ch]; })); const { c, e } = bake(B, W, H), ring = q > 3 ? halo(c, AURA[q], q - 3) : null;
    return { c, e, ring, l: flip(c), le: e && flip(e), lring: ring && flip(ring), hx: a.x + 3, hy: a.y + 3, w: W, h: H, len: Math.max(a.r.length, a.r[0].length), rar: q, tier: t };
  })();
}
const KEYS = ['weapon', 'shield', 'gloves', 'ring', 'amulet', 'helm', 'armor', 'belt', 'boots', 'talisman'];
/** Výbava v jednom tvaru: { tier, rar }. Přátelé ji posílají jako dvojice čísel, obyvatelé městečka jako číslo. */
export const wearing = gear => Object.fromEntries(KEYS.map(k => { const v = gear?.[k]; return [k, v == null || v < 0 || v[0] < 0 ? null : typeof v === 'number' ? { tier: v, rar: 1 } : Array.isArray(v) ? { tier: v[0], rar: v[1] ?? 1, icon: v[2] } : { tier: v.tier, rar: v.rar, icon: v.icon }]; }));
/** Co z výbavy září: aura od tří epických kusů, kruh od šesti, křídla za celou sadu. */
export function auraOf(G) {
  const q = KEYS.map(k => G[k]?.rar ?? -1), n = r => q.filter(v => v >= r).length, epic = n(4), gold = n(5);
  return { epic, gold, ring: epic > 5 ? gold > 5 ? 5 : 4 : 0, light: epic > 2 ? gold > 2 ? 5 : 4 : 0, wings: epic === 10 ? gold === 10 ? 2 : 1 : 0, body: G.armor?.rar > 3 ? G.armor.rar : 0, shine: n(3) > 2 || G.armor?.rar > 2, sparks: ['helm', 'armor', 'gloves', 'shield', 'belt', 'boots', 'ring'].map(k => [k, G[k]?.rar ?? 0]).filter(([, r]) => r > 3), orb: G.talisman?.rar > 2 ? G.talisman.rar : 0, feet: G.boots?.rar > 3 ? G.boots.rar : 0 };
}
const made = new Map();
/** Postava k nakreslení. Snímky vznikají, až když jsou potřeba, a zůstávají v paměti. */
export function figure(look = {}, gear) {
  const G = wearing(gear), id = JSON.stringify([look.hair, look.skin, look.cloth, look.long, look.hat, G]); let F = made.get(id); if (F) return F; if (made.size > 40) made.delete(made.keys().next().value);
  const fx = auraOf(G), all = {}, lazy = (o, k, f) => Object.defineProperty(o, k, { configurable: true, get() { const v = f(); Object.defineProperty(o, k, { value: v }); return v; } });
  F = { id, G, fx, wp: weapon(G.weapon), at(key) { return all[key] ||= (() => { const o = build(look, G, key, fx); lazy(o, 'hit', () => tint(o.c, '#ffffff', .8)); lazy(o, 'shade', () => tint(o.c, '#1c1230')); lazy(o, 'ghost', () => tint(o.c, '#8fd8ff', .8)); lazy(o, 'ring', () => fx.body ? halo(o.c, AURA[fx.body], fx.body - 3) : null); return o; })(); } }; made.set(id, F); return F;
}

// ---------- Kreslení ----------
const HAND = { d: [-8, 14], u: [7, 14], r: [1, 14], l: [-2, 14] }, WHERE = { helm: [0, -18, 7, 5], armor: [0, -9, 7, 4], gloves: [0, -6, 9, 2], shield: [8, -8, 5, 5], belt: [0, -4, 9, 3], boots: [0, -2, 5, 2], ring: [-7, -7, 3, 3] };
/** Záblesk: křížek, který se rozsvítí a zhasne. */
function spark(g, x, y, s, a, col) { if (a <= 0) return; g.globalAlpha = Math.min(1, a); g.fillStyle = col; const X = Math.round(x) * s, Y = Math.round(y) * s; g.fillRect(X, Y, s, s); if (a > .45) { g.fillRect(X - s, Y, s * 3, s); g.fillRect(X, Y - s, s, s * 3); g.fillStyle = '#ffffff'; g.fillRect(X, Y, s, s); } g.globalAlpha = 1; }
const css = r => TRIM[r]?.[0] || '#ffffff';
/** Nakreslí postavu i s výbavou. x, y = kde stojí (v bodech plátna), s = kolik bodů má jeden pixel kresby, t = čas ve vteřinách.
 *  turn = úhel, kam se právě ohání zbraní; low = úsporně, bez světel. */
export function paint(g, F, key, x, y, s, { t = 0, hop = 0, breath = 0, hit = 0, turn = null, arm = 1, low = 0, alpha = 1 } = {}) {
  const f = F.at(key), fx = F.fx, d = key[0], st = key[1], back = d === 'u' || d === 'l', Y0 = y - hop * s, lift = breath ? Math.round(s * .5) : 0; g.save(); g.translate(x, Y0); g.imageSmoothingEnabled = false; g.globalAlpha = alpha;
  const light = (px, py, r, col, a) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * alpha; g.drawImage(glow(col), (px - r) * s, (py - r) * s, r * 2 * s, r * 2 * s); g.globalAlpha = alpha; g.globalCompositeOperation = 'source-over'; }, im = (c, X, Y) => g.drawImage(c, X * s, Y * s, c.width * s, c.height * s);
  if (fx.ring && !low) circle(g, s, t, fx.ring, hop); if (fx.light && !low) { const r = 27 + Math.sin(t * 2.2) * 1.5; g.globalAlpha = .5 * alpha; g.drawImage(glow(AURA[fx.light]), -r * s, (-11 - r) * s, r * 2 * s, r * 2 * s); g.globalAlpha = alpha; }
  const orb = () => { for (let i = 3; i >= 0; i--) { const a = t * 2.4 - i * .16; if (Math.sin(a) < 0 !== orb.b) continue; g.globalAlpha = (1 - i * .24) * alpha; g.fillStyle = i ? css(fx.orb) : '#ffffff'; const q = i > 1 ? 1 : 2; g.fillRect(Math.round(Math.cos(a) * 14) * s, Math.round(Math.sin(a) * 5 - 13) * s, q * s, q * s); if (!i && !low) light(Math.cos(a) * 14 + 1, Math.sin(a) * 5 - 12, 6, AURA[fx.orb], .45); } g.globalAlpha = alpha; };
  const hold = () => { if (!arm) return; const w = F.wp, ph = .62 + Math.sin(t * 3) * .22; if (turn !== null) { g.save(); g.translate(0, -9 * s); g.rotate(turn + Math.PI / 4); const X = 4 - w.hx, Y = -4 - w.hy; if (w.ring) { g.globalAlpha = ph * alpha; im(w.ring, X, Y); g.globalAlpha = alpha; } im(w.c, X, Y); if (w.e && !low) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; im(w.e, X, Y); } g.restore(); return; }
    const L = d === 'd' || d === 'l', [hx, hy] = HAND[d], sw = st === 'a' ? 1 : st === 'b' ? -1 : 0, X = hx - (L ? w.w - 1 - w.hx : w.hx) + (d === 'r' ? sw : d === 'l' ? -sw : 0), Y = hy - 21 - w.hy + (d === 'd' ? Math.min(0, sw) : d === 'u' ? Math.min(0, -sw) : 0) + lift / s; if (w.ring) { g.globalAlpha = ph * alpha; im(L ? w.lring : w.ring, X, Y); g.globalAlpha = alpha; }
    im(L ? w.l : w.c, X, Y); if (w.e && !low) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (.24 + .2 * Math.sin(t * 3)) * alpha; im(L ? w.le : w.e, X, Y); g.globalAlpha = alpha; g.globalCompositeOperation = 'source-over'; } if (w.rar > 3 && !low) for (let i = 0; i < w.rar - 2; i++) { const p = t * .7 + i * .37, k = Math.floor(p), v = p - k, u = .35 + noise(k + i * 9, 3) * .6, dx = (L ? -1 : 1) * u * w.len * .82, dy = -u * w.len * .82; spark(g, X + (L ? w.w - 1 - w.hx : w.hx) + dx, Y + w.hy + dy, s, Math.sin(v * Math.PI) * 1.1, css(w.rar)); } };
  if (fx.orb) { orb.b = true; orb(); } if (f.ring) { g.globalAlpha = (.58 + Math.sin(t * 2.6) * .2) * alpha; im(f.ring, -CX, -FY); g.globalAlpha = alpha; }
  if (turn !== null ? d === 'u' : back) hold(); const c = hit ? f.hit : f.c, cut = FY - 10, body = q => { if (!lift) return g.drawImage(q, -CX * s, -FY * s, CW * s, CH * s); g.drawImage(q, 0, cut, CW, CH - cut, -CX * s, (cut - FY) * s, CW * s, (CH - cut) * s); g.drawImage(q, 0, 0, CW, cut + 1, -CX * s, -FY * s + lift, CW * s, (cut + 1) * s); }; body(c);
  if (f.e && !hit && !low) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (.24 + .2 * Math.sin(t * 3)) * alpha; body(f.e); g.globalCompositeOperation = 'source-over'; g.globalAlpha = alpha; }
  if (fx.shine && !low && !hit) { const q = (t % 4.2) / .55; if (q < 1) { const m = gleam(f.c, q); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6 * alpha; body(m); g.globalCompositeOperation = 'source-over'; g.globalAlpha = alpha; } }
  if (turn !== null ? d !== 'u' : !back) hold(); if (fx.orb) { orb.b = false; orb(); }
  if (!low) fx.sparks.forEach(([k, r], i) => { const [a, b, w, h] = WHERE[k], p = t * .55 + i * .29, n = Math.floor(p), v = p - n; spark(g, a + (noise(n * 3 + i, 7) - .5) * 2 * w * (d === 'l' ? -1 : 1), b + (noise(n, i * 5) - .5) * 2 * h - v * 3, s, Math.sin(v * Math.PI) * 1.05, css(r)); if (r > 4) { const p2 = t * .8 + i * .41, m = Math.floor(p2), u = p2 - m; g.globalAlpha = (1 - u) * alpha; g.fillStyle = u < .5 ? '#ffe27a' : '#ff8a2d'; g.fillRect(Math.round(a + (noise(m, i) - .5) * 2 * (w + 2)) * s, Math.round(b - 2 - u * 14) * s, s, s * (u < .4 ? 2 : 1)); g.globalAlpha = alpha; } });
  g.restore();
}
/** Jen to, co na hrdinovi svítí: po setmění se dokreslí ještě jednou v plné barvě. */
export function paintLit(g, F, key, x, y, s, { t = 0, hop = 0, breath = 0 } = {}) {
  const f = F.at(key), w = F.wp, d = key[0], st = key[1], L = d === 'd' || d === 'l', [hx, hy] = HAND[d], sw = st === 'a' ? 1 : st === 'b' ? -1 : 0, lift = breath ? Math.round(s * .5) : 0; if (!f.e && !w.e) return; g.save(); g.translate(x, y - hop * s + lift); g.globalAlpha = .8 + Math.sin(t * 3) * .15;
  const back = d === 'u' || d === 'l'; if (w.e && !back) g.drawImage(L ? w.le : w.e, (hx - (L ? w.w - 1 - w.hx : w.hx) + (d === 'r' ? sw : 0)) * s, (hy - 21 - w.hy + (d === 'd' ? Math.min(0, sw) : 0)) * s, w.w * s, w.h * s); if (f.e) g.drawImage(f.e, -CX * s, -FY * s, CW * s, CH * s); g.restore();
}
let gl = null;
/** Pruh světla, který přejede po zbroji. */
function gleam(c, q) { gl ||= cv(CW, CH); const g = gl.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, CW, CH); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.beginPath(); const x = -20 + q * 88; for (const [a, b] of [[0, 4], [7, 2]]) { g.moveTo(x + a, 0); g.lineTo(x + a + b, 0); g.lineTo(x + a + b - 20, CH); g.lineTo(x + a - 20, CH); } g.fill(); return gl; }
/** Světelný kruh pod nohama: dva prstence se točí proti sobě a mezi nimi svítí runy. */
function circle(g, s, t, r, hop) {
  const c = css(r), put = (a, x, y, w, h, col, al) => { g.globalAlpha = al; g.fillStyle = col; g.fillRect(Math.round(Math.cos(a) * x - w / 2) * s, Math.round(Math.sin(a) * y + hop - 1) * s, w * s, h * s); };
  for (let i = 0; i < 44; i++) put(i / 44 * TAU, 21, 8.5, 1, 1, c, .55 + .35 * Math.sin(i / 44 * TAU * 2 - t * 2.4)); for (let i = 0; i < 28; i++) if (i % 4) put(i / 28 * TAU + t * .4, 15, 6, 1, 1, c, .6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - t * .5; put(a, 18, 7.2, 3, 1, '#ffffff', .9); put(a, 18, 7.2, 1, 3, c, .9); } g.globalAlpha = 1;
}
/** Oříznutý obrázek celé postavy se zbraní pro obrazovky, kde se nic nehýbe. */
export function still(F, key = 'di0', arm = 1) {
  const c = cv(96, 80), g = c.getContext('2d', { willReadFrequently: true }); paint(g, F, key, 48, 74, 1, { arm, t: 1 }); return trim(c, 74);
}
export function trim(c) {
  const w = c.width, h = c.height, D = c.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (D[(y * w + x) * 4 + 3] > 40) { if (x < a) a = x; if (x > x1) x1 = x; if (y < b) b = y; if (y > y1) y1 = y; } const r = cv(Math.max(1, x1 - a + 1), Math.max(1, y1 - b + 1)); r.getContext('2d').drawImage(c, -a, -b); r.ax = w / 2 - a; return r;
}
/** Hlava v rámečku: tvář do horní lišty, do obchodů a k přátelům. */
export function face(F, w = 20, h = 19) { const c = cv(w, h); c.getContext('2d').drawImage(F.at('di0').c, Math.round(w / 2) - CX, h - 14 - BY); return c; }
export const SIZE = { CW, CH, CX, FY, BY };
export { TRIM, HAT };

// ---------- Ikony výbavy: stejná kresba, jakou má hrdina na sobě ----------
const BOOTS = `
..HLM..HLM..
..LLM..LLM..
..TTT..TTT..
..LLM..LLM..
..LLMD.LLMD.
.HLLLM.HLLLM
.LLLMM.LLLMM
.DDDDD.DDDDD`.trim().split('\n'), GLOVES = `
...HL.HL.HL.
..HLL.LL.LL.
..HLLHLLHLLM
.LHLLLLLLLLM
HLLHLLGGLLLM
LLLLLGGGGLLM
.LLLLLGGLLM.
..LLLLLLLMM.
..TTTTTTTT..
..LLHLLLMM..
..MLLLLMMD..`.trim().split('\n'), RING = `
.....G......
....GWG.....
...GWGgG....
...AGggA....
....AAA.....
..LLHTLLM...
.LH.....LM..
.LH.....LM..
.LL.....MM..
.LL.....MM..
..LMMMMMM...
...DDDDD....`.trim().split('\n'), AMULET = `
.T........T.
T..........T
T..........T
.T........T.
..T......T..
...T.LL.T...
....LHHL....
...LHGGLM...
...LGWgGM...
...LGggGM...
...MLGGMM...
....MMMD....
.....DD.....`.trim().split('\n'), TALISMAN = `
.....TT.....
....T..T....
..HL.TT.HL..
.HLLLMHLLLM.
.LLLLMLLLLM.
..LLLGGLLM..
....LGGL....
..HLLGGLLM..
.HLLLMLLLLM.
.LLLMMLLLMM.
..MM.AB.MM..
....AB......
...AB.......`.trim().split('\n'), CAPE = `
...TTTTTTTT...
..TCCcGGcCCT..
..CCCCccCCCC..
.CCcCCCCCCcCC.
.CCcCCcCCcCCC.
.CCcCCcCCcCCC.
CCCcCCcCCcCCCC
CCcCCCcCCCcCCC
CCcCCCcCCCcCCC
CcCCCcCCCCcCCC
CcCCCcCCCCCcCC
TTTTTTTTTTTTTT
.T.TT.TT.TT.T.`.trim().split('\n'), RAGS = `
.LL....LL.
LHLL..LLHL
LLLLLLLLLM
LL.LHLLM.M
M..LLLLM.D
...LLDLM..
...LLLLM..
...LLLLD..
...M.LM...`.trim().split('\n');
const icons = {};
/** Ikona kusu podle místa, materiálu a kvality. shape = který tvar zbraně. */
export function itemCanvas(slot, tier, rar = 1, shape) {
  if (slot === 'weapon') return weapon({ icon: shape, tier, rar }).c; return icons[[slot, tier, rar]] ||= (() => {
    const P = palette(tier, rar), B = new Uint32Array(CW * CH), at = r => ({ r, x: -Math.ceil(r[0].length / 2), y: 0 }), t = Math.max(1, tier), hole = { ...P, s: P.K, S: P.K, k: P.K };
    if (slot === 'helm') stamp(B, HELM[t].d, hole); else if (slot === 'armor' && !tier) stamp(B, at(RAGS), P); else if (slot === 'armor') { for (let y = 10; y < 19; y++) for (let x = -5; x < 5; x++) if (y < 18 || x % 2) dot(B, x, y, y === 15 ? P.D : x < -2 ? P.L : x > 2 ? P.D : P.M); stamp(B, CHEST[t].d, P); } else if (slot === 'shield') shield(B, SHIELD[t], P, -5, 0);
    else stamp(B, at({ belt: CAPE, boots: BOOTS, gloves: GLOVES, ring: RING, amulet: AMULET, talisman: TALISMAN }[slot]), P); return trim(bake(B).c);
  })();
}
