// Hrdina, příšery, mazlíčci a ikony hotové k vykreslení.
import { draw, flip, tint, dark, cv } from './pixel.js';
import { MOB_ART } from './mobs.js';
import { I, MATERIAL } from './icons.js';
export { draw, flip, tint, dark, MATERIAL };

// ---------- Příšery ----------
export const MOB = {};
export function buildMobs() { for (const [k, [r, p, m]] of Object.entries(MOB_ART)) { const c = draw(r, p, { m }); MOB[k] = { c, l: flip(c), hit: tint(c, '#fff'), hitl: flip(tint(c, '#fff')), shade: tint(c, '#1c1230'), side: !m, w: c.width, h: c.height }; } }

// ---------- Hrdina ----------
export const HAIR = ['#5a3425', '#2e2338', '#e8b04a', '#c2452d', '#b8b4c4', '#3f7fd0', '#e070a8', '#5aa84a'];
export const SKIN = ['#f5c49c', '#ffdcc0', '#d99a6a', '#a86a45', '#74462f'];
export const CLOTH = ['#3b8fe8', '#e8455a', '#4db84a', '#8a4fc0', '#f7922d', '#2f8f86'];
const headD = ['..hhhh', '.hhhhh', '.hhhhh', '.hssss', '.hskss', '.hskss', '..ssss'], bodyD = ['.aaaaa', 'aaaaaa', 'vaabaa', 'v.dddd'];
const headU = ['..hhhh', '.hhhhh', '.hhhhh', '.hhhhh', '.hhhhh', '.hhhhh', '..hhhh'], bodyU = ['.aaaaa', 'aaaaaa', 'vaaaaa', 'v.dddd'];
const headS = ['...hhhhhh...', '..hhhhhhhh..', '..hhhhhsss..', '..hhhsssss..', '..hhhssks...', '..hhhssks...', '...hssss....'], bodyS = ['...aaaaaa...', '...abbaaa...', '...avaaaa...', '...dddddd...'];
const mirr = a => a.map(r => r + [...r].reverse().join(''));
const legs = { i: ['..pppppppp..', '..ppp..ppp..', '..ooo..ooo..'], a: ['..pppppppp..', '..ppp..ooo..', '..ooo.......'], b: ['..pppppppp..', '..ooo..ppp..', '.......ooo..'] };
const legsS = { i: ['....pppp....', '....pppp....', '....ooooo...'], a: ['...ppppp....', '..ppp.ppp...', '..oo...ooo..'], b: ['....pppp....', '...pppp.....', '...ooopp....'] };
// Pokrývky hlavy: první číslo = kolik řádků přečnívá nad hlavu, zbytek ji překrývá.
export const HAT = {
  santa: [2, ['....RRRR.WW.', '...RRRRRRWW.', '..RRRRRRRR..', '.WWWWWWWWWW.'], { R: '#e0364a', W: '#ffffff' }],
  straw: [2, ['....YYYY....', '...YYYYYY...', '...RRRRRR...', 'YYYYYYYYYYYY'], { Y: '#f0cc6a', R: '#d8455a' }],
  cat: [2, ['.K........K.', '.KP......PK.', '.KKKHHHHKKK.'], { K: '#3e3450', P: '#f68fbe' }],
  wizard: [4, ['.......B....', '.....BBBB...', '....BBBBB...', '...BBYBBBB..', '...YYYYYYY..', '.BBBBBBBBBB.'], { B: '#5a3fb0', Y: '#ffc83d' }],
  horns: [3, ['W..........W', 'WW........WW', '.WWMMMMMMWW.', '..MMMMMMMM..', '.YYYYYYYYYY.'], { W: '#fff6e0', M: '#8e98ac', Y: '#c98a24' }],
  crown: [2, ['.Y..Y..Y..Y.', '.YY.YYYY.YY.', '.YYRYYYYBYY.'], { Y: '#ffc83d', R: '#f05444', B: '#4fc0f7' }],
  fire: [4, ['....O...O...', '..O.OO.OO...', '..OOYO.OYO..', '.OOYYOOYYOO.', '.YYWYYYYWYY.'], { O: '#ff6a2d', Y: '#ffc83d', W: '#fff6c0' }],
};
/** Materiály výbavy, kterou je na hrdinovi vidět. −1 = nic. */
export const wearing = gear => Object.fromEntries(['helm', 'armor', 'boots', 'gloves', 'shield', 'belt', 'weapon'].map(k => [k, gear?.[k]?.tier ?? (typeof gear?.[k] === 'number' ? gear[k] : -1)]));
/** Snímky hrdiny: směr (d, u, r, l) + krok (i, a, b). Štít nese v ruce, zbraň kreslí svět zvlášť, aby se s ní dalo máchnout. */
export function heroSprite(look = {}, gear) {
  const w = wearing(gear), hat = HAT[look.hat], helm = hat ? -1 : w.helm, hair = HAIR[(look.hair || 0) % HAIR.length], cl = CLOTH[(look.cloth || 0) % CLOTH.length], skin = SKIN[(look.skin || 0) % SKIN.length], M = t => MATERIAL[t];
  const pal = { h: helm >= 0 ? M(helm)[1] : hair, s: skin, k: '#2b1b2e', a: w.armor > 0 ? M(w.armor)[1] : cl, b: w.armor > 0 ? M(w.armor)[0] : dark(cl, w.armor < 0 ? .8 : .72), d: w.belt >= 0 ? M(w.belt)[1] : '#6a4030', p: '#4a4468', o: w.boots > 0 ? M(w.boots)[2] : '#5a3a30', v: w.gloves >= 0 ? M(w.gloves)[1] : skin, H: hair, q: helm >= 0 ? M(helm)[2] : hair, Q: helm >= 0 ? M(helm)[0] : hair };
  const S = w.shield >= 0 ? M(w.shield) : null, out = {};
  const mk = (h, b, l, s) => {
    const rows = [...h, ...b, ...l].map((r, y) => { r = [...r]; if (look.long && y >= 5 && y <= 8) { if (s === 'd') { r[1] = 'H'; r[10] = 'H'; } else if (s === 'u') for (let x = 2; x < 10; x++) r[x] = 'H'; else { r[2] = 'H'; r[3] = 'H'; } } return r.join(''); });
    if (helm >= 0) { rows[0] = rows[0].replace(/h/g, (c, i) => i === 5 ? 'Q' : c); rows[2] = rows[2].replace(/h/g, 'q'); }
    const p = { ...pal }; let R = rows, up = 0;
    if (hat) { Object.assign(p, hat[2]); up = hat[0]; R = [...Array(up).fill('............'), ...rows]; hat[1].forEach((row, y) => { R[y] = [...R[y]].map((c, x) => row[x] === '.' ? c : row[x]).join(''); }); }
    R = R.map(r => `...${r}...`);
    if (S) { // štít: při pohledu zepředu v levé ruce, zboku u těla, zezadu jen okraj
      Object.assign(p, { X: S[0], Y: S[1], Z: S[2] }); const put = (x, y, a) => a.forEach((row, i) => { const yy = y + up + i; if (R[yy]) R[yy] = [...R[yy]].map((c, j) => row[j - x] && row[j - x] !== '.' ? row[j - x] : c).join(''); });
      if (s === 'd') put(11, 7, ['YYYY', 'YXXZ', 'YXYZ', 'YYYZ', '.ZZ.']); else if (s === 'u') put(0, 7, ['YYY.', 'YYYY', 'ZYYY', 'ZYYY', '.ZZ.']); else put(5, 8, ['YYY', 'YXZ', 'YYZ', '.Z.']);
    }
    return draw(R, p);
  };
  for (const f of ['i', 'a', 'b']) { out['d' + f] = mk(mirr(headD), mirr(bodyD), legs[f], 'd'); out['u' + f] = mk(mirr(headU), mirr(bodyU), legs[f], 'u'); out['r' + f] = mk(headS, bodyS, legsS[f], 's'); out['l' + f] = flip(out['r' + f]); }
  out.hit = Object.fromEntries(Object.entries(out).map(([k, c]) => [k, tint(c, '#fff', .8)])); out.shade = Object.fromEntries(Object.entries(out).filter(([k]) => k !== 'hit').map(([k, c]) => [k, tint(c, '#1c1230')]));
  return out;
}
/** Zbraň pootočená do ruky: hrot nahoru a ven. */
export function heldWeapon(gear) { const w = gear?.weapon; return iconCanvas(w?.icon || 'stick', w?.tier ?? 0); }
const portraits = {};
/** Celá postava i se zbraní pro obrazovky: zbraň je zrcadlená, hrotem nahoru a ven. */
export function heroFull(look, gear, weapon = heldWeapon(gear)) {
  const c = heroSprite(look, gear).di, w = flip(weapon), pad = Math.max(0, w.width - 5), r = cv(c.width + pad, c.height), g = r.getContext('2d'); g.drawImage(c, pad, 0); g.drawImage(w, pad + 5 - w.width, r.height - 4 - w.height); return r;
}
export function heroURL(look, gear) { const w = wearing(gear), k = JSON.stringify([look, w, gear?.weapon?.icon]); const ks = Object.keys(portraits); if (ks.length > 40) delete portraits[ks[0]]; return portraits[k] ||= (() => { const c = heroFull(look, gear); return { u: c.toDataURL(), w: c.width, h: c.height }; })(); }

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
