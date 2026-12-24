// Simulace postupu: kolik dní trvá která mapa, jak rychle přibývá výbava a odkud jdou odměny.
// Spuštění: node tools/simulate.mjs [dny] [podrobně]
import * as R from '../js/rules.js';
const DAYS = +process.argv[2] || 120, VERBOSE = process.argv[3];
// Naměřeno boty ve skutečném světě hry: kolikrát víc životů stojí boj, než vychází z holých čísel. mob = obyčejná příšera, chief = náčelník, boss = boss.
const SKILL = { stojí: { mob: 1.35, chief: .8, boss: .95 }, běžný: { mob: 1.35, chief: .62, boss: .9 }, dovedný: { mob: .4, chief: .5, boss: .85 } }, SWING = .42, REAL = .7, DRINK = 6;
const habits = [['sil', 3], ['vit', 1], ['mys', 2], ['kaz', 2], ['srd', 1], ['kaz', 2]];

export function run({ rate = .85, play = 1, seed = 7, days = DAYS, log = false, skill = 'běžný' }) {
  const r = R.rngFrom(seed), K = SKILL[skill];
  const S = { xp: 0, coins: 20, attr: { sil: 0, vit: 0, kaz: 0, mys: 0, srd: 0 }, gear: R.starterGear(), up: {}, mats: Array(9).fill(0), world: { prog: Array(8).fill(0) }, stats: { good: 0, done: 0 }, pet: 'egg', pets: ['egg'], elix: {}, tower: 1 };
  let streak = 0, potions = 2, deaths = 0, dry = 0, day = 1; const out = { camps: [], bosses: [], tower: [], level: [], gear: [], epic: 0, legend: 0, worn: [], src: { xp: [0, 0], coins: [0, 0] } };
  const lv = () => R.levelOf(S.xp).level, later = [], get = (q, map) => { S.xp += q.xp || 0; S.coins += q.coins || 0; out.src.xp[map] += q.xp || 0; out.src.coins[map] += q.coins || 0; if (q.mat) S.mats[q.tier] += q.mat; potions = Math.min(R.POTION_MAX, potions + (q.potions || 0)); if (q.item) wear(q.item); };
  const wear = it => { if (it.rar >= R.EPIC) out.epic ||= day; if (it.rar === R.LEGENDARY) out.legend ||= day; if (!R.canWear(it, lv())) return void later.push(it); const old = S.gear[it.slot]; if (R.itemScore(it) > R.itemScore(old)) { S.gear[it.slot] = it; if (old) S.coins += R.sellPrice(old); } else S.coins += R.sellPrice(it); };
  const tierOf = () => { let t = R.topZone(S) + 1; while (t > 1 && R.TIERS[t].lv > lv()) t--; return t; };
  const smith = () => { const t = tierOf(); for (const k of R.SLOT_KEYS) { const it = S.gear[k], c = R.forgeCost(k, t); if ((!it || it.tier < t || !it.rar) && S.mats[t] >= c.mat && S.coins >= c.coins) { S.coins -= c.coins; S.mats[t] -= c.mat; S.gear[k] = it ? R.reforged(it, t) : R.makeItem(t, { r, slot: k, rar: 1 }); } } for (let g = 0; g < 99; g++) { const k = R.SLOT_KEYS.filter(k => S.gear[k] && (S.up[k] || 0) < lv()).sort((a, b) => R.upCost(a, S.up[a] || 0) - R.upCost(b, S.up[b] || 0))[0]; if (!k || R.upCost(k, S.up[k] || 0) > S.coins) break; S.coins -= R.upCost(k, S.up[k] || 0); S.up[k] = (S.up[k] || 0) + 1; } };
  /** Kolik vteřin a kolik celých životů stojí jeden soupeř. */
  const fight = (h, mlv, type, chief) => { const s = R.mobStats(mlv), e = R.edge(h.level, mlv), sec = Math.ceil(s.hp * type.hp * (chief?.hp || 1) / (h.atk * (1 + h.crit * (h.critDmg - 1)) * e.deal)) * SWING; let cost = sec * s.dmg * type.dmg * (chief?.dmg || 1) * e.take * (1 - h.red) / h.hp * (chief === R.BOSS ? K.boss : chief ? K.chief : K.mob); const t = sec / REAL; if (chief && t > chief.mad) cost *= 1 + (t - chief.mad) / t * 2; return [t, cost]; };
  for (; day <= days; day++) {
    let n = 0; const back = streak === 0 && day > 1, luck = () => R.heroStats(S).luck;
    for (const [cat, diff] of habits) if (r() < rate) { const w = R.taskReward({ diff, level: lv(), streak, doneToday: n, back: back && !n }); get(w, 0); S.attr[cat] += w.attr; n++; S.stats.done++; }
    const good = R.goodDay(n, habits.length); if (good) { streak++; S.stats.good++; } else streak = 0;
    if (n === habits.length) { const c = R.chestLoot({ level: lv(), tier: tierOf(), kind: R.chestKind(streak), r, dry, gear: S.gear, luck: luck() }); dry = c.item.rar >= R.EPIC ? 0 : dry + 1; get(c, 0); }
    for (const it of later.splice(0)) wear(it); smith(); let hp = 1;
    const drink = (sec = 1e9) => { let k = Math.floor(sec / DRINK) + 1; while (hp < .4 && potions > 0 && k-- > 0) { hp += R.POTION_HEAL; potions--; } }, pay = (c, sec) => { hp -= c; if (hp < .4) drink(sec); return hp > 0; };
    if (good && r() < play) { const h = R.heroStats(S), b = R.dailyBoss('2026-12-' + String(1 + day % 28).padStart(2, '0'), h), f = R.fight({ ...h, hpNow: h.hp }, b, r); if (f.win) { get({ ...R.dailyReward(h.level), tier: tierOf() }, 0); hp = 1; } else { hp = .05; drink(); } }
    // svět: nejdřív náčelník, když je šance; pak příšery, které hrdinovi stačí (každá jednou za den)
    const left = Array.from({ length: 8 }, () => Array(6).fill(9)); let kills = 0, chiefs = 0, time = 0;
    for (let tries = 0; tries < 30 && r() < play && hp > 0; tries++) {
      const h = R.heroStats(S), z = R.topZone(S), Z = R.ZONES[z], p = S.world.prog[z]; if (p > R.CAMPS) break; const last = p === R.CAMPS, clv = last ? Z.bossLv : Z.lv[p] + 1, [t, big] = fight(h, clv, last ? { hp: 1, dmg: 1 } : R.MOBS[Z.mobs[p]], last ? R.BOSS : R.CHIEF), heal = Math.min(potions, Math.floor(t / DRINK) + 1) * R.POTION_HEAL;
      if (big < (Math.min(1, hp + (hp < .7 ? Math.ceil((1 - hp) / R.POTION_HEAL) * R.POTION_HEAL : 0)) + heal) * .92 && potions * R.POTION_HEAL + hp > big) {
        while (hp < .7 && potions) { hp = Math.min(1, hp + R.POTION_HEAL); potions--; } time += t; const need = big * (.75 + r() * .5); let k = Math.min(potions, Math.floor(t / DRINK) + 1); hp -= need; while (hp < .3 && k-- > 0) { hp += R.POTION_HEAL; potions--; } if (hp <= 0) { deaths++; hp = 0; break; }
        const C = last ? R.BOSS : R.CHIEF; S.world.prog[z]++; chiefs++; get({ xp: C.first, coins: C.prize * R.coinScale(clv), mat: last ? 14 : 8, tier: Z.tier, item: last ? R.makeItem(Z.tier, { r, rar: R.EPIC, slot: R.luckySlot(S.gear, R.EPIC, r) }) : R.makeItem(Z.tier, { r, slot: Z.loot[p], rar: p > 3 ? 3 : 2 }) }, 1); if (last) out.bosses.push([day, lv()]); else out.camps.push([z + 1, p + 1, day, lv()]); smith(); continue;
      }
      let zz = z, c = Math.min(p, 5); if (!left[zz][c] || fight(h, Z.lv[c], R.MOBS[Z.mobs[c]])[1] > .3) { do { if (--c < 0) { zz--; c = 5; } } while (zz >= 0 && (!left[zz][c] || fight(h, R.ZONES[zz].lv[c], R.MOBS[R.ZONES[zz].mobs[c]])[1] > .3)); } if (zz < 0 || h.level - R.ZONES[zz].lv[c] > 4) break;
      const q = R.ZONES[zz], [mt, one] = fight(h, q.lv[c], R.MOBS[q.mobs[c]]); if (hp + Math.max(0, potions - 3) * R.POTION_HEAL < one * 1.5) break;
      for (let i = 0; i < 3 && left[zz][c] && hp > 0; i++) { left[zz][c]--; time += mt + 3; if (!pay(one * (.6 + r() * .8))) { deaths++; break; } kills++; get({ xp: R.mobXp(q.lv[c], h.level), coins: R.mobCoins(q.lv[c], h.level) * h.coin, mat: r() < R.matChance(q.lv[c], h.level, h.luck) ? 1 : 0, tier: q.tier, item: r() < .015 ? R.makeItem(q.tier, { r }) : null }, 1); }
    }
    { const h = R.heroStats(S), f = S.tower; if (r() < play && R.odds(h, R.towerEnemy(f), 40) > .45 && R.fight(h, R.towerEnemy(f), r).win) { S.tower++; const w = R.towerReward(f); get({ ...w, item: w.item ? R.makeItem(w.tier, { r, rar: R.chestRarity(f % 10 ? 0 : 1, { r }) }) : null }, 1); } }
    smith(); if (S.coins > 700 && S.pet === 'egg') { S.coins -= 420; S.pet = 'dog'; }
    const h = R.heroStats(S), g = R.SLOT_KEYS.map(k => S.gear[k] ? R.itemLevel(S.gear[k]) + .5 * (S.up[k] || 0) : 0); out.level.push(h.level); out.tower.push(S.tower); out.gear.push(g.reduce((a, b) => a + b) / 10); out.worn.push(R.SLOT_KEYS.filter(k => S.gear[k]?.rar >= R.EPIC).length);
    if (log && (day < 9 || [10, 12, 14, 18, 21, 25, 30].includes(day) || day % 15 === 0)) console.log(`den ${String(day).padStart(3)} lv ${String(h.level).padStart(2)} útok ${h.atk} životy ${h.hp} obr ${Math.round(h.red * 100)} % | mapa ${R.topZone(S) + 1}/${S.world.prog[R.topZone(S)]} podz ${S.tower} zabito ${kills} (${Math.round(time / 60)} min) smrtí ${deaths} lekt ${potions} coiny ${S.coins | 0} mat ${S.mats[tierOf()]} | výbava ${(out.gear.at(-1)).toFixed(1)} (čeká ${R.gearAt(h.level).toFixed(1)}) ${R.SLOT_KEYS.map(k => S.gear[k] ? S.gear[k].tier + 'mopvEL'[S.gear[k].rar] + (S.up[k] || '') : '-').join(' ')}`);
  }
  return { ...out, S, deaths };
}
if (process.argv[1]?.endsWith('simulate.mjs')) for (const [label, o] of [['pilný (95 %), dovedný', { rate: .95, skill: 'dovedný' }], ['pilný (95 %)', { rate: .95 }], ['běžný (80 %)', { rate: .8 }], ['občasný (55 %)', { rate: .55, play: .7 }], ['skoro nic (20 %), dovedný', { rate: .2, skill: 'dovedný' }]]) {
  console.log('\n== ' + label); const q = run({ ...o, log: !!VERBOSE }), life = a => Math.round(100 * a[0] / (a[0] + a[1]));
  console.log('bossové (den/úroveň):', q.bosses.map((b, i) => `${i + 1}: ${b[0]}/${b[1]}`).join('  ') || 'žádný', '| tábory 1. mapy:', q.camps.filter(c => c[0] === 1).map(c => `${c[1]}: ${c[2]}/${c[3]}`).join('  '));
  console.log(`úroveň po 7/14/30/60 dnech ${[7, 14, 30, 60].map(d => q.level[d - 1]).join('/')}, podzemí ${[1, 7, 14, 30, 60].map(d => q.tower[d - 1]).join('/')}, smrtí ${q.deaths}, ze života XP ${life(q.src.xp)} % coiny ${life(q.src.coins)} %, první epický ${q.epic || '–'}. den, legendární ${q.legend || '–'}. den, epických na sobě po 14/30/60 dnech ${[14, 30, 60].map(d => q.worn[d - 1]).join('/')}`);
}
