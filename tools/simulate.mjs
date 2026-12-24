// Simulace postupu: kolik dní trvá která mapa, jak často hrdina padne a kdy získá jakou výbavu.
// Spuštění: node tools/simulate.mjs [dny] [podrobně]
import * as R from '../js/rules.js';
const DAYS = +process.argv[2] || 120, VERBOSE = process.argv[3];
// Čísla ze skutečného boje ve světě: rány hrdiny za vteřinu, útoky příšery za vteřinu a jaký podíl z nich trefí.
// Změřeno botem ve světě (průměr hráče, který jen stojí, a hráče, který uhýbá): náčelník stojí 1,2× a boss 1,7× víc životů, než by vyšlo z obyčejných úderů.
const HIT = 1 / .42, MOB_HIT = 1 / 1.37, DODGE = .85, CHIEF_EXTRA = +process.env.C || 1.22, BOSS_EXTRA = +process.env.B || 1.69;
const habits = [['sil', 3], ['vit', 1], ['mys', 2], ['kaz', 2], ['srd', 1], ['kaz', 2]];

export function run({ rate = .85, play = 1, seed = 7, days = DAYS, log = false }) {
  const r = R.rngFrom(seed);
  const S = { xp: 0, coins: 20, attr: { sil: 0, vit: 0, kaz: 0, mys: 0, srd: 0 }, gear: R.starterGear(), mats: Array(9).fill(0), world: { prog: Array(8).fill(0) }, stats: { good: 0, done: 0 }, pet: 'egg', pets: ['egg'], elix: {}, tower: 1 };
  let streak = 0, potions = 2, deaths = 0, boss = 0, bossTry = 0, life = 0, farm = 0; const out = { camps: [], bosses: [], weapon: [], deaths: 0, tower: [], level: [], legend: 0 };
  const lv = () => R.levelOf(S.xp).level;
  const later = []; const wear = it => { if (it.rar === 4 && !out.legend) out.legend = day; if (!R.canWear(it, lv())) { later.push(it); return; } if (R.itemScore(it) > R.itemScore(S.gear[it.slot])) { if (it.slot === 'weapon') out.weapon.push([day, it.name]); S.gear[it.slot] = it; } else S.coins += R.sellPrice(it); };
  // kolik podílu životů stojí jedna příšera
  const cost = (h, mlv, type, chief) => { const s = R.mobStats(mlv), e = R.edge(h.level, mlv), hits = s.hp * type.hp * (chief?.hp || 1) / (h.atk * (1 + h.crit * (h.critDmg - 1)) * e.deal), sec = hits / HIT; return Math.max(.4, sec * MOB_HIT) * s.dmg * type.dmg * (chief?.dmg || 1) * e.take * (1 - h.red) * DODGE * (chief === R.BOSS ? BOSS_EXTRA : chief ? CHIEF_EXTRA : 1) / h.hp; };
  const spend = () => { // kovář: nejdřív výroba chybějících a starých kusů, pak vylepšení
    for (let g = 0; g < 60; g++) {
      let top = R.topZone(S) + 1, done = false; while (R.TIERS[top].lv > lv()) top--;
      for (const slot of R.SLOT_KEYS) { const c = R.craftCost(slot, top), n = R.makeItem(top, { r, slot, rar: 0 }); if (S.mats[top] >= c.mat && S.coins >= c.coins && R.itemValue(n) > R.itemValue(S.gear[slot]) * 1.02) { S.mats[top] -= c.mat; S.coins -= c.coins; wear(n); done = true; break; } }
      if (done) continue;
      const it = Object.values(S.gear).filter(x => x && x.tier && x.plus < R.MAX_PLUS && S.mats[x.tier] >= R.upgradeCost(x).mat && S.coins >= R.upgradeCost(x).coins).sort((a, b) => R.upgradeCost(a).coins - R.upgradeCost(b).coins)[0];
      if (!it) break; const c = R.upgradeCost(it); S.coins -= c.coins; S.mats[it.tier] -= c.mat; it.plus++;
    }
  };
  let day = 1;
  for (; day <= days; day++) {
    let n = 0; const back = streak === 0 && day > 1;
    for (const [cat, diff] of habits) if (r() < rate) { const w = R.taskReward({ diff, level: lv(), streak, doneToday: n, back: back && !n }); S.xp += w.xp; life += w.xp; S.coins += w.coins; potions = Math.min(R.POTION_MAX, potions + w.potions); S.attr[cat] += w.attr; n++; S.stats.done++; }
    const good = R.goodDay(n, habits.length); if (good) { streak++; S.stats.good++; } else streak = 0;
    const tier = R.topZone(S) + 1;
    if (n === habits.length) { const c = R.chestLoot({ level: lv(), tier, kind: R.chestKind(streak), r }); S.xp += c.xp; life += c.xp; S.coins += c.coins; S.mats[tier] += c.mat; potions = Math.min(R.POTION_MAX, potions + c.potions); if (c.item) wear(c.item); }
    for (const it of later.splice(0)) wear(it); spend();
    for (let i = 0; i < R.POTIONS_PER_DAY && S.coins > R.potionPrice(lv()) * 3; i++) { S.coins -= R.potionPrice(lv()); potions = Math.min(R.POTION_MAX, potions + 1); }
    let hp = 1; const budget = () => hp + potions * R.POTION_HEAL, pay = c => { hp -= c; while (hp < .3 && potions > 0) { hp += R.POTION_HEAL; potions--; } return hp > 0; };
    // denní boss
    if (good && r() < play) { const h = R.heroStats(S), b = R.dailyBoss('2026-12-' + String(1 + day % 28).padStart(2, '0'), h); bossTry++; const f = R.fight({ ...h, hpNow: h.hp * Math.min(1, hp) }, b, r); if (f.win) { boss++; const w = R.dailyReward(h.level); S.xp += w.xp; life += w.xp; S.coins += w.coins; S.mats[tier] += w.mat; hp = 1; } else { hp = 0; pay(0); } }
    // podzemí: pokus, když je šance slušná
    while (hp < .95 && potions > 3) { hp = Math.min(1, hp + R.POTION_HEAL); potions--; } if (r() < play && hp > .9) { const h = R.heroStats(S), f = S.tower, e = R.towerEnemy(f); if (R.odds(h, e, 40) > .45) { const g = R.fight({ ...h, hpNow: h.hp * Math.min(1, hp) }, e, r); if (g.win) { S.tower++; const w = R.towerReward(f); S.xp += w.xp; farm += w.xp; S.coins += w.coins; S.mats[w.tier] += w.mat; if (w.item) wear(R.makeItem(w.tier, { r, luck: h.luck })); pay(hp - g.left / h.hp); } else { hp = 0; pay(0); deaths++; } } }
    // svět: zkusí další tábor, jinak farmí poslední dobytý
    let kills = 0;
    for (let tries = 0; tries < 40 && hp > 0 && r() < play; tries++) {
      const h = R.heroStats(S), z = R.topZone(S), Z = R.ZONES[z], p = S.world.prog[z], loot = (mlv, xp) => { const x = R.mobXp(mlv, h.level) * xp; S.xp += x; farm += x; S.coins += R.mobCoins(mlv, h.level) * h.coin; if (r() < R.matChance(mlv, h.level, h.luck)) S.mats[Z.tier]++; if (r() < .008 * (1 + h.luck)) wear(R.makeItem(Z.tier, { r, luck: h.luck })); kills++; };
      if (p > R.CAMPS) break;
      const last = p === R.CAMPS, mlv = last ? Z.bossLv : Z.lv[p], type = last ? { hp: 1, dmg: 1 } : R.MOBS[Z.mobs[p]], big = cost(h, last ? mlv : mlv + 1, type, last ? R.BOSS : R.CHIEF), small = last ? 0 : cost(h, mlv, type), need = big + small * 4;
      if (need < budget() * .95) {
        let ok = true; for (let i = 0; i < 4 && !last && ok; i++) { ok = pay(small * (.7 + r() * .6)); loot(mlv, 1); } if (ok) ok = pay(big * (.8 + r() * .4));
        if (!ok) { deaths++; hp = 0; break; }
        S.world.prog[z]++; S.xp += last ? R.BOSS.xp : R.CHIEF.first; farm += last ? R.BOSS.xp : R.CHIEF.first; S.coins += (last ? 60 : 16) * R.coinScale(mlv); S.mats[Z.tier] += last ? 0 : 4;
        if (last) { out.bosses.push([day, lv()]); wear(R.makeItem(Math.min(8, Z.tier), { r, rar: Math.min(2, R.maxRarity(Z.tier)) })); } else { out.camps.push([z + 1, p + 1, day, lv()]); wear(R.makeItem(Z.tier, { r, slot: Z.loot[p], rar: 1 })); }
        spend(); continue;
      }
      // farmení nejvyššího tábora, kde příšera stojí únosně
      let c = Math.min(p, R.CAMPS - 1), zz = z; if (p === 0 && z > 0) { zz = z - 1; c = R.CAMPS - 1; } while (c > 0 && cost(h, R.ZONES[zz].lv[c], R.MOBS[R.ZONES[zz].mobs[c]]) > .12) c--;
      const q = R.ZONES[zz], one = cost(h, q.lv[c], R.MOBS[q.mobs[c]]); if (budget() < one * 2 || kills > 90) { if (r() < .5) deaths++; break; }
      for (let i = 0; i < 5; i++) { if (!pay(one * (.7 + r() * .6))) { deaths++; break; } const save = Z.tier; Z.tier = q.tier; loot(q.lv[c], 1); Z.tier = save; }
    }
    spend(); if (S.coins > 700 && S.pet === 'egg') { S.coins -= 420; S.pet = 'dog'; }
    const h = R.heroStats(S); out.level.push(h.level); out.tower.push(S.tower);
    if (log && ([1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 18, 21, 25, 30].includes(day) || day % 15 === 0)) console.log(`den ${String(day).padStart(3)}  lv ${String(h.level).padStart(2)}  útok ${h.atk}  životy ${h.hp}  obrana ${Math.round(h.red * 100)} %  mapa ${R.topZone(S) + 1} tábor ${S.world.prog[R.topZone(S)]}  podzemí ${S.tower}  zabito ${kills}  smrtí ${deaths}  coiny ${S.coins | 0}  surovina ${S.mats[R.topZone(S) + 1]}  výbava ${R.SLOT_KEYS.map(k => S.gear[k] ? S.gear[k].tier + '+' + S.gear[k].plus : '-').join(' ')}`);
  }
  return { ...out, S, deaths, boss, bossTry, life, farm };
}
if (process.argv[1]?.endsWith('simulate.mjs')) for (const [label, o] of [['pilný (95 %)', { rate: .95 }], ['běžný (80 %)', { rate: .8 }], ['občasný (55 %)', { rate: .55, play: .7 }], ['skoro nic (20 %)', { rate: .2 }]]) {
  console.log('\n== ' + label); const q = run({ ...o, log: !!VERBOSE });
  console.log('bossové (den/úroveň):', q.bosses.map((b, i) => `${i + 1}: ${b[0]}/${b[1]}`).join('  ') || 'žádný');
  console.log('tábory 1. mapy (den/úroveň):', q.camps.filter(c => c[0] === 1).map(c => `${c[1]}: ${c[2]}/${c[3]}`).join('  '));
  console.log('zbraně:', q.weapon.slice(0, 7).map(w => `${w[0]}. den ${w[1]}`).join(', '));
  console.log(`úroveň po 7/14/30/60 dnech: ${[7, 14, 30, 60].map(d => q.level[d - 1]).join('/')}, podzemí ${[1, 7, 14, 30, 60].map(d => q.tower[d - 1]).join('/')}, smrtí ${q.deaths}, denní boss ${q.boss}/${q.bossTry}, XP ze života ${Math.round(100 * q.life / (q.life + q.farm))} %, první legenda ${q.legend || '–'}. den`);
}
