# Hrdina dne

Pixelové RPG do telefonu, které pohání skutečné každodenní úkoly. Splněný úkol dá zkušenosti, coiny a lektvar. Životy se ve světě samy nedoplňují, takže další tábor padne díky tomu, co se povede ve skutečnosti.

- **Hrát:** https://vojtechstef-rgb.github.io/hrdina-dne/ (iPhone: Safari → Sdílet → Přidat na plochu)
- **Bez závislostí:** čisté HTML, CSS a JavaScript. Grafika i zvuky vznikají v kódu.
- **Data:** zůstávají jen v telefonu (localStorage a IndexedDB). Záloha: Úspěchy → Nastavení. Se zapnutými upozorněními zná server jen jejich časy, texty jsou zašifrované.

## Jak hra funguje

- **Úkoly:** jeden seznam na dnešek, jedna truhla za splnění všeho. Den platí do série od 60 %.
- **Svět:** městečko a 8 map, na každé 6 očíslovaných táborů a boss. Náčelník tábora otevírá cestu dál.
- **Výbava:** 10 míst a 8 materiálů, z každé mapy jiný. Kusy padají, vyrábí je kovář a dají se desetkrát vylepšit.
- **Souboje:** denní boss, podzemí a aréna přátel přes kódy.

## Upozornění do telefonu

Webová aplikace se sama v daný čas neozve, musí ji vzbudit server. Tím je složka `server/`: malá služba pro [Cloudflare Workers](https://developers.cloudflare.com/workers/), které stačí plán zdarma.

- **Kdy zvoní:** ráno přehled dne, večer jen když něco chybí a úkol v nastavený čas. Když se hra neotevírá, zvoní čím dál míň a po dvou týdnech ztichne.
- **Soukromí:** texty si telefon šifruje sám pro sebe (RFC 8291). Server zná jen adresu telefonu a časy, po posledním zazvonění smaže obojí. Když zvonění neprojde, předá hře důvod a ta se přihlásí znovu, nebo ho ukáže.
- **Klíče:** server si je vytvoří sám při prvním spuštění, nic se nikam nevkládá.

**Založení:** na [dash.cloudflare.com](https://dash.cloudflare.com) zvolit Workers & Pages → Create application → GitHub → tento repozitář, nechat název `hrdina-dne` a dát Deploy. Totéž z počítače udělá `npx wrangler deploy`. Výslednou adresu zapsat do `SERVER` v `js/push.js`. Dokud je prázdná, hra upozornění vůbec nenabízí. Kopie hry na jiné adrese potřebuje ještě změnit `GAME` ve `wrangler.jsonc`.

## Kde co je

| Soubor | Obsah |
|---|---|
| `js/rules.js` | pravidla, odměny, příšery, předměty (čisté funkce) |
| `js/state.js` | stav, ukládání, dny, série a převod starší hry |
| `js/world.js`, `js/map.js`, `js/view.js` | chování světa, generátor map, kreslení se světlem a stíny |
| `js/mobs.js`, `js/props.js`, `js/houses.js`, `js/icons.js`, `js/sprites.js` | kresby |
| `js/app.js`, `js/core.js`, `js/ui.js` | start aplikace, záložky, listy a hlášky |
| `js/tasks.js`, `js/play.js`, `js/fights.js`, `js/hero.js`, `js/wins.js` | pět záložek |
| `js/shops.js`, `js/items.js`, `js/battle.js` | obchody, předměty, souboj jeden na jednoho |
| `js/scene.js`, `js/focus.js`, `js/share.js`, `js/audio.js` | scéna nad úkoly, časovač, sdílení, zvuky |
| `js/push.js`, `sw.js` | rozvrh a šifrování upozornění, jejich zobrazení a hra bez signálu |
| `server/index.js`, `wrangler.jsonc` | server upozornění a jeho nastavení |
| `tools/simulate.mjs` | simulace postupu na 100 dní: `node tools/simulate.mjs` |

Testy: `node --test tests/*.test.mjs`. Každé nahrání do `main` hru otestuje a samo nasadí. Písmo Jersey je pod licencí OFL.
