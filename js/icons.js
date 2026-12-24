// Ikony nakreslené znaky: písmeno = pixel. Výbava má klíče H, L, M (světlá, střední, tmavá), barvu jim dá materiál.
/** Barvy materiálů od starých hadrů po hvězdný prach: světlá, střední, tmavá. */
export const MATERIAL = [
  ['#c9bba8', '#94826f', '#64564a'], ['#e6b678', '#b07840', '#7a4e2a'], ['#ffc09a', '#d8764a', '#9a4a2e'], ['#f2f6ff', '#a9b4d0', '#6a7494'], ['#f6dcff', '#c08af8', '#7a4fc8'],
  ['#fff3b0', '#ffc83d', '#c98a24'], ['#e0ffff', '#6fe0e8', '#2f9ab8'], ['#c8a0f8', '#574580', '#2f2450'], ['#fffbe0', '#7f98ff', '#4a3fc0']];
export const I = {
  sword: [`
.........HH
........HHL
.......HHL.
......HHL..
.....HHL...
.y..HHL....
.yyHHL.....
..yyL......
..byy......
.bb.y......
bb.........`, { y: '#ffc83d', b: '#8a5238' }],
  axe: [`
...LLL.....
..LLHLL.b..
.LLHHHLbb..
.LHHHHbb...
.LHHHbbL...
.LLHbbHLL..
...bb.LLL..
..bb...L...
.bb........
bb.........`, { b: '#8a5238' }],
  hammer: [`
.....LLLL..
....LHHHLL.
....LHHHHLL
.....LLHHHL
.....bbLHHL
....bb.LLLL
...bb......
..bb.......
.bb........
bb.........`, { b: '#8a5238' }],
  dagger: [`
.......HH
......HHL
.....HHL.
.y..HHL..
.yyHHL...
..yyL....
..byy....
.bb.y....
bb.......`, { y: '#c28569', b: '#4a3040' }],
  staff: [`
......LLL..
.....LHHLL.
.....LHLLL.
......LLL.b
.......bbb.
......bb...
.....bb....
....bb.....
...bb......
..bb.......
.bb........`, { b: '#8a5238' }],
  helm: [`
.....r
...LLL
..LHLL
.LHLLL
.LHLLL
.LLLLL
.LLMMM
.LLk..
.LLL..
..LL..`, { r: '#e8455a', k: '#2b1b2e' }, 1],
  armor: [`
.LL..L
LLLLL.
LLLHLL
LL.HLL
M..LLL
...LLL
...MMy
...LLL
...LLL
....MM`, { y: '#ffc83d' }, 1],
  boots: [`
.LLL.LLL..
.LHL.LHL..
.LLL.LLL..
.LLL.LLL..
.yLL.yLL..
.LLLLLLLL.
.LLLLLLLLL
.MMMMMMMM.`, { y: '#ffc83d' }],
  amulet: [`
.y....
y.....
y.....
.y....
..y...
...y..
...yLL
...LLH
...LLL
...MLL
....MM`, { y: '#e0b060' }, 1],
  stick: [`
........bb.
.......bbg.
......bbggg
.....bbb.g.
....bbb....
.g.bbb.....
.ggbb......
..bbb......
.bbd.......
bbd........
bd.........`, { b: '#a5764a', d: '#7a5030', g: '#7fc24f' }],
  buckler: [`
.LLLLL
LLHHHL
LHHLLL
LHLLLy
LHLLyy
LLLLyy
LLLLLy
.MLLLL
..MLLL
...MLL
.....M`, { y: '#ffc83d' }, 1],
  gloves: [`
..LL.LL...
.LHLLHLL..
.LHLLHLHL.
.LHLLHLHL.
.LLLLLLHL.
LLLLLLLLL.
LHLLLLLLM.
.LLLLLLM..
..yyyyy...
..LLLLL...
..MMMMM...`, { y: '#ffc83d' }],
  belt: [`
...LLLLLL...
.LLHHHHHHLL.
LLM......MLL
LM........ML
LL..yyyy..LL
MLLLykkyLLLM
.LHHykkyHHL.
..MMyyyyMM..`, { y: '#ffc83d', k: '#5a3426' }],
  ring: [`
....cc....
...cwcc...
...cccc...
..LLccLL..
.LHL..LLL.
LH......LL
LH......LM
LL......LM
.LLL..LMM.
..LLLLMM..`, { c: '#e8455a', w: '#ffd0d6' }],
  talisman: [`
....yL
..yLLL
.yLHLg
.LHLgg
yLLLLg
yLLggL
.LLLgg
.yLLLg
..yLLL
....yM`, { y: '#e0b060', g: '#3fae5a' }, 1],
  clover: [`
..ggg.
.gghgg
.ghggg
.ggggg
..gggd
.ggggd
gghggd
ghgggd
.ggg.d
.....d`, { g: '#4db84a', h: '#a2e07c', d: '#2f7a3c' }, 1],
  crit: [`
.....y
.....y
y...yy
yy..yw
.yywww
..ywww
.yywww
yy..yw
y...yy
.....y
.....y`, { y: '#ffb02e', w: '#fff6c0' }, 1],
  elix0: [`
...bbb...
...wdw...
...wdw...
..wrrrw..
.wrhrrrw.
wrhrrrrrw
wrrrrrrrw
wrrrrrrdw
.wrrrrdw.
..wwwww..`, { b: '#8a5238', w: '#d9ecff', r: '#f07a2e', h: '#ffd8a0', d: '#b8481e' }],
  elix1: [`
...bbb...
...wdw...
...wdw...
..wrrrw..
.wrhrrrw.
wrhrrrrrw
wrrrrrrrw
wrrrrrrdw
.wrrrrdw.
..wwwww..`, { b: '#8a5238', w: '#d9ecff', r: '#5ac54f', h: '#d8ffb0', d: '#2f8a3c' }],
  elix2: [`
...bbb...
...wdw...
...wdw...
..wrrrw..
.wrhrrrw.
wrhrrrrrw
wrrrrrrrw
wrrrrrrdw
.wrrrrdw.
..wwwww..`, { b: '#8a5238', w: '#d9ecff', r: '#e070d0', h: '#ffd8fa', d: '#9a3a98' }],
  mat0: [`
.ss.s.
ssssss
.sdss.
ssssds
.ss.s.`, { s: '#b0a89c', d: '#7a7068' }],
  mat1: [`
.......dww.
.....ddwllw
...ddlldwlw
.ddlldddlww
dlldddlldd.
dddlldddd..
ddlddddd...
.dddddd....
..ddd......`, { d: '#8a5a34', l: '#b98050', w: '#f0cf98' }],
  mat2: [`
.....hhhh..
....hllllm.
...hllllmm.
..hhhhllmm.
.hllllhmmm.
hllllllmm..
hlllllmmm..
mmmmmmmm...`, { h: '#ffc09a', l: '#d8764a', m: '#9a4a2e' }],
  mat3: [`
.....hhhh..
....hllllm.
...hllllmm.
..hhhhllmm.
.hllllhmmm.
hllllllmm..
hlllllmmm..
mmmmmmmm...`, { h: '#ffffff', l: '#a9b4d0', m: '#6a7494' }],
  mat4: [`
....l......
...hl..l...
...hlm.hl..
.l.hlm.hlm.
hl.hlm.hlm.
hlmhlmlhlm.
hlmhlmmhlm.
.lmhlmmlm..
..mmmmmm...`, { h: '#f6dcff', l: '#c08af8', m: '#7a4fc8' }],
  mat5: [`
.....hhhh..
....hllllm.
...hllllmm.
..hhhhllmm.
.hllllhmmm.
hllllllmm..
hlllllmmm..
mmmmmmmm...`, { h: '#fff6c0', l: '#ffc83d', m: '#c98a24' }],
  mat6: [`
..hhhhhh..
.hwhlhllm.
hwhlllhlmm
hhhhllllmm
.lhlllmlm.
..lhllmm..
...lhmm...
....lm....`, { w: '#ffffff', h: '#c8fbff', l: '#6fe0e8', m: '#2f9ab8' }],
  mat7: [`
....hd....
...hddd...
..hdddkd..
.hhddkkdd.
.hdddkkkd.
hddhdkkkkd
hdhdddkkkd
dddddkkkk.
.dddkkkk..`, { h: '#c8a0f8', d: '#4a3a6e', k: '#251c3c' }],
  mat8: [`
.....y
....yw
....yw
yyyyww
.ywwww
..ywww
..ywww
.yww.y
.yy...`, { y: '#8fa8ff', w: '#fffbe0' }, 1],
  chest3: [`
.pppppp
pppwppp
phppppp
yyyyyyy
ppppyyy
ppppyyc
phpppyy
ppppppp
ddddddd`, { p: '#8a4fc0', w: '#f0dcff', h: '#b98af0', d: '#4f2a7a', y: '#ffc83d', c: '#6ff0ff' }, 1],
  anvil: [`
hhhhhhhhhh.
.hssssssshh
..sssssss..
...sssss...
....sss....
....sss....
...sssss...
..ddddddd..`, { h: '#dfe6f7', s: '#8a96b8', d: '#5a6484' }],
  cauldron: [`
...g...g...
..g..g.....
.kgggggggk.
kkkgghggkkk
.kkkkkkkkk.
kkhkkkkkkkk
kkhkkkkkkkk
kkkkkkkkkkk
.kkkkkkkkk.
..rk.r.kr..`, { k: '#4a4468', h: '#8a84b0', g: '#7ed83a', r: '#f07a2e' }],
  paw: [`
...bb.
...bbb
...bbb
bb.bb.
bbb...
.bb..b
....bb
..bbbb
..bbbb
..bbb.`, { b: '#c28569' }, 1],
  stairs: [`
..ssss
.sskkk
sskkkk
sskkkk
sskkkh
sskkhh
sskhhd
sshhdd
shhddd`, { s: '#8a8498', k: '#2b1b2e', h: '#c9c3d4', d: '#6a6480' }, 1],
  duel: [`
w.........w
ww.......ww
.wg.....gw.
..wg...gw..
...wg.gw...
....wgw....
....gwg....
y..gw.wg..y
.yyw...wyy.
.byy...yyb.
bb.y...y.bb`, { w: '#f2f6ff', g: '#9aa8c8', y: '#ffc83d', b: '#8a5238' }],
  trophy: [`
yyyyyy
y.wyyy
y.wyyy
yywyyy
.ywyyy
..yyyy
...yyy
.....y
....oo
...ooo
..dddd`, { y: '#ffc83d', w: '#fff6c0', o: '#c98a24', d: '#8a5238' }, 1],
  bag: [`
...yyyy...
....bb....
..bbbbbb..
.bbhbbbbb.
bbhbbbbbbb
bbhbbyybbb
bbbbbyybbb
bbbbbbbbbd
.bbbbbbdd.
..dddddd..`, { b: '#a5663f', h: '#d9a06a', y: '#ffc83d', d: '#6a3c28' }],
  sale: [`
...yyy....
..y.......
..y..yyyy.
.yyyyywwyy
yyywwyywyy
yywyywyyyy
yywyywyyy.
yyywwyyy..
.yyyyyy...`, { y: '#ffc83d', w: '#fff6c0' }],
  sign: [`
bbbbbbbbb.
bwwwwwwwbb
bbbbbbbbb.
...bb.....
.bbbbbbbbb
bbwwwwwwwb
.bbbbbbbbb
...bb.....
...bb.....
..gggg....`, { b: '#a5764a', w: '#f0cf98', g: '#5ac54f' }],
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
pp......qqpp...
pgpp..qqhhggpp.
pgggpqcchhgrgrp
pggggcchhhggrgp
pgggbcchhhgrgrp
pgggbcchhhggggp
pgyggcchhzyyggp
pggyyhzzzhggggp
pgggghhcchggggp
ppggghqcqqppggp
..pppqq....pppp`, { p: '#fff0cc', q: '#d6b98a', g: '#6cc04a', h: '#4a9a3a', b: '#4fa4f7', c: '#3a86d8', y: '#ffe27a', z: '#e0b84a', r: '#e8455a' }],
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
  swap: [`
..b.......
.bb.......
bbbbbbbbb.
.bb......b
..b......b
r......r..
r......rr.
.rrrrrrrrr
.......rr.
.......r..`, { b: '#4fa4f7', r: '#e8455a' }],
  merge: [`
....yy....
...yyyy...
.yyywwyyy.
...yyyy...
....yy....
....gg....
.g..gg..g.
ggg.gg.ggg
ggg.gg.ggg
.g..gg..g.`, { y: '#ffc83d', w: '#fff6e0', g: '#8a84b0' }],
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
[['#f0503a', '#ff9a2d', '#ffe27a'], ['#2b62e0', '#4fa4f7', '#b8ecff'], ['#7a35d8', '#c866ff', '#ffd6ff']].forEach(([r, o, y], i) => { I['trail' + (i + 1)] = [I.flame[0], { r, o, y, w: '#fff' }]; });
I.trail0 = [`
......o..
.....oyo.
.r....o..
ryr......
.r..o....
...oyo...
....o..r.
.o....ryr
oyo....r.
.o.......`, { r: '#f0503a', o: '#ff9a2d', y: '#ffe27a' }];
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
ggggggggg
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
// ---------- Schopnosti a drobnosti rozhraní ----------
Object.assign(I, {
  dash: [`
......bbb...
.ww...bhb...
......bhb...
www...bhb...
.....bhhb...
.www.bhhhbb.
....bhhhhhhb
www.bhhhhhhb
....bbbbbbbb
....oooooooo`, { b: '#a8643a', h: '#e0a868', o: '#5a3425', w: '#8fe0ff' }],
  spin: [`
....bbbb....
..bbwwwwbb..
.bwwb..bwwb.
.bwb....bwb.
bwwb..b..bb.
bwb..bwb....
....bwb..bwb
.bb..b..bwwb
.bwb....bwb.
.bwwb..bwwb.
..bbwwwwbb..
....bbbb....`, { b: '#4fa4f7', w: '#e4f6ff' }],
  rage: [`
.....r......
....rrr..r..
.r..rorr.rr.
.rr.roorrrr.
.rrroooorrr.
rrrooyooorrr
rrokkyyokkrr
rroookyokorr
rroyyyyyyorr
.roykkkkyor.
.rrooyyoorr.
..rrrrrrrr..`, { r: '#e8352e', o: '#ff8a2d', y: '#ffd23e', k: '#3a1220' }],
  flag: [`
yy.........
bbrrrr.....
bbRRRRrrr..
bbRRRRRRrrr
bbRRRRRRRr.
bbrrrRRRr..
bb...rrr...
bb.........
bb.........
bb.........`, { b: '#8a5238', y: '#ffc83d', R: '#f05444', r: '#c23a34' }],
  timer: [`
bbbbbbbbb
.dwwwwwd.
.dwyyywd.
..dyyyd..
...dyd...
..dwywd..
.dwwywwd.
.dwyyywd.
.dyyyyyd.
bbbbbbbbb`, { b: '#a8643a', d: '#7a8aa8', w: '#e4f6ff', y: '#ffc83d' }],
  up: [`
...g...
..ghg..
.ghhhg.
ggghggg
..ghg..
..ghg..
..ggg..`, { g: '#3f9a2c', h: '#8fe05a' }],
  down: [`
..rrr..
..rhr..
..rhr..
rrrhrrr
.rhhhr.
..rhr..
...r...`, { r: '#b5323a', h: '#ff8a74' }],
  list: [`
.ppppppppp.
pwwwwwwwwwp
pwggwkkkkwp
pwggwwwwwwp
pwwwwwwwwwp
pwggwkkkkwp
pwggwwwwwwp
pwwwwwwwwwp
pwrrwkkkkwp
pwrrwwwwwwp
pwwwwwwwwwp
.ppppppppp.`, { p: '#c98a54', w: '#fff6e0', g: '#5fbf3a', r: '#f05444', k: '#8a7a80' }],
  door: [`
..bbbbb..
.bhhhhhb.
bhbbhbbhb
bhbbhbbhb
bhbbhbbhb
bhhhhhhhb
bhbbhbyhb
bhbbhbbhb
bhbbhbbhb
bhhhhhhhb`, { b: '#7a4b30', h: '#b07840', y: '#ffc83d' }],
  bell: [`
.....y.....
....yyy....
...yhhyy...
..yhhyyyy..
..yhyyyyy..
..yhyyyyo..
..yhyyyyo..
.yhhyyyyyo.
.yhyyyyyyo.
yhhyyyyyyoo
oooooooooo.
....bbb....
.....b.....`, { y: '#ffc83d', h: '#fff3b0', o: '#c98a24', b: '#8a5238' }],
});
