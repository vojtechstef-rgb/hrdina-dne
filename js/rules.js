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
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayKey = (t = Date.now()) => ymd(new Date(t - DAY_START * 3600e3));
export const parseDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return ymd(d); };
export const dow = k => (parseDay(k).getDay() + 6) % 7; // 0 = pondělí
export const DAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];

// ---------- Úrovně ----------
/** Do desáté úrovně jde růst rychle, pak se ustálí zhruba na jedné úrovni za dva dny. */
export const xpNeed = l => l < 10 ? 60 + 27 * (l - 1) : 303 + 8 * (l - 10);
export const levelOf = xp => { let l = 1; while (xp >= xpNeed(l)) { xp -= xpNeed(l); l++; } return { level: l, have: Math.floor(xp), need: xpNeed(l) }; };
export const xpTotal = level => { let s = 0; for (let l = 1; l < level; l++) s += xpNeed(l); return s; };
/** Ceny i výdělky rostou stejným tempem, takže coin má pořád podobnou hodnotu. */
export const coinScale = l => 1 + 0.04 * (l - 1);

// ---------- Vlastnosti: s každou úrovní +1 ke všem, úkoly přidávají trénink navíc ----------
export const ATTR = {
  sil: { name: 'Síla', stat: 'atk', icon: 'sword', color: '#f05444', from: 'sport a pohyb' },
  vit: { name: 'Výdrž', stat: 'hp', icon: 'heart', color: '#5ac54f', from: 'zdraví, jídlo a spánek' },
  kaz: { name: 'Odolnost', stat: 'def', icon: 'shield', color: '#c28569', from: 'práce a úklid' },
  mys: { name: 'Bystrost', stat: 'crit', icon: 'crit', color: '#4fa4f7', from: 'učení a čtení' },
  srd: { name: 'Štěstí', stat: 'luck', icon: 'clover', color: '#f68fbe', from: 'lidé a pohoda' },
};
export const TRAIN = 10;
export const training = p => ({ plus: Math.floor(p / TRAIN), have: p % TRAIN, need: TRAIN });
export const STAT = {
  atk: { name: 'Útok', icon: 'sword' }, hp: { name: 'Životy', icon: 'heart' }, def: { name: 'Obrana', icon: 'shield' },
  crit: { name: 'Kritický zásah', short: 'Kritický', icon: 'crit', pct: 1 }, luck: { name: 'Štěstí', icon: 'clover', pct: 1 },
};
export const statText = (k, v) => `${STAT[k].pct ? Math.round(v * 10) / 10 : Math.round(v)}`.replace('.', ',') + (STAT[k].pct ? ' %' : '');

// ---------- Odměny za skutečný život ----------
export const DIFF = { 1: { name: 'Lehký', xp: 12, coins: 6, potions: 1 }, 2: { name: 'Střední', xp: 20, coins: 10, potions: 1 }, 3: { name: 'Těžký', xp: 32, coins: 16, potions: 2 } };
export const streakBonus = s => Math.min(0.3, s * 0.02);
export const FULL_REWARDS_PER_DAY = 8;
export const BONUS = { back: 0.5, onTime: 0.2, photo: 0.2, focus: 0.2 };
/** back = první úkol po nepovedeném dni, focus = splněno s časovačem */
export function taskReward({ diff, level, streak = 0, onTime, photo, doneToday = 0, back, focus }) {
  const d = DIFF[diff] || DIFF[2], over = doneToday >= FULL_REWARDS_PER_DAY;
  const m = (1 + streakBonus(streak) + (onTime ? BONUS.onTime : 0) + (photo ? BONUS.photo : 0) + (back ? BONUS.back : 0) + (focus ? BONUS.focus : 0)) * (over ? 0.25 : 1);
  return { xp: Math.round(d.xp * m), coins: Math.round(d.coins * coinScale(level) * m), potions: over ? 0 : d.potions, attr: over ? 0 : diff };
}
/** Den se počítá do série, když je splněno aspoň 60 % úkolů. */
export const GOOD = 0.6;
export const goodDay = (done, total) => total > 0 && done / total >= GOOD - 1e-9;
export const needForGood = total => Math.ceil(total * GOOD - 1e-9);

// ---------- Výbava ----------
// Každé místo má jednu jasnou hodnotu. w = jaký podíl z ní dává.
export const SLOTS = {
  weapon: { name: 'Zbraň', stat: 'atk', w: .55, size: 1.3 }, shield: { name: 'Štít', stat: 'def', w: .35, size: 1.1 },
  gloves: { name: 'Rukavice', stat: 'atk', w: .2, size: .7 }, ring: { name: 'Prsten', stat: 'atk', w: .25, size: 1 }, amulet: { name: 'Amulet', stat: 'crit', w: 1, size: 1 },
  helm: { name: 'Helma', stat: 'hp', w: .45, size: .9 }, armor: { name: 'Zbroj', stat: 'def', w: .4, size: 1.3 },
  belt: { name: 'Opasek', stat: 'hp', w: .55, size: .8 }, boots: { name: 'Boty', stat: 'def', w: .25, size: .8 }, talisman: { name: 'Talisman', stat: 'luck', w: 1, size: 1 },
};
export const SLOT_KEYS = Object.keys(SLOTS);
const F = (m, f, n) => [m, f, n];
// Materiál patří k mapě: na louce se sbírá dřevo, v lese měď… ilvl = síla základního kusu, lv = od které úrovně ho hrdina unese.
export const TIERS = [
  { adj: F('Starý', 'Stará', 'Staré'), mat: '', ilvl: 1, lv: 1 },
  { adj: F('Dřevěný', 'Dřevěná', 'Dřevěné'), mat: 'Dřevo', ilvl: 6, lv: 1 }, { adj: F('Měděný', 'Měděná', 'Měděné'), mat: 'Měď', ilvl: 14, lv: 10 },
  { adj: F('Železný', 'Železná', 'Železné'), mat: 'Železo', ilvl: 21, lv: 17 }, { adj: F('Krystalový', 'Krystalová', 'Krystalové'), mat: 'Krystal', ilvl: 28, lv: 24 },
  { adj: F('Zlatý', 'Zlatá', 'Zlaté'), mat: 'Zlato', ilvl: 35, lv: 31 }, { adj: F('Diamantový', 'Diamantová', 'Diamantové'), mat: 'Diamant', ilvl: 42, lv: 38 },
  { adj: F('Obsidiánový', 'Obsidiánová', 'Obsidiánové'), mat: 'Obsidián', ilvl: 49, lv: 45 }, { adj: F('Hvězdný', 'Hvězdná', 'Hvězdné'), mat: 'Hvězdný prach', ilvl: 56, lv: 52 },
];
export const RAR = [
  { name: 'Obyčejný', color: '#b3aca0', ink: '#3b2836', m: 1 }, { name: 'Povedený', color: '#4db84a', ink: '#2f8a34', m: 1.12 }, { name: 'Vzácný', color: '#3b8fe8', ink: '#2a6fc0', m: 1.26 },
  { name: 'Epický', color: '#a259d9', ink: '#8a3fc4', m: 1.42 }, { name: 'Legendární', color: '#f08a24', ink: '#b8610f', m: 1.6 }];
/** Vzácnější kusy padají až na dalších mapách. Legenda je otázka týdnů, ne prvního dne. */
export const maxRarity = tier => tier <= 1 ? 2 : tier === 2 ? 3 : 4;
export const AFFIX = { atk: 'útok', hp: 'životy', def: 'obrana', coin: 'coiny', crit: 'kritický zásah', luck: 'štěstí' };
const AFFIX_BASE = { atk: 4, hp: 5, def: 6, coin: 10, crit: 2, luck: 6 };
const NOUN = {
  weapon: [['meč', 0, 'sword'], ['sekera', 1, 'axe'], ['kladivo', 2, 'hammer'], ['dýka', 1, 'dagger'], ['hůl', 1, 'staff']],
  shield: [['štít', 0, 'buckler']], helm: [['helma', 1, 'helm'], ['přilba', 1, 'helm']], armor: [['zbroj', 1, 'armor'], ['kyrys', 0, 'armor']],
  gloves: [['rukavice', 2, 'gloves']], belt: [['opasek', 0, 'belt']], boots: [['boty', 2, 'boots']],
  amulet: [['amulet', 0, 'amulet'], ['medailon', 0, 'amulet']], ring: [['prsten', 0, 'ring']], talisman: [['talisman', 0, 'talisman'], ['čtyřlístek', 0, 'talisman']] };
const LEGEND = {
  weapon: ['Budíkobijec', 'Zítrákova zhouba', 'Poslední výmluva'], shield: ['Hradba klidu'], helm: ['Koruna jitra'], armor: ['Kabát vytrvalosti'], gloves: ['Ruce, co dělají'],
  belt: ['Pás pevné vůle'], boots: ['Boty prvního kroku'], amulet: ['Oko úsvitu'], ring: ['Prsten slibu'], talisman: ['Štěstí připravených'] };
export function rollRarity(tier, r = Math.random, luck = 0) {
  const x = r() / (1 + luck), k = x < .003 ? 4 : x < .02 ? 3 : x < .09 ? 2 : x < .34 ? 1 : 0;
  return Math.min(k, maxRarity(tier));
}
export function makeItem(tier, { r = Math.random, luck = 0, slot, rar, plus = 0 } = {}) {
  slot ||= pick(SLOT_KEYS, r); rar ??= rollRarity(tier, r, luck);
  const [noun, g, icon] = pick(NOUN[slot], r), it = { id: uid(), slot, icon, tier, rar, plus, name: rar === 4 ? pick(LEGEND[slot], r) : `${TIERS[tier].adj[g]} ${noun}` };
  if (rar >= 2) {
    const own = SLOTS[slot].stat, pool = Object.keys(AFFIX).filter(k => k !== own); it.af = {};
    for (let i = 0; i < rar - 1; i++) { const k = pool.splice(Math.floor(r() * pool.length), 1)[0]; it.af[k] = Math.round(AFFIX_BASE[k] * (1 + (rar - 2) * .35)); }
  }
  return it;
}
/** S čím hrdina vyráží na cestu. */
export const starterGear = () => ({
  weapon: { id: uid(), slot: 'weapon', icon: 'stick', tier: 0, rar: 0, plus: 0, name: 'Klacek' }, armor: { id: uid(), slot: 'armor', icon: 'armor', tier: 0, rar: 0, plus: 0, name: 'Stará košile' },
  boots: { id: uid(), slot: 'boots', icon: 'boots', tier: 0, rar: 0, plus: 0, name: 'Ošoupané boty' }, shield: null, gloves: null, ring: null, amulet: null, helm: null, belt: null, talisman: null });
export const MAX_PLUS = 10;
const PLUS = .9;
export const itemLevel = it => TIERS[it.tier].ilvl + (it.plus || 0) * PLUS;
const CURVE = { atk: i => 4 + 2.6 * i + .1 * i * i, hp: i => 12 + 8 * i + .34 * i * i, def: i => 3 + 1.8 * i + .07 * i * i, crit: i => 2 + .16 * i, luck: i => 4 + .4 * i };
/** Hlavní hodnota předmětu. Procenta mají jedno desetinné místo. */
export function itemValue(it) {
  if (!it) return 0; const s = SLOTS[it.slot], v = CURVE[s.stat](itemLevel(it)) * s.w * RAR[it.rar].m;
  return STAT[s.stat].pct ? Math.round(v * 10) / 10 : Math.max(1, Math.round(v));
}
export const itemScore = it => it ? itemValue(it) * (1 + .06 * Object.keys(it.af || {}).length) : 0;
/** Cena výroby nového základního kusu a dalšího stupně vylepšení. */
export const craftCost = (slot, tier) => ({ coins: Math.round(56 * SLOTS[slot].size * coinScale(TIERS[tier].ilvl)), mat: Math.round(16 * SLOTS[slot].size) });
/** Unese hrdina tenhle kus? */
export const canWear = (it, level) => level >= TIERS[it.tier].lv;
export const upgradeCost = it => ({ coins: Math.round((8 + 7 * (it.plus || 0)) * coinScale(TIERS[it.tier].ilvl) * (1 + it.rar * .15)), mat: 2 + (it.plus || 0) });
export const offerPrice = it => Math.round(80 * SLOTS[it.slot].size * coinScale(TIERS[it.tier].ilvl) * [1, 1.35, 2.1, 4.5, 9][it.rar]);
export const sellPrice = it => Math.max(1, Math.round((3 + 5 * it.tier ** .5) * coinScale(TIERS[it.tier].ilvl) * (1 + it.rar) * (1 + .3 * (it.plus || 0))));

// ---------- Mazlíčci ----------
export const PET_STAGES = [{ days: 0, name: 'Vejce' }, { days: 3, name: 'Jiskřička' }, { days: 10, name: 'Jiskra' }, { days: 30, name: 'Plamenka' }, { days: 66, name: 'Fénix' }];
export const petStage = goodDays => PET_STAGES.findLastIndex(p => goodDays >= p.days);
// zone = kolik map musí být otevřených
export const PETS = [
  { id: 'egg', name: 'Vejce', cost: 0, bonus: {}, zone: 0 },
  { id: 'cat', name: 'Kočka', cost: 260, bonus: { coin: 12 }, zone: 0 }, { id: 'dog', name: 'Pes', cost: 420, bonus: { atk: 5 }, zone: 0 },
  { id: 'turtle', name: 'Želva', cost: 640, bonus: { def: 10 }, zone: 1 }, { id: 'owl', name: 'Sova', cost: 900, bonus: { crit: 4 }, zone: 1 },
  { id: 'piglet', name: 'Selátko', cost: 1300, bonus: { hp: 8 }, zone: 2 }, { id: 'hedgie', name: 'Ježeček', cost: 1700, bonus: { luck: 12 }, zone: 3 },
  { id: 'dragon', name: 'Dráček', cost: 4200, bonus: { atk: 10 }, zone: 5 }, { id: 'unicorn', name: 'Jednorožec', cost: 6000, bonus: { hp: 8, luck: 10 }, zone: 6 },
];
const FIRE = [{}, { atk: 2 }, { atk: 4 }, { atk: 7, hp: 3 }, { atk: 10, hp: 8 }];
export const petBonus = (id, good) => id === 'egg' ? FIRE[petStage(good)] : PETS.find(p => p.id === id)?.bonus || {};
export const petDmg = .16;

// ---------- Hrdina ----------
const reduction = (def, lv) => def / (def + 2.2 * (lv + CURVE.def(gearAt(lv))));
export const attrOf = (S, k, level = levelOf(S.xp).level) => level + training(S.attr[k] || 0).plus;
export function heroStats(S, day = dayKey()) {
  const level = levelOf(S.xp).level, attr = Object.fromEntries(Object.keys(ATTR).map(k => [k, attrOf(S, k, level)])), t = { atk: 0, hp: 0, def: 0, crit: 0, luck: 0 }, pc = { atk: 0, hp: 0, def: 0, crit: 0, luck: 0, coin: 0 };
  for (const it of Object.values(S.gear)) if (it) { t[SLOTS[it.slot].stat] += itemValue(it); for (const [k, v] of Object.entries(it.af || {})) pc[k] += v; }
  for (const [k, v] of Object.entries(petBonus(S.pet, S.stats?.good || 0))) pc[k] += v;
  for (const k of ['atk', 'hp', 'luck']) if (S.elix?.[k] === day) pc[k] += ELIXIR[k].add;
  const def = Math.round((attr.kaz + t.def) * (1 + pc.def / 100)), luck = attr.srd * .5 + t.luck + pc.luck;
  return {
    level, attr, atk: Math.round((8 + 2.2 * attr.sil + t.atk) * (1 + pc.atk / 100)), hp: Math.round((60 + 10 * attr.vit + t.hp) * (1 + pc.hp / 100)), def, red: reduction(def, level),
    crit: clamp(4 + attr.mys * .25 + t.crit + pc.crit, 0, 60) / 100, critDmg: 1.75, luck: luck / 100, coin: 1 + luck / 200 + pc.coin / 100,
  };
}
/** Kolik z jednotlivých hodnot dává samotná vlastnost (pro obrazovku hrdiny). */
export const attrGives = (k, v) => ({ sil: Math.round(2.2 * v), vit: 10 * v, kaz: v, mys: v * .25, srd: v * .5 })[k];
export const power = s => Math.round(Math.sqrt(s.atk * (1 + s.crit * (s.critDmg - 1)) * s.hp / (1 - s.red)));

// ---------- Lektvary a kouzla ----------
export const POTION_MAX = 10, POTION_HEAL = .35, POTIONS_PER_DAY = 3;
export const ELIXIR = { atk: { name: 'Elixír síly', text: '+15 % útok do konce dne', add: 15, icon: 'elix0' }, hp: { name: 'Elixír výdrže', text: '+15 % životy do konce dne', add: 15, icon: 'elix1' }, luck: { name: 'Elixír štěstí', text: '+30 % štěstí do konce dne', add: 30, icon: 'elix2' } };
export const potionPrice = level => Math.round(11 * coinScale(level));
export const elixirPrice = level => Math.round(34 * coinScale(level));
export const shieldPrice = level => Math.round(150 * coinScale(level));
export const SHIELDS_MAX = 2;

// ---------- Mapy, tábory a příšery ----------
// Každá mapa má šest táborů. Náčelník hlídá palisádu k dalšímu a při první porážce dá výbavu na dané místo.
export const CAMPS = 6;
export const ZONES = [
  { name: 'Slunná louka', lv: [1, 3, 5, 6, 8, 10], gear: [.4, 2.6, 4.6, 6.2, 7.8, 9.2], boss: 'boar', bossLv: 11, bossGear: 10.4, loot: ['gloves', 'weapon', 'boots', 'helm', 'armor', 'ring'],
    mobs: ['hare', 'goose', 'hedgehog', 'wasp', 'fox', 'scarecrow'], chiefs: ['Zajíc Skokan', 'Husa Kejhalka', 'Ježek Bodlák', 'Sršní královna', 'Lišák Filuta', 'Strašák Vrzal'] },
  { name: 'Šeptavý les', lv: [12, 13, 14, 15, 16, 17], boss: 'bear', bossLv: 18, loot: ['weapon', 'shield', 'belt', 'boots', 'armor', 'amulet'],
    mobs: ['shroom', 'beetle', 'spider', 'badger', 'wolf', 'treant'], chiefs: ['Muchomůr Děda', 'Roháč Klepeto', 'Pavoučice Tkadlena', 'Jezevec Rváč', 'Vlk Samotář', 'Pařez Praotec'] },
  { name: 'Blátivá bažina', lv: [19, 20, 21, 22, 23, 24], boss: 'vodnik', bossLv: 25, loot: ['gloves', 'weapon', 'helm', 'shield', 'ring', 'talisman'],
    mobs: ['mosquito', 'frog', 'snake', 'mud', 'wisp', 'hejkal'], chiefs: ['Komár Pijan', 'Žabí král', 'Užovka Syčanda', 'Bahňák Mazal', 'Bludička Blikavka', 'Hejkal Huhňa'] },
  { name: 'Krystalové jeskyně', lv: [26, 27, 28, 29, 30, 31], boss: 'dwarf', bossLv: 32, loot: ['armor', 'weapon', 'belt', 'boots', 'amulet', 'ring'],
    mobs: ['rat', 'bat', 'glassspider', 'goblin', 'shaman', 'golem'], chiefs: ['Krysí král', 'Netopýr Křidlan', 'Skleněná vdova', 'Skřet Kapsář', 'Šaman Mumla', 'Golem Drtič'] },
  { name: 'Žhavá poušť', lv: [33, 34, 35, 36, 37, 38], boss: 'pharaoh', bossLv: 39, loot: ['shield', 'weapon', 'helm', 'gloves', 'armor', 'talisman'],
    mobs: ['vulture', 'scarab', 'scorpion', 'cobra', 'bandit', 'mummy'], chiefs: ['Sup Lysoň', 'Zlatý skarab', 'Štír Bodec', 'Kobra Syka', 'Bandita Šátek', 'Mumie Obvazka'] },
  { name: 'Ledové štíty', lv: [40, 41, 42, 43, 44, 45], boss: 'queen', bossLv: 46, loot: ['boots', 'weapon', 'belt', 'ring', 'armor', 'amulet'],
    mobs: ['penguin', 'snowman', 'icewolf', 'iceghost', 'icegolem', 'yeti'], chiefs: ['Tučňák Generál', 'Sněhulák Mrkvoun', 'Bílý tesák', 'Duch Rampouch', 'Golem Kra', 'Yetti Chlupáč'] },
  { name: 'Sopečná pustina', lv: [47, 48, 49, 50, 51, 52], boss: 'dragon', bossLv: 53, loot: ['helm', 'weapon', 'shield', 'gloves', 'armor', 'talisman'],
    mobs: ['firebat', 'fireslime', 'salamander', 'imp', 'hound', 'lavagolem'], chiefs: ['Netopýr Škvarek', 'Sliz Vařič', 'Salamandr Žhavka', 'Čert Bublina', 'Pes Trhač', 'Golem Magmat'] },
  { name: 'Hrad Prokrastinace', lv: [54, 55, 56, 57, 58, 59], boss: 'lenora', bossLv: 60, loot: ['belt', 'weapon', 'boots', 'ring', 'armor', 'amulet'],
    mobs: ['skeleton', 'ghost', 'gargoyle', 'lady', 'warlock', 'knight'], chiefs: ['Kostlivec Chřestil', 'Duch Věčnodneska', 'Chrlič Kamenáč', 'Paní Odložilová', 'Mág Pozdějc', 'Rytíř Nezbeda'] },
];
ZONES.forEach((z, i) => { z.tier = i + 1; const t = TIERS[i + 1].ilvl; z.gear ||= [-1, 0, 1, 2, 3, 3.8].map(d => t + d); z.bossGear ||= t + 4.6; });
export const TOWN = { name: 'Městečko' };
/** Jakou výbavu hra čeká na dané úrovni (spojitě přes všechny mapy). */
const GEAR_AT = ZONES.flatMap(z => [...z.lv.map((l, i) => [l, z.gear[i]]), [z.bossLv, z.bossGear]]);
export function gearAt(l) {
  if (l <= GEAR_AT[0][0]) return GEAR_AT[0][1]; const i = GEAR_AT.findIndex(p => p[0] >= l); if (i < 0) { const [a, g] = GEAR_AT.at(-1); return g + (l - a) * .95; }
  const [a, g] = GEAR_AT[i - 1], [b, h] = GEAR_AT[i]; return b === a ? h : g + (h - g) * (l - a) / (b - a);
}
/** Průměrný hrdina dané úrovně s danou výbavou. Podle něj jsou nastavené všechny příšery. */
const ref = (l, g) => ({ atk: (8 + 2.2 * l + CURVE.atk(g)) * 1.05, hp: 60 + 10 * l + CURVE.hp(g) });
export const mobStats = (lv, g = gearAt(lv)) => { const q = ref(lv, g); return { hp: q.atk * 4.7, dmg: q.hp * .084 }; };
/** Rozdíl úrovní: na silnější příšery míň platí tvoje rány a jejich víc bolí. */
export const edge = (hero, mob) => ({ deal: clamp(1 - .07 * (mob - hero), .3, 1.2), take: clamp(1 + .1 * (mob - hero), .5, 2.6) });
/** Náčelníci a bossové: touch = obyčejná rána zblízka, spec = ohlášený útok, kterému se dá uhnout. Kdo uhýbá, ušetří asi polovinu životů. */
export const CHIEF = { hp: 6.4, dmg: 1.35, touch: .5, spec: 1.45, xp: 8, first: 20 }, BOSS = { hp: 18, dmg: 1.4, touch: .6, spec: 1.35, xp: 80 };
/** Slabé příšery skoro nic nedají: vyplatí se jen ty, které hrdinovi stačí. */
const worth = (lv, hero, a) => a[hero - lv <= 2 ? 0 : hero - lv <= 4 ? 1 : 2];
export const mobXp = (lv, hero) => worth(lv, hero, [1, .4, 0]);
export const mobCoins = (lv, hero) => 1.3 * coinScale(lv) * worth(lv, hero, [1, .5, .1]);
export const matChance = (lv, hero, luck = 0) => worth(lv, hero, [.55, .3, .05]) * (1 + luck);
/** Barva čísla úrovně nad příšerou: šedá = nestojí za to, červená = zatím utíkej. */
export const danger = (lv, hero) => { const d = lv - hero; return d >= 4 ? 3 : d >= 2 ? 2 : d >= -4 ? 1 : 0; };

// g: rod (0 m, 1 f, 2 n), ai: calm = brání se, až když ho praštíš
export const MOBS = {
  hare: { name: 'Zajíc', hp: .85, dmg: .8, spd: 46, ai: 'calm' }, goose: { name: 'Husa', hp: .9, dmg: 1, spd: 40, ai: 'melee' }, hedgehog: { name: 'Ježek', hp: 1.25, dmg: .85, spd: 26, ai: 'melee' },
  wasp: { name: 'Sršeň', hp: .7, dmg: 1.05, spd: 58, ai: 'melee', fly: 1 }, fox: { name: 'Liška', hp: 1, dmg: 1.05, spd: 52, ai: 'dash' }, scarecrow: { name: 'Strašák', hp: 1.2, dmg: 1, spd: 24, ai: 'ranged' },
  shroom: { name: 'Muchomůrka', hp: 1.1, dmg: .9, spd: 22, ai: 'ranged' }, beetle: { name: 'Roháč', hp: 1.3, dmg: .9, spd: 28, ai: 'melee' }, spider: { name: 'Pavouk', hp: .85, dmg: 1.1, spd: 52, ai: 'melee' },
  badger: { name: 'Jezevec', hp: 1.15, dmg: 1.05, spd: 40, ai: 'melee' }, wolf: { name: 'Vlk', hp: 1, dmg: 1.05, spd: 56, ai: 'dash', pack: 1 }, treant: { name: 'Pařez', hp: 1.6, dmg: 1, spd: 18, ai: 'melee' },
  mosquito: { name: 'Komár', hp: .7, dmg: 1, spd: 60, ai: 'melee', fly: 1 }, frog: { name: 'Ropucha', hp: 1.1, dmg: .95, spd: 42, ai: 'dash' }, snake: { name: 'Užovka', hp: .85, dmg: 1.15, spd: 46, ai: 'melee' },
  mud: { name: 'Bahňák', hp: 1.5, dmg: .85, spd: 24, ai: 'melee' }, wisp: { name: 'Bludička', hp: .8, dmg: 1, spd: 36, ai: 'ranged', fly: 1, glow: '#7ff0cf' }, hejkal: { name: 'Hejkal', hp: 1.2, dmg: 1.1, spd: 40, ai: 'melee' },
  rat: { name: 'Krysa', hp: .8, dmg: 1, spd: 56, ai: 'melee', pack: 1 }, bat: { name: 'Netopýr', hp: .75, dmg: 1, spd: 62, ai: 'melee', fly: 1 }, glassspider: { name: 'Krystalový pavouk', hp: 1, dmg: 1.1, spd: 46, ai: 'ranged' },
  goblin: { name: 'Skřet', hp: 1, dmg: 1.05, spd: 44, ai: 'melee', pack: 1 }, shaman: { name: 'Skřetí šaman', hp: .9, dmg: 1.1, spd: 34, ai: 'ranged' }, golem: { name: 'Krystalový golem', hp: 1.7, dmg: 1.1, spd: 22, ai: 'melee' },
  vulture: { name: 'Sup', hp: .85, dmg: 1.05, spd: 58, ai: 'dash', fly: 1 }, scarab: { name: 'Skarab', hp: 1.3, dmg: .9, spd: 34, ai: 'melee' }, scorpion: { name: 'Štír', hp: 1.05, dmg: 1.15, spd: 42, ai: 'melee' },
  cobra: { name: 'Kobra', hp: .85, dmg: 1.1, spd: 34, ai: 'ranged' }, bandit: { name: 'Bandita', hp: 1, dmg: 1.1, spd: 50, ai: 'dash', pack: 1 }, mummy: { name: 'Mumie', hp: 1.5, dmg: 1.05, spd: 26, ai: 'melee' },
  penguin: { name: 'Tučňák', hp: .9, dmg: 1, spd: 48, ai: 'dash', pack: 1 }, snowman: { name: 'Zlý sněhulák', hp: 1.2, dmg: 1, spd: 24, ai: 'ranged' }, icewolf: { name: 'Sněžný vlk', hp: 1, dmg: 1.1, spd: 58, ai: 'dash', pack: 1 },
  iceghost: { name: 'Ledový duch', hp: .9, dmg: 1.1, spd: 44, ai: 'melee', fly: 1 }, icegolem: { name: 'Ledový golem', hp: 1.7, dmg: 1.1, spd: 22, ai: 'melee' }, yeti: { name: 'Yetti', hp: 1.5, dmg: 1.15, spd: 38, ai: 'melee' },
  firebat: { name: 'Ohnivý netopýr', hp: .8, dmg: 1.05, spd: 62, ai: 'melee', fly: 1, glow: '#ff9a3d' }, fireslime: { name: 'Ohnivý sliz', hp: 1.2, dmg: 1, spd: 36, ai: 'melee', glow: '#ff9a3d' }, salamander: { name: 'Salamandr', hp: 1, dmg: 1.1, spd: 46, ai: 'ranged', glow: '#ff9a3d' },
  imp: { name: 'Čertík', hp: .85, dmg: 1.1, spd: 44, ai: 'ranged' }, hound: { name: 'Pekelný pes', hp: 1.05, dmg: 1.15, spd: 58, ai: 'dash', pack: 1, glow: '#ff7a2d' }, lavagolem: { name: 'Lávový golem', hp: 1.8, dmg: 1.2, spd: 22, ai: 'melee', glow: '#ff9a3d' },
  skeleton: { name: 'Kostlivec', hp: 1, dmg: 1.1, spd: 34, ai: 'ranged' }, ghost: { name: 'Hradní duch', hp: .9, dmg: 1.1, spd: 46, ai: 'melee', fly: 1 }, gargoyle: { name: 'Chrlič', hp: 1.4, dmg: 1.1, spd: 40, ai: 'dash' },
  lady: { name: 'Bílá paní', hp: 1.05, dmg: 1.2, spd: 46, ai: 'melee', fly: 1 }, warlock: { name: 'Temný mág', hp: .95, dmg: 1.2, spd: 34, ai: 'ranged' }, knight: { name: 'Temný rytíř', hp: 1.6, dmg: 1.2, spd: 36, ai: 'melee' },
};
/** Zvláštní útok náčelníka podle toho, jak příšera bojuje. */
export const chiefAttack = id => ({ calm: ['charge'], melee: ['slam'], dash: ['charge'], ranged: ['burst'] })[MOBS[id].ai];
// Bossové jsou zosobněné zlozvyky.
export const BOSSES = {
  boar: { name: 'Kanec Zítrák', vice: 'odkládání na zítra', say: 'Zítra! Vždycky zítra!', end: 'Tak dobře… uděláme to dneska.', atk: ['charge', 'slam'] },
  bear: { name: 'Medvěd Peřiňák', vice: 'věčné přispávání', say: 'Ještě pět minut…', end: 'No jo, už vstávám.', atk: ['slam', 'charge'] },
  vodnik: { name: 'Vodník Scrollník', vice: 'nekonečné scrollování', say: 'Jen jedno video, a pak půjdu.', end: 'Baterka… mi… dochází…', atk: ['burst', 'slam'] },
  dwarf: { name: 'Král Nepořád', vice: 'nepořádek', say: 'Kdo by to uklízel?', end: 'Fajn. Kde máš koště?', atk: ['slam', 'summon'] },
  pharaoh: { name: 'Faraon Cukrmon', vice: 'sladké pokušení', say: 'Jedna sušenka ještě nikoho nezabila.', end: 'Aspoň tu bonboniéru mi nech.', atk: ['burst', 'charge'] },
  queen: { name: 'Královna Výmluva', vice: 'výmluvy', say: 'Dneska je moc zima. A taky středa.', end: 'Už mě… žádná… nenapadá.', atk: ['burst', 'slam'] },
  dragon: { name: 'Drak Vztekloun', vice: 'vztek a stres', say: 'VŠECHNO JE ŠPATNĚ!', end: 'Uf. Hluboký nádech.', atk: ['charge', 'burst', 'summon'] },
  lenora: { name: 'Lenora, paní Prokrastinace', vice: 'prokrastinace sama', say: 'Lehni si. Svět počká.', end: 'Ty ses… opravdu… nevzdal…', atk: ['slam', 'burst', 'charge', 'summon'] },
};
export const mobName = id => MOBS[id]?.name || BOSSES[id]?.name || '';

// ---------- Postup světem ----------
// world.prog[z] = kolik táborů je dobytých, 7 = padl i boss
export const zoneOpen = (S, z) => z === 0 || (S.world.prog[z - 1] || 0) > CAMPS;
export const topZone = S => { let z = 0; while (z < 7 && zoneOpen(S, z + 1)) z++; return z; };
export const bossesDown = S => S.world.prog.filter(p => p > CAMPS).length;
/** Nejbližší cíl ve světě: další náčelník nebo boss. */
export function nextGoal(S) {
  const z = topZone(S), p = S.world.prog[z] || 0, Z = ZONES[z]; if (p > CAMPS) return null;
  return p === CAMPS ? { z, c: CAMPS, boss: 1, id: Z.boss, name: BOSSES[Z.boss].name, lv: Z.bossLv } : { z, c: p, id: Z.mobs[p], name: Z.chiefs[p], lv: Z.lv[p] + 1, slot: Z.loot[p] };
}

// ---------- Automatický souboj (podzemí, denní boss, přátelé) ----------
export function fight(A, B, r = Math.random) {
  const log = [], hp = [A.hpNow ?? A.hp, B.hp], who = [A, B]; let t = r() < .5 ? 0 : 1;
  for (let n = 0; n < 90 && hp[0] > 0 && hp[1] > 0; n++, t = 1 - t) {
    const a = who[t], d = who[1 - t]; if (r() < .05) { log.push({ t, miss: 1, hp: [...hp] }); continue; }
    const c = r() < (a.crit || .05), dmg = Math.max(1, Math.round(a.atk * (.85 + r() * .3) * (c ? a.critDmg || 1.75 : 1) * (1 - (d.red || 0)) * (1 + Math.max(0, n - 36) * .05)));
    hp[1 - t] = Math.max(0, hp[1 - t] - dmg); log.push({ t, dmg, c, hp: [...hp] });
  }
  return { win: hp[1] <= 0, log, left: Math.max(0, hp[0]) };
}
export function odds(A, B, n = 120) { const r = rngFrom(11); let w = 0; for (let i = 0; i < n; i++) if (fight(A, B, r).win) w++; return w / n; }
/** Soupeř na daných úrovních: k = 1 je vyrovnaný souboj pro hrdinu s výbavou, jakou hra v tu chvíli čeká. */
export function foe(lv, k = 1) { const q = ref(lv, gearAt(lv)); return { lv, hp: Math.round(q.atk * 8.2 * k), atk: Math.round(q.hp / 8.2 / .69 * k), crit: .07, critDmg: 1.6, red: 0 }; }
export function towerEnemy(f) {
  const boss = f % 10 === 0, lv = f, z = Math.max(0, ZONES.findIndex(q => lv <= q.bossLv)), zi = lv > 60 ? (f * 3) % 8 : z, Z = ZONES[zi], id = boss ? Z.boss : Z.mobs[(f * 5) % 6];
  return { ...foe(lv, boss ? 1.12 : Math.min(1, .72 + .05 * f)), id, boss, zone: zi, name: boss ? `Stín: ${BOSSES[id].name}` : mobName(id) };
}
export const tierAt = lv => clamp(ZONES.findIndex(q => lv <= q.bossLv) + 1 || 8, 1, 8);
export function towerReward(f) { const lv = f, boss = f % 10 === 0; return { coins: Math.round((boss ? 90 : 30) * coinScale(lv)), xp: boss ? 40 : 15, mat: boss ? 12 : 5, tier: tierAt(lv), item: f % 5 === 0 }; }
const DAILY = [
  ['Pondělní Mrzout', 'bear'], ['Úterní Únava', 'queen'], ['Středeční Stres', 'dragon'], ['Čtvrteční Chaos', 'dwarf'], ['Páteční Pokušení', 'pharaoh'], ['Sobotní Lenoch', 'boar'], ['Nedělní Nuda', 'vodnik']];
/** Denní boss se měří s hrdinou, jaký zrovna je: s plnými životy vyhraje zhruba tři souboje ze čtyř. */
export const dailyBoss = (day, h) => { const [name, id] = DAILY[dow(day)]; return { lv: h.level, hp: Math.round(h.atk * (1 + h.crit * (h.critDmg - 1)) * 7), atk: Math.round(h.hp / (1 - h.red) / 8.4), crit: .1, critDmg: 1.75, red: 0, id, name, boss: true }; };
/** Výhra nad denním bossem navíc doplní všechny životy. */
export const dailyReward = level => ({ coins: Math.round(30 * coinScale(level)), xp: 15, mat: 5, heal: 1 });

// ---------- Denní truhla: jediné místo s odměnou za celý den ----------
// Každý sedmý den série je zlatá, každý třicátý legendární.
export const CHEST = [{ name: 'Denní truhla', icon: 'chest0' }, { name: 'Zlatá truhla', icon: 'chest2' }, { name: 'Legendární truhla', icon: 'chest3' }];
export const chestKind = streak => streak > 0 && streak % 30 === 0 ? 2 : streak > 0 && streak % 7 === 0 ? 1 : 0;
export const daysToGold = streak => 7 - streak % 7;
export function chestLoot({ level, tier, kind = 0, luck = 0, r = Math.random }) {
  const s = coinScale(level), item = kind === 2 ? makeItem(tier, { r, rar: 4 }) : kind === 1 ? makeItem(tier, { r, rar: Math.max(1, rollRarity(tier, r, luck + 5)) }) : r() < .3 ? makeItem(tier, { r, luck }) : null;
  return { coins: Math.round([30, 90, 200][kind] * s), xp: [40, 70, 120][kind], mat: [5, 14, 24][kind], tier, potions: [1, 3, 5][kind], item };
}

// ---------- Úspěchy ----------
const conquered = S => S.world.prog.reduce((a, p) => a + Math.min(p, CAMPS), 0);
export const ACH = [
  ['first', 'První krok', 'Splň první úkol', S => S.stats.done >= 1], ['h25', 'Rozjezd', 'Splň 25 úkolů', S => S.stats.done >= 25], ['h100', 'Stovka', 'Splň 100 úkolů', S => S.stats.done >= 100], ['h500', 'Stroj', 'Splň 500 úkolů', S => S.stats.done >= 500],
  ['s3', 'Zahřátí', 'Série 3 dny', S => S.best >= 3], ['s7', 'Týden v kuse', 'Série 7 dní', S => S.best >= 7], ['s21', 'Zvyk je na světě', 'Série 21 dní', S => S.best >= 21], ['s66', 'Druhá přirozenost', 'Série 66 dní', S => S.best >= 66],
  ['p1', 'Perfektní den', 'Splň všechno za den', S => S.stats.perfect >= 1], ['p10', 'Desetkrát perfektně', '10 perfektních dnů', S => S.stats.perfect >= 10], ['back', 'Zpátky v sedle', 'Vrať se po nepovedeném dni', S => !!S.stats.back],
  ['c1', 'První tábor', 'Dobuď tábor', S => conquered(S) >= 1], ['c6', 'Pán louky', 'Dobuď 6 táborů', S => conquered(S) >= 6], ['c24', 'Dobyvatel', 'Dobuď 24 táborů', S => conquered(S) >= 24],
  ['b1', 'Konec odkládání', 'Poraz Kance Zítráka', S => bossesDown(S) >= 1], ['b4', 'V půlce cesty', 'Poraz 4 bosse', S => bossesDown(S) >= 4], ['b8', 'Konec prokrastinace', 'Poraz Lenoru', S => bossesDown(S) >= 8],
  ['k100', 'Lovec', 'Poraz 100 příšer', S => S.stats.kills >= 100], ['k1000', 'Postrach kraje', 'Poraz 1000 příšer', S => S.stats.kills >= 1000], ['bst', 'Znalec', 'Potkej 24 druhů příšer', S => Object.keys(S.stats.mobs).length >= 24],
  ['t5', 'Pod zemí', '5. patro podzemí', S => S.tower > 5], ['t20', 'Hluboko', '20. patro podzemí', S => S.tower > 20], ['t50', 'Na dně', '50. patro podzemí', S => S.tower > 50],
  ['set', 'Celá sada', 'Obsaď všech 10 míst výbavou', S => SLOT_KEYS.every(k => S.gear[k])], ['p5', 'Kovářův přítel', 'Vylepši něco na +5', S => !!S.stats.plus5], ['p10x', 'Mistrovský kus', 'Vylepši něco na +10', S => !!S.stats.plus10], ['leg', 'Legenda', 'Získej legendární předmět', S => !!S.stats.legend],
  ['pet', 'Nový kamarád', 'Pořiď si mazlíčka', S => S.pets.length > 1], ['duel', 'Přátelské klání', 'Vyhraj souboj s kamarádem', S => S.stats.duels >= 1], ['focus', 'Hluboký ponor', '10× splň úkol s časovačem', S => S.stats.focus >= 10],
];

/** Postup k odznaku jako [mám, cíl]. Odznaky, které se nepočítají, vrací null. */
const COUNTS = { h: S => S.stats.done, s: S => S.best, c: conquered, b: S => bossesDown(S), k: S => S.stats.kills, t: S => S.tower - 1 }, EXTRA = { p10: [S => S.stats.perfect, 10], bst: [S => Object.keys(S.stats.mobs).length, 24], set: [S => SLOT_KEYS.filter(k => S.gear[k]).length, 10], focus: [S => S.stats.focus, 10] };
export function achGoal(S, id) { const m = /^([hscbkt])(\d+)$/.exec(id), e = EXTRA[id] || (m && [COUNTS[m[1]], +m[2]]); return e && e[1] > 1 ? [Math.min(e[1], e[0](S) || 0), e[1]] : null; }

// ---------- Vesnice roste sama s počtem splněných úkolů ----------
export const VILLAGE = [
  { id: 'bench', name: 'Lavička', at: 3 }, { id: 'flags', name: 'Praporky', at: 10 }, { id: 'lamps', name: 'Lucerny', at: 20 }, { id: 'well', name: 'Studna', at: 35 },
  { id: 'garden', name: 'Zahrádka', at: 55 }, { id: 'mill', name: 'Větrný mlýn', at: 80 }, { id: 'tower', name: 'Hodinová věž', at: 120 }, { id: 'statue', name: 'Socha hrdiny', at: 180 }];
export const villageHas = done => Object.fromEntries(VILLAGE.filter(b => done >= b.at).map(b => [b.id, 1]));

// ---------- Pokrývky hlavy ----------
export const HATS = [
  { id: 'santa', name: 'Vánoční čepice', how: 'Rozbal dárek pod stromečkem.', f: S => Object.keys(S.seen).some(k => k.startsWith('gift')) }, { id: 'straw', name: 'Slamák', how: 'Drž sérii 7 dní.', f: S => S.best >= 7 },
  { id: 'cat', name: 'Kočičí uši', how: 'Splň 50 úkolů.', f: S => S.stats.done >= 50 }, { id: 'wizard', name: 'Kouzelnický klobouk', how: 'Dojdi do 15. patra podzemí.', f: S => S.tower > 15 || S.seen.hats?.includes('wizard') },
  { id: 'horns', name: 'Přilba s rohy', how: 'Poraz 4 bosse.', f: S => bossesDown(S) >= 4 }, { id: 'crown', name: 'Koruna', how: 'Drž sérii 66 dní.', f: S => S.best >= 66 }, { id: 'fire', name: 'Ohnivá koruna', how: 'Poraz Lenoru.', f: S => bossesDown(S) >= 8 },
];

// ---------- Medaile za vytrvalost u jednoho úkolu ----------
export const MEDALS = [[7, 'Bronzová medaile'], [21, 'Stříbrná medaile'], [66, 'Zlatá medaile'], [150, 'Diamantová medaile']];
export const medalOf = n => MEDALS.findLastIndex(m => n >= m[0]);

// ---------- Kód hrdiny pro přátele ----------
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const WEAPONS = ['sword', 'axe', 'hammer', 'dagger', 'staff', 'stick'];
export function heroCode(S) {
  const h = heroStats(S), g = S.gear, T = k => g[k] ? g[k].tier : -1, body = b64(JSON.stringify([2, S.name, h.level, h.atk, h.hp, +h.crit.toFixed(3), +h.red.toFixed(3), S.look, S.streak, T('helm'), T('armor'), T('boots'), T('gloves'), g.weapon?.icon || 'stick', T('weapon'), T('shield'), S.pet, petStage(S.stats.good)]));
  return `HD2.${body}.${(hash(body) % 46656).toString(36)}`;
}
export function readCode(code) {
  const m = String(code).match(/HD2\.([\w-]+)\.([0-9a-z]{1,3})/); if (!m || (hash(m[1]) % 46656).toString(36) !== m[2]) return null;
  try {
    const a = JSON.parse(unb64(m[1])), n = (v, lo, hi) => { v = Number(v); if (!Number.isFinite(v)) throw 0; return clamp(v, lo, hi); }, L = a[7] || {}, T = i => n(a[i], -1, 8) | 0;
    return { name: String(a[1]).slice(0, 16), level: n(a[2], 1, 999) | 0, atk: n(a[3], 1, 1e6), hp: n(a[4], 1, 1e7), crit: n(a[5], 0, .7), critDmg: 1.75, red: n(a[6], 0, .8), look: { hair: n(L.hair || 0, 0, 9) | 0, skin: n(L.skin || 0, 0, 9) | 0, cloth: n(L.cloth || 0, 0, 9) | 0, long: L.long ? 1 : 0, hat: HATS.some(h => h.id === L.hat) ? L.hat : '' }, streak: n(a[8], 0, 99999) | 0, gear: { helm: T(9), armor: T(10), boots: T(11), gloves: T(12), weapon: T(14), shield: T(15) }, weapon: WEAPONS.includes(a[13]) ? a[13] : 'stick', pet: PETS.some(p => p.id === a[16]) ? a[16] : 'egg', stage: n(a[17], 0, 4) | 0 };
  } catch { return null; }
}

// ---------- Šablony úkolů ----------
// [název, ikona, obtížnost, od, do, počet]
export const TEMPLATES = [
  ['Ustlat postel', 'bed', 1], ['Vypít 6 sklenic vody', 'water', 1, , , 6], ['Cvičit 20 minut', 'gym', 3], ['Projít se venku', 'walk', 2], ['Číst 10 stránek', 'book', 2], ['Učit se jazyk', 'lang', 2], ['Zdravé jídlo', 'food', 2], ['Uklidit 10 minut', 'broom', 2],
  ['Hodina soustředěné práce', 'work', 3], ['Hodina bez telefonu', 'nophone', 2], ['Meditace', 'calm', 1], ['Ozvat se blízkým', 'people', 1], ['Napsat si deník', 'pen', 1], ['Vyčistit zuby večer', 'tooth', 1], ['Být v posteli do 23:00', 'moon', 2], ['Studená sprcha', 'shower', 2]];
/** Co úkol trénuje, se pozná podle ikony, nikdo to nemusí vyplňovat. */
export const ICON_CAT = { bed: 'kaz', water: 'vit', gym: 'sil', walk: 'sil', book: 'mys', lang: 'mys', food: 'vit', broom: 'kaz', work: 'kaz', nophone: 'srd', calm: 'srd', people: 'srd', pen: 'mys', tooth: 'vit', moon: 'vit', shower: 'sil', music: 'mys', code: 'mys', money: 'kaz', plant: 'srd', sun: 'vit', pill: 'vit', dog: 'srd', star: 'kaz', once: 'kaz' };
const GUESS = [
  ['tooth', /zub/], ['gym', /cvi[čc]|posil|klik|d[řr]ep|trén|tren|fit|jóg|jog|strečink|protáh/], ['walk', /b[ěe]h|proch|projít|chůz|chuz|krok|kolo|ven\b|venku|túr/], ['book', / [čc][íi]st(?!i)|[čc]etb|knih|stránek|kapitol/], ['lang', /jazyk|angli|n[ěe]m[čc]|špan|span|slov[íi][čc]|duolingo/],
  ['water', /voda|vody|vodu|pít |vypít|pitný/], ['food', /j[íi]dl|sníst|ovoce|zelenin|snídan|ob[ěe]d|ve[čc]e[řr]e|uva[řr]|va[řr]en|cukr/], ['broom', /uklid|[čc]isti|uklíd|vysát|vynést|nádob|um[ýy]t|prádl|vypra|žehl/], ['bed', /postel(?!i)|ustlat/], ['moon', /sp[áa]t|spán|usnout|v posteli|vstát|vstáv/],
  ['pill', /lék|prášek|vitam/], ['calm', /medit|dých|klid|relax/], ['nophone', /telefon|mobil|instagram|tiktok|sociál|obrazovk/], ['people', /zavolat|napsat |ozvat|rodi[čc]|mám[aeu]|kamar|přítel|babi/], ['pen', /deník|denik|psát|zápis/],
  ['work', /prác|prac|projekt|mail|schůz|úkol do|bakalá|diplom|semin/], ['code', /kód|program|commit/], ['music', /kytar|klavír|hudb|zpív|housl/], ['money', /zaplat|peníz|faktur|účet|úspor|spo[řr]/], ['plant', /kytk|zalít|zahrad/], ['dog', /pes\b|psem|pejsk|kočk/], ['shower', /sprch|otuž/], ['sun', /slun|ráno/], ['lang', /u[čc]it|škol|studo|zkoušk/]];
export const guessIcon = name => { const s = ` ${name.toLowerCase()} `; return GUESS.find(g => g[1].test(s))?.[0] || ''; };
export const inWindow = (h, d = new Date()) => { if (!h.from || !h.to) return false; const m = d.getHours() * 60 + d.getMinutes(), p = s => { const [a, b] = s.split(':').map(Number); return a * 60 + b; }, a = p(h.from), b = p(h.to); return a <= b ? m >= a && m <= b : m >= a || m <= b; };
