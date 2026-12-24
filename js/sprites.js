// Hrdina, příšery, mazlíčci a ikony hotové k vykreslení.
import { draw, flip, tint, dark } from './pixel.js';
import { MOB_ART } from './mobs.js';
import { I, MATERIAL } from './icons.js';
import * as Fig from './figure.js';
export { draw, flip, tint, dark, MATERIAL };
export const { figure, paint, paintLit, wearing, auraOf, HAIR, SKIN, CLOTH, AURA, TRIM } = Fig;

// ---------- Příšery ----------
export const MOB = {};
export function buildMobs() { for (const [k, [r, p, m]] of Object.entries(MOB_ART)) { const c = draw(r, p, { m }); MOB[k] = { c, l: flip(c), hit: tint(c, '#fff'), hitl: flip(tint(c, '#fff')), shade: tint(c, '#1c1230'), side: !m, w: c.width, h: c.height }; } }

// ---------- Hrdina ----------
const pictures = new Map();
/** Hotový obrázek celé postavy se zbraní pro místa, kde se nic nehýbe. */
export const heroFull = (look, gear) => Fig.still(Fig.figure(look, gear), 'di0', gear?.weapon ? 1 : 0);
export function heroURL(look, gear) { const F = Fig.figure(look, gear), k = F.id + (gear?.weapon ? F.G.weapon?.icon : ''); let q = pictures.get(k); if (q) return q; if (pictures.size > 40) pictures.delete(pictures.keys().next().value); const c = heroFull(look, gear); pictures.set(k, q = { u: c.toDataURL(), w: c.width, h: c.height }); return q; }
const faces = new Map();
/** Hlava do rámečku. */
export function faceURL(look, gear) { const F = Fig.figure(look, gear); let u = faces.get(F.id); if (!u) { if (faces.size > 40) faces.delete(faces.keys().next().value); faces.set(F.id, u = Fig.face(F).toDataURL()); } return u; }

// ---------- Mazlíčci (oheň: vejce → fénix) ----------
const FIRE = [[`
...www..
..wwwww.
.wwowwww
.wwwwwow
wwowwwww
wwwwwoww
wowwwwwo
.wwwowww
..wwwww.`, { w: '#fff0cc', o: '#ff8a3d' }], [`
...y....
..yyo...
..oooo..
.oowkoo.
.ooookyy
.oooooo.
..yyyo..
...o.o..`, { y: '#ffe27a', o: '#ff8a3d', w: '#fff', k: '#2b1b2e' }], [`
.....y.....
....yyo....
....ooooo..
r...owkooyy
rr.ooooooo.
.rroooyyoo.
.rrooyyyo..
..roooooo..
....o..o...`, { y: '#ffe27a', o: '#ff7a2d', r: '#e0453a', w: '#fff', k: '#2b1b2e' }], [`
......y.y....
.....yyyo....
.....ooooo...
r....owkooyy.
rr..oooooo...
rrr.ooyyoo...
.rrroyyyyoo..
..rrooyyyoo..
rr.roooooo...
.rr..o..o....
.....y..y....`, { y: '#ffe27a', o: '#ff6a2d', r: '#d8344a', w: '#fff', k: '#2b1b2e' }], [`
.......y.y.y..
......yyyyy...
......wwooo...
c.....wkoooyy.
cc...ooooo....
crr.oooyyoo..r
.crrooyyyyoorr
..rrroyyyyorr.
c.rrrooyyoor..
cc..rooooo....
.ccc..y..y....
...cc.yy.yy...`, { y: '#fff0a0', o: '#ffa02d', r: '#f0503a', c: '#ff5ac0', w: '#fff', k: '#2b1b2e' }]];
const PET = {
  cat: [`
........o..o.
.o......oooo.
o.......owkoo
o.......ooooo
oo.ooooooowwo
.oosoosoowww.
..ooooooooww.
..osoosooooo.
..oo.oo.oo.o.
..ww.ww.ww.w.`, { o: '#f09a4a', s: '#c2682d', w: '#fff0dc', k: '#2b1b2e' }],
  dog: [`
.........bbbb..
b.......dbbbbb.
bb......dbbkbbn
.b......dbbbwww
.bbbbbbbbbbwww.
..bbbbbbbbbrr..
..bbbbbbbwww...
..bbbbbbbww....
..bb.bb.bb.b...
..ww.ww.ww.w...`, { b: '#b8753f', d: '#7a4526', w: '#ffe8c8', r: '#e8455a', k: '#2b1b2e', n: '#2b1b2e' }],
  turtle: [`
.....dddd.....
...ddhgdhgd...
..dhggdggdgd..
.ddddddddddd..
.dhgdhggdhgdss.
ddggdgggdggdsks
yyyyyyyyyyyysss
.ssss....sss...
.ss......ss....`, { g: '#5aae4a', h: '#a2dc6a', d: '#2f7a48', y: '#f0d08a', s: '#8fd07a', k: '#2b1b2e' }],
  owl: [`
.b....
.bbbbb
bbbbbb
bwwwbb
bwkwby
bwwwyy
bbbbby
bbdwdw
Bbwdwd
Bbdwdw
.bbwdw
..bbbb
...yy.`, { b: '#a87a50', B: '#7a5434', d: '#c89a68', w: '#fff0d4', y: '#ffb02e', k: '#2b1b2e' }, 1],
  piglet: [`
.........p..p.
........ppppp.
.d..ppppppkpp.
d..ppppppppnnn
.dppphppppppnn
..pphppppppnnn
..ppppppppppp.
..ppppppppppd.
...pp.pp..pp..
...kk.kk..kk..`, { p: '#ffaec4', h: '#ffd8e2', d: '#e07898', n: '#f07a9a', k: '#5a3040' }],
  hedgie: [`
...d.d.d....
..ddhdhdd...
.dhdddhddd..
ddddhdddda..
dhdhdddaaaa.
ddddhdaaaka.
dhdddaaaaaan
.ddddaaaaaa.
..ff..ff....`, { d: '#7a563e', h: '#c89a6a', a: '#ffdcb0', f: '#d8925a', k: '#2b1b2e', n: '#2b1b2e' }],
  dragon: [`
...........y..y
..w........gggg
.wwr......ggkgg
wwwrr.....ggggg
wwrrrr...ggggaa
.wrrrrgggggg...
..rrgggggga....
g...ggggaaa....
gg.gggggaaa....
.ggggggggaa....
..gggg..ggg....
...gg...gg.....
...yy...yy.....`, { g: '#4fc06a', a: '#ffe08a', r: '#f07a4a', w: '#ffb080', y: '#fff0c0', k: '#2b1b2e' }],
  unicorn: [`
............y..
...........y...
.......cbwwww..
......pcwwwwkw.
c....bpwwwwwwww
bc..cbcwwwww.ss
pbcwwwwwwwww...
.pbwwwwwwwww...
..wwwwwwwwww...
..wwwwwwwwww...
..ww.ww.ww.w...
..ww.ww.ww.w...
..yy.yy.yy.y...`, { w: '#ffffff', s: '#e8d8f4', c: '#7fd8f0', b: '#b48af8', p: '#f68fce', y: '#ffc83d', k: '#2b1b2e' }],
};
const petCache = {};
export function petSprite(id, stage = 0) { const key = id === 'egg' ? 'egg' + stage : id; return petCache[key] ||= (() => { const [r, p, m] = id === 'egg' ? FIRE[stage] : PET[id] || FIRE[0], c = draw(r, p, { m }); return { c, l: m ? c : flip(c), shade: tint(c, '#1c1230'), u: c.toDataURL() }; })(); }

// ---------- Ikony ----------
export const HABIT_ICONS = ['bed', 'water', 'gym', 'walk', 'book', 'lang', 'food', 'broom', 'work', 'nophone', 'calm', 'people', 'pen', 'tooth', 'moon', 'shower', 'music', 'code', 'money', 'plant', 'sun', 'pill', 'dog', 'star'];
const cache = {};
const get = (n, tier) => cache[n + (tier ?? '')] ||= (() => { const [r, p, m] = I[n] || I.star, [H, L, M] = MATERIAL[tier ?? 3]; return { c: draw(r, { H, L, M, ...p }, { m }) }; })();
/** Ikona výbavy se barví podle materiálu, ostatním na něm nezáleží. */
export const iconCanvas = (n, tier) => get(n, tier).c;
export const iconURL = (n, tier) => { const e = get(n, tier); return e.u ||= e.c.toDataURL(); };
/** <img> ikona v celočíselném měřítku */
export const ico = (n, k = 2, cls = '', tier) => { const c = iconCanvas(n, tier); return `<img class="px ${cls}" src="${iconURL(n, tier)}" width="${c.width * k}" height="${c.height * k}" alt="">`; };
export const matIcon = t => 'mat' + t;
/** Ikona kusu výbavy. fit = do kolika bodů se má vejít; měřítko vychází na celé body displeje, aby zůstala ostrá. */
const itemURLs = {};
export function itemIco(it, fit = 44, cls = '') { const c = Fig.itemCanvas(it.slot, it.tier, it.rar, it.icon), k = [it.slot, it.tier, it.rar, it.icon].join(), D = Math.max(1, Math.round(globalThis.devicePixelRatio || 1)), z = Math.max(1, Math.floor(fit * D / Math.max(c.width, c.height))) / D; return `<img class="px ${cls}" src="${itemURLs[k] ||= c.toDataURL()}" width="${c.width * z}" height="${c.height * z}" alt="">`; }
export const itemCanvas = it => Fig.itemCanvas(it.slot, it.tier, it.rar, it.icon);
