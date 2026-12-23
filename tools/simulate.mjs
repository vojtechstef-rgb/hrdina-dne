// Simulace postupu: kolik XP přijde ze života a kolik z farmení, kdy padají bossové a jak hluboko se dostane podzemí.
import * as R from '../js/rules.js';
const days = 60, habits = [1, 1, 2, 2, 3, 2], cats = ['kaz', 'vit', 'mys', 'sil', 'sil', 'srd'];
for (const [label, rate, play] of [['pilný hráč (90 %, hraje vše)', .9, 1], ['průměr (70 %, hraje půlku)', .7, .5], ['jen farmí (20 % úkolů)', .2, 1]]) {
  const r = R.rngFrom(7), S = { xp: 0, coins: 30, attr: { sil: 0, vit: 0, mys: 0, kaz: 0, srd: 0 }, gear: {}, streak: 0 }; let dw = 0, dt = 0, done = 0, tower = 1, zone = 0, life = 0, farm = 0, en = 40; const out = [];
  const take = it => { if (R.itemScore(it) > R.itemScore(S.gear[it.slot])) S.gear[it.slot] = it; else S.coins += R.sellPrice(it); };
  for (let d = 1; d <= days; d++) {
    let n = 0; habits.forEach((df, i) => { if (r() < rate) { const w = R.habitReward({ diff: df, level: R.levelOf(S.xp).level, streak: S.streak, onTime: false, photo: r() < .3, doneToday: n }); S.xp += w.xp; life += w.xp; S.coins += w.coins; en = Math.min(200, en + w.energy); S.attr[cats[i]] += w.attr; n++; done++; } });
    let L = R.levelOf(S.xp).level, s = R.scale(L);
    if (n) { S.coins += 12 * s; en += 8; } if (n >= 3) { S.coins += 28 * s; en += 12; } if (n === 6) { S.coins += 50 * s; en += 25; S.xp += 25 * s; life += 25 * s; take(R.makeItem(L + 1, { r, luck: 1.5 })); }
    S.streak = R.goodDay(n, 6) ? S.streak + 1 : 0; en = Math.min(200, en);
    let h = R.heroStats(S);
    if (n === 6) { const b = R.dailyBoss('2026-12-' + String(1 + d % 28).padStart(2, '0'), h.level); dt++; if (R.fight(h, b, r).win) { dw++; const w = R.dailyReward(h.level); S.xp += w.xp; life += w.xp; S.coins += w.coins; take(R.makeItem(L + 1, { r, luck: 1 })); } }
    let budget = Math.floor(en * play); en -= budget;
    for (let t = 0; t < 4 && budget >= 10; t++) { budget -= 10; h = R.heroStats(S); if (R.fight(h, R.towerEnemy(tower), r).win) { const w = R.towerReward(tower); S.xp += w.xp; farm += w.xp; S.coins += w.coins; if (w.item) take(R.makeItem(1 + tower * .62, { r, luck: 1 })); tower++; } else break; }
    while (budget-- > 0) { const [a, b] = R.ZONES[zone].lv, lv = a + Math.floor(r() * (b - a + 1)); S.xp += R.mobXp(lv); farm += R.mobXp(lv); S.coins += R.mobCoins(lv) * h.coin; if (r() < .035) take(R.makeItem(lv, { r, luck: h.luck })); }
    for (let g = 0; g < 40; g++) { const it = Object.values(S.gear).filter(x => x && x.plus < R.MAX_PLUS).sort((a, b) => R.upgradeCost(a) - R.upgradeCost(b))[0]; if (!it || S.coins < R.upgradeCost(it) * 1.3) break; S.coins -= R.upgradeCost(it); it.plus++; }
    h = R.heroStats(S);
    while (zone < 8 && done >= R.ZONES[zone].key) { const b = R.bossStats(R.zoneBossLevel(zone)); const ttk = b.hp / (h.atk * (1 + h.crit * (h.critDmg - 1)) * 2.4), hits = h.hp / (b.dmg * (1 - h.def)); if (ttk < 75 && hits > 4) { out.push(`boss${zone + 1}: den ${d} (lv ${h.level}, ${ttk.toFixed(0)} s)`); S.coins += R.bossCoins(zone); take(R.makeItem(R.zoneBossLevel(zone) + 1, { r, luck: 2, rar: 2 })); if (zone < 7) zone++; else { zone = 7; break; } } else break; if (out.length > 8) break; }
    if ([1, 2, 3, 5, 7, 14, 21, 30, 45, 60].includes(d)) { const z = R.ZONES[zone], m = R.mobStats(z.lv[0]); console.log(`${label.slice(0, 10)} d${d}: lv ${h.level} atk ${h.atk} hp ${h.hp} def ${h.def.toFixed(2)} zóna ${zone + 1} podzemí ${tower} úderů na příšeru ${(m.hp / h.atk).toFixed(1)} přežije ${(h.hp / m.dmg / (1 - h.def)).toFixed(0)} coiny ${S.coins | 0}`); }
  }
  console.log(label, '→ XP ze života', Math.round(100 * life / (life + farm)) + ' %', `denní boss ${dw}/${dt}`, out.slice(0, 8).join(' | '), '\n');
}
