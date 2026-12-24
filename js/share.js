// Karta hrdiny jako obrázek a sdílení přes nabídku iPhonu.
import * as R from './rules.js';
import * as St from './state.js';
import { iconCanvas, petSprite } from './sprites.js';
import { backdrop } from './battle.js';
import { sheet, title } from './ui.js';
export async function shareHero(S, hero) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const k = 12, h = R.heroStats(S), bg = backdrop(90, 80, R.topZone(S), 0, 48), q = bg.getContext('2d'), pet = petSprite(S.pet, R.petStage(St.goodDays())), y = 68, sh = (x, r) => { q.fillStyle = 'rgba(28,18,48,.32)'; q.beginPath(); q.ellipse(x, y, r, 2.4, 0, 0, 7); q.fill(); };
  const x = 38; sh(x + hero.width - 9, 7); q.drawImage(hero, x, y - hero.height + 1); sh(x + hero.width + 10, pet.c.width * .36); q.drawImage(pet.l, x + hero.width + 10 - (pet.c.width >> 1), y + 2 - pet.c.height); g.drawImage(bg, 0, 0, 90 * k, 80 * k);
  g.fillStyle = '#2b1b2e'; g.fillRect(0, 960, 1080, 390); g.fillStyle = '#ffc83d'; g.fillRect(0, 960, 1080, 12); g.fillStyle = '#fff6e0'; g.textBaseline = 'top'; g.font = '150px Jersey10'; g.fillText(S.name, 60, 990, 960); g.font = '58px Jersey'; g.fillStyle = '#ffc83d'; g.fillText(`Úroveň ${h.level} · útok ${h.atk} · životy ${h.hp}`, 64, 1130, 950); g.drawImage(iconCanvas('flame'), 64, 1218, 80, 88); g.fillStyle = '#fff6e0'; g.fillText(`${R.plural(St.streakNow(), 'den', 'dny', 'dní')} v řadě, ${R.plural(S.stats.done, 'splněný úkol', 'splněné úkoly', 'splněných úkolů')}`, 166, 1232, 860); g.font = '84px Jersey10'; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#2b1b2e'; g.strokeText('Hrdina dne', 60, 50); g.fillText('Hrdina dne', 60, 50);
  const b = await new Promise(f => c.toBlob(f, 'image/png')), f = new File([b], 'hrdina-dne.png', { type: 'image/png' }); try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } const u = URL.createObjectURL(b); sheet(`${title('Karta hrdiny')}<img src="${u}" style="width:100%;display:block" alt="Karta hrdiny"><p class="muted center">Podrž na obrázku prst a ulož si ho.</p>`, { mid: 1, close: () => URL.revokeObjectURL(u) });
}
export async function shareText(text, toast) { try { if (navigator.share) return await navigator.share({ text }); await navigator.clipboard.writeText(text); toast('Zkopírováno', { icon: 'check' }); } catch (e) { if (e.name !== 'AbortError') toast('Sdílení se nepovedlo. Zkopíruj kód ručně.'); } }
