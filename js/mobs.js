// Příšery a bossové nakreslení znaky: písmeno = pixel, barvu určuje paleta. Třetí položka 1 = levá půlka se zrcadlí.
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
export const MOB_ART = {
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
  // ---------- Nové příšery ----------
  hedgehog: [`
....d.d.d......
..d.ddddd.d....
..ddhdhdhdd....
.ddhdddhdddd...
.dhddhdddhdaa..
ddddhdddhdaaea.
dhdddhdddaaaaan
.ddddddddaaaa..
..kk..k..kk....`, { d: '#6a4a3a', h: '#b08a62', a: '#f0c89a', e: '#2b1b2e', n: '#2b1b2e', k: '#8a5a3c' }],
  wasp: [`
...www.......
..wwwww.www..
..wwwwwwwww..
...wwwwwww...
.....www..k..
..yykkyyk.k..
.yykkyykkyyy.
kyykkyykkyyey
.yykkyykkyyy.
..yykkyy.....
....k..k.....`, { y: '#ffc83d', k: '#3a2a2a', w: '#e0f4ff', e: '#2b1b2e' }],
  scarecrow: [`
......hh
.....hhh
.....rrr
..hhhhhh
....ssss
....skss
....ssso
....sskk
y.cccccc
yycccbcc
y.c.cccc
....cbcc
....cccc
....yy.y
......pp
......pp`, { h: '#8a5a3c', r: '#c2453a', s: '#e8c88a', k: '#2b1b2e', o: '#e88a3a', c: '#4f7fb8', b: '#d8a24a', y: '#f0cc5a', p: '#7a5030' }, 1],
  beetle: [`
...k....
..kk..k.
..k..kk.
..kkk.kk
....kkkk
l..kkekk
.l.bbbbb
..bbhbbb
l.bhbbbk
.lbhbbbk
..bbbbbk
l.bbbbbk
.l.bbbbk
....bbbb`, { k: '#3a2430', b: '#8a3a2e', h: '#e0805f', e: '#ffd23e', l: '#3a2430' }, 1],
  badger: [`
..........g.g...
..ggggg..gwwgw..
.gggggggggwkkww.
gghgghggggwkewww
ggghgghgggwkkwwn
gggggggggggwwww.
.ggggggggggww...
.dddddddddd.....
.dd.dd..dd.dd...
.kk.kk..kk.kk...`, { g: '#8a8a96', h: '#b8b8c6', d: '#4a4654', w: '#f4f0ea', k: '#2b1b2e', e: '#ffd23e', n: '#2b1b2e' }],
  treant: [`
..g.....
.ggg.gg.
..gg.ggg
...b..gg
.b.bb.bb
.bb.bbbb
..bbbbbb
...bbhbb
...byybb
...bykbb
...bbbbb
...bbkkk
b..bbbkk
bbbbbbbb
.b.bb.bb
..bb..b.`, { b: '#8a5a3a', h: '#c0936a', g: '#5fae45', y: '#ffe27a', k: '#2b1b2e' }, 1],
  mosquito: [`
....www.......
...wwwww......
....wwwwww....
......wwww....
.....gggg.....
..rrrggggg....
.rrrrgggegg...
.rrr.ggggg.kkk
....k.k.k.....
...k..k..k....
..k...k...k...`, { g: '#74745f', r: '#d8404a', w: '#d8ecf4', e: '#ffd23e', k: '#2b1b2e' }],
  mud: [`
.......m
....mmmm
..mmmhmm
.mmhmmmm
.mmmwwmm
mmmmwkmm
mmmmmmmm
mmhmmkkk
mmmmmkkk
ddmmmmmm
.ddddddd`, { m: '#80603e', h: '#b48a5a', d: '#54402c', w: '#fff6e0', k: '#2b1b2e' }, 1],
  hejkal: [`
.t......
.tt..t..
..ttt...
...tgggg
..gggggg
.ggGgggg
.gggyyGg
.ggGykgg
.gggggGg
ggGggkkk
ggggGkww
gg.ggggg
g..gGggg
g..ggggg
...gg.gg
..ttt.tt`, { g: '#5a7a3c', G: '#8cb058', t: '#6a4a34', y: '#ffe27a', k: '#2b1b2e', w: '#fff6e0' }, 1],
  rat: [`
.........pp....
........pppgg..
...ggggggggegg.
..ggggggggggggn
.gghggghggggg..
pgggggggggg....
p.gg.gg..gg....
.pp.pp..pp.....`, { g: '#8a8290', h: '#b8b0bc', p: '#f0a0a0', e: '#ff4a4a', n: '#f07a8a' }],
  shaman: [`
.f....f.
.ff..ff.
..fffyyy
...wwwww
g..wwwww
ggwwkkww
.gwwkeww
...wwwww
....wkwk
....gggg
..pppppp
.gppybpp
.g.ppppp
.g.pybpp
..pppppp
...dd...`, { f: '#e8455a', y: '#ffc83d', w: '#f4ead0', k: '#2b1b2e', e: '#8af05a', g: '#7fb23c', p: '#6a4a8a', b: '#4fc0f7', d: '#557a2a' }, 1],
  vulture: [`
..........ppp...
.........ppepoo.
.........pppppo.
bb........pp....
bbbb......ww....
.bbbbb..wwwww...
..bbbbbbbwwww...
...bbdbbbbbb....
....bbddbbb.....
..bb..bbbb......
.......oo.......
......oo.oo.....`, { b: '#5a4038', d: '#8a6a58', p: '#f0a08a', e: '#2b1b2e', o: '#e8a23a', w: '#f4ead8' }],
  bandit: [`
...rrrr
..rrrrr
..ryrrr
..sssss
..skwss
..rrrrr
..rrrrr
...rrrr
.bbbbbb
bbbybbb
sb.bbbb
s..dddd
...ppp.
...ppp.
..kkk..`, { r: '#c23a4a', y: '#ffc83d', s: '#c98a5c', k: '#2b1b2e', w: '#ffffff', b: '#8a6a4a', d: '#4a3040', p: '#5a4a6a' }, 1],
  penguin: [`
...kkk
..kkkk
..kwwk
..wewk
..wwoo
.kkwwo
kkwwww
k.wwww
k.wwww
.kkwww
..kkkk
.ooo..`, { k: '#2e3350', w: '#ffffff', e: '#2b1b2e', o: '#f7922d' }, 1],
  yeti: [`
......www
.h..wwwww
.hhwwwwww
..hwbbbbb
...wbkbbb
..wwbbbbb
..wwwbkkk
.wwwwwkwk
wwwwwwwww
wwdwwwwww
ww.wwbbww
ww.wwbbbw
bb.wwwwww
bb.wwwwww
...www.ww
..bbbb.bb`, { w: '#eaf4ff', d: '#b4d0ec', b: '#7aa0d0', h: '#e8d8b0', k: '#2b1b2e' }, 1],
  salamander: [`
............rrr..
...........rrrerr
r.........rrrrrrr
rr...rrrrrrrryyy.
.rr.rrorrorrry...
.rrrrrrrrrrrr....
..rrryyyyyyr.....
...rr..rr.rr.....
..kk..kk.kk......`, { r: '#e0502a', o: '#ffd23e', y: '#ffb45a', e: '#2b1b2e', k: '#8a2a1e' }],
  gargoyle: [`
w......h..
ww.....hss
www...ssss
wwww.sssss
wwwwwsyyss
.wwwwsykss
..wwwsssss
...wsssskk
....sssdss
...ssssdss
...ss.ssss
...ss..sss
..kk..kkk.`, { s: '#8a90a8', d: '#5f647c', w: '#6a7088', h: '#d8dcea', y: '#ff6a5a', k: '#454a60' }, 1],
  warlock: [`
.....pp
....ppp
...pppp
..ppkkk
..pkkkk
..pkykk
..ppkkk
.ppppkk
pppppPp
pp.ppPp
sp.ppPp
s..pppp
..ppppp
..ppppp
.pppppp`, { p: '#5a3a9a', P: '#ffc83d', k: '#1c1428', y: '#8af0ff', s: '#b8d0a0' }, 1],
};
// Příbuzné druhy: stejný tvar, jiné barvy.
const like = (id, from, pal) => { const [r, p, m] = MOB_ART[from]; MOB_ART[id] = [r, { ...p, ...pal }, m]; };
like('glassspider', 'spider', { b: '#4fc0e8', l: '#2f7ab0', e: '#ffffff', w: '#e0ffff' });
like('scarab', 'beetle', { b: '#2f9aa0', h: '#8ff0e0', k: '#c98a24', e: '#2b1b2e', l: '#8a5a1e' });
like('icegolem', 'golem', { s: '#a8d8f0', h: '#e8fbff', d: '#6aa4d0', c: '#ff7ac0' });
like('firebat', 'bat', { p: '#f0602d', d: '#a8322a', e: '#fff0a0', w: '#fff6e0' });
like('hound', 'fox', { a: '#4a3440', b: '#ff7a2d', w: '#7a4a48', e: '#ffe27a', n: '#2b1b2e', k: '#2a1c26' });
like('ghost', 'iceghost', { w: '#e4e0f4', d: '#a49cc8', k: '#3a2a5e', e: '#ff5a7a' });
