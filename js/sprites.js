// Veškerá grafika je nakreslená znaky: každé písmeno je jeden pixel, barvu určuje paleta.
// m = levá polovina se zrcadlí, obrys se přidá sám.
const OUT = '#2b1b2e';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function draw(rows, pal, { m = 0, out = OUT, w } = {}) {
  if (typeof rows === 'string') rows = rows.trim().split('\n').map(r => r.trim());
  const half = w || Math.max(...rows.map(r => r.length));
  rows = rows.map(r => { r = r.padEnd(half, '.').slice(0, half); return m ? r + [...r].reverse().join('') : r; });
  const W = rows[0].length, H = rows.length, o = out ? 1 : 0, c = cv(W + 2 * o, H + 2 * o), g = c.getContext('2d');
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && rows[y][x] !== '.';
  if (out) { g.fillStyle = out; for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x + 1, y + 1, 1, 1); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) { g.fillStyle = pal[rows[y][x]] || '#f0f'; g.fillRect(x + o, y + o, 1, 1); }
  return c;
}
export const flip = c => { const r = cv(c.width, c.height), g = r.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return r; };
export const tint = (c, col, a = 1) => { const r = cv(c.width, c.height), g = r.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, r.width, r.height); return r; };

// ---------- Příšery ----------
const canine = `
..........a...a
..........aa.aa
..........aaaaa
.........aaeaae
.........aaaaaan
ww.......waaawww
wwa..aaaaaaaww..
.aaaaaaaaaaaw...
..aaaaaaaaaaw...
...abbbbbaaa....
...aa.b..aa.b...
...kk.k..kk.k...`;
const slime = `
.....aaa
...aaaaa
..abbaaa
..abaaaa
.aaaaaaa
.aaakaaa
.aaakaaa
aaaaaaaa
aaaaaakk
aaaaaaaa
.ccccccc`;
const golem = `
....ssss
...sssss
...sccss
...sssss
.dssssss
hhsdssss
hhhdsscc
sshdsscc
ss.dsscc
ss.dssss
dd..ssss
...sss..
..hsss..
..dddd..`;
const ghost = `
....wwww
..wwwwww
.wwwwwww
.wwwkkww
.wwwkeww
.wwwwwww
wwwwwwkk
w.wwwwkk
..wwwwww
..dwwwww
..dd.www
..d...d.`;
const snake = `
.....ggg....
....ggegg...
....gggggrr.
.....gg.....
......gg....
.......gg...
..gggggggg..
.gyygyygyyg.
.gggggggggg.
gg.ddddddd..`;
const R = {
  hare: [`
.......aa.aa.
.......ab.ab.
.......ab.ab.
.......aaaaa.
......aaaaeaa
......aaaaaap
..aaaaaaaaaa.
.aaaaaaaaac..
aaaaaaaaaac..
waaaacaaaaa..
.aaaccaaac...
.aaa.aa..aa..`, { a: '#c28e5c', b: '#f2b6a0', c: '#94633f', e: '#2b1b2e', p: '#f05a6a', w: '#fff6e0' }],
  goose: [`
.........www..
........wwewoo
........wwwwoo
........www...
........ww....
..w.....ww....
.www...www....
.wwwwwwwwww...
.wwgggwwwww...
..wwggwwww....
...gwwwww.....
....o..o......
....oo.oo.....`, { w: '#fff6e0', g: '#c9c3c9', e: '#2b1b2e', o: '#f7922d' }],
  fox: [canine, { a: '#ea6b2d', b: '#b0431f', w: '#fff2dc', e: '#2b1b2e', n: '#2b1b2e', k: '#4a2530' }],
  wolf: [canine, { a: '#7c8297', b: '#555a70', w: '#d5d9e4', e: '#ffd23e', n: '#2b1b2e', k: '#3a3d50' }],
  icewolf: [canine, { a: '#bfe6f5', b: '#7fb7d8', w: '#ffffff', e: '#e8455a', n: '#3a5a86', k: '#5d8fbd' }],
  shroom: [`
....rrrr
..rrrrww
.rrwwrrr
.rrwwrrr
rrrrrrrr
.ddddddd
...ccccc
...cckcc
...cckcc
...ccccm
....cccc
....cc..`, { r: '#e8455a', d: '#a82c4a', w: '#fff6e0', c: '#f0dcb8', k: '#2b1b2e', m: '#a86a5a' }, 1],
  spider: [`
..l.....
.l.l..l.
.l..ll.b
l..l.bbb
l.l.bbbb
..lbbebb
.l.bbebb
l..bbbbb
l.lbbbww
..l.bbbb
.l...bbb
.l......`, { b: '#5a3a6e', l: '#3d2850', e: '#ff5a5a', w: '#fff6e0' }, 1],
  frog: [`
..gg....
.gwwg...
.gwkggg.
.ggggggg
gggggggg
ggkkkkkk
gggggggg
.ggyyyyy
gggyyyyy
gdgyyyyy
gddgyyyy
ggg.gg..`, { g: '#5aa84a', d: '#3a7a3c', w: '#fff6e0', k: '#2b1b2e', y: '#d6dc8a' }, 1],
  snake: [snake, { g: '#6f9a3c', y: '#d9c24a', d: '#4a6e2c', e: '#2b1b2e', r: '#e8455a' }],
  cobra: [`
....ooo.....
...ooeoo....
..ooooooorr.
..oyyooyo...
..oyyyoyo...
...oyyoo....
....ooo.....
..oooooooo..
.oyyoyyoyyo.
.oooooooooo.
oo.dddddddd.`, { o: '#d9973a', y: '#fbe08a', d: '#a0642a', e: '#2b1b2e', r: '#e8455a' }],
  wisp: [`
.......a
......aa
.....aab
...a.abb
...aabbb
..aabbbw
..abbwww
..abwkww
..abwkww
..abbwww
...abbww
....aabb
......aa`, { a: '#2fae9e', b: '#7ff0cf', w: '#f2fff0', k: '#1c4a52' }, 1],
  bat: [`
......p.
p.....pp
pp...ppp
ppp..ppp
ppppppep
dpppppep
.dpppppp
.d.ddppw
....d.pp
.......p`, { p: '#7a4f9e', d: '#4e3270', e: '#ffd23e', w: '#fff6e0' }, 1],
  goblin: [`
....gggg
g..ggggg
gggggggg
.gggykgg
...ggggg
...gggdd
....gwwg
....gggg
..bbbbbb
.gbbbbbb
.g.bbybb
.g.bbbbb
...bb...
...dd...`, { g: '#7fb23c', d: '#557a2a', y: '#ffe27a', k: '#2b1b2e', w: '#fff6e0', b: '#8a5a3c' }, 1],
  golem: [golem, { s: '#7d86a8', h: '#a9b4d0', d: '#525a7c', c: '#6ff0ff' }, 1],
  lavagolem: [golem, { s: '#5a4048', h: '#7a5a5e', d: '#3a2830', c: '#ffa02d' }, 1],
  scorpion: [`
..ooo.........
.oo.oo........
.o...r........
.o............
.oo......o.o..
..oo....oo.oo.
...ooooooo..o.
..oooooookoo..
...oddddooo...
..o.o.o.o.....
.d..d.d..d....`, { o: '#d9733a', d: '#8f4425', r: '#ffd23e', k: '#2b1b2e' }],
  mummy: [`
....wwww
...wwwww
...wdddd
...ddykd
...wwwww
..wwwdww
.wwwwwww
.ww.wddd
.ww.wwww
.dd.dwww
....wwww
....wwd.
....ww..
...www..`, { w: '#e6d8b0', d: '#b39c6c', y: '#8af05a', k: '#2b1b2e' }, 1],
  snowman: [`
.....kkk
.....kkk
...kkkkk
....wwww
...wwkww
...wwwoo
...wwwww
.b.rrrrr
b.wwwrww
.bwwwwkk
.wwwwwww
.wwwwwkk
..dddddd`, { w: '#ffffff', d: '#bcd9ec', k: '#39304e', o: '#f7922d', r: '#e8455a', b: '#7a5238' }, 1],
  iceghost: [ghost, { w: '#d4f4ff', d: '#86c4e8', k: '#2e4a80', e: '#ff7a9a' }, 1],
  fireslime: [slime, { a: '#ff7a2d', b: '#ffe27a', c: '#c23a2a', k: '#2b1b2e' }, 1],
  imp: [`
..h.....
..hh.rrr
...hrrrr
...rrrrr
...ryyrr
...rrrrr
...rrkwk
w...rrrr
ww.rrrrr
wwwrrrrr
.w.r.rrr
...r.rrr
.....r..
....kk..`, { h: '#f5e2b8', r: '#dd3b42', y: '#ffe27a', k: '#2b1b2e', w: '#8a2540' }, 1],
  skeleton: [`
....wwww
...wwwww
...wkkww
...wkeww
...wwwwk
....wkwk
......ww
..dwwwww
..w..kww
..w.wwww
..w..kww
....wwww
....w...
....w...
...ww...`, { w: '#efe9dc', d: '#b8b0a8', k: '#2b1b2e', e: '#ff5a5a' }, 1],
  lady: [`
....yyyy
...yyyyy
...ywwww
...ywkww
...ywwww
...yyrrw
..wwwwww
.wwwwwww
.w.wwwww
.w.wwbbb
...wwwww
..wwwwww
..dwwwww
.dwwwwww
.d.dw.dw`, { y: '#cfcad8', w: '#f6f2ff', d: '#b5a8d8', k: '#5a2a6e', r: '#c23a6a', b: '#a48ad0' }, 1],
  knight: [`
......rr
.....rrr
....ssss
...sssss
...skkkk
...skeek
...sssss
.hhddddd
hhhdddyy
dd.dddyy
dd.ddddd
ss.sssss
...dd...
...dd...
..sss...`, { s: '#6a6f8e', h: '#8f96b8', d: '#454a68', k: '#1c1a2e', e: '#ff4a5e', r: '#a82c6a', y: '#c79a3a' }, 1],
  // ---------- Bossové ----------
  boar: [`
............
.bb.........
.bpb..mmmmmm
.bppbbmmmmmm
..bbbbbbmmmm
.bbbbbbbbbbb
.bbbbbbbbbbb
bbkkkbbbbbbb
bbbwwkbbbbbb
bbbwwkbbbbbb
bbbbbbbbbbbb
bbbbbbpppppp
.wbbbppppppp
.wwbbppkkppp
.wwwbppkkppp
..wwbppppppp
...ddddddddd
..bbbbbbbbbb
..bbbb..bbbb
..kkk....kkk`, { b: '#8f5a3c', m: '#4e2f2e', p: '#e89a8a', w: '#fff6e0', k: '#2b1b2e', d: '#6a3f30' }, 1],
  bear: [`
..........ww
..........ww
.........ccc
........cccc
......cccccc
.bb..ccccccc
bbbb.wwwwwww
bpbbwwwwwwww
.bbbbbbbbbbb
..bbbbbbbbbb
..bbkkkbbbbb
..bbbbbbbppp
..bbbbbbppkk
..bbbbbbpppp
...bbbbbpkkk
.bbbbbbbbbbb
bbbbbbbppppp
bbbbbbpppppp
bbbdbbpppppp
ddd.bbpppppp
....bbbbbbbb
...bbbbb..bb
...dddd.....`, { b: '#9a6440', d: '#6f432c', p: '#dcb08a', c: '#4a78d0', w: '#fff6e0', k: '#2b1b2e' }, 1],
  vodnik: [`
.......hhhhh
......hhhhhh
......hhhhhh
......rrrrrr
...hhhhhhhhh
.....aaaaaaa
....aaaggggg
....aagggggg
....aggwwkgg
....aggwwkgg
....agggggdd
....aggggggg
....aaggmmmm
...a.aaggggg
...ccccccccc
..cccccccccc
.cccccbbbbbb
.ccdccbwwwww
.gg.cgbwwwww
.gggggbwwwww
....ccbbbbbb
....cccccccc
....ppp.....
....ppp.....
...kkkk.....`, { h: '#3b4a5e', r: '#e8455a', a: '#2f7a4a', g: '#8fc46a', d: '#6a9c4c', w: '#c8f6ff', k: '#2b1b2e', m: '#4a7a3c', c: '#2f8f86', b: '#2b1b2e', p: '#3e5a8a' }, 1],
  dwarf: [`
......y..y.y
......yyyyyy
......yryyry
.....yyyyyyy
.....sssssss
....skkkssss
....sswkssss
....ssssssnn
...bbbssssnn
...bbbbbbbbb
..bbbbbbbmmm
..bbbbbbbbbb
.ttbbbbbbbbb
tttbbbbbbbbb
tttdbbbbbbbb
sss.tbbbbbbb
sss.ttbbbbbb
...kkkkkkyyy
...ttttttttt
...ttttt..tt
...ooooo..oo
..oooooo..oo`, { y: '#ffc83d', r: '#e8455a', s: '#f0b48a', k: '#2b1b2e', w: '#ffffff', n: '#e08a6a', b: '#e0643a', m: '#7a2f2a', t: '#7a4fae', d: '#553480', o: '#5a3a30' }, 1],
  pharaoh: [`
.........yyy
.....yyyyyyr
...yybbyybbr
..yybbyybbyy
..ybbsssssss
.yybbsssssss
.ybbsskkksss
.yybbsswksss
.ybbssssssss
.yybbssssddd
.ybby.ssmmmm
.yybb...sskk
.yy...yyyykk
...yyyybbyyy
.ssyyyyyyyyy
.sswwwwwwwww
.ss.wwwwwwww
.sp.yyyyyyyy
.pp.wwwwbbbb
...wwwwwwbbb
...wwwww.bbb
....sss.....
....yyy.....`, { y: '#ffc83d', b: '#3a62c8', r: '#e8455a', s: '#b9764a', d: '#8f5434', k: '#2b1b2e', w: '#fff6e0', m: '#e8455a', p: '#ff8ac0' }, 1],
  queen: [`
.....i...i.i
.....i..ii.i
.....ii.iiii
.....iiiiiic
....hhhhhhhh
...hhhhsssss
...hhhssssss
...hhsskksss
...hhssbksss
...hhsssssss
...hhsssssrr
..hhhhssssss
..hhh...ssss
..hh.wwwwsss
.hh.ddddwwww
.h.sdddddddd
..ss.ddddddd
..ss.ddddddd
....dddddddd
...ddddddeee
..ddddddeeee
.ddddddeeeee
wwwwwwwwwwww`, { i: '#a8f0ff', c: '#e8455a', h: '#eaf4ff', s: '#cfe0f5', k: '#2e3a70', b: '#4fa4f7', r: '#c2407a', d: '#4a7ad8', e: '#8ab8f7', w: '#ffffff' }, 1],
  dragon: [`
.h..........
.hh.........
..hh..rrrrrr
...hhrrrrrrr
....rrrrrrrr
....rkkrrrrr
....rrkkkrrr
....rryykrrr
w...rrrrrrrr
ww..rrrrrrrr
www.rrrrrkkr
wwwwrrrrrrrr
dwww.rfkfkfk
dw.w.rkkkkkk
w..rrrrrrrrr
..rrrrrryyyy
..rrrrryyyyy
..rr.rrooooo
..ff.rryyyyy
.....rrooooo
....rrrryyyy
....rrrr....
....fffr....`, { h: '#f5e2b8', r: '#d93a3f', k: '#2b1b2e', y: '#ffd05a', o: '#e8963a', w: '#f0703a', d: '#8f2338', f: '#fff6e0' }, 1],
  lenora: [`
.......y..yy
.......yyyyy
.....hhhhhhh
...hhhhhhhhh
..hhhhhhhhhh
..hhhhssssss
.hhhhsssssss
.hhhsskkksss
.hhhsvveksss
.hhhhsssssss
.hhhhssssskk
.hhhhhsssskm
hhhh.hssssss
hhh.pppppsss
hhpppppppppp
hh.pppwwwwww
h.ssppwwwwww
..ssssswwwww
...ppppppppp
..pppppppppp
.ppppppppppp
pppppddddddd
ppddddgggggg
dddggggggggg`, { y: '#ffc83d', h: '#3e2a6e', s: '#e8c8e0', k: '#2b1b2e', v: '#a86ac8', e: '#ff7ac0', m: '#a82c5a', p: '#8a4fc0', d: '#5e3390', g: '#d86ab8', w: '#fff6e0' }, 1],
};
export const MOB = {};
export function buildMobs() { for (const [k, [r, p, m]] of Object.entries(R)) { const c = draw(r, p, { m }); MOB[k] = { c, l: flip(c), hit: tint(c, '#fff'), gold: tint(c, '#ffc21a', .55), goldl: flip(tint(c, '#ffc21a', .55)), shadow: tint(c, '#4a1f7a', .45), side: !m, w: c.width, h: c.height }; } }

// ---------- Hrdina ----------
export const HAIR = ['#5a3425', '#2e2338', '#e8b04a', '#c2452d', '#b8b4c4', '#3f7fd0', '#e070a8', '#5aa84a'];
export const SKIN = ['#f5c49c', '#ffdcc0', '#d99a6a', '#a86a45', '#74462f'];
export const CLOTH = ['#3b8fe8', '#e8455a', '#4db84a', '#8a4fc0', '#f7922d', '#2f8f86'];
const METAL = [['#a8a2a6', '#7a747c'], ['#7fc4a0', '#4d8f70'], ['#6fb0f0', '#3f74c0'], ['#c48af0', '#8650b8'], ['#ffc83d', '#c98a24']];
const dark = (c, k = .72) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const headD = ['..hhhh', '.hhhhh', '.hhhhh', '.hssss', '.hskss', '.hskss', '..ssss'], bodyD = ['.aaaaa', 'aaaaaa', 'saabaa', 's.dddd'];
const headU = ['..hhhh', '.hhhhh', '.hhhhh', '.hhhhh', '.hhhhh', '.hhhhh', '..hhhh'], bodyU = ['.aaaaa', 'aaaaaa', 'saaaaa', 's.dddd'];
const headS = ['...hhhhhh...', '..hhhhhhhh..', '..hhhhhsss..', '..hhhsssss..', '..hhhssks...', '..hhhssks...', '...hssss....'], bodyS = ['...aaaaaa...', '...abbaaa...', '...asaaaa...', '...dddddd...'];
const mirr = a => a.map(r => r + [...r].reverse().join(''));
const legs = { i: ['...ppppppp'.slice(0, 6) + 'pppp..', '..ppp..ppp..', '..ooo..ooo..'], a: ['..pppppppp..', '..ppp..ooo..', '..ooo.......'], b: ['..pppppppp..', '..ooo..ppp..', '.......ooo..'] };
const legsS = { i: ['....pppp....', '....pppp....', '....ooooo...'], a: ['...ppppp....', '..ppp.ppp...', '..oo...ooo..'], b: ['....pppp....', '...pppp.....', '...ooopp....'] };
// Pokrývky hlavy: up = kolik řádků přečnívá nad hlavu, zbytek ji překrývá.
export const HAT = {
  santa: [2, ['....RRRR.WW.', '...RRRRRRWW.', '..RRRRRRRR..', '.WWWWWWWWWW.'], { R: '#e0364a', W: '#ffffff' }],
  straw: [2, ['....YYYY....', '...YYYYYY...', '...RRRRRR...', 'YYYYYYYYYYYY'], { Y: '#f0cc6a', R: '#d8455a' }],
  cat: [2, ['.K........K.', '.KP......PK.', '.KKKHHHHKKK.'], { K: '#3e3450', P: '#f68fbe' }],
  wizard: [4, ['.......B....', '.....BBBB...', '....BBBBB...', '...BBYBBBB..', '...YYYYYYY..', '.BBBBBBBBBB.'], { B: '#5a3fb0', Y: '#ffc83d' }],
  horns: [3, ['W..........W', 'WW........WW', '.WWMMMMMMWW.', '..MMMMMMMM..', '.YYYYYYYYYY.'], { W: '#fff6e0', M: '#8e98ac', Y: '#c98a24' }],
  crown: [2, ['.Y..Y..Y..Y.', '.YY.YYYY.YY.', '.YYRYYYYBYY.'], { Y: '#ffc83d', R: '#f05444', B: '#4fc0f7' }],
  fire: [4, ['....O...O...', '..O.OO.OO...', '..OOYO.OYO..', '.OOYYOOYYOO.', '.YYWYYYYWYY.'], { O: '#ff6a2d', Y: '#ffc83d', W: '#fff6c0' }],
};
export function heroSprite(look, { helm = -1, armor = -1, boots = -1 } = {}) {
  const hat = HAT[look.hat]; if (hat) helm = -1; const hair = HAIR[look.hair % HAIR.length], cl = CLOTH[look.cloth % CLOTH.length], A = armor >= 0 ? METAL[armor] : [cl, dark(cl)];
  const pal = { h: helm >= 0 ? METAL[helm][0] : hair, s: SKIN[look.skin % SKIN.length], k: '#2b1b2e', a: A[0], b: A[1], d: '#6a4030', p: '#4a4468', o: boots >= 0 ? METAL[boots][1] : '#5a3a30' };
  const out = {};
  const mk = (h, b, l, s) => {
    const rows = [...h, ...b, ...l];
    const p = { ...pal, H: hair };
    // dlouhé vlasy visí zpod helmy i bez ní
    const R = rows.map((r, y) => { r = [...r]; if (look.long && y >= 5 && y <= 8) { if (s === 'd') { if (r[1] === '.' || y < 9) r[1] = 'H'; r[10] = 'H'; } else if (s === 'u') for (let x = 2; x < 10; x++) r[x] = 'H'; else { r[2] = 'H'; r[3] = 'H'; } } if (helm >= 0 && y === 3 && s !== 'u') r = r.map(c => c === 'h' ? 'h' : c); return r.join(''); });
    if (helm >= 0) R[2] = R[2].replace(/h/g, 'q'); p.q = helm >= 0 ? METAL[helm][1] : hair;
    if (hat) { Object.assign(p, hat[2]); const n = hat[0]; for (let i = 0; i < n; i++) R.unshift('............'); hat[1].forEach((row, y) => { R[y] = [...R[y]].map((c, x) => row[x] === '.' ? c : row[x]).join(''); }); }
    return draw(R, p);
  };
  for (const f of ['i', 'a', 'b']) { out['d' + f] = mk(mirr(headD), mirr(bodyD), legs[f], 'd'); out['u' + f] = mk(mirr(headU), mirr(bodyU), legs[f], 'u'); out['r' + f] = mk(headS, bodyS, legsS[f], 's'); out['l' + f] = flip(out['r' + f]); }
  out.hit = Object.fromEntries(Object.entries(out).map(([k, c]) => [k, tint(c, '#fff', .8)]));
  return out;
}

// ---------- Mazlíček (vejce → fénix) ----------
const PETS = [[`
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
export const petSprite = st => { const [r, p] = PETS[st]; const c = draw(r, p); return { c, l: flip(c) }; };

// ---------- Ikony ----------
const I = {
  sword: [`
.........ww
........wwg
.......wwg.
......wwg..
.....wwg...
.y..wwg....
.yywwg.....
..yyg......
..byy......
.bb.y......
bb.........`, { w: '#f2f6ff', g: '#9aa8c8', y: '#ffc83d', b: '#8a5238' }],
  axe: [`
...ggg.....
..ggwgg.b..
.ggwwwgbb..
.gwwwwbb...
.gwwwbbg...
.ggwbbwgg..
...bb.ggg..
..bb...g...
.bb........
bb.........`, { w: '#f2f6ff', g: '#9aa8c8', b: '#8a5238' }],
  hammer: [`
.....gggg..
....gwwwgg.
....gwwwwgg
.....ggwwwg
.....bbgwwg
....bb.gggg
...bb......
..bb.......
.bb........
bb.........`, { w: '#dfe6f7', g: '#8a96b8', b: '#8a5238' }],
  dagger: [`
.......ww
......wwg
.....wwg.
.y..wwg..
.yywwg...
..yyg....
..byy....
.bb.y....
bb.......`, { w: '#f2f6ff', g: '#9aa8c8', y: '#c28569', b: '#4a3040' }],
  staff: [`
......ccc..
.....cwwcc.
.....cwccc.
......ccc.b
.......bbb.
......bb...
.....bb....
....bb.....
...bb......
..bb.......
.bb........`, { c: '#a259f7', w: '#f0dcff', b: '#8a5238' }],
  helm: [`
.....r
...sss
..swss
.swsss
.swsss
.sssss
.ssddd
.ssk..
.sss..
..ss..`, { r: '#e8455a', s: '#a9b4d0', w: '#eef3ff', d: '#6a7494', k: '#2b1b2e' }, 1],
  armor: [`
.ss..s
sssss.
ssswss
ss.wss
d..sss
...sss
...ddy
...sss
...sss
....dd`, { s: '#a9b4d0', w: '#eef3ff', d: '#6a7494', y: '#ffc83d' }, 1],
  boots: [`
.bbb.bbb..
.bwb.bwb..
.bbb.bbb..
.bbb.bbb..
.ybb.ybb..
.bbbbbbbb.
.bbbbbbbbb
.dddddddd.`, { b: '#a5663f', w: '#d9a06a', y: '#ffc83d', d: '#5a3426' }],
  amulet: [`
.y....
y.....
y.....
.y....
..y...
...y..
...ycc
...ccw
...ccc
....cc`, { y: '#ffc83d', c: '#e8455a', w: '#ffc4cc' }, 1],
  coin: [`
..yyyy..
.ywwyyo.
yywyyyoo
yywyoyoo
yywyoyoo
yywyyyoo
.yyyyoo.
..oooo..`, { y: '#ffd23e', w: '#fff6c0', o: '#e0902d' }],
  energy: [`
...bbb..
..bbb...
..bwb...
.bwbbbb.
.bbbwb..
...bb...
..bb....
..b.....`, { b: '#3fc8f7', w: '#eaffff' }],
  xp: [`
...g
...g
..ww
ggwg
.ggg
..gg
.ggg
.g..`, { g: '#7ed83a', w: '#eaffc0' }, 1],
  heart: [`
.rrr
rwwr
rwrr
rrrr
rrrr
.rrr
..rr
...r`, { r: '#e8455a', w: '#ffc4cc' }, 1],
  potion: [`
...bbb..
...www..
...w.w..
..wrrw..
.wrrrrw.
wrrprrrw
wrrrrrrw
.wwwwww.`, { b: '#8a5238', w: '#d9ecff', r: '#e8455a', p: '#ffc4cc' }],
  shield: [`
bbbbb
bwwbb
bwbbb
bwbbb
bbbbb
.bbbb
..bbb
...bb`, { b: '#4fa4f7', w: '#dff0ff' }, 1],
  flame: [`
...r....
...rr...
.r.rrr..
.rrror.r
rrroorrr
rrooyorr
rroyyyor
.royywo.
..oyyo..`, { r: '#f0503a', o: '#ff9a2d', y: '#ffe27a', w: '#fff' }],
  chest0: [`
.bbbbb
bbbbbb
bdbbbb
yyyyyy
bbbbyy
bbbbyk
bdbbby
bbbbbb
dddddd`, { b: '#b0703f', d: '#7a4528', y: '#ffc83d', k: '#2b1b2e' }, 1],
  chest1: [`
.ssssss
ssswsss
sdsssss
yyyyyyy
ssssyyy
ssssyyk
sdsssyy
sssssss
ddddddd`, { s: '#a9b4d0', w: '#eef3ff', d: '#6a7494', y: '#4fa4f7', k: '#2b1b2e' }, 1],
  chest2: [`
.yyyyyy
yyywyyy
yoyyyyy
rrrrrrr
yyyyrrr
yyyyrrk
yoyyyrr
yyyyyyy
ooooooo`, { y: '#ffd23e', w: '#fff6c0', o: '#c98a24', r: '#e8455a', k: '#2b1b2e' }, 1],
  open: [`
.ddddd
dkkkkk
dkkyky
yyyyyy
bbbbyy
bbbbyy
bdbbby
bbbbbb
dddddd`, { b: '#b0703f', d: '#7a4528', y: '#ffc83d', k: '#3b2336' }, 1],
  camera: [`
...ggg....
.gggggggg.
gggwwwwggg
ggwbbbbwgg
ggwbcbbwgg
ggwbbbbwgg
gggwwwwggg
gggggggggg`, { g: '#5a5470', w: '#d8d4e4', b: '#2e4a80', c: '#a8e0ff' }],
  check: [`
.........w
........ww
.......ww.
w.....ww..
ww...ww...
.ww.ww....
..www.....
...w......`, { w: '#fff6e0' }],
  lock: [`
..ss
.ss.
.s..
yyyy
yyyy
yyyk
yyyk
yyyy`, { s: '#a9b4d0', y: '#ffc83d', k: '#5a3426' }, 1],
  key: [`
.yyy.....
yy.yy....
y...yyyyy
yy.yy.y.y
.yyy..y..`, { y: '#ffc83d' }],
  skull: [`
.wwww
wwwww
wkkww
wkkww
wwwwk
.wwww
..wkw
..wkw`, { w: '#fff6e0', k: '#2b1b2e' }, 1],
  map: [`
gg.bbb.yy
ggggbbyyy
gggggbyyy
gggrgbbyy
ggrgrbbyy
gggrgbbby
g.ggg.bby`, { g: '#6cc04a', b: '#4fa4f7', y: '#f0c878', r: '#e8455a' }],
  home: [`
.....r
....rr
...rrr
..rrrr
.rrrrr
..wwww
..wbww
..wwdd
..wwdd`, { r: '#e8455a', w: '#fff0cc', b: '#4fa4f7', d: '#8a5238' }, 1],
  hero: [`
..rr
.sss
sssw
skkk
skey
ssss
.sss
bbbb
bbbb`, { r: '#e8455a', s: '#a9b4d0', w: '#eef3ff', k: '#2b1b2e', e: '#2b1b2e', y: '#2b1b2e', b: '#3b8fe8' }, 1],
  scroll: [`
.ppppppp.
pppppppdd
.pppppp..
.pkkkkp..
.pppppp..
.pkkkpp..
.pppppp..
.pppppppp
.dppppppd`, { p: '#f4e2b8', d: '#c9a870', k: '#8a5a48' }],
  gear: [`
...ss
.s.ss
.ssss
..sss
sssk.
sssk.
..sss
.ssss
.s.ss
...ss`, { s: '#c9c3d4', k: '#8a8498' }, 1],
  plus: [`
..ww..
..ww..
wwwwww
wwwwww
..ww..
..ww..`, { w: '#fff6e0' }],
  edit: [`
......yy.
.....yyyo
....yyyo.
...yyyo..
..yyyo...
.wyyo....
.www.....
k........`, { y: '#ffc83d', o: '#e0902d', w: '#f5dcc0', k: '#2b1b2e' }],
  // návyky
  bed: [`
b.........
bww.......
bwwrrrrrrr
bwwrrrrrrr
bbbbbbbbbb
bbbbbbbbbb
b........b`, { b: '#8a5238', w: '#fff', r: '#4fa4f7' }],
  water: [`
......r.
.....r..
wwwwrwww
w...r..w
wbbbrbbw
wbcbbbbw
wbcbbbbw
wbcbbbbw
wbbbbbbw
wwwwwwww`, { w: '#d9ecff', b: '#3f9af0', c: '#c8f0ff', r: '#f05444' }],
  gym: [`
.k......k.
kkk....kkk
kkk....kkk
kkkggggkkk
kkkggggkkk
kkk....kkk
kkk....kkk
.k......k.`, { k: '#5a5470', g: '#c9c3d4' }],
  walk: [`
..rrr.....
..rrw.....
..rrrr....
..rrwrr...
.rrrrrrrr.
.rrrrrrrrr
wwwwwwwwww
.ww.ww.ww.`, { r: '#e8455a', w: '#fff6e0' }],
  book: [`
.rr..
rpppr
rpkkr
rpppr
rpkkr
rpppr
rrrrr
..rrr`, { r: '#b8453a', p: '#fff0cc', k: '#a89a88' }, 1],
  lang: [`
.bbbbbbbb.
bbbwwbbbbb
bbwbbwbbbb
bbwwwwbbbb
bbwbbwbbbb
bbbbbbbbbb
.bbbbbbbb.
..bb......
..b.......`, { b: '#4db84a', w: '#fff' }],
  food: [`
.....gg..
....gb...
.rrrbrrr.
rrwrrrrrr
rwrrrrrrr
rrrrrrrrd
rrrrrrrrd
.rrrrrrd.
..rr.rr..`, { r: '#e8455a', w: '#ffc4cc', g: '#5ac54f', b: '#6a4030', d: '#b02c48' }],
  broom: [`
........bb
.......bb.
......bb..
.....bb...
.rr.bb....
.yyrb.....
yyyyr.....
yoyyr.....
oyoy......`, { b: '#8a5238', r: '#e8455a', y: '#ffd05a', o: '#d99a34' }],
  work: [`
.kkkkkkkk.
.kbbbbbbk.
.kbwbbbbk.
.kbbwwbbk.
.kbbbbbbk.
.kkkkkkkk.
gggggggggg
gggggggggg`, { k: '#4a4468', b: '#2e6aa8', w: '#a8f0ff', g: '#c9c3d4' }],
  nophone: [`
r.kkkkkk.r
.rkbbbbkr.
..rbbbbr..
..krbbrk..
..kbrrbk..
..krbbrk..
..rbbbbr..
.rkkwwkkr.
r.kkkkkk.r`, { k: '#4a4468', b: '#a8d8f0', w: '#fff', r: '#f0443a' }],
  calm: [`
...ppp
...ppp
.p.ppp
pp.ppp
ppp.pp
.ppppp
gggggg
..gggg`, { p: '#f68fbe', g: '#4db88a' }, 1],
  people: [`
.ss..bb.
.ss..bb.
rrrrgggg
rrrrgggg
rrrrgggg
.rr..gg.`, { s: '#f5c49c', b: '#c28e5c', r: '#e8455a', g: '#4fa4f7' }],
  pen: [`
pppppppp
pkkkkkpp
pppppppp
pkkkkppb
ppppppby
pkkkpby.
ppppby..
ppppp...`, { p: '#fff0cc', k: '#a89a88', b: '#e8455a', y: '#ffc83d' }],
  tooth: [`
.www
wwww
wwww
wwww
.www
.www
.ww.
.w..`, { w: '#ffffff' }, 1],
  moon: [`
..yyy....
.yyy...w.
yyy......
yyy......
yyy...w..
yyyy.....
.yyyyyy..
..yyyy...`, { y: '#ffe27a', w: '#fff' }],
  shower: [`
.ggggg...
.g...g...
.g..ggg..
.g.ggggg.
.g.b.b.b.
.g..b.b..
.g.b.b.b.
.g..b.b..`, { g: '#c9c3d4', b: '#4fc0f7' }],
  music: [`
...kkkkkk
...kkkkkk
...k....k
...k....k
...k....k
.kkk..kkk
kkkk.kkkk
kkkk.kkkk
.kk...kk.`, { k: '#8a4fc0' }],
  code: [`
kkkkkkkkkk
kgkkkkkkkk
kkgkkkkkkk
kgkkkkkkkk
kkkkwwwkkk
kkkkkkkkkk
kkkkkkkkkk`, { k: '#39304e', g: '#7ed83a', w: '#fff' }],
  money: [`
.gggggggg.
gwggggggwg
ggggwwgggg
gggwggwggg
ggggwwgggg
gwggggggwg
.gggggggg.`, { g: '#5ac54f', w: '#dff7c8' }],
  plant: [`
.gg...gg.
.ggg.ggg.
..ggggg..
....g....
....g....
.rrrrrrr.
.rrrrrrr.
..rrrrr..`, { g: '#5ac54f', r: '#c2643a' }],
  sun: [`
y....
.y..y
...yy
..yyy
.yyyy
yyyyy`, { y: '#ffc83d' }, 1],
  pill: [`
.....rrr.
....rrrrr
...wrrrrr
..wwwrrr.
.wwwwwr..
wwwwww...
wwwww....
.www.....`, { r: '#e8455a', w: '#fff6e0' }],
  dog: [`
.b.....b.
bbb...bbb
bbbwwwbbb
.wwwwwww.
.wkwwwkw.
.wwwkwww.
..wwkww..
..wrrrw..`, { b: '#8a5238', w: '#e8c08a', k: '#2b1b2e', r: '#e8455a' }],
  star: [`
.....y
....yy
yyyyyy
.yywyy
..yyyy
..yyyy
.yyy.y
.y....`, { y: '#ffc83d', w: '#fff6c0' }, 1],
};
const MEDAL = [`
rr...rr
rrr.rrr
.rrrrr.
..rrr..
.ymmmy.
ymmwmmy
ymwwwmy
ymmwmmy
.ymmmy.
..yyy..`];
[['#b5703a', '#e2a060', '#ffe0b8'], ['#8e98ac', '#cdd6e4', '#ffffff'], ['#d18e25', '#ffc83d', '#fff6c0'], ['#3f8fc8', '#8fe6ff', '#ffffff']].forEach(([y, m, w], i) => { I['medal' + i] = [MEDAL[0], { r: ['#a8443a', '#3b6fc0', '#c23a5a', '#8a4fc0'][i], y, m, w }]; });
I.once = [`
.kkkkkkk.
kpppppppk
kpppppwpk
kpppppwpk
kpwppwppk
kppwpwppk
kpppwpppk
kpppppppk
.kkkkkkk.`, { k: '#8a5238', p: '#4db88a', w: '#fff' }];
I.gift = [`
..rr.rr..
.r..r..r.
gggrrrggg
gggrrrggg
ggggrgggg
wgggrgggw
ggggrgggg
gwggrggwg
ggggrgggg`, { g: '#4db84a', r: '#e8455a', w: '#dff7c8' }];
I.xmas = [`
........y
.......yy
......yyy
........g
.......gg
......ggr
.....gggg
......bgg
.....gggg
....ggygg
...gggggg
....ggggr
...gbgggg
..ggggggg
.gggrggyg
gggggggggg
.......dd
.......dd`, { y: '#ffd23e', g: '#2f8f4a', r: '#f0503a', b: '#4fa4f7', d: '#7a4a30' }, 1];
I.sound = [`
...w..w..
..ww...w.
wwww.w..w
wwww..w.w
wwww..w.w
wwww.w..w
..ww...w.
...w..w..`, { w: '#fff6e0' }];
I.cal = [`
.k....k..
rrrrrrrrr
rrrrrrrrr
wwwwwwwww
wkwkwkwkw
wwwwwwwww
wkwkwkwww
wwwwwwwww`, { r: '#e8455a', w: '#fff6e0', k: '#8a7a78' }];
export const HABIT_ICONS = ['bed', 'water', 'gym', 'walk', 'book', 'lang', 'food', 'broom', 'work', 'nophone', 'calm', 'people', 'pen', 'tooth', 'moon', 'shower', 'music', 'code', 'money', 'plant', 'sun', 'pill', 'dog', 'star'];
const cache = {};
export const iconCanvas = n => { const [r, p, m] = I[n] || I.star; return (cache[n] ||= { c: draw(r, p, { m }) }).c; };
export const iconURL = n => { iconCanvas(n); return cache[n].u ||= cache[n].c.toDataURL(); };
/** <img> ikona v celočíselném měřítku */
export const ico = (n, k = 2, cls = '') => { const c = iconCanvas(n); return `<img class="px ${cls}" src="${iconURL(n)}" width="${c.width * k}" height="${c.height * k}" alt="">`; };

// ---------- Rekvizity světa ----------
const P = {
  tree: [`
....gggg
..gggggg
.gghhggg
.ghhgggg
ggggghhg
gggghhgg
gggggggg
dggggggg
.ddggggg
..dddddd
.....ddb
......bb
......bb
.....bbb`, 1], pine: [`
.......g
......gg
......gh
.....ggh
....gggg
.....ggg
....gggh
...ggghh
....gggg
...ggghh
..gggggg
.ddddddd
......bb
......bb`, 1], cactus: [`
......gg
......gh
......gh
.gg...gh
.gg...gh
.gg...gh
.gggggg.
..dgggg.
......gh
......gh
......dh
......dd`.replace(/\.$/gm, 'h'), 1], crystal: [`
.......c
......cc
...c..cw
..cc.ccw
..cw.ccw
..cw.ccw
..cwcccw
..cccccc
.ssssssd`, 1], rock: [`
....ssss
..sshhss
.sshhsss
.ssssssd
ssssssdd
ssssdddd
.ddddddd`, 1], dead: [`
.b....b...b.
.bb..bb..bb.
..bb.b..bb..
...bbb.bb...
....bbbb..b.
.....bbb.bb.
.b...bbbbb..
.bbb.bbb....
...bbbb.....
.....bb.....
.....bb.....
....bbbb....`, 0], pillar: [`
..hhhhhh
..ssssss
...sshss
...sshss
...sshss
...sshsd
...sshsd
...sshsd
..ssssdd
.ssssddd`, 1], reed: [`
.b...b..b.
.b...b..b.
.g.b.g..g.
.g.b.g..g.
.g.g.gg.g.
.ggg.gg.g.
..gg.gggg.`, 0], bush: [`
...gggg
.gghggg
gghgggg
ggggggh
dgggggg
.dddddd`, 1], torch: [`
...y..
..yyo.
..oyo.
..ooo.
..sss.
...s..
...s..
...s..
...s..
..sss.`, 0] };
export const prop = (n, pal) => draw(P[n][0], { b: '#6a4030', ...pal }, { m: P[n][1] });
