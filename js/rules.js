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
/** Do desáté úrovně jde růst rychle, pak se ustálí zhruba na dvou úrovních za tři dny. Úkol dá stovky XP, příšera dvě. */
export const xpNeed = l => l < 10 ? 540 + 170 * (l - 1) : 2050 + 6 * (l - 10);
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
export const DIFF = { 1: { name: 'Lehký', xp: 120, coins: 15 }, 2: { name: 'Střední', xp: 200, coins: 25 }, 3: { name: 'Těžký', xp: 320, coins: 40 } };
export const streakBonus = s => Math.min(0.3, s * 0.02);
export const FULL_REWARDS_PER_DAY = 8;
export const BONUS = { back: 0.5, onTime: 0.2, photo: 0.2, focus: 0.2 };
/** back = první úkol po nepovedeném dni, focus = splněno s časovačem */
export function taskReward({ diff, level, streak = 0, onTime, photo, doneToday = 0, back, focus }) {
  const d = DIFF[diff] || DIFF[2], over = doneToday >= FULL_REWARDS_PER_DAY;
  const m = (1 + streakBonus(streak) + (onTime ? BONUS.onTime : 0) + (photo ? BONUS.photo : 0) + (back ? BONUS.back : 0) + (focus ? BONUS.focus : 0)) * (over ? 0.25 : 1);
  return { xp: Math.round(d.xp * m), coins: Math.round(d.coins * coinScale(level) * m), attr: over ? 0 : diff };
}
/** Den se počítá do série, když je splněno aspoň 60 % úkolů. */
export const GOOD = 0.6;
export const goodDay = (done, total) => total > 0 && done / total >= GOOD - 1e-9;
export const needForGood = total => Math.ceil(total * GOOD - 1e-9);

// ---------- Výbava ----------
// Každé místo má jednu jasnou hodnotu. w = jaký podíl z ní dává, size = jak drahá je na něm práce.
export const SLOTS = {
  weapon: { name: 'Zbraň', stat: 'atk', w: .55, size: 1.3 }, shield: { name: 'Štít', stat: 'def', w: .35, size: 1.1 },
  gloves: { name: 'Rukavice', stat: 'atk', w: .2, size: .7 }, ring: { name: 'Prsten', stat: 'atk', w: .25, size: 1 }, amulet: { name: 'Amulet', stat: 'crit', w: 1, size: 1 },
  helm: { name: 'Helma', stat: 'hp', w: .45, size: .9 }, armor: { name: 'Zbroj', stat: 'def', w: .4, size: 1.3 },
  belt: { name: 'Plášť', stat: 'hp', w: .55, size: .8 }, boots: { name: 'Boty', stat: 'def', w: .25, size: .8 }, talisman: { name: 'Talisman', stat: 'luck', w: 1, size: 1 },
};
export const SLOT_KEYS = Object.keys(SLOTS);
const F = (m, f, n) => [m, f, n];
// Materiál patří k mapě: na louce se sbírá dřevo, v lese měď… ilvl = síla obyčejného kusu, lv = od které úrovně ho hrdina unese (s touhle na mapu obvykle přijde).
export const TIERS = [
  { adj: F('Starý', 'Stará', 'Staré'), mat: '', ilvl: 1, lv: 1 },
  { adj: F('Dřevěný', 'Dřevěná', 'Dřevěné'), mat: 'Dřevo', ilvl: 6, lv: 1 }, { adj: F('Měděný', 'Měděná', 'Měděné'), mat: 'Měď', ilvl: 11, lv: 9 },
  { adj: F('Železný', 'Železná', 'Železné'), mat: 'Železo', ilvl: 16, lv: 15 }, { adj: F('Krystalový', 'Krystalová', 'Krystalové'), mat: 'Krystal', ilvl: 21, lv: 22 },
  { adj: F('Zlatý', 'Zlatá', 'Zlaté'), mat: 'Zlato', ilvl: 26, lv: 29 }, { adj: F('Diamantový', 'Diamantová', 'Diamantové'), mat: 'Diamant', ilvl: 31, lv: 35 },
  { adj: F('Obsidiánový', 'Obsidiánová', 'Obsidiánové'), mat: 'Obsidián', ilvl: 36, lv: 42 }, { adj: F('Hvězdný', 'Hvězdná', 'Hvězdné'), mat: 'Hvězdný prach', ilvl: 41, lv: 48 },
];
/** Kvalita kusu. q = o kolik je silnější než obyčejný. Mapa je pět úrovní výbavy, takže epický kus porazí obyčejný z další mapy a legendární i obyčejný o dvě mapy dál. */
export const RAR = [
  { name: 'Mizerný', color: '#94887c', ink: '#75695e', q: -2 }, { name: 'Obyčejný', color: '#d9d2c4', ink: '#3b2836', q: 0 }, { name: 'Povedený', color: '#4db84a', ink: '#2f8a34', q: 1.5 },
  { name: 'Vzácný', color: '#3b8fe8', ink: '#2a6fc0', q: 3 }, { name: 'Epický', color: '#a259d9', ink: '#8a3fc4', q: 6 }, { name: 'Legendární', color: '#f08a24', ink: '#b8610f', q: 11 }];
export const EPIC = 4, LEGENDARY = 5;
export const AFFIX = { atk: 'útok', hp: 'životy', def: 'obrana', coin: 'coiny', crit: 'kritický zásah', luck: 'štěstí' };
const AFFIX_BASE = { atk: 4, hp: 5, def: 6, coin: 10, crit: 2, luck: 6 };
const NOUN = {
  weapon: [['meč', 0, 'sword'], ['sekera', 1, 'axe'], ['kladivo', 2, 'hammer'], ['dýka', 1, 'dagger'], ['hůl', 1, 'staff']],
  shield: [['štít', 0, 'buckler']], helm: [['helma', 1, 'helm'], ['přilba', 1, 'helm']], armor: [['zbroj', 1, 'armor'], ['kyrys', 0, 'armor']],
  gloves: [['rukavice', 2, 'gloves']], belt: [['plášť', 0, 'belt']], boots: [['boty', 2, 'boots']],
  amulet: [['amulet', 0, 'amulet'], ['medailon', 0, 'amulet']], ring: [['prsten', 0, 'ring']], talisman: [['talisman', 0, 'talisman'], ['čtyřlístek', 0, 'talisman']] };
/** Pláště se jmenují podle toho, jak vypadají. */
export const CAPES = ['Stará deka', 'Listový plášť', 'Kožený plášť', 'Rytířský plášť', 'Kouzelný plášť', 'Královský plášť', 'Ledový plášť', 'Stínový plášť', 'Hvězdný plášť'];
const LEGEND = {
  weapon: ['Budíkobijec', 'Zítrákova zhouba', 'Poslední výmluva'], shield: ['Hradba klidu'], helm: ['Koruna jitra'], armor: ['Kabát vytrvalosti'], gloves: ['Ruce, co dělají'],
  belt: ['Plášť pevné vůle'], boots: ['Boty prvního kroku'], amulet: ['Oko úsvitu'], ring: ['Prsten slibu'], talisman: ['Štěstí připravených'] };
const called = (slot, tier, [noun, g]) => slot === 'belt' ? CAPES[tier] : `${TIERS[tier].adj[g]} ${noun}`;
/** Kvalita kusu od příšery: skoro samé braky, ale stát se může cokoli. */
export const rollRarity = (r = Math.random, luck = 0) => { const x = r() / (1 + luck); return x < .003 ? 5 : x < .015 ? 4 : x < .05 ? 3 : x < .15 ? 2 : x < .5 ? 1 : 0; };
export function makeItem(tier, { r = Math.random, luck = 0, slot, rar } = {}) {
  slot ||= pick(SLOT_KEYS, r); rar ??= rollRarity(r, luck); const n = pick(NOUN[slot], r), it = { id: uid(), slot, icon: n[2], tier, rar, name: rar === LEGENDARY ? pick(LEGEND[slot], r) : called(slot, tier, n) };
  if (rar > 2) { const own = SLOTS[slot].stat, pool = Object.keys(AFFIX).filter(k => k !== own); it.af = {}; for (let i = 0; i < rar - 2; i++) { const k = pool.splice(Math.floor(r() * pool.length), 1)[0]; it.af[k] = Math.round(AFFIX_BASE[k] * (1 + (rar - 3) * .35)); } }
  return it;
}
/** Stejný kus překovaný na jiný materiál: druh, přídavky i kvalita zůstávají, z mizerného se stane obyčejný. Kusy s vlastním jménem si ho nechají. */
export function reforged(it, tier) {
  const n = NOUN[it.slot].find(q => it.name.endsWith(' ' + q[0])) || (it.tier ? null : NOUN[it.slot][0]), own = it.rar === LEGENDARY || (!n && it.slot !== 'belt');
  return { ...it, tier, rar: Math.max(1, it.rar), icon: it.tier ? it.icon : NOUN[it.slot][0][2], name: own ? it.name : called(it.slot, tier, n || NOUN[it.slot][0]) };
}
/** S čím hrdina vyráží na cestu. */
export const starterGear = () => ({
  weapon: { id: uid(), slot: 'weapon', icon: 'stick', tier: 0, rar: 0, name: 'Klacek' }, armor: { id: uid(), slot: 'armor', icon: 'armor', tier: 0, rar: 0, name: 'Stará košile' },
  boots: { id: uid(), slot: 'boots', icon: 'boots', tier: 0, rar: 0, name: 'Ošoupané boty' }, shield: null, gloves: null, ring: null, amulet: null, helm: null, belt: null, talisman: null });
export const itemLevel = it => TIERS[it.tier].ilvl + RAR[it.rar].q;
const CURVE = { atk: i => 8 + 5.2 * i + .2 * i * i, hp: i => 12 + 8 * i + .34 * i * i, def: i => 6 + 3.6 * i + .14 * i * i, crit: i => 2.2 + .16 * i, luck: i => 4.8 + .4 * i };
// Vylepšení patří k místu, ne ke kusu: co kovář jednou vylepší, platí i pro každý další kus. Každý stupeň musí být na číslech vidět.
const PLUS = .5, PLUS_MIN = { atk: 1, hp: 1, def: 1, crit: .3, luck: .6 };
/** Hlavní hodnota předmětu na místě vylepšeném na +n. Procenta mají jedno desetinné místo. */
export function itemValue(it, n = 0) {
  if (!it) return 0; const { stat, w } = SLOTS[it.slot], f = STAT[stat].pct ? 10 : 1, i = itemLevel(it), v = l => Math.max(1, Math.round(CURVE[stat](l) * w * f));
  return Math.max(v(i + n * PLUS), Math.round(v(i) + n * PLUS_MIN[stat] * f)) / f;
}
/** Podle čeho se kusy porovnávají mezi sebou (vylepšení je pro všechny na stejném místě stejné). */
export const itemScore = it => it ? itemLevel(it) + .7 * Object.keys(it.af || {}).length : -9;
/** Unese hrdina tenhle kus? */
export const canWear = (it, level) => level >= TIERS[it.tier].lv;
/** Vylepšit jde nejvýš o tolik stupňů nad úroveň hrdiny. Kdo si přivydělá farmením, může být o kus napřed. */
export const UP_OVER = 5;
export const upCost = (slot, n) => Math.round((10 + 4.3 * n) * SLOTS[slot].size);
const scaleOf = tier => coinScale(TIERS[tier].lv);
/** Vyrobit kus na prázdné místo, nebo překovat ten svůj na lepší materiál. Čím lepší kvalita, tím víc práce: legendární kus z minulé mapy se proto vyplatí chvíli donosit. */
const CRAFT = [1, 1, 1.1, 1.2, 1.5, 2];
export const forgeCost = (slot, tier, rar = 1) => ({ coins: Math.round(40 * SLOTS[slot].size * scaleOf(tier) * CRAFT[rar]), mat: Math.round(15 * SLOTS[slot].size * CRAFT[rar]) });
export const offerPrice = it => Math.round(45 * SLOTS[it.slot].size * scaleOf(it.tier) * [.6, 1, 1.9, 4.6, 15, 42][it.rar]);
export const sellPrice = it => Math.max(1, Math.round(4 * scaleOf(it.tier) * [.5, 1, 2, 5, 14, 40][it.rar]));
/** Výměna: vzácný a lepší kus za stejně dobrý na jiné místo. Spojení: tři stejně dobré za jeden lepší. */
export const swapPrice = it => Math.round(scaleOf(it.tier) * [0, 0, 0, 60, 160, 420][it.rar]);
export const mergePrice = (rar, tier) => Math.round(scaleOf(tier) * [0, 0, 30, 90, 300][rar]);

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
const reduction = (def, lv) => def / (def + 2.2 * (2 * lv + CURVE.def(gearAt(lv))));
export const attrOf = (S, k, level = levelOf(S.xp).level) => level + training(S.attr[k] || 0).plus;
export function heroStats(S, day = dayKey()) {
  const level = levelOf(S.xp).level, attr = Object.fromEntries(Object.keys(ATTR).map(k => [k, attrOf(S, k, level)])), t = { atk: 0, hp: 0, def: 0, crit: 0, luck: 0 }, pc = { atk: 0, hp: 0, def: 0, crit: 0, luck: 0, coin: 0 };
  for (const it of Object.values(S.gear)) if (it) { t[SLOTS[it.slot].stat] += itemValue(it, S.up?.[it.slot]); for (const [k, v] of Object.entries(it.af || {})) pc[k] += v; }
  for (const [k, v] of Object.entries(petBonus(S.pet, S.stats?.good || 0))) pc[k] += v;
  for (const k of ['atk', 'hp', 'luck']) if (S.elix?.[k] === day) pc[k] += ELIXIR[k].add;
  const def = Math.round((2 * attr.kaz + t.def) * (1 + pc.def / 100)), luck = attr.srd * .5 + t.luck + pc.luck;
  return {
    level, attr, atk: Math.round((16 + 4.4 * attr.sil + t.atk) * (1 + pc.atk / 100)), hp: Math.round((60 + 10 * attr.vit + t.hp) * (1 + pc.hp / 100)), def, red: reduction(def, level),
    crit: clamp(4 + attr.mys * .25 + t.crit + pc.crit, 0, 60) / 100, critDmg: 1.75, luck: luck / 100, coin: 1 + luck / 200 + pc.coin / 100,
  };
}
/** Kolik z jednotlivých hodnot dává samotná vlastnost (pro obrazovku hrdiny). */
export const attrGives = (k, v) => ({ sil: Math.round(4.4 * v), vit: 10 * v, kaz: 2 * v, mys: v * .25, srd: v * .5 })[k];
export const power = s => Math.round(Math.sqrt(s.atk * (1 + s.crit * (s.critDmg - 1)) * s.hp / (1 - s.red)));

// ---------- Lektvary a kouzla ----------
/** Lektvar doplní všechny životy, je to tedy jeden pokus navíc. Každý povedený den dá jeden, dva se dají koupit. */
export const POTION_MAX = 5, POTIONS_PER_DAY = 2;
export const ELIXIR = { atk: { name: 'Elixír síly', text: '+15 % útok do konce dne', add: 15, icon: 'elix0' }, hp: { name: 'Elixír výdrže', text: '+15 % životy do konce dne', add: 15, icon: 'elix1' }, luck: { name: 'Elixír štěstí', text: '+30 % štěstí do konce dne', add: 30, icon: 'elix2' } };
/** První lektvar stojí zhruba tolik, co vydělá jeden tábor při farmení. */
export const potionPrice = (level, bought = 0) => Math.round((bought ? 60 : 40) * coinScale(level));
/** Kolikrát za den jde prohrát v podzemí a s denním bossem. Výhra pokus nestojí. */
export const TRIES = 3;
export const elixirPrice = level => Math.round(55 * coinScale(level));
export const shieldPrice = level => Math.round(200 * coinScale(level));
export const SHIELDS_MAX = 2;

// ---------- Mapy, tábory a příšery ----------
// Každá mapa má šest táborů. Náčelník hlídá palisádu k dalšímu a při první porážce dá výbavu na dané místo.
export const CAMPS = 6;
export const ZONES = [
  { name: 'Slunná louka', lv: [1, 3, 5, 7, 8, 9], boss: 'boar', bossLv: 11, loot: ['gloves', 'weapon', 'boots', 'helm', 'armor', 'ring'],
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
ZONES.forEach((z, i) => { z.tier = i + 1; });
export const TOWN = { name: 'Městečko' };
/** Jakou výbavu hra čeká na dané úrovni: materiál i s vylepšením a obvyklou kvalitou (vychází ze simulace postupu). Od druhé mapy počítá s tím, že epických a legendárních kusů přibývá. */
export const gearAt = l => l < 11 ? 1.45 * l - .9 : 15 + 1.25 * (l - 11) + 4.5 * (1 - 2 ** ((11 - l) / 6));
/** Co hrdinovi postupně přidají přídavky na výbavě, mazlíček a trénink z úkolů (taky ze simulace). */
const extra = l => 1 + Math.min(.22, .0075 * Math.max(0, l - 10));
/** Průměrný hrdina dané úrovně s danou výbavou. Podle něj jsou nastavené všechny příšery. */
const ref = (l, g) => ({ atk: (16 + 4.4 * l + CURVE.atk(g)) * 1.05 * extra(l), hp: (60 + 10 * l + CURVE.hp(g)) * extra(l) });
export const mobStats = (lv, g = gearAt(lv)) => { const q = ref(lv, g); return { hp: q.atk * 5.4, dmg: q.hp * .09 }; };
/** Rozdíl úrovní: na silnější příšery míň platí tvoje rány a jejich víc bolí. Slabší příšery bolí rychle čím dál míň, takže starými tábory jde projít několika za sebou. */
export const edge = (hero, mob) => { const d = mob - hero; return { deal: clamp(1 - .05 * d, .3, 1.4), take: d > 0 ? Math.min(2.2, 1 + .06 * d) : Math.max(.05, .8 ** -d) }; };
/** Kolik z rány dá obyčejná příšera (naměřeno botem): celý tábor stejné úrovně stojí zhruba třetinu životů. A kolik při farmení, kdy už tábor jednou padl: na jedny životy jde projít zhruba tři. */
export const BITE = .45, TAME = .27;
/** Náčelníci a bossové: touch = obyčejná rána zblízka, spec = ohlášený útok, kterému se dá uhnout. mad = po kolika vteřinách se rozzuří, takže se nedají umlátit donekonečna. prize = coiny za první porážku, coins = za každou další. */
export const CHIEF = { hp: 5.8, dmg: 1.35, touch: .22, spec: 1.75, mad: 60, xp: 15, first: 100, coins: 24, prize: 60 }, BOSS = { hp: 12.5, dmg: 1.35, touch: .28, spec: 1.6, mad: 110, xp: 40, first: 400, coins: 70, prize: 200 };
/** Vyrovnání náčelníků a bossů (naměřeno botem): kolikrát silnější dostali být, aby byl každý pro hrdinu na úrovni tábora stejně těžký. Půlka jde do životů, půlka do ran. */
export const EVEN = [[1.22, 1.64, 1.54, 1.96, .75, 1.35, .53], [1.35, 1.88, 1.88, 1.58, .79, 1.33, .58], [2.32, .84, 2.01, 1.76, 1.83, 1.65, .88], [2.48, 2.47, 1.51, 1.91, 1.68, 1.45, .92], [1.02, 1.79, 1.92, 1.86, 1.18, 1.61, .67], [2.09, 1.61, .96, 1.96, 1.33, 1.36, 1], [2.97, 1.84, 1.87, 1.83, .86, 1.33, .75], [1.68, 2.82, .8, 2.17, 1.58, 1.42, .82]];
/** Úplně první náčelník je slabší než ostatní: první výhra má přijít hned první den, i když je úkolů jen pár. */
const EASY = 1.8, ease = (z, c) => z || c ? 1 : EASY;
export const evenOf = (z, c) => EVEN[z][c] / ease(z, c);
/** Odhodlání: každý pád v novém táboře přidá do dalších pokusů pár procent k ránám, dokud tábor nepadne. Nikdo tak nezůstane stát navždy. */
export const GRIT = .06, GRIT_MAX = 5;
export const gritOf = S => GRIT * Math.min(GRIT_MAX, S.world.grit || 0);
/** Hrdina, jakého hra na dané úrovni čeká, a jeho celková síla proti příšeře jiné úrovně. */
const model = l => { const g = gearAt(l), q = ref(l, g); return { level: l, atk: q.atk / 1.05, hp: q.hp, red: 1 / 3.2, crit: (4 + l / 4 + CURVE.crit(g)) / 100, critDmg: 1.75 }; };
const force = (h, lv) => { const e = edge(h.level, lv); return h.atk * (1 + h.crit * (h.critDmg - 1)) * e.deal * h.hp / (1 - h.red) / e.take; };
/** Jak si hrdina stojí proti náčelníkovi tábora: 1 = přesně tak, jak hra čeká, běžný hráč pak vyhraje zhruba každý druhý pokus. */
export const standing = (h, z, c, grit = 0) => { const Z = ZONES[z], boss = c === CAMPS, lv = boss ? Z.bossLv : Z.lv[c] + 1; return force(h, lv) * (1 + grit) * ease(z, c) / force(model(boss ? lv : lv - 1), lv); };
/** Jaké úrovni hrdina odpovídá svou silou. S dobrou výbavou si troufne i na příšery nad svou úrovní, bez ní ani na ty svoje. */
export const might = h => { let l = Math.max(1, h.level - 8); while (l < 99 && force(h, l + 1) >= force(model(l + 1), l + 1)) l++; return l; };
export const HARD = [{ to: .8, name: 'moc silný', d: 3 }, { to: .93, name: 'těžký', d: 2 }, { to: 1.15, name: 'akorát', d: 1 }, { to: Infinity, name: 'snadný', d: 1 }];
export const hardness = q => HARD.find(x => q < x.to);
/** Jakou část výdělku dá příšera, nad kterou už hrdina vyrostl. Nejvíc se vyplácí poslední tábory. */
export const pay = (lv, hero) => [1, .8, .6, .4, .25][clamp(hero - lv - 3, 0, 4)] * (hero - lv > 7 ? .6 : 1);
/** Zkušenosti dávají hlavně úkoly. */
export const mobXp = (lv, hero) => hero - lv <= 2 ? 2 : hero - lv <= 4 ? 1 : 0;
export const mobCoins = (lv, hero) => 2 * coinScale(lv) * pay(lv, hero);
export const matChance = (lv, hero, luck = 0) => .55 * pay(lv, hero) * (1 + luck);
/** Kolik příšer je u jednoho tábora a kolik coinů dá, když se vyčistí celý znovu. */
export const PACK = 9;
export const campCoins = (z, c, hero) => { const Z = ZONES[z], boss = c === CAMPS, lv = boss ? Z.bossLv : Z.lv[c] + 1; return Math.round((boss ? BOSS.coins : CHIEF.coins) * coinScale(lv) * pay(lv, hero) + (boss ? 0 : PACK * mobCoins(Z.lv[c], hero))); };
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
  return { ...foe(lv, boss ? 1.12 : Math.min(1, .57 + .07 * f)), id, boss, zone: zi, name: boss ? `Stín: ${BOSSES[id].name}` : mobName(id) };
}
export const tierAt = lv => clamp(ZONES.findIndex(q => lv <= q.bossLv) + 1 || 8, 1, 8);
export function towerReward(f) { const lv = f, boss = f % 10 === 0; return { coins: Math.round((boss ? 60 : 15) * coinScale(lv)), xp: boss ? 200 : 50, mat: boss ? 12 : 4, tier: tierAt(lv), item: f % 5 === 0 }; }
const DAILY = [
  ['Pondělní Mrzout', 'bear'], ['Úterní Únava', 'queen'], ['Středeční Stres', 'dragon'], ['Čtvrteční Chaos', 'dwarf'], ['Páteční Pokušení', 'pharaoh'], ['Sobotní Lenoch', 'boar'], ['Nedělní Nuda', 'vodnik']];
/** Denní boss se měří s hrdinou, jaký zrovna je: s plnými životy vyhraje zhruba tři souboje ze čtyř. */
export const dailyBoss = (day, h) => { const [name, id] = DAILY[dow(day)]; return { lv: h.level, hp: Math.round(h.atk * (1 + h.crit * (h.critDmg - 1)) * 7), atk: Math.round(h.hp / (1 - h.red) / 8.4), crit: .1, critDmg: 1.75, red: 0, id, name, boss: true }; };
export const dailyReward = level => ({ coins: Math.round(40 * coinScale(level)), xp: 150, mat: 5 });

// ---------- Denní truhla: jediné místo s odměnou za celý den ----------
// Každý sedmý den série je zlatá, každý třicátý legendární. Kus výbavy je v ní vždycky, většinou ale brak.
export const CHEST = [{ name: 'Denní truhla', icon: 'chest0', coins: 90, xp: 400, mat: 5, potions: 0 }, { name: 'Zlatá truhla', icon: 'chest2', coins: 240, xp: 700, mat: 14, potions: 1 }, { name: 'Legendární truhla', icon: 'chest3', coins: 480, xp: 1200, mat: 24, potions: 2 }];
export const chestKind = streak => streak > 0 && streak % 30 === 0 ? 2 : streak > 0 && streak % 7 === 0 ? 1 : 0;
export const daysToGold = streak => 7 - streak % 7;
/** Šance na něco opravdu dobrého (epické nebo legendární) v denní truhle podle toho, kolik splněných dní už nic takového nepadlo. Sedmá truhla ho má jisté. */
export const GOODIES = [.06, .1, .17, .28, .45, .7, 1];
/** Jaká část dobrých kusů je legendární: z denní truhly, ze zlaté, od bosse mapy a ve výloze u kupce. */
export const TOP = { chest: .25, gold: .35, boss: .25, shop: .2 };
/** Zlatá truhla má dobrý kus jistý, legendární truhla rovnou legendární. */
export const epicChance = (kind, dry = 0, luck = 0) => kind ? 1 : Math.min(1, GOODIES[Math.min(dry, GOODIES.length - 1)] * (1 + luck * .5));
/** Pravděpodobnost jednotlivých kvalit, tak jak ji ukazuje zavřená truhla. */
export function chestOdds(kind, { dry = 0, luck = 0 } = {}) {
  const e = epicChance(kind, dry, luck), leg = kind === 2 ? 1 : e * (kind ? TOP.gold : TOP.chest), rest = 1 - e, c = [.12, .34, .7].map(v => Math.min(1, v * (1 + luck * .5)));
  return [rest * (1 - c[2]), rest * (c[2] - c[1]), rest * (c[1] - c[0]), rest * c[0], e - leg, leg];
}
/** Vylosuje kvalitu podle tabulky šancí. */
export const rollOf = (odds, r = Math.random) => { let x = r(); for (let q = 5; q > 0; q--) if ((x -= odds[q]) < 0) return q; return 0; };
export const chestRarity = (kind, { dry = 0, luck = 0, r = Math.random } = {}) => rollOf(chestOdds(kind, { dry, luck }), r);
/** První porážka náčelníka: slíbený kus, občas ale padne něco mnohem lepšího. Boss mapy má epický kus jistý. */
export const campOdds = c => c === CAMPS ? [0, 0, 0, 0, 1 - TOP.boss, TOP.boss] : c > 3 ? [0, 0, 0, .94, .045, .015] : [0, 0, .94, 0, .045, .015];
/** Podzemí: každé páté patro kus jako z čerstvé denní truhly, každé desáté vzácný a s třetinovou šancí něco lepšího. */
export const towerOdds = (f, luck = 0) => f % 10 ? chestOdds(0, { luck }) : [0, 0, 0, .7, .22, .08];
/** Kam kus z truhly padne: spíš na místo, kde hrdinovi něco chybí. */
export function luckySlot(gear, rar, r = Math.random) { const w = SLOT_KEYS.map(k => !gear[k] ? 4 : gear[k].rar < Math.min(rar, 3) ? 3 : gear[k].rar >= rar && rar >= EPIC ? .4 : 1); let x = r() * w.reduce((a, b) => a + b); return SLOT_KEYS[w.findIndex(v => (x -= v) < 0)] || SLOT_KEYS[0]; }
export function chestLoot({ level, tier, kind = 0, luck = 0, dry = 0, gear = {}, r = Math.random }) {
  const s = coinScale(level), C = CHEST[kind], rar = chestRarity(kind, { dry, luck, r }); return { coins: Math.round(C.coins * s), xp: C.xp, mat: C.mat, tier, potions: C.potions, item: makeItem(tier, { r, rar, slot: luckySlot(gear, rar, r) }) };
}

// ---------- Oheň za patami: odměna za sérii, kterou nejde koupit ani vybojovat ----------
export const TRAILS = [{ at: 3, name: 'Jiskry za patami' }, { at: 7, name: 'Ohnivá stopa' }, { at: 30, name: 'Modrý oheň' }, { at: 100, name: 'Hvězdný oheň' }];
/** Jaký oheň hrdina za sebou nechává: −1 zatím žádný. Drží, dokud drží série. */
export const trailOf = streak => TRAILS.findLastIndex(t => streak >= t.at);

// ---------- Úspěchy ----------
const topUp = S => Math.max(0, ...Object.values(S.up || {})), epics = S => SLOT_KEYS.filter(k => S.gear[k]?.rar >= EPIC).length;
const conquered = S => S.world.prog.reduce((a, p) => a + Math.min(p, CAMPS), 0);
export const ACH = [
  ['first', 'První krok', 'Splň první úkol', S => S.stats.done >= 1], ['h25', 'Rozjezd', 'Splň 25 úkolů', S => S.stats.done >= 25], ['h100', 'Stovka', 'Splň 100 úkolů', S => S.stats.done >= 100], ['h500', 'Stroj', 'Splň 500 úkolů', S => S.stats.done >= 500],
  ['s3', 'Zahřátí', 'Série 3 dny', S => S.best >= 3], ['s7', 'Týden v kuse', 'Série 7 dní', S => S.best >= 7], ['s21', 'Zvyk je na světě', 'Série 21 dní', S => S.best >= 21], ['s66', 'Druhá přirozenost', 'Série 66 dní', S => S.best >= 66],
  ['p1', 'Perfektní den', 'Splň všechno za den', S => S.stats.perfect >= 1], ['p10', 'Desetkrát perfektně', '10 perfektních dnů', S => S.stats.perfect >= 10], ['back', 'Zpátky v sedle', 'Vrať se po nepovedeném dni', S => !!S.stats.back],
  ['c1', 'První tábor', 'Dobuď tábor', S => conquered(S) >= 1], ['c6', 'Pán louky', 'Dobuď 6 táborů', S => conquered(S) >= 6], ['c24', 'Dobyvatel', 'Dobuď 24 táborů', S => conquered(S) >= 24],
  ['b1', 'Konec odkládání', 'Poraz Kance Zítráka', S => bossesDown(S) >= 1], ['b4', 'V půlce cesty', 'Poraz 4 bosse', S => bossesDown(S) >= 4], ['b8', 'Konec prokrastinace', 'Poraz Lenoru', S => bossesDown(S) >= 8],
  ['k100', 'Lovec', 'Poraz 100 příšer', S => S.stats.kills >= 100], ['k1000', 'Postrach kraje', 'Poraz 1000 příšer', S => S.stats.kills >= 1000], ['bst', 'Znalec', 'Potkej 24 druhů příšer', S => Object.keys(S.stats.mobs).length >= 24],
  ['t5', 'Pod zemí', '5. patro podzemí', S => S.tower > 5], ['t20', 'Hluboko', '20. patro podzemí', S => S.tower > 20], ['t50', 'Na dně', '50. patro podzemí', S => S.tower > 50],
  ['set', 'Celá sada', 'Obsaď všech 10 míst výbavou', S => SLOT_KEYS.every(k => S.gear[k])], ['p5', 'Kovářův přítel', 'Vylepši něco na +5', S => topUp(S) >= 5], ['p10x', 'Mistrovská práce', 'Vylepši něco na +15', S => topUp(S) >= 15],
  ['epic', 'Fialová záře', 'Získej epický kus', S => !!S.stats.epic], ['leg', 'Legenda', 'Získej legendární kus', S => !!S.stats.legend], ['wings', 'Křídla', 'Nos deset epických kusů naráz', S => epics(S) >= 10],
  ['pet', 'Nový kamarád', 'Pořiď si mazlíčka', S => S.pets.length > 1], ['duel', 'Přátelské klání', 'Vyhraj souboj s kamarádem', S => S.stats.duels >= 1], ['focus', 'Hluboký ponor', '10× splň úkol s časovačem', S => S.stats.focus >= 10],
];

/** Postup k odznaku jako [mám, cíl]. Odznaky, které se nepočítají, vrací null. */
const COUNTS = { h: S => S.stats.done, s: S => S.best, c: conquered, b: S => bossesDown(S), k: S => S.stats.kills, t: S => S.tower - 1 }, EXTRA = { p10: [S => S.stats.perfect, 10], bst: [S => Object.keys(S.stats.mobs).length, 24], set: [S => SLOT_KEYS.filter(k => S.gear[k]).length, 10], wings: [epics, 10], p5: [topUp, 5], p10x: [topUp, 15], focus: [S => S.stats.focus, 10] };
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
  const h = heroStats(S), g = S.gear, kit = SLOT_KEYS.map(k => g[k] ? `${g[k].tier}${g[k].rar}` : '--').join(''), body = b64(JSON.stringify([3, S.name, h.level, h.atk, h.hp, +h.crit.toFixed(3), +h.red.toFixed(3), S.look, S.streak, kit, g.weapon?.icon || 'stick', S.pet, petStage(S.stats.good)]));
  return `HD3.${body}.${(hash(body) % 46656).toString(36)}`;
}
/** Přečte kód hrdiny. Kódy z předchozí verze (HD2) neznají kvalitu a mají poloviční útok. */
export function readCode(code) {
  const m = String(code).match(/HD([23])\.([\w-]+)\.([0-9a-z]{1,3})/); if (!m || (hash(m[2]) % 46656).toString(36) !== m[3]) return null;
  try {
    const a = JSON.parse(unb64(m[2])), old = m[1] === '2', n = (v, lo, hi) => { v = Number(v); if (!Number.isFinite(v)) throw 0; return clamp(v, lo, hi); }, L = a[7] || {}, T = i => { const t = n(a[i], -1, 8) | 0; return t < 0 ? null : [t, 1]; }, icon = a[old ? 13 : 10], pet = a[old ? 16 : 11], weapon = WEAPONS.includes(icon) ? icon : 'stick';
    const gear = old ? { helm: T(9), armor: T(10), boots: T(11), gloves: T(12), weapon: T(14), shield: T(15) } : Object.fromEntries(SLOT_KEYS.map((k, i) => [k, /^[0-8][0-5]$/.test(String(a[9]).slice(i * 2, i * 2 + 2)) ? [+a[9][i * 2], +a[9][i * 2 + 1]] : null])); if (gear.weapon) gear.weapon.push(weapon);
    return { name: String(a[1]).slice(0, 16), level: n(a[2], 1, 999) | 0, atk: n(a[3], 1, 1e6) * (old ? 2 : 1), hp: n(a[4], 1, 1e7), crit: n(a[5], 0, .7), critDmg: 1.75, red: n(a[6], 0, .8), look: { hair: n(L.hair || 0, 0, 9) | 0, skin: n(L.skin || 0, 0, 9) | 0, cloth: n(L.cloth || 0, 0, 9) | 0, long: L.long ? 1 : 0, hat: HATS.some(h => h.id === L.hat) ? L.hat : '' }, streak: n(a[8], 0, 99999) | 0, gear, weapon, pet: PETS.some(p => p.id === pet) ? pet : 'egg', stage: n(a[old ? 17 : 12], 0, 4) | 0 };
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
