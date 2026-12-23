// Čistá pravidla hry: žádné DOM, žádné ukládání. Dají se testovat v Node.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rngFrom = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
export const uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
/** 1 den, 2–4 dny, 5+ dní */
export const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;

// ---------- Den (nový den začíná ve 4:00, aby šlo odklikávat i po půlnoci) ----------
export const DAY_START = 4;
export const dayKey = (t = Date.now()) => { const d = new Date(t - DAY_START * 3600e3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const parseDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const dow = k => (parseDay(k).getDay() + 6) % 7; // 0 = pondělí
export const DAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];

// ---------- Vlastnosti hrdiny rostou podle druhu návyku ----------
export const ATTR = {
  sil: { name: 'Síla', from: 'sport a pohyb', color: '#f05444', gives: 'útok' },
  vit: { name: 'Vitalita', from: 'zdraví, jídlo a spánek', color: '#5ac54f', gives: 'životy' },
  mys: { name: 'Mysl', from: 'učení a čtení', color: '#4fa4f7', gives: 'kritické zásahy' },
  kaz: { name: 'Kázeň', from: 'práce a úklid', color: '#c28569', gives: 'obranu' },
  srd: { name: 'Srdce', from: 'lidé a klid v hlavě', color: '#f68fbe', gives: 'štěstí a coiny' },
};
export const attrLevel = p => Math.floor(Math.sqrt(p / 2));
export const attrNext = p => { const l = attrLevel(p) + 1; return { have: p - 2 * (l - 1) ** 2, need: 2 * l * l - 2 * (l - 1) ** 2 }; };

// ---------- Úrovně ----------
export const xpNeed = l => Math.round(40 * Math.pow(l, 1.25));
export const levelOf = xp => { let l = 1; while (xp >= xpNeed(l)) { xp -= xpNeed(l); l++; } return { level: l, have: Math.floor(xp), need: xpNeed(l) }; };
export const scale = l => 1 + 0.12 * (l - 1);

// ---------- Odměny za skutečný život ----------
export const ENERGY_MAX = 400;
export const DIFF = { 1: { name: 'Snadný', xp: 18, coins: 8, energy: 24 }, 2: { name: 'Střední', xp: 30, coins: 14, energy: 36 }, 3: { name: 'Těžký', xp: 50, coins: 24, energy: 56 } };
export const streakBonus = s => Math.min(0.5, s * 0.02);
export const FULL_REWARDS_PER_DAY = 12;
/** back = první úkol po nepovedeném dni, focus = splněno v soustředěném režimu, village = počet staveb */
export const BACK_BONUS = 0.5, FOCUS_BONUS = 0.2, VILLAGE_BONUS = 0.02;
export function habitReward({ diff, level, streak, onTime, photo, doneToday, back, focus, village = 0 }) {
  const d = DIFF[diff] || DIFF[2];
  const m = (1 + streakBonus(streak) + (onTime ? 0.25 : 0) + (photo ? 0.4 : 0) + (back ? BACK_BONUS : 0) + (focus ? FOCUS_BONUS : 0) + village * VILLAGE_BONUS) * (doneToday >= FULL_REWARDS_PER_DAY ? 0.25 : 1);
  return { xp: Math.round(d.xp * scale(level) * m), coins: Math.round(d.coins * scale(level) * m), energy: Math.round(d.energy * (doneToday >= FULL_REWARDS_PER_DAY ? 0.25 : 1)) + (photo ? 10 : 0), attr: (doneToday >= FULL_REWARDS_PER_DAY ? 0 : diff) + (photo ? 1 : 0) };
}
/** Den se počítá do série, když je splněno aspoň 60 % naplánovaných návyků. */
export const goodDay = (done, total) => total > 0 && done / total >= 0.6 - 1e-9;
export const CHESTS = [{ at: 0, name: 'Dřevěná truhla' }, { at: 0.5, name: 'Stříbrná truhla' }, { at: 1, name: 'Zlatá truhla' }];
export const chestReady = (i, done, total) => total > 0 && done > 0 && (i === 0 || done / total >= CHESTS[i].at - 1e-9);

// ---------- Hrdina ----------
export const SLOTS = { weapon: 'Zbraň', helm: 'Helma', armor: 'Zbroj', boots: 'Boty', amulet: 'Amulet' };
export const RAR = [
  { name: 'Obyčejný', color: '#a8a2a6', m: 1 }, { name: 'Neobvyklý', color: '#4db84a', m: 1.2 }, { name: 'Vzácný', color: '#3b8fe8', m: 1.45 },
  { name: 'Epický', color: '#a259d9', m: 1.75 }, { name: 'Legendární', color: '#f08a24', m: 2.15 }];
export const AFFIX = { ls: ['Krádež života', v => `+${v} % krádeže života`], coin: ['Hrabivost', v => `+${v} % coinů`], crit: ['Přesnost', v => `+${v} % kritického zásahu`], hp: ['Odolnost', v => `+${v} % životů`], atk: ['Zuřivost', v => `+${v} % útoku`] };
const F = (m, f, n) => [m, f, n];
const ADJ = [
  [F('Rezavý', 'Rezavá', 'Rezavé'), F('Otlučený', 'Otlučená', 'Otlučené'), F('Obnošený', 'Obnošená', 'Obnošené')],
  [F('Poctivý', 'Poctivá', 'Poctivé'), F('Ocelový', 'Ocelová', 'Ocelové'), F('Ranní', 'Ranní', 'Ranní')],
  [F('Runový', 'Runová', 'Runové'), F('Vytrvalý', 'Vytrvalá', 'Vytrvalé'), F('Stříbrný', 'Stříbrná', 'Stříbrné')],
  [F('Nezlomný', 'Nezlomná', 'Nezlomné'), F('Dračí', 'Dračí', 'Dračí'), F('Hvězdný', 'Hvězdná', 'Hvězdné')],
  [F('Legendární', 'Legendární', 'Legendární'), F('Úsvitový', 'Úsvitová', 'Úsvitové'), F('Božský', 'Božská', 'Božské')]];
const NOUN = {
  weapon: [['meč', 0, 'sword'], ['sekera', 1, 'axe'], ['kladivo', 2, 'hammer'], ['dýka', 1, 'dagger'], ['hůl', 1, 'staff']],
  helm: [['helma', 1, 'helm'], ['kápě', 1, 'helm'], ['přilba', 1, 'helm']],
  armor: [['zbroj', 1, 'armor'], ['kyrys', 0, 'armor'], ['plášť', 0, 'armor']],
  boots: [['boty', 2, 'boots'], ['holínky', 2, 'boots'], ['sandály', 2, 'boots']],
  amulet: [['amulet', 0, 'amulet'], ['medailon', 0, 'amulet'], ['talisman', 0, 'amulet']] };
const TAIL = { ls: 'upíra', coin: 'hrabivosti', crit: 'přesnosti', hp: 'odolnosti', atk: 'zuřivosti' };
export function rollRarity(r, luck = 0) {
  const x = r() / (1 + luck);
  return x < 0.01 ? 4 : x < 0.05 ? 3 : x < 0.18 ? 2 : x < 0.48 ? 1 : 0;
}
export function makeItem(ilvl, { r = Math.random, luck = 0, slot, rar } = {}) {
  slot ||= pick(Object.keys(SLOTS), r);
  rar ??= rollRarity(r, luck);
  const [noun, g, icon] = pick(NOUN[slot], r);
  const it = { id: uid(), slot, icon, rar, i: Math.max(1, Math.round(ilvl)), plus: 0 };
  let name = `${pick(ADJ[rar], r)[g]} ${noun}`;
  if (rar >= 2) {
    const k = pick(Object.keys(AFFIX), r);
    it.af = { [k]: Math.round((k === 'ls' ? 2 : k === 'coin' ? 12 : k === 'crit' ? 4 : 6) * (1 + (rar - 2) * 0.6)) };
    if (rar >= 3) name += ` ${TAIL[k]}`;
  }
  it.name = name;
  return it;
}
export function itemStats(it) {
  if (!it) return {};
  const m = RAR[it.rar].m * (1 + 0.07 * (it.plus || 0)), i = it.i;
  const s = { weapon: { atk: 3 + 1.9 * i }, helm: { hp: 6 + 4 * i, def: 2 + 0.9 * i }, armor: { hp: 10 + 7 * i, def: 4 + 1.8 * i }, boots: { hp: 4 + 3 * i, def: 2 + 0.8 * i }, amulet: { atk: 1 + 0.6 * i, luck: 6 } }[it.slot];
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Math.round(v * m)]));
}
export const itemScore = it => { const s = itemStats(it); return Math.round((s.atk || 0) * 3 + (s.hp || 0) * 0.5 + (s.def || 0) * 1 + (s.luck || 0) + Object.keys(it?.af || {}).length * 6 * (it ? it.rar : 0)); };
export const upgradeCost = it => Math.round(14 * (1 + 0.35 * it.i) * (1 + 0.5 * it.rar) * Math.pow(1.35, it.plus || 0));
export const sellPrice = it => Math.round((4 + it.i * 2.2) * (1 + it.rar) * (1 + 0.15 * (it.plus || 0)));
export const buyPrice = it => Math.round(sellPrice(it) * 6);
export const MAX_PLUS = 15;

export function heroStats(S) {
  const L = levelOf(S.xp).level, a = Object.fromEntries(Object.keys(ATTR).map(k => [k, attrLevel(S.attr[k] || 0)]));
  const t = { atk: 0, hp: 0, def: 0, luck: 0 }, af = { ls: 0, coin: 0, crit: 0, hp: 0, atk: 0 };
  for (const it of Object.values(S.gear)) { for (const [k, v] of Object.entries(itemStats(it))) t[k] += v; for (const [k, v] of Object.entries(it?.af || {})) af[k] += v; }
  const defP = t.def * (1 + 0.04 * a.kaz) + 3 * a.kaz;
  return {
    level: L, attr: a,
    atk: Math.round((5 + 1.6 * L + t.atk) * (1 + 0.04 * a.sil) * (1 + af.atk / 100)),
    hp: Math.round((80 + 14 * L + t.hp) * (1 + 0.04 * a.vit) * (1 + af.hp / 100)),
    crit: clamp(0.05 + 0.01 * a.mys + af.crit / 100, 0, 0.7), critDmg: 1.8 + 0.04 * a.mys,
    def: clamp(defP / (defP + 60 + 7 * L), 0, 0.7), luck: 0.04 * a.srd + t.luck / 100, coin: 1 + 0.03 * a.srd + af.coin / 100, ls: af.ls / 100,
  };
}
export const power = s => Math.round(Math.sqrt(s.atk * (1 + s.crit * (s.critDmg - 1)) * s.hp / (1 - s.def)) * (1 + s.ls));

// ---------- Mazlíček ----------
export const PET = [{ days: 0, name: 'Vejce', next: 3 }, { days: 3, name: 'Jiskřička', next: 10 }, { days: 10, name: 'Jiskra', next: 30 }, { days: 30, name: 'Plamenka', next: 66 }, { days: 66, name: 'Fénix', next: null }];
export const petStage = goodDays => PET.findLastIndex(p => goodDays >= p.days);
export const petDmg = st => [0, 0.2, 0.3, 0.4, 0.55][st];

// ---------- Oblasti a příšery ----------
export const ZONES = [
  { name: 'Slunná louka', lv: [1, 3], key: 4, mobs: ['hare', 'goose', 'fox'], boss: 'boar' },
  { name: 'Šeptavý les', lv: [4, 7], key: 16, mobs: ['wolf', 'shroom', 'spider'], boss: 'bear' },
  { name: 'Blátivá bažina', lv: [8, 11], key: 36, mobs: ['frog', 'snake', 'wisp'], boss: 'vodnik' },
  { name: 'Krystalové jeskyně', lv: [12, 15], key: 62, mobs: ['bat', 'goblin', 'golem'], boss: 'dwarf' },
  { name: 'Žhavá poušť', lv: [16, 20], key: 95, mobs: ['scorpion', 'cobra', 'mummy'], boss: 'pharaoh' },
  { name: 'Ledové štíty', lv: [21, 25], key: 135, mobs: ['icewolf', 'snowman', 'iceghost'], boss: 'queen' },
  { name: 'Sopečná pustina', lv: [26, 31], key: 180, mobs: ['fireslime', 'imp', 'lavagolem'], boss: 'dragon' },
  { name: 'Hrad Prokrastinace', lv: [32, 38], key: 230, mobs: ['skeleton', 'lady', 'knight'], boss: 'lenora' },
];
// g: rod pro přídavná jména (0 m, 1 f, 2 n), ai: calm = brání se, až když ho praštíš
export const MOBS = {
  hare: { name: 'Zajíc', g: 0, hp: .7, dmg: .5, spd: 46, ai: 'calm' }, goose: { name: 'Naštvaná husa', g: 1, hp: .9, dmg: .8, spd: 38, ai: 'melee' }, fox: { name: 'Liška', g: 1, hp: 1, dmg: .9, spd: 48, ai: 'calm' },
  wolf: { name: 'Vlk', g: 0, hp: 1, dmg: 1, spd: 52, ai: 'melee' }, shroom: { name: 'Muchomůrka', g: 1, hp: 1.3, dmg: .8, spd: 22, ai: 'ranged' }, spider: { name: 'Pavouk', g: 0, hp: .8, dmg: 1.1, spd: 50, ai: 'melee' },
  frog: { name: 'Ropucha', g: 1, hp: 1.1, dmg: .9, spd: 40, ai: 'melee' }, snake: { name: 'Užovka', g: 1, hp: .8, dmg: 1.2, spd: 46, ai: 'melee' }, wisp: { name: 'Bludička', g: 1, hp: .7, dmg: 1, spd: 34, ai: 'ranged' },
  bat: { name: 'Netopýr', g: 0, hp: .7, dmg: 1, spd: 62, ai: 'melee' }, goblin: { name: 'Skřet', g: 0, hp: 1, dmg: 1.1, spd: 44, ai: 'melee' }, golem: { name: 'Krystalový golem', g: 0, hp: 1.8, dmg: 1.2, spd: 22, ai: 'melee' },
  scorpion: { name: 'Štír', g: 0, hp: 1.1, dmg: 1.2, spd: 42, ai: 'melee' }, cobra: { name: 'Kobra', g: 1, hp: .8, dmg: 1.2, spd: 34, ai: 'ranged' }, mummy: { name: 'Mumie', g: 1, hp: 1.6, dmg: 1.1, spd: 26, ai: 'melee' },
  icewolf: { name: 'Sněžný vlk', g: 0, hp: 1, dmg: 1.2, spd: 56, ai: 'melee' }, snowman: { name: 'Zlý sněhulák', g: 0, hp: 1.3, dmg: 1, spd: 24, ai: 'ranged' }, iceghost: { name: 'Ledový duch', g: 0, hp: .9, dmg: 1.2, spd: 44, ai: 'melee' },
  fireslime: { name: 'Ohnivý sliz', g: 0, hp: 1.2, dmg: 1.1, spd: 36, ai: 'melee' }, imp: { name: 'Čertík', g: 0, hp: .8, dmg: 1.1, spd: 44, ai: 'ranged' }, lavagolem: { name: 'Lávový golem', g: 0, hp: 1.9, dmg: 1.4, spd: 22, ai: 'melee' },
  skeleton: { name: 'Kostlivec', g: 0, hp: 1, dmg: 1.2, spd: 34, ai: 'ranged' }, lady: { name: 'Bílá paní', g: 1, hp: 1.1, dmg: 1.3, spd: 46, ai: 'melee' }, knight: { name: 'Temný rytíř', g: 0, hp: 1.7, dmg: 1.4, spd: 36, ai: 'melee' },
};
// Bossové jsou zosobněné zlozvyky.
export const BOSSES = {
  boar: { name: 'Kanec Zítrák', vice: 'odkládání na zítra', say: 'Zítra! Vždycky zítra!', end: 'Tak dobře… uděláme to dneska.', atk: ['charge'] },
  bear: { name: 'Medvěd Peřiňák', vice: 'věčné přispávání', say: 'Ještě pět minut…', end: 'No jo, už vstávám.', atk: ['slam'] },
  vodnik: { name: 'Vodník Scrollník', vice: 'nekonečné scrollování', say: 'Jen jedno video, a pak půjdu.', end: 'Baterka… mi… dochází…', atk: ['burst'] },
  dwarf: { name: 'Král Nepořád', vice: 'nepořádek', say: 'Kdo by to uklízel? Stejně se to zašpiní!', end: 'Fajn. Kde máš koště?', atk: ['slam', 'summon'] },
  pharaoh: { name: 'Faraon Cukrmon', vice: 'sladké pokušení', say: 'Jedna sušenka ještě nikoho nezabila.', end: 'Aspoň tu bonboniéru mi nech.', atk: ['burst', 'charge'] },
  queen: { name: 'Královna Výmluva', vice: 'výmluvy', say: 'Dneska je moc zima. A taky vítr. A středa.', end: 'Už mě… žádná… nenapadá.', atk: ['burst', 'slam'] },
  dragon: { name: 'Drak Vztekloun', vice: 'vztek a stres', say: 'VŠECHNO JE ŠPATNĚ!', end: 'Uf. Hluboký nádech.', atk: ['charge', 'burst', 'summon'] },
  lenora: { name: 'Lenora, paní Prokrastinace', vice: 'prokrastinace sama', say: 'Lehni si. Svět počká.', end: 'Ty ses… opravdu… nevzdal…', atk: ['slam', 'burst', 'charge', 'summon'] },
};
export const DAILY = [
  ['Pondělní Mrzout', 'bear', 'Víkend měl být delší.'], ['Úterní Únava', 'queen', 'Kafe už nepomáhá, co?'], ['Středeční Stres', 'dragon', 'Nestíháš! Nestíháš!'], ['Čtvrteční Chaos', 'dwarf', 'Kam jsem to jen dal…'],
  ['Páteční Pokušení', 'pharaoh', 'Pro dnešek už stačilo.'], ['Sobotní Lenoch', 'boar', 'Gauč volá tvoje jméno.'], ['Nedělní Nuda', 'vodnik', 'Ještě jeden díl. A další.']];
// Po poražení Lenory jde svět začít znovu v těžší podobě (Noční můra).
export const NG_LV = 38;
export const zoneLv = (z, ng = 0) => ZONES[z].lv.map(l => l + ng * NG_LV);
export const zoneKey = (z, ng = 0) => ZONES[z].key + ng * 230;
export const mobStats = lv => ({ hp: 20 + 13 * lv + 1.15 * lv * lv, dmg: 4 + 2.6 * lv + 0.1 * lv * lv });
export const mobXp = lv => 0.38 * scale(lv);
export const mobCoins = lv => 0.6 + 0.23 * lv;
export const bossStats = lv => { const m = mobStats(lv); return { hp: m.hp * 13, dmg: m.dmg * 1.3 }; };
export const zoneBossLevel = (z, ng = 0) => ZONES[z].lv[1] + 1 + ng * NG_LV;
export const bossCoins = (z, ng = 0) => Math.round(120 * scale(zoneBossLevel(z, ng)));

// ---------- Automatický souboj (podzemí, denní boss, přátelé) ----------
export function fight(A, B, r = Math.random) {
  const log = []; const hp = [A.hp, B.hp], who = [A, B]; let t = r() < 0.5 + (A.first || 0) ? 0 : 1;
  for (let n = 0; n < 80 && hp[0] > 0 && hp[1] > 0; n++, t = 1 - t) {
    const a = who[t], d = who[1 - t];
    if (r() < 0.05) { log.push({ t, miss: 1, hp: [...hp] }); continue; }
    const c = r() < (a.crit || 0.05);
    const dmg = Math.max(1, Math.round(a.atk * (0.85 + r() * 0.3) * (c ? a.critDmg || 1.8 : 1) * (1 - (d.def || 0)) * (1 + Math.max(0, n - 30) * 0.05)));
    hp[1 - t] = Math.max(0, hp[1 - t] - dmg);
    const heal = a.ls ? Math.round(dmg * a.ls) : 0; hp[t] = Math.min(who[t].hp, hp[t] + heal);
    log.push({ t, dmg, c, heal, hp: [...hp] });
  }
  return { win: hp[1] <= 0 || (hp[0] > 0 && hp[0] / A.hp > hp[1] / B.hp), log };
}
export const TOWER_COST = 20;
export function towerEnemy(f) {
  const boss = f % 10 === 0, z = Math.min(7, Math.floor((f - 1) / 10)), lv = 1 + (f - 1) * 0.62, m = mobStats(lv), Z = ZONES[z];
  const id = boss ? Z.boss : Z.mobs[(f * 7) % 3];
  const k = boss ? 1.35 : 1;
  return { id, boss, zone: z, lv: Math.round(lv), name: boss ? `Ozvěna: ${BOSSES[id].name}` : MOBS[id].name, hp: Math.round(m.hp * 2.3 * k), atk: Math.round(m.dmg * 1.05 * k), crit: 0.08, critDmg: 1.7, def: 0.05 };
}
export const towerReward = f => ({ coins: Math.round((f % 10 === 0 ? 60 : 16) * scale(1 + f * 0.6)), xp: Math.round((f % 10 === 0 ? 24 : 7) * scale(1 + f * 0.6)), item: f % 5 === 0 });
export function dailyBoss(day, level, easy) {
  const [name, id, say] = DAILY[dow(day)], m = mobStats(level);
  return { id, name, say, boss: true, lv: level, hp: Math.round(m.hp * (easy ? 1.15 : 3.2)), atk: Math.round(m.dmg * (easy ? .55 : 1.15)), crit: 0.08, critDmg: 1.7, def: 0.05 };
}
export const dailyReward = level => ({ coins: Math.round(70 * scale(level)), xp: Math.round(45 * scale(level)) });

// ---------- Úkoly ve hře ----------
export const QUESTS = [
  { id: 'kill', text: n => `Poraz ${plural(n, 'příšeru', 'příšery', 'příšer')} ve světě`, n: [30, 60] },
  { id: 'coins', text: n => `Posbírej ${n} coinů ve světě`, n: [30, 60], sc: 1 },
  { id: 'elite', text: n => `Poraz ${plural(n, 'zlatou příšeru', 'zlaté příšery', 'zlatých příšer')}`, n: [1, 2] },
  { id: 'tower', text: n => `Vyhraj ${plural(n, 'souboj', 'souboje', 'soubojů')} v podzemí`, n: [1, 3] },
  { id: 'upgrade', text: n => `Vylepši vybavení ${n}× u kováře`, n: [1, 2] },
  { id: 'photo', text: n => `Vyfoť ${plural(n, 'splněný úkol', 'splněné úkoly', 'splněných úkolů')}`, n: [1, 2] },
  { id: 'ontime', text: n => `Splň ${plural(n, 'úkol', 'úkoly', 'úkolů')} včas`, n: [1, 1], need: S => S.habits.some(h => h.from) },
];
export function rollQuests(day, S) {
  const r = rngFrom(hash('q' + day)), L = levelOf(S.xp).level, pool = QUESTS.filter(q => !q.need || q.need(S)), out = [];
  while (out.length < 3 && pool.length) {
    const q = pool.splice(Math.floor(r() * pool.length), 1)[0];
    let n = Math.round(q.n[0] + r() * (q.n[1] - q.n[0])); if (q.sc) n = Math.round(n * scale(L) / 5) * 5;
    out.push({ id: q.id, n, have: 0, claimed: false, coins: Math.round(30 * scale(L)), energy: 20 });
  }
  return out;
}
export const questText = q => QUESTS.find(x => x.id === q.id).text(q.n);

// ---------- Úspěchy ----------
export const ACH = [
  ['first', 'První krok', 'Splň první návyk', S => S.stats.done >= 1], ['h25', 'Rozjezd', 'Splň 25 návyků', S => S.stats.done >= 25], ['h100', 'Stovka', 'Splň 100 návyků', S => S.stats.done >= 100],
  ['h500', 'Stroj', 'Splň 500 návyků', S => S.stats.done >= 500], ['s3', 'Zahřátí', 'Série 3 dny', S => S.best >= 3], ['s7', 'Týden v kuse', 'Série 7 dní', S => S.best >= 7],
  ['s21', 'Zvyk je na světě', 'Série 21 dní', S => S.best >= 21], ['s66', 'Druhá přirozenost', 'Série 66 dní', S => S.best >= 66], ['p1', 'Perfektní den', 'Splň všechno za jeden den', S => S.stats.perfect >= 1],
  ['p10', 'Desetkrát perfektně', '10 perfektních dnů', S => S.stats.perfect >= 10], ['f1', 'Důkaz místo slibů', 'Vyfoť splněný úkol', S => S.stats.photos >= 1], ['f30', 'Kronikář', '30 fotek v kronice', S => S.stats.photos >= 30],
  ['k100', 'Lovec', 'Poraz 100 příšer', S => S.stats.kills >= 100], ['k1000', 'Postrach kraje', 'Poraz 1000 příšer', S => S.stats.kills >= 1000], ['b1', 'Konec odkládání', 'Poraz Kance Zítráka', S => !!S.world.bosses[0]],
  ['b4', 'V půlce cesty', 'Poraz 4 bosse', S => S.world.bosses.filter(Boolean).length >= 4], ['b8', 'Konec prokrastinace', 'Poraz Lenoru', S => !!S.world.bosses[7]], ['t10', 'Pod zemí', '10. patro podzemí', S => S.tower > 10],
  ['t40', 'Hluboko pod zemí', '40. patro podzemí', S => S.tower > 40], ['leg', 'Legenda', 'Získej legendární předmět', S => !!S.stats.legend], ['duel', 'Přátelské klání', 'Vyhraj souboj s kamarádem', S => S.stats.duels >= 1],
  ['back', 'Zpátky v sedle', 'Splň úkol hned po nepovedeném dni', S => !!S.stats.back], ['vow', 'Slovo hrdiny', 'Dodrž slib', S => !!S.stats.vows], ['med', 'Mistr řemesla', 'Získej u návyku zlatou medaili', S => S.habits.some(h => h.medal >= 2)],
  ['focus', 'Hluboký ponor', 'Dokonči 10 soustředění', S => S.stats.focus >= 10], ['vil', 'Stavitel', 'Postav celou vesnici', S => Object.keys(S.village).length >= 8], ['bst', 'Přírodopisec', 'Splň 8 karet v bestiáři', S => cards(S) >= 8], ['bst2', 'Kompletní bestiář', 'Splň všech 24 karet', S => cards(S) >= 24], ['ng', 'Noční můra', 'Začni svět znovu, těžší', S => S.world.ng >= 1],
];

// ---------- První kroky: jeden úkol po druhém, ať nováčka hra nezahltí ----------
export const GUIDE = [
  ['Splň první návyk a rozdělej oheň', S => S.stats.done >= 1, 'dnes'], ['Otevři dřevěnou truhlu nad seznamem návyků', S => !!S.seen.chest, 'dnes'],
  ['Vydej se do světa a poraz 3 příšery', S => S.stats.kills >= 3, 'svet'], ['Nasaď si zbraň z batohu', S => !!S.gear.weapon, 'hrdina'],
  ['Vylepši něco u kováře', S => !!S.seen.smith, 'hrdina'], ['Vyhraj první patro podzemí', S => S.tower > 1, 'souboje'], ['Postav ve vesnici první stavbu', S => Object.keys(S.village).length > 0, 'vesnice'],
  ['Splň všechny dnešní návyky a poraz denního bosse', S => !!S.seen.daily, 'souboje'], ['Poraz Kance Zítráka na konci Slunné louky', S => !!S.world.bosses[0] || !!S.world.ng, 'svet'],
];

// ---------- Bestiář: 25 poražených kusů = splněná karta ----------
export const CARD = 25;
export const cards = S => Object.values(S.stats.mobs || {}).filter(n => n >= CARD).length;

// ---------- Vesnice: kam jdou coiny a proč se vracet ----------
export const VILLAGE = [
  { id: 'bench', name: 'Lavička u ohně', text: 'Ať je kde vydechnout.', cost: 60, key: 3 }, { id: 'flags', name: 'Slavnostní praporky', text: 'Každý splněný den je svátek.', cost: 150, key: 10 },
  { id: 'lamps', name: 'Lucerny', text: 'Po setmění svítí na cestu.', cost: 280, key: 20 }, { id: 'well', name: 'Studna', text: 'Připomene ti pít vodu.', cost: 480, key: 35 },
  { id: 'garden', name: 'Zahrádka', text: 'Roste pomalu a každý den. Jako ty.', cost: 750, key: 55 }, { id: 'mill', name: 'Větrný mlýn', text: 'Točí se, i když zrovna odpočíváš.', cost: 1300, key: 80 },
  { id: 'tower', name: 'Hodinová věž', text: 'Ukazuje skutečný čas.', cost: 2400, key: 120 }, { id: 'statue', name: 'Socha hrdiny', text: 'Vypadá povědomě, že?', cost: 4500, key: 180 },
];

// ---------- Pokrývky hlavy: odměna, která je vidět ----------
export const HATS = [
  { id: 'santa', name: 'Vánoční čepice', how: 'Rozbal dárek pod stromečkem.', f: S => Object.keys(S.seen).some(k => k.startsWith('gift')) }, { id: 'straw', name: 'Slamák', how: 'Drž sérii 7 dní.', f: S => S.best >= 7 },
  { id: 'cat', name: 'Kočičí uši', how: 'Splň 50 úkolů.', f: S => S.stats.done >= 50 }, { id: 'wizard', name: 'Kouzelnický klobouk', how: 'Vyfoť 20 důkazů.', f: S => S.stats.photos >= 20 },
  { id: 'horns', name: 'Přilba s rohy', how: 'Poraz 4 bosse.', f: S => S.world.bosses.filter(Boolean).length >= 4 || S.world.ng > 0 }, { id: 'crown', name: 'Koruna', how: 'Drž sérii 66 dní.', f: S => S.best >= 66 }, { id: 'fire', name: 'Ohnivá koruna', how: 'Poraz Lenoru, paní Prokrastinace.', f: S => !!S.world.bosses[7] || S.world.ng > 0 },
];

// ---------- Medaile za vytrvalost u jednoho návyku ----------
export const MEDALS = [[7, 'Bronzová medaile'], [21, 'Stříbrná medaile'], [66, 'Zlatá medaile'], [150, 'Diamantová medaile']];
export const medalOf = n => MEDALS.findLastIndex(m => n >= m[0]);

// ---------- Slib: dobrovolná sázka na vlastní sérii ----------
export const VOWS = { 7: { bet: 60, rar: 1 }, 14: { bet: 100, rar: 2 }, 30: { bet: 180, rar: 3 } };
export const vowBet = (days, level) => Math.round(VOWS[days].bet * scale(level));

// ---------- Kód hrdiny pro přátele ----------
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
export function heroCode(S) {
  const h = heroStats(S), body = b64(JSON.stringify([1, S.name, h.level, h.atk, h.hp, +h.crit.toFixed(3), +h.critDmg.toFixed(2), +h.def.toFixed(3), +h.ls.toFixed(3), S.look, S.streak, S.gear.helm ? S.gear.helm.rar : -1, S.gear.armor ? S.gear.armor.rar : -1, S.gear.weapon ? S.gear.weapon.icon : 'sword', petStage(S.stats.good)]));
  return `HD1.${body}.${(hash(body) % 46656).toString(36)}`;
}
export function readCode(code) {
  const m = String(code).match(/HD1\.([\w-]+)\.([0-9a-z]{1,3})/); if (!m || (hash(m[1]) % 46656).toString(36) !== m[2]) return null;
  try {
    const a = JSON.parse(unb64(m[1])); const n = (v, lo, hi) => { v = Number(v); if (!Number.isFinite(v)) throw 0; return clamp(v, lo, hi); };
    const L = a[9] || {};
    return { name: String(a[1]).slice(0, 16), level: n(a[2], 1, 999), atk: n(a[3], 1, 1e6), hp: n(a[4], 1, 1e7), crit: n(a[5], 0, .7), critDmg: n(a[6], 1, 6), def: n(a[7], 0, .7), ls: n(a[8], 0, .6), look: { hair: n(L.hair || 0, 0, 9) | 0, skin: n(L.skin || 0, 0, 9) | 0, cloth: n(L.cloth || 0, 0, 9) | 0, long: L.long ? 1 : 0, hat: HATS.some(h => h.id === L.hat) ? L.hat : '' }, streak: n(a[10], 0, 99999), helm: n(a[11], -1, 4) | 0, armor: n(a[12], -1, 4) | 0, weapon: ['sword', 'axe', 'hammer', 'dagger', 'staff'].includes(a[13]) ? a[13] : 'sword', pet: n(a[14], 0, 4) | 0 };
  } catch { return null; }
}

// ---------- Šablony návyků ----------
// [název, ikona, vlastnost, obtížnost, od, do, počet]
export const TEMPLATES = [
  ['Ustlat postel', 'bed', 'kaz', 1, '06:00', '10:00'], ['Vypít 6 sklenic vody', 'water', 'vit', 1, , , 6], ['Cvičit 20 minut', 'gym', 'sil', 3], ['Projít se venku', 'walk', 'sil', 2],
  ['Číst 10 stránek', 'book', 'mys', 2], ['Učit se jazyk', 'lang', 'mys', 2], ['Zdravé jídlo', 'food', 'vit', 2], ['Uklidit 10 minut', 'broom', 'kaz', 2],
  ['Hodina soustředěné práce', 'work', 'kaz', 3], ['Hodina bez telefonu', 'nophone', 'srd', 2], ['Meditace nebo dýchání', 'calm', 'srd', 1], ['Ozvat se blízkým', 'people', 'srd', 1],
  ['Napsat si deník', 'pen', 'mys', 1], ['Vyčistit zuby večer', 'tooth', 'vit', 1, '20:00', '23:59'], ['Být v posteli do 23:00', 'moon', 'vit', 2, '21:00', '23:00'], ['Studená sprcha', 'shower', 'sil', 2],
];
export const inWindow = (h, d = new Date()) => { if (!h.from || !h.to) return false; const m = d.getHours() * 60 + d.getMinutes(), p = s => { const [a, b] = s.split(':').map(Number); return a * 60 + b; }; const a = p(h.from), b = p(h.to); return a <= b ? m >= a && m <= b : m >= a || m <= b; };
