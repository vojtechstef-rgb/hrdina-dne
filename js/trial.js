// Zkušební hra: hrdina, jakého má hráč po příchodu na zvolenou mapu, nebo rovnou po dohrání. Opravdové hry se nedotkne.
import * as R from './rules.js';
import * as St from './state.js';
/** Kód, který zkušební hru odemkne (Nastavení → Kód). */
export const CODE = 'LEGENDA';
/** Místo mapy: všechno dobyté a odemčené. */
export const END = 8;
export const KITS = ['Obvyklá', 'Epická', 'Legendární'];
/** Obvyklý hrdina na začátku map 1 až 8 a po dohrání (ze simulace postupu): den, úroveň, vylepšení, trénink každé vlastnosti, patro podzemí, coiny, průměrná kvalita výbavy. */
const AT = [[1, 3, 3, 2, 2, 60, 0], [8, 10, 11, 14, 11, 80, 2.3], [15, 16, 17, 27, 19, 110, 2.9], [23, 23, 24, 43, 28, 140, 3.3], [32, 30, 30, 59, 36, 150, 3.5], [41, 37, 36, 75, 42, 160, 3.6], [50, 44, 42, 93, 50, 200, 3.7], [59, 51, 48, 109, 59, 240, 3.7], [115, 62, 64, 180, 76, 20000, 4.5]];
const TASKS = [0, 2, 3, 4, 7], zero = () => Array(9).fill(0);
/** Obvyklá výbava je z předchozí mapy, epická a legendární z té zvolené. */
function gearFor(z, kit, r) {
  const tier = z === END ? 8 : z + (kit ? 1 : 0), q = AT[z][6]; if (!tier) return R.starterGear();
  return Object.fromEntries(R.SLOT_KEYS.map((slot, i) => [slot, R.makeItem(tier, { r, slot, rar: kit ? kit + 3 : Math.floor(q) + (i < q % 1 * 10 ? 1 : 0) })]));
}
/** Vylepšení rozdělená tak, jak vycházejí nejlevněji: malé kusy výš, velké níž. */
function upsFor(n, max) { const size = k => R.SLOTS[k].size, c = (4.3 * n + 10) / (R.SLOT_KEYS.reduce((a, k) => a + 1 / size(k), 0) / R.SLOT_KEYS.length); return Object.fromEntries(R.SLOT_KEYS.map(k => [k, R.clamp(Math.round((c / size(k) - 10) / 4.3), 0, max)])); }
/** Celá zkušební hra: jméno, vzhled, přátelé a nastavení jsou z té opravdové, zbytek odpovídá mapě z (0 až 7, nebo END) a výbavě kit. */
export function trialState(me, z, kit = 0) {
  const s = St.fresh(), T = R.dayKey(), [day, lv, ups, train, floor, coins] = AT[z], end = z === END, r = R.rngFrom(R.hash(`zk${z}${kit}`)), from = R.addDays(T, 1 - day), gear = gearFor(z, kit, r), level = Math.max(lv, ...Object.values(gear).map(it => it ? R.TIERS[it.tier].lv : 1));
  Object.assign(s, { name: me.name, look: { ...me.look }, friends: [...me.friends || []], set: { ...s.set, ...me.set }, created: from, lastDay: T, xp: Math.round(R.xpTotal(level) + .3 * R.xpNeed(level)), coins, potions: end ? R.POTION_MAX : 2, gear, up: z ? upsFor(ups, level + R.UP_OVER) : {}, tower: floor, streak: day - 1, best: day - 1, shields: day > 7 ? 2 : 1 });
  for (const k in s.attr) s.attr[k] = train; s.mats = zero().map((_, t) => end ? 99 : t && t <= z + 1 ? 12 + 6 * t : 0); s.world.prog = zero().slice(1).map((_, i) => i < z ? R.CAMPS + 1 : 0); s.world.zone = end ? -1 : z;
  s.pets = end ? R.PETS.map(p => p.id) : ['egg', 'cat', 'dog', 'turtle', 'owl'].slice(0, 1 + (z >> 1));
  s.habits = TASKS.map((n, i) => { const [name, icon, diff, a, b, target] = R.TEMPLATES[n]; return { id: 'zk' + i, name, icon, cat: R.ICON_CAT[icon] || 'kaz', diff, days: [0, 1, 2, 3, 4, 5, 6], from: a || '', to: b || '', target: target || 1, after: '', created: from }; });
  for (let i = 1; i < day; i++) { const l = i % 4 ? s.habits : s.habits.slice(0, 4), n = l.length; s.log[R.addDays(T, -i)] = { h: Object.fromEntries(l.map(h => [h.id, { n: h.target, r: [0, 0, 0, 0] }])), n, sum: [n, TASKS.length] }; s.stats.done += n; s.stats.good++; if (n === TASKS.length) s.stats.perfect++; }
  for (const h of s.habits) { const m = R.medalOf(Object.values(s.log).filter(l => l.h[h.id]).length); if (m >= 0) h.medal = m; }
  for (const Z of R.ZONES.slice(0, z)) for (const id of [...Z.mobs, Z.boss]) s.stats.mobs[id] = 14; s.stats.kills = z * 95 + (end ? 300 : 0);
  for (const it of Object.values(gear)) if (it?.rar === R.EPIC) s.stats.epic++; else if (it?.rar === R.LEGENDARY) { s.stats.epic++; s.stats.legend++; }
  if (end) { Object.assign(s.stats, { duels: 3, back: 1, focus: 12 }); s.seen['gift' + T.slice(0, 4)] = 1; }
  s.seen = { ...s.seen, move: 1, bell: 1, built: R.VILLAGE.filter(b => s.stats.done >= b.at).length }; s.trial = { z, kit, day: 0, go: 1 };
  s.seen.hats = R.HATS.filter(h => h.f(s)).map(h => h.id); for (const [id, , , f] of R.ACH) if (f(s)) s.ach[id] = T; return s;
}
