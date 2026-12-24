// Výbava nakreslená na hrdinovi. Každý materiál má vlastní siluetu, kvalita barví lemy (písmeno T) a rozsvěcí je.
// Zepředu a zezadu je zapsaná jen levá polovina (pravá se zrcadlí), zboku celá šířka od středu podle čísla x.
const rows = s => s.trim().split('\n').map(r => r.trim());
/** [řádek od temene, obrázek] */
const m = (y, s) => ({ y, r: rows(s), m: 1 }), f = (x, y, s) => ({ x, y, r: rows(s) });

// ---------- Barvy materiálů ----------
// H lesk, L světlá, M střední, D tmavá, A a B doplňková barva, W a w světlý doplněk, G a g svítí i ve tmě, C a c plášť
export const PAL = [
  { H: '#c9bba8', L: '#a8947e', M: '#86725f', D: '#5c4d42', A: '#b8a68e', B: '#7a6a58', W: '#d8ccb8', w: '#a09078', G: '#c9bba8', g: '#a8947e', C: '#8a7868', c: '#65574c' },
  { H: '#f6d8a2', L: '#d6a364', M: '#aa7440', D: '#6f452a', A: '#94d656', B: '#4f9440', W: '#efe0b4', w: '#b89a68', G: '#d8ff8a', g: '#94d656', C: '#6fb04c', c: '#417a3a' },
  { H: '#ffdcbe', L: '#f2a070', M: '#cc6a42', D: '#86402c', A: '#4fd0b8', B: '#2a8a80', W: '#fff0d8', w: '#d0a888', G: '#a8fff0', g: '#4fd0b8', C: '#e88a3a', c: '#a8542a' },
  { H: '#ffffff', L: '#ccd6ea', M: '#93a0c0', D: '#566284', A: '#f0485c', B: '#a8243e', W: '#ffffff', w: '#b8c4dc', G: '#ff9aa8', g: '#f0485c', C: '#d63a4e', c: '#8e2038' },
  { H: '#fff4ff', L: '#e6b8ff', M: '#a868ec', D: '#5c3aa8', A: '#ff9af4', B: '#c04ad0', W: '#ffe8ff', w: '#c8a0f0', G: '#ffd8ff', g: '#f08aff', C: '#7a4fd8', c: '#4a2c98' },
  { H: '#fffbd8', L: '#ffe27e', M: '#f3b32c', D: '#a8681a', A: '#ff4f6a', B: '#b0243c', W: '#ffffff', w: '#d8d2e8', G: '#fff6b0', g: '#ffd84a', C: '#3f6fe4', c: '#263f9e' },
  { H: '#ffffff', L: '#c8faff', M: '#6cd6f0', D: '#2f86b4', A: '#f6fbff', B: '#a8c8e0', W: '#ffffff', w: '#b4d2ea', G: '#e8ffff', g: '#8af4ff', C: '#e4f2ff', c: '#8ab4dc' },
  { H: '#a294cc', L: '#5e5084', M: '#3b2f5a', D: '#1e1632', A: '#ff7a2d', B: '#c23a1c', W: '#d8c8b8', w: '#8a7888', G: '#ffe27a', g: '#ff8a2d', C: '#3a2f52', c: '#1f1732' },
  { H: '#dbe6ff', L: '#8c9cf6', M: '#4d54cf', D: '#282873', A: '#ffe27a', B: '#e0a02c', W: '#ffffff', w: '#b8c6ff', G: '#ffffff', g: '#9fe8ff', C: '#2f2f92', c: '#191752' },
  { H: '#ffffff', L: '#e4eaff', M: '#a4b4ff', D: '#5a5ce0', A: '#ffe27a', B: '#e0a02c', W: '#ffffff', w: '#c0ccff', G: '#ffffff', g: '#9fe8ff', C: '#3a3aa8', c: '#221f6a' }, // hvězdná čepel zůstává světlá
];
/** Barva lemu podle kvality; od vzácných výš svítí. */
export const TRIM = [null, null, ['#86dc70', '#3f9f3c'], ['#7cc4ff', '#2b78dc'], ['#d58aff', '#9a35ea'], ['#ffd95c', '#ff8a1f']];

// ---------- Tělo ----------
export const BODY = {
  head: {
    d: m(0, `
..hhhh
.hhhjj
hhhjjh
hhhhhh
hhshhs
hnssss
hsskss
hsskss
.sssss
..SSSS`), u: m(0, `
..hhhh
.hhhjj
hhhjjh
hhhhhh
hhhhhh
hhhhhh
hhhhhh
nhhhhh
.nhnhn
..SSSS`), r: f(-6, 0, `
...hhhhhh...
..hhhjjhhh..
.hhhjjhhhhh.
.hhhhhhhhhh.
.hhhhhhshhs.
.hhhhnsssss.
.hhhnsskssk.
.hhhnsskssk.
..nnsssssss.
...SSSSSS...`) },
  // dlouhé vlasy: přes ramena a záda
  long: { d: m(5, `
h......
hh.....
hh.....
hh.....
hh.....
hn.....
nh.....
.n.....`), u: m(8, `
hhhhhhh
hhhhhhh
nhhnhhh
.nhhhnh
..nhnhn`), r: f(-7, 7, `
.hhhh...
hhhhh...
hhhhn...
hhhn....
nhhn....
.nn.....`) },
  torso: { d: m(10, `
aaaaS
aaaaa
aaaaa
baaaa
ddddd
aabaa`), u: m(10, `
aaaaa
aaaaa
aaaaa
baaaa
ddddd
aabaa`), r: f(-4, 10, `
.aaaaaa.
aaaaaaa.
aaaaaaa.
baaaaaa.
dddddddd
aaabaaa.`) },
  arm: { d: ['.aa', 'aaa', 'aab', 'aab', 'VV.', 'vv.'], r: ['.aa.', 'aaab', 'aaab', '.aab', '.VVV', '.vv.'] },
  legs: {
    d: { i: ['pppppppppp', 'pppp..pppp', 'qqqq..qqqq', 'tttt..tttt', 'oooo..oooo', 'OOOO..OOOO'], a: ['pppppppppp', 'pppp..qqqq', 'qqqq..tttt', 'tttt..OOOO', 'oooo......', 'OOOO......'], b: ['pppppppppp', 'qqqq..pppp', 'tttt..qqqq', 'OOOO..tttt', '......oooo', '......OOOO'] },
    r: { i: ['..pppppp..', '..ppppp...', '..qqqqq...', '..ttttt...', '..ooooo...', '..OOOOOO..'], a: ['..pppppp..', '.pppppppp.', '.qqq..qqq.', 'ttt....ttt', 'ooo....ooo', '.OO....OOO'], b: ['..pppppp..', '..ppppp...', '..qqqqq...', '..otttt...', '..O.oooo..', '....OOOOO.'] },
  },
};

// ---------- Helmy a zbroje podle materiálu ----------
export const HELM = [null,
  // dřevo: žaludová přilba s výhonkem
  { d: m(-4, `
...AA.
..BAA.
.....B
...LLL
.LLLHH
LLLHLM
LMLLLM
LMLLLM
DTTDTT
LL....
LM....
MD....
.D....`), u: m(-4, `
...AA.
..BAA.
.....B
...LLL
.LLLHH
LLLHLM
LMLLLM
LMLLLM
DTTDTT
LMLLLM
LMLLLM
MDMMDM
.DDDDD`), r: f(-6, -4, `
.....AAA....
....BAAAA...
......B.....
....LLLL....
..LLLHHLLL..
.LLMLHHLMLL.
.LLMLLLLMLLL
.LLMLLLLMLLL
.TTDTTDTTDTT
.LMLL.......
.LMLL.......
.MDMM.......
..DD........`) },
  // měď: hoplítská přilba s chocholem
  { d: m(-6, `
.....A
....AA
....AB
....AB
....AB
...LAB
.LLLHA
LLLHHL
LLHLLL
TTTTTT
LLMMML
LMSSSM
LMskSM
LMskSM
LLLSSM
.LLLSD
..MMLD`), u: m(-6, `
.....A
....AA
....AB
....AB
....AB
...LAB
.LLLAB
LLLHAB
LLHLAB
TTTTAB
LLLLAB
LLLLAB
LLLLMB
LLLMMM
.LLMMM
.MMDDD`), r: f(-9, -6, `
.....AAAAAA.....
...AAAAAAAAAA...
..AAABAABAABAA..
.AAABBABBABBAA..
.AAB..BBBBBBB...
AAB...LLLLLL....
AAB..LLLHHLLL...
AB..LLLHHLLLLL..
AB..LLHLLLLLLL..
AB..TTTTTTTTTT..
A...LLLLLMMMMM..
....LLLLLMSSSS..
....LLLLLMkssk..
....LLLLLMkssk..
....LLLLLLLMMS..
.....MLLLLLLM...
......MMMLLM....`) },
  // železo: rytířská přilba s hledím a rudým chocholem
  { d: m(-7, `
.....A
....AA
...AAB
...AAB
....AB
....AB
...LLA
.LLLHH
LLLHHL
LLHLLM
LLLLLM
TTTTTT
MKKKKM
LKKeKM
LLLLLM
LMKMKM
.LMKMM
..MMMD`), u: m(-7, `
.....A
....AA
...AAB
...AAB
...AAB
....AB
...LAB
.LLLAB
LLLHLA
LLHLLM
LLLLLM
TTTTTT
LLLLLM
LLLLLM
LLLLMM
LLLMMM
.MMMDD
..DDDD`), r: f(-10, -7, `
....AAAA........
..AAAAAAAA......
.AAABAAAAAA.....
AAABBBBAAAB.....
AAB....BBAB.....
AAB......BA.....
AB.....LLLLLL...
AB....LLLHHLLL..
A....LLLHHLLLLL.
.....LLHLLLLLLL.
.....LLLLLLLLLLM
.....TTTTTTTTTTT
.....LLLLMKKKKKM
.....LLLLMKeKKeM
.....LLLLLLLLLLM
.....LLLLMKMKMKM
......LLLLMMMMM.
.......MMMDDDD..`) },
  // krystal: čelenka, ze které rostou krystaly
  { d: m(-8, `
.....G
.....G
..G..H
..G..H
..HG.L
G.HLGL
GgHLHL
.LHLLM
.LLHLL
LLLLHL
LLMLLL
LMMMLG
TTTTTG
LM....
LM....
LM....
.M....`), u: m(-8, `
.....G
.....G
..G..H
..G..H
..HG.L
G.HLGL
GgHLHL
.LHLLM
.LLHLL
LLLLHL
LLMLLL
LMMMLL
TTTTTT
LLLMLL
LLMMLM
LMMDMM
.MDDDD`), r: f(-9, -8, `
...G............
...GG....G......
....GH...GH.....
G...gHL..GHL..G.
GG...HLL.HHL.GG.
.GH..gHLLHLL.GH.
..HL..HLLHLLGHL.
...LL.LHLLHLLHL.
....LLLLHHLLLLL.
...LLLLLHLLLLLL.
...LLMLLLLMLLLL.
...LMMMLLMMMLLG.
...TTTTTTTTTTTG.
...LLLM.........
...LLMM.........
...LMMD.........
....DD..........`) },
  // zlato: okřídlená přilba s rubínem
  { d: m(-6, `
.W........
.WW.......
.WWW......
.wWWW...LL
..wWWW.LHH
..WwWWLLHA
...WWwLLHA
....WWLHHL
.....wLHLL
....LLLLLL
....TTTTTT
....LM....
....LM....
....LM....
....LLM...
.....LM...`), u: m(-6, `
.W........
.WW.......
.WWW......
.wWWW...LL
..wWWW.LHH
..WwWWLLHL
...WWwLLHL
....WWLHHL
.....wLHLL
....LLLLLL
....TTTTTT
....LLLLLM
....LLLLMM
....LLLMMM
....MLMMDM
.....MDDDD`), r: f(-13, -6, `
WW................
.WWW..............
.wWWWW............
..wWWWWW...LLL....
..WwWWWWWLLLHLLL..
...WWwWWWWLHHLLA..
....wWWwWWWHLLLA..
.....WWWwWWWLLLLL.
......wwWWWLLLLLL.
.......LwwLLLLLLL.
.......TTTTTTTTTTT
.......LLLLM......
.......LLLLM......
.......LLLMM......
.......MLLLMM.....
........MMDD......`) },
  // diamant: ledové rohy a hledí ve tvaru Y
  { d: m(-8, `
A.........
AA........
.AA.......
.BAA.....G
..BAA...GH
..BBAA..GH
...BBAALHH
....BBLLHL
.....LLHHL
....LLHHLL
....LHHLLM
....LLLLMM
....TTTTTT
....MKKKKM
....LKKeKM
....LLKKKM
....LHLKKM
.....LHLKD
......MLMD`), u: m(-8, `
A.........
AA........
.AA.......
.BAA.....G
..BAA...GH
..BBAA..GH
...BBAALHH
....BBLLHL
.....LLHHL
....LLHHLL
....LHHLLM
....LLLLMM
....TTTTTT
....LLHLLM
....LHLLMM
....LLLMMM
....LLMMMD
.....MMMDD
......DDDD`), r: f(-10, -8, `
AA...............
AAA..............
.BAA.........G...
.BBAA.......GG...
..BBAAA....GH....
...BBBAALLLHH....
.....BBLLLHHLLL..
......BLLHHLLLLL.
.....LLLHHLLLLLL.
....LLLHHLLLLLLLM
....LLHLLLLLLLLMM
....LLLLLLLLLLLMM
....TTTTTTTTTTTTT
....LLHLLMKKKKKM.
....LHLLLMKeKKeM.
....LLLLLLMKKKKM.
....LLLLLHLLKKM..
.....MLLLLHLLM...
......MMMMMDD....`) },
  // obsidián: rohy, žhavé praskliny a oči
  { d: m(-9, `
..D.........
.DL.........
.DL.........
DML.........
DML.........
DMLL........
.DMLL.....LH
.DMMLL..LLHL
..DMMLLLLHLL
...DDMMLHLLG
......LLLLGL
......LMLGLM
......LLMLgM
......TTTTTT
......DKKKKD
......MKGGKD
......MKKGKD
......LLDgDM
.......LMDGD
........DDDD`), u: m(-9, `
..D.........
.DL.........
.DL.........
DML.........
DML.........
DMLL........
.DMLL.....LH
.DMMLL..LLHL
..DMMLLLLHLL
...DDMMLHLLG
......LLLLGL
......LMLLGM
......LLMgLM
......TTTTTT
......LLMLMM
......LMgLMD
......LMMGMD
......MMDMDD
.......DDDDD`), r: f(-13, -9, `
.DD...............
.DLD..............
DMLD..............
DMLL..............
DMLLL.............
.DMLLL....LLL.....
.DMMLLL.LLLHLLL...
..DDMMLLLLHHLLLLL.
....DDMMLLHLLLGLL.
......DDMLLLLGLLLL
.......LLLLMLLGLLL
.......LLMLLLLLgLM
.......LMLLLLLLLMM
.......TTTTTTTTTTT
.......LLLLDKKKKKD
.......LMLLDKGGKGG
.......LLgLDKKGKKG
.......MLLGLLDgDgD
........MMLLMMDDD.
.........DDDDDD...`) },
  // hvězdný prach: zářící koruna a hledí ze světla
  { d: m(-9, `
...........G
..........GG
...........G
............
......A....A
......A...AA
......AA.AAG
......LAAAGG
.......LLAAG
.......LLLHH
......LLLHHL
......LLHHLL
......LHLLLM
......TTTTTT
......MggggM
......LgGGgM
......LLggLM
......LLLLMM
.......LLMMD
........MMDD`), u: m(-9, `
...........G
..........GG
...........G
............
......A....A
......A...AA
......AA.AAB
......LAAABB
.......LLAAB
.......LLLHH
......LLLHHL
......LLHHLL
......LHLLLM
......TTTTTT
......LLHLLM
......LHLLMM
......LLLLMM
......LLMMMD
.......MMMDD
........DDDD`), r: f(-7, -9, `
......G........
.....GGG.......
......G........
...............
.A....A....A...
.A...AAA...A...
.AA.AAGAA.AA...
.LAAAGGGAAAL...
..LLLAGALLL....
..LLLLHHLLLL...
.LLLLHHLLLLLL..
.LLLHHLLLLLLLM.
.LLHLLLLLLLLMM.
.TTTTTTTTTTTTT.
.LLHLLMggggggM.
.LHLLLMgGGgGGM.
.LLLLLLLggggM..
.LLLLLLLLLLMM..
..MMLLLLMMMD...
...DDMMMDDD....`) },
];
export const CHEST = [null,
  { d: m(9, `
.LLL.....
LHHLDLLMH
LLLMDLHML
.MMD.LHML
.....LLML
.....WwWw
.....MDMD`), u: m(9, `
.LLL.....
LHHLDLLML
LLLMDLHML
.MMD.LHML
.....LLML
.....WwWw
.....MDMD`), r: f(-5, 9, `
...LLL....
..LHHLLL..
..LLLMLHM.
..MLMDLLM.
...LMLLLM.
...wWwWwW.
...DMDMDM.`) },
  { d: m(9, `
.LLL.....
LHHLLLLHL
LHLMLHHLL
MMMDLLLLM
.....MLMM
....TTTTT
....WwWwW
....wWwWw`), u: m(9, `
.LLL.....
LHHLLLLHL
LHLMLHLLM
MMMDLLLLM
.....MLLM
....TTTTT
....WwWwW
....wWwWw`), r: f(-5, 9, `
...LLLL...
..LHHLLL..
..LHLLMHL.
..MMMMDLL.
...MLLLLM.
...TTTTTT.
...WwWwWw.
...wWwWwW.`) },
  { d: m(8, `
..LLL....
.LHHLL...
LHHLLMLLH
LHLLMMLAA
MTTTMDLAA
.LLMD.MAB
..DD.TTTT
.....LMAA
.......AA
.......BB`), u: m(8, `
..LLL....
.LHHLL...
LHHLLMLLH
LHLLMMLLH
MTTTMDLLM
.LLMD.MLM
..DD.TTTT
.....LMLM
.....MDMD`), r: f(-5, 8, `
...LLL....
..LHHLL...
..LHLLLLL.
..LLLLMLA.
..TTTTDLA.
..MLLMDLA.
...MMTTTT.
...LMLMAA.
.....DMAA.
.......BB.`) },
  { d: m(6, `
.G........
.GG.......
GHL.G.....
gHLGH.....
LLHLLMLLHL
LMLLMDLHGG
.MMMD.LLGG
......MLLH
.....TTTTT
.....CCcCC
.....CcCCc
.....c.CC.`), u: m(6, `
.G........
.GG.......
GHL.G.....
gHLGH.....
LLHLLMLLHL
LMLLMDLLML
.MMMD.LLML
......MLLM
.....TTTTT
.....CCcCC
.....CcCCc
.....c.CC.`), r: f(-6, 6, `
..G.......
..GG.G....
.GHL.GH...
.gHLLHL...
..LHLLLLL..
..LLLLMLG..
...MMMDLG..
....MLLLL..
....TTTTTT.
....CcCCcC.
....CCcCCc.
....c.CC.c.`) },
  { d: m(8, `
..LLL.....
.LHHLL....
LHHLLMLLHH
LHLLMDLHAA
MTTTMDLLHA
.LMMD.WLLL
..DD.TTTTT
.....WwWLH
.....WwWWw
.......WwW
.......wWw`), u: m(8, `
..LLL.....
.LHHLL....
LHHLLMLLHL
LHLLMDLHLL
MTTTMDLLLM
.LMMD.MLLM
..DD.TTTTT
.....WwWww
.....WwWWw`), r: f(-6, 8, `
...LLLL...
..LHHLLL...
..LHLLLLLL.
..LLLLMLHA.
..TTTTDLHA.
..MLLMDLLL.
...MMTTTTT.
....WwWwLH.
....WwWWwW.
.....w.WwW.`) },
  { d: m(7, `
.H........
.HL.......
HLLAAAA...
HLMLAABAAA
LLLMDLAAAB
MTTTDLHHLA
.LMD..MLHL
..D..TTTTT
.....LHMLH
.....MLDMM`), u: m(7, `
.H........
.HL.......
HLLAAAAAAA
HLMLAABAAB
LLLMDLHBAA
MTTTDLHHLL
.LMD..MLHL
..D..TTTTT
.....LHMLH
.....MLDMM`), r: f(-6, 7, `
..H........
..HLL......
..HLLLAAAA.
.AHLLMLAABA
..LLLLMAAB.
..TTTTDLHA.
..MLLMDLHL.
...MMTTTTT.
....LHMLHL.
....MLDMLM.`) },
  { d: m(5, `
..L.......
..LL......
.DML.L....
.DMLLLL...
DMLLHLLL..
DMLGLMDLLL
DMGLMDLLGL
.DTTTD.MGL
..DMD..DLG
.....TTTTT
.....LDMLD
.....DD.DM`), u: m(5, `
..L.......
..LL......
.DML.L....
.DMLLLL...
DMLLHLLL..
DMLGLMDLLL
DMGLMDLGLL
.DTTTD.LGM
..DMD..DML
.....TTTTT
.....LDMLD
.....DD.DM`), r: f(-6, 5, `
...L.......
...LL.L....
..DLL.LL...
..DMLLLLL..
.DMLLHLLLL.
.DMLGLMLLLL
..DGLLMDLGL
..TTTTDDGLL
...DMMDDLGD
....TTTTTT.
....LDMLDL.
....DD.DMD.`) },
  { d: m(6, `
W.........
WW........
WWWA......
.wWWLL....
.WWLHHLL..
..wLHLMLLH
..WLLMDLHG
...TTTD.GG
...MMD.LLG
.....TTTTT
.....LMLAA
.....M.LAB
........AB`), u: m(6, `
W.........
WW........
WWWA......
.wWWLL....
.WWLHHLL..
..wLHLMLLH
..WLLMDLHL
...TTTD.LL
...MMD.LLM
.....TTTTT
.....LMLLM
.....M.LMM`), r: f(-7, 6, `
.W..........
.WWW........
.wWWWA......
..wWWWLL....
..WwWLHLLL..
...WLHLLLLL.
...LLLLLMLG.
....TTTTDGG.
....MLLMDLG.
.....TTTTTT.
.....LMLMAA.
.....M.LMAB.
.........AB.`) },
];

// ---------- Štíty (levá polovina, pravá se zrcadlí) ----------
export const SHIELD = [null, `
..TTT
.TLLM
TLHLM
TLHLA
TLLAA
TLLAA
TLLLA
TMLLB
.TMLM
..TTT`, `
..TTT
.TLLL
TLHMM
TLMAA
TLMAW
TLMAW
TLMAA
TMLMM
.TMMM
..TTT`, `
TTTTT
TAAAW
TAAAW
TWWWW
TAAAW
TAAAW
TBAAW
.TBAW
.TBBw
..TBw
...TT`, `
....G
...GH
..THL
.TLHL
TLHLg
TLLgG
TLLgG
TMLLg
.TMLL
..TML
...TM
....T`, `
T.T.T
.TTTT
TTHLL
.THMM
TTLMA
TTLAG
.TLMA
TTMLM
.TTTT
T.T.T`, `
T...T
TT.TL
TLTLH
TLLHL
TLHLg
TLHgG
TMLgG
.TMLg
.TMLL
..TML
...TM
....T`, `
T....
TT..T
.TDTD
.DLLM
TDLMg
TLMgG
TLMgG
.DLMg
.TDLM
T.TDL
..TTD
....T`, `
T...A
TT.AA
TLTLH
TLLHH
TLHHG
TLHGG
TMLLG
.TLLH
.TMLL
..TML
...TM
....T`].map(s => s && rows(s).map(r => r + [...r].reverse().join('')));

// ---------- Zbraně: hrot míří vpravo nahoru, čím lepší materiál, tím větší kus ----------
// [ruka x, ruka y, obrázek]; stupně: dřevo a měď, železo a krystal, zlato a diamant, obsidián a hvězdy
const wp = (x, y, s) => ({ x, y, r: rows(s) });
export const GRIP = ['#8a5238', '#8a5238', '#7a3f2c', '#8a5238', '#4a3a78', '#9a2f44', '#35609c', '#5a2436', '#e0a02c', '#e0a02c'];
export const gradeOf = t => t < 3 ? 0 : t < 5 ? 1 : t < 7 ? 2 : 3;
export const WEAPON = {
  stick: [wp(2, 8, `
........bb.
.......bbA.
......bbAAA
.....bbb.A.
....bbb....
.A.bbb.....
.AAbb......
..bbb......
.bbd.......
bbd........
bd.........`)],
  sword: [wp(2, 9, `
.........HH
........HLL
.......HLM.
......HLM..
.....HLM...
.T..HLM....
.TTHLM.....
..TTM......
..bTT......
.bb.T......
bb.........`), wp(3, 11, `
...........HHH
..........HLLM
.........HLLM.
........HLLM..
.......HLLM...
......HLLM....
.T...HLLM.....
.TT.HLLM......
..TTLLM.......
...TTM........
..bbTTT.......
.bb...T.......
Wb............
.W............`), wp(3, 13, `
..............HH
............HHLH
...........HLGLM
..........HLGLM.
.........HLGLM..
........HLGLM...
.......HLGLM....
.T....HLGLM.....
.TT..HLGLM......
..TTHLGLM.......
..AATGLM........
...ATTM.........
...bbATT........
..bb.AATT.......
.Wb.............
.WW.............`), wp(3, 16, `
.................HH
...............HHLH
..............HLGLM
............HHLGLM.
...........HLLGLMM.
..........HLLGLM...
........HHLLGLM....
.......HLLLGLMM....
.......HLLGLM......
......HLLGLM.......
.TT...HLGLMM.......
..TTTHLGLM.........
...TATGLM..........
...AAATM...........
....AATTT..........
...bbA.TTT.........
..bb.....T.........
.Wb................
.WW................`)],
  axe: [wp(2, 8, `
...LLL.....
..LHHLT.b..
.LHHLLTbb..
.LHLLLbb...
.LLLLbbT...
.MLLbbTLL..
..MMb.TLL..
..bb...T...
.bb........
bb.........`), wp(4, 10, `
.....MLLL.....
...MLLHHLT....
..MLLHHLLT..b.
..LLHHLLLTTbb.
.TLHHLLLMTbbT.
.TLHLLLMTbbTT.
.TLLLLMTbbTLL.
..TLLM.bbT.LH.
..TTT.bb...HH.
.....bb.......
....bb........
...bb.........
..bb..........
.Wb...........`), wp(4, 11, `
......MLLLT.....
....MLLHHLT.....
...MLHHHLLT...b.
..TLHHHLLMT..bb.
..TLHHLLMTT.bbT.
.TLHHLLMMTAbbTT.
.TLHLLMM.AGAT...
.TLLLMT.bbATTLLT
..TLLT.bbTTLLLLT
..TTT.bb.TMLLHLT
.....bb..TLLHHLT
....bb....LLHLT.
...bb.....TTLT..
..bb............
.Wb.............
.W..............`), wp(4, 14, `
.......GTTTT.......
.....GTLLLLT.......
....TLLHHHLLT......
...TLHHHHLLMT...b..
..GLHHHLLLMTT..bb..
..TLHHLLLMM.TTbbT..
.GTLHLLLMM..AbbTT..
.TLHHLLMM..AGGAT...
.TLHLLMT..AGGA.....
.TLLLMT..bbAATTLLT.
..TLLT..bbT.TMLLLLT
..GTT..bb...TMLLHLT
......bb....TLLHHLT
.....bb.....TLHHLT.
....bb......GLLLT..
...bb........GTT...
..bb...............
.Wb................
.WW................`)],
  hammer: [wp(2, 7, `
.....LLLT..
....LHHLLT.
....LHLLLLT
.....LLLLMT
.....bbLMMT
....bb.TTT.
...bb......
..bb.......
.bb........
bb.........`), wp(3, 8, `
......TLLLT...
.....TLHHLLT..
....TLHHLLLLT.
....TLHLLLLLMT
....TLLLLLLMMT
.....TLLLLMMMT
.....bTLLMMMT.
....bb.TLMMT..
...bb...TTT...
..bb..........
.bb...........
bb............`), wp(3, 10, `
.......TTTTT....
......TLHHLLT...
.....TLHHLLLLT..
....TLHHLAALLLT.
....TLHLAGGALLMT
....TLLLAGGALMMT
....TLLLLAALLMMT
.....TLLLLLLMMT.
.....bTLLLLMMT..
....bb.TLMMMT...
...bb...TTTT....
..bb............
.bb.............
Wb..............
WW..............`), wp(3, 13, `
.........G..TT.....
.......GTTTTLT.....
.......TLHHLLLT.G..
.....TTLHHHLLLLT...
.G..TLHHHLGGLLLLT..
..TTLHHHLGGGGLLLMT.
...TLHHLGGggGGLLMT.
...TLHLLGGggGGLMMT.
...TLLLLLGGGGLLMMTT
....TLLLLLGGLLMMTTG
.....TLLLLLLLMMMT..
.....bTLLLLMMMMT...
....bb.TLLMMMMT....
...bb...TTTTTT..G..
..bb.......G.......
.bb................
Wb.................
WW.................`)],
  dagger: [wp(2, 7, `
.......HH
......HLL
.....HLM.
.T..HLM..
.TTHLM...
..TTM....
..bTT....
.bb.T....
bb.......`), wp(1, 9, `
.........HH
.......HHLH
......HLLM.
.....HLLM..
....HLLM...
.T.HLLM....
.TTLLM.....
..TTM......
.bbTT......
bb..T......
b..........`), wp(2, 10, `
...........HH
.........HHLM
.......HHLLM.
......HLLGLM.
.....HLLGLM..
....HLLGLM...
.TT.HLGLM....
..TTLGLM.....
..ATTLM......
.bbATT.......
bb..TTT......
Wb...........
WW...........`), wp(2, 12, `
.............HH
...........HHLG
..........HLLGM
.......HHHLLGM.
......HLLLLGLM.
.....HLLLLGLM..
....HLHLLGLMM..
.TT.HLLLGLM....
.TTTHLLGLM.....
..TATLGLM......
...AATTM.......
..bbA.TTT......
.bb....TT......
Wb.............
WW.............`)],
  staff: [wp(3, 9, `
.......TLLT.
......TLGGLT
......LGGgLT
......LGggLT
......TLLLT.
......bTTT..
.....bb.....
....bb......
...bb.......
..bb........
.bb.........
bb..........`), wp(4, 10, `
........T..TT.
.......TT..LT.
......TL.GGT..
......L.GGGg.T
......L.GGgg.T
......TL.gg.TT
.......bL..LT.
......bbTLLT..
.....bb.......
....bb........
...bb.........
..bb..........
.bb...........
bb............`), wp(4, 12, `
.........T...T..
........TL..LT..
.......TL.GG.LT.
......TL.GGGG.LT
......L.GGGGgg..
......L.GGGggg.T
......L..Gggg.LT
......TL..gg.LT.
.......TLL..LT..
......bbTLLLT...
.....bb..TT.....
....bb..........
...bb...........
..bb............
.Wb.............
.WW.............`), wp(4, 14, `
...........G.......
......T...GGG...T..
......TT...G...TT..
.....TLL.......LLT.
.....TL...GGG...LT.
....TL...GGGGG...T.
....TL..GGGGGGg..L.
....TL..GGGGggg..L.
....TLL.GGGgggg.LLT
.....TL..gggg..LLT.
.....TLLL.gg.LLLT..
......bTLLLLLLLT...
.....bb.TTLLLTT....
....bb....TTT......
...bb..............
..bb...............
.bb................
Wb.................
WW.................`)],
};

// ---------- Ozdobné pokrývky hlavy: nosí se místo helmy, ze všech stran vypadají stejně ----------
// [řádek od temene, obrázek 16 bodů široký, barvy]
export const HAT = {
  santa: [-5, `
..........RRR...
.......RRRRRRR..
.....RRRRRRRrRR.
....RRRRRRRr.rRR
...RRRRRRRRr..WW
..RRRRRRRRRr..WW
..RRRRRRRRRRr...
.WWWWWWWWWWWWWW.
.WWwWWWwWWWwWWW.
..wwwwwwwwwwww..`, { R: '#e8404f', r: '#b02440', W: '#ffffff', w: '#d8dcec' }],
  straw: [-4, `
.....YYYYYY.....
....YyYYYyYY....
....YYyYYYyY....
....YYYYyYYY....
....RRRRRRRR....
.YYYrrrrrrrrYYY.
YYyYYYyYYYyYYYyY
.yyyyyyyyyyyyyy.`, { Y: '#f6d57a', y: '#d0a045', R: '#e8505f', r: '#b83248' }],
  cat: [-4, `
..K..........K..
..KK........KK..
..KPK......KPK..
..KPPK....KPPK..
..KKKKKKKKKKKK..
..K..........K..`, { K: '#463c5c', P: '#ff9ac8' }],
  wizard: [-9, `
.......BB.......
......BBBB......
......BBBbB.....
.....BBBBb......
.....BYBBBb.....
....BBBBBBb.....
....BBBBYBBb....
...BBBBBBBBb....
...BYBBBBBBBb...
...YYYYYYYYYY...
.BBBBBBBBBBBBBB.
BBBbBBBBBBBbBBBB
.bbbbbbbbbbbbbb.`, { B: '#6a4cc8', b: '#45308e', Y: '#ffd24a' }],
  horns: [-5, `
W..............W
WW............WW
wWW..........WWw
.wWW.MMMMMM.WWw.
..wWMHHMMMMMWw..
...MMHMMMMMMM...
..MMMMMMMMMMMM..
..YYYYYYYYYYYY..
..YyYYyYYyYYyY..`, { W: '#fff6e0', w: '#cdb890', M: '#98a2ba', H: '#dfe6f4', Y: '#e0a83a', y: '#a8741e' }],
  crown: [-4, `
..Y....YY....Y..
..YY..YYYY..YY..
..YYYYYYYYYYYY..
..YHYYRRYYBBYY..
..YHYYRRYYBByY..
..yyyyyyyyyyyy..`, { Y: '#ffd24a', y: '#c98a24', H: '#fff6b8', R: '#f05468', B: '#5ac8ff' }],
  fire: [-7, `
......O.........
..O...OO...O....
..OO.OOO..OO.O..
.OOO.OYOO.OYOO..
.OYOOOYYOOOYYO..
.OYYOYYWYOYYWOO.
.OYWYYWWYYYWWYO.
..YWWYWWWYWWWY..
..yyyyyyyyyyyy..`, { O: '#ff6a2d', Y: '#ffc83d', W: '#fff6c0', y: '#c23a1c' }, 1],
};
for (const h of Object.values(HAT)) h[1] = rows(h[1]);
