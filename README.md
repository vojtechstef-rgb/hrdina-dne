# Hrdina dne

Pixelové RPG do telefonu, které pohání skutečné každodenní návyky. Splněný návyk dá XP, coiny a energii. Energie je palivo pro souboje ve světě o osmi oblastech, kde na konci každé čeká boss: zosobněný zlozvyk.

- **Hrát:** https://vojtechstef-rgb.github.io/hrdina-dne/ (iPhone: Safari → Sdílet → Přidat na plochu)
- **Bez závislostí:** čisté HTML, CSS a JavaScript. Grafika i zvuky vznikají v kódu.
- **Data:** zůstávají jen v telefonu (localStorage a IndexedDB). Záloha je v Kronice → Nastavení.

## Kde co je

| Soubor | Obsah |
|---|---|
| `js/rules.js` | pravidla, odměny, příšery, předměty (čisté funkce) |
| `js/state.js` | stav, ukládání, dny a série |
| `js/world.js`, `js/map.js` | otevřený svět a jeho generátor |
| `js/sprites.js` | veškerá pixelová grafika |
| `js/app.js` | obrazovky |
| `js/village.js`, `js/scene.js` | rostoucí vesnice na úvodní obrazovce |
| `js/focus.js` | soustředěný režim s časovačem |
| `js/photo.js` | důkaz fotkou; místo pro budoucí AI kontrolu je `verify()` |
| `tools/simulate.mjs` | simulace postupu na 60 dní: `node tools/simulate.mjs` |

Testy: `node --test tests/*.test.mjs`. Každé nahrání do `main` hru samo nasadí. Písmo Jersey je pod licencí OFL.
