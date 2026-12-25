// Simulace postupu: kolik dní trvá která mapa, jak rychle přibývá výbava, odkud jdou odměny a kolik minut denně hra zabere.
// Spuštění: node tools/simulate.mjs [dny] [podrobně]
import * as R from '../js/rules.js';
const DAYS = +process.argv[2] || 120, VERBOSE = process.argv[3];
// Naměřeno boty ve skutečném světě hry: jak se z R.standing pozná šance na výhru (SLOPE), o kolik si který hráč vede hůř nebo líp než běžný,
// kolik životů stojí starý tábor na úrovni hrdiny a jak rychle s rozdílem úrovní levní.
const SKILL = { stojí: -.17, běžný: 0, dovedný: .07 }, SLOPE = 8.5, COST = .42, CHEAPER = .72, TRY = 65, CAMP = 50, FIGHT = 22;
const habits = [['sil', 3], ['vit', 1], ['mys', 2], ['kaz', 2], ['srd', 1], ['kaz', 2]];
export const odds = (q, skill = 'běžný') => 1 / (1 + Math.exp(-SLOPE * (Math.log(q) + SKILL[skill])));

/** rate = podíl splněných úkolů, play = v kolika dnech hráč otevře svět, farm = kolik starých táborů denně je ochotný projít. */
export function run({ rate = .85, play = 1, seed = 7, days = DAYS, log = false, skill = 'běžný', farm = 3 }) {
  const r = R.rngFrom(seed);
  const S = { xp: 0, coins: 20, attr: { sil: 0, vit: 0, kaz: 0, mys: 0, srd: 0 }, gear: R.starterGear(), up: {}, mats: Array(9).fill(0), world: { prog: Array(8).fill(0), grit: 0 }, stats: { good: 0, done: 0 }, pet: 'egg', pets: ['egg'], elix: {}, tower: 1 };
  let streak = 0, potions = 2, deaths = 0, dry = 2, hold = 0, day = 1; const out = { camps: [], bosses: [], tower: [], level: [], gear: [], time: [], epic: 0, legend: 0, good: [], worn: [], gold: [], src: { xp: [0, 0], coins: [0, 0] }, from: { úkoly: 0, truhla: 0, 'zlatá truhla': 0, 'denní boss': 0, 'nový tábor': 0, boss: 0, farmení: 0, podzemí: 0 }, spent: { lektvary: 0, vylepšení: 0 }, ups: [] };
  const lv = () => R.levelOf(S.xp).level, later = [], get = (q, map, from) => { S.xp += q.xp || 0; S.coins += q.coins || 0; out.src.xp[map] += q.xp || 0; out.src.coins[map] += q.coins || 0; out.from[from] += q.coins || 0; if (q.mat) S.mats[q.tier] += q.mat; potions = Math.min(R.POTION_MAX, potions + (q.potions || 0)); if (q.item) { note(q.item, from); wear(q.item); } };
  const note = (it, from) => { if (it.rar < R.EPIC) return; out.epic ||= day; if (it.rar === R.LEGENDARY) out.legend ||= day; out.good.push([day, it.rar, from]); }, spare = [], away = it => { if (it && it.rar >= R.EPIC) spare.push(it); else if (it) S.coins += R.sellPrice(it); };
  const wear = it => { if (!R.canWear(it, lv())) return void later.push(it); const old = S.gear[it.slot]; if (R.itemScore(it) > R.itemScore(old)) { S.gear[it.slot] = it; away(old); } else away(it); };
  /** Dobré kusy navíc: tři epické se spojí v legendární, jinak se kus vymění na místo, kde je něco horšího než epické. */
  const trade = keep => {
    const weak = () => [...R.SLOT_KEYS].sort((a, b) => (S.gear[a]?.rar ?? -1) - (S.gear[b]?.rar ?? -1))[0], rarOf = k => S.gear[k]?.rar ?? -1, cost = c => S.coins - keep >= c && ((S.coins -= c), true);
    for (let g = 0; g < 9; g++) {
      const k = weak(), low = rarOf(k), it = low < R.EPIC && spare.find(x => R.canWear(x, lv())); if (it && cost(R.swapPrice(it))) { spare.splice(spare.indexOf(it), 1); wear(R.makeItem(it.tier, { r, slot: k, rar: it.rar })); continue; }
      const three = spare.filter(x => x.rar === R.EPIC).slice(0, 3), t = Math.max(...three.map(x => x.tier)); if (low >= R.LEGENDARY || three.length < 3 || !cost(R.mergePrice(R.EPIC, t))) break; for (const x of three) spare.splice(spare.indexOf(x), 1); const n = R.makeItem(t, { r, slot: k, rar: R.LEGENDARY }); note(n, 'spojení'); wear(n);
    }
  };
  const tierOf = () => { let t = R.topZone(S) + 1; while (t > 1 && R.TIERS[t].lv > lv()) t--; return t; };
  let ups = 0;
  /** Kovář: nejdřív lepší materiál, pak nejlevnější vylepšení. keep = kolik coinů si hráč nechá na lektvary. */
  const smith = keep => { trade(keep); const t = tierOf(), has = () => S.coins - keep; for (const k of R.SLOT_KEYS) { const it = S.gear[k], c = R.forgeCost(k, t, it?.rar); if ((!it || it.tier < t || !it.rar) && S.mats[t] >= c.mat && has() >= c.coins) { S.coins -= c.coins; out.spent.vylepšení += c.coins; S.mats[t] -= c.mat; S.gear[k] = it ? R.reforged(it, t) : R.makeItem(t, { r, slot: k, rar: 1 }); ups++; } } for (let g = 0; g < 99; g++) { const k = R.SLOT_KEYS.filter(k => S.gear[k] && (S.up[k] || 0) < lv() + R.UP_OVER).sort((a, b) => R.upCost(a, S.up[a] || 0) - R.upCost(b, S.up[b] || 0))[0], c = k && R.upCost(k, S.up[k] || 0); if (!k || c > has()) break; S.coins -= c; out.spent.vylepšení += c; S.up[k] = (S.up[k] || 0) + 1; ups++; } };
  for (; day <= days; day++) {
    let n = 0, sec = 0; ups = 0; const back = streak === 0 && day > 1, luck = () => R.heroStats(S).luck, h0 = R.heroStats(S);
    for (const [cat, diff] of habits) if (r() < rate) { const w = R.taskReward({ diff, level: lv(), streak, doneToday: n, back: back && !n }); get(w, 0, 'úkoly'); S.attr[cat] += w.attr; n++; S.stats.done++; }
    const good = R.goodDay(n, habits.length); if (good) { streak++; S.stats.good++; potions = Math.min(R.POTION_MAX, potions + 1); if (n < habits.length) { dry++; hold = Math.max(hold, R.chestKind(streak)); } } else streak = 0;
    if (n === habits.length) { const own = R.chestKind(streak), kind = hold || own, c = R.chestLoot({ level: lv(), tier: tierOf(), kind, r, dry, gear: S.gear, luck: luck() }); get(c, 0, kind ? 'zlatá truhla' : 'truhla'); dry = c.item.rar >= R.EPIC ? 0 : dry + 1; hold = hold ? own : 0; }
    for (const it of later.splice(0)) wear(it); const plays = r() < play; let bought = 0; const price = () => R.potionPrice(lv(), bought); smith(price());
    // denní boss a podzemí: vždy s plnými životy, na každého tři prohry
    if (good && plays) for (let k = 0; k < R.TRIES; k++) { sec += FIGHT; if (R.fight(R.heroStats(S), R.dailyBoss('2026-12-' + String(1 + day % 28).padStart(2, '0'), R.heroStats(S)), r).win) { get({ ...R.dailyReward(lv()), tier: tierOf() }, 0, 'denní boss'); break; } }
    if (plays) for (let lost = 0, k = 0; lost < R.TRIES && k < 12; k++) { const h = R.heroStats(S), f = S.tower, e = R.towerEnemy(f); if (R.odds(h, e, 40) < .1) break; sec += FIGHT; if (!R.fight(h, e, r).win) { lost++; continue; } S.tower++; const w = R.towerReward(f); get({ ...w, item: w.item ? R.makeItem(w.tier, { r, rar: R.rollOf(R.towerOdds(f), r) }) : null }, 1, 'podzemí'); }
    // svět: na nového náčelníka se zkusí jít každý den, další pokusy jen když je na něj aspoň malá šance; pak staré tábory
    let hp = plays ? 1 : 0, today = [], tries = 0, farmed = 0; const top = R.topZone(S), drink = want => { if (hp > .55) return true; if (!potions && want && bought < R.POTIONS_PER_DAY && S.coins >= price()) { S.coins -= price(); out.spent.lektvary += price(); bought++; potions++; } if (!potions) return hp > 0; potions--; hp = 1; return true; };
    for (let k = 0; plays && k < 24; k++) {
      const z = R.topZone(S), Z = R.ZONES[z], p = S.world.prog[z]; if (p > R.CAMPS) break; const last = p === R.CAMPS, clv = last ? Z.bossLv : Z.lv[p] + 1, q = R.standing(R.heroStats(S), z, p, R.gritOf(S)), P = odds(q, skill); if (P < .1 && (tries || q < .55) || !drink(P > .2)) break;
      tries++; sec += TRY; if (r() > P * (hp > .9 ? 1 : hp)) { deaths++; hp = 0; S.world.grit++; continue; }
      const C = last ? R.BOSS : R.CHIEF, b = R.heroStats(S), rar = R.rollOf(R.campOdds(p), r); S.world.prog[z]++; S.world.grit = 0; hp = 1; today.push(`${z}-${p}`); get({ xp: C.first + 9 * R.mobXp(clv, b.level), coins: C.prize * R.coinScale(clv) * b.coin, mat: last ? 14 : 8, tier: Z.tier, item: R.makeItem(Z.tier, { r, rar, slot: last ? R.luckySlot(S.gear, rar, r) : Z.loot[p] }) }, 1, last ? 'boss' : 'nový tábor'); if (last) { out.bosses.push([day, lv()]); const W = R.SLOT_KEYS.map(k => S.gear[k]); (out.snap ||= []).push([W.reduce((a, it) => a + (it ? Z.tier - it.tier : 1), 0) / 10, W.reduce((a, it) => a + (it ? R.RAR[it.rar].q : 0), 0) / 10, W.reduce((a, it) => a + (it ? R.itemLevel(it) : 0), 0) / 10]); } else out.camps.push([z + 1, p + 1, day, lv()]); smith(price());
    }
    { // farmení: poslední tři staré tábory mapy, na které hrdina zrovna je
      let z = R.topZone(S), list = c => Array.from({ length: S.world.prog[c] }, (_, i) => i).filter(i => !today.includes(`${c}-${i}`)); if (z && !list(z).length) z--; const camps = list(z).slice(-Math.max(3, farm)); let k = 0;
      for (const c of camps) { if (!plays || farmed >= farm) break; const h = R.heroStats(S), Z = R.ZONES[z], clv = c === R.CAMPS ? Z.bossLv - 1 : Z.lv[c], cost = COST * (c === R.CAMPS ? 1.2 : 1) * CHEAPER ** (h.level - clv) / R.standing(h, z, c) ** .5 * (.7 + r() * .6); if (hp < cost * 1.15 && !(potions > 1 && hp < .5 && (potions--, hp = 1))) continue; hp -= cost; sec += CAMP; k++; farmed++; if (hp <= 0) { deaths++; hp = 0; continue; } get({ xp: (c === R.CAMPS ? R.BOSS : R.CHIEF).xp + 9 * R.mobXp(clv, h.level), coins: R.campCoins(z, c, h.level) * h.coin, mat: 4 + Math.round(9 * R.matChance(clv, h.level, h.luck)), tier: Z.tier }, 1, 'farmení'); }
    }
    smith(price()); if (S.coins > 700 && S.pet === 'egg') { S.coins -= 420; S.pet = 'dog'; }
    const h = R.heroStats(S), g = R.SLOT_KEYS.map(k => S.gear[k] ? R.itemLevel(S.gear[k]) + .5 * (S.up[k] || 0) : 0); out.level.push(h.level); out.tower.push(S.tower); out.gear.push(g.reduce((a, b) => a + b) / 10); out.worn.push(R.SLOT_KEYS.filter(k => S.gear[k]?.rar >= R.EPIC).length); out.gold.push(R.SLOT_KEYS.filter(k => S.gear[k]?.rar === R.LEGENDARY).length); out.time.push(sec / 60); out.ups.push(ups);
    if (log && (day < 9 || [10, 12, 14, 18, 21, 25, 30].includes(day) || day % 15 === 0)) { const z = R.topZone(S), p = Math.min(6, S.world.prog[z]); console.log(`den ${String(day).padStart(3)} lv ${String(h.level).padStart(2)} útok ${h.atk} životy ${h.hp} obr ${Math.round(h.red * 100)} % | mapa ${z + 1}/${S.world.prog[z]} další ${R.hardness(R.standing(h, z, p, R.gritOf(S))).name} (${R.standing(h, z, p, R.gritOf(S)).toFixed(2)}) podz ${S.tower} pokusů ${tries} farma ${farmed} vylepšeno ${ups} ${(sec / 60).toFixed(1)} min smrtí ${deaths} lekt ${potions} coiny ${S.coins | 0} mat ${S.mats[tierOf()]} | výbava ${(out.gear.at(-1)).toFixed(1)} (čeká ${R.gearAt(h.level).toFixed(1)}) ${R.SLOT_KEYS.map(k => S.gear[k] ? S.gear[k].tier + 'mopvEL'[S.gear[k].rar] + (S.up[k] || '') : '-').join(' ')}`); }
  }
  return { ...out, S, deaths };
}
if (process.argv[1]?.endsWith('simulate.mjs')) for (const [label, o] of [['pilný (95 %), dovedný', { rate: .95, skill: 'dovedný' }], ['pilný (95 %)', { rate: .95 }], ['běžný (80 %)', { rate: .8 }], ['běžný (80 %), nefarmí', { rate: .8, farm: 0 }], ['běžný (80 %), farmí všechno', { rate: .8, farm: 7 }], ['občasný (55 %)', { rate: .55, play: .7 }], ['skoro nic (20 %), dovedný, farmí všechno', { rate: .2, skill: 'dovedný', farm: 7 }]]) {
  console.log('\n== ' + label); const q = run({ ...o, log: !!VERBOSE }), life = a => Math.round(100 * a[0] / (a[0] + a[1])), sum = Object.values(q.from).reduce((a, b) => a + b), avg = (a, i, j) => (a.slice(i, j).reduce((x, y) => x + y, 0) / (Math.min(j, a.length) - i)).toFixed(1);
  console.log('bossové (den/úroveň):', q.bosses.map((b, i) => `${i + 1}: ${b[0]}/${b[1]}`).join('  ') || 'žádný', '| tábory 1. mapy:', q.camps.filter(c => c[0] === 1).map(c => `${c[1]}: ${c[2]}/${c[3]}`).join('  '));
  console.log(`úroveň po 7/14/30/60 dnech ${[7, 14, 30, 60].map(d => q.level[d - 1]).join('/')}, podzemí ${[1, 7, 14, 30, 60].map(d => q.tower[d - 1]).join('/')}, smrtí ${q.deaths}, ze života XP ${life(q.src.xp)} % coiny ${life(q.src.coins)} %, první epický ${q.epic || '–'}. den, legendární ${q.legend || '–'}. den, epických na sobě po 14/30/60 dnech ${[14, 30, 60].map(d => q.worn[d - 1]).join('/')}`);
  console.log(`minut denně ${avg(q.time, 0, 14)}/${avg(q.time, 14, 60)}, vylepšení denně ${avg(q.ups, 0, 14)}/${avg(q.ups, 14, 60)}, coiny: ${Object.entries(q.from).map(([k, v]) => `${k} ${Math.round(100 * v / sum)} %`).join(', ')}; útrata ${Object.entries(q.spent).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')}`);
}
