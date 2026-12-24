# Hrdina dne

Pixelové RPG do telefonu, které pohání skutečné každodenní úkoly. Splněný úkol dá zkušenosti, coiny a lektvar. Životy se ve světě samy nedoplňují, takže další tábor padne díky tomu, co se povede ve skutečnosti.

- **Hrát:** https://vojtechstef-rgb.github.io/hrdina-dne/ (iPhone: Safari → Sdílet → Přidat na plochu)
- **Bez závislostí:** čisté HTML, CSS a JavaScript. Grafika i zvuky vznikají v kódu.
- **Data:** zůstávají jen v telefonu (localStorage a IndexedDB). Záloha: Úspěchy → Nastavení.

## Jak hra funguje

- **Úkoly:** jeden seznam na dnešek, jedna truhla za splnění všeho. Den platí do série od 60 %.
- **Svět:** městečko a 8 map, na každé 6 očíslovaných táborů a boss. Náčelník tábora otevírá cestu dál.
- **Výbava:** 10 míst a 8 materiálů, z každé mapy jiný. Kusy padají, vyrábí je kovář a dají se desetkrát vylepšit.
- **Souboje:** denní boss, podzemí a aréna přátel přes kódy.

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
| `tools/simulate.mjs` | simulace postupu na 100 dní: `node tools/simulate.mjs` |

Testy: `node --test tests/*.test.mjs`. Každé nahrání do `main` hru otestuje a samo nasadí. Písmo Jersey je pod licencí OFL.
