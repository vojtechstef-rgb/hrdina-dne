# Hrdina dne

Pixelové RPG do telefonu, které pohání skutečné každodenní úkoly. Splněné úkoly dají zkušenosti, coiny a lektvar na další pokus. Každý den se tak dá přijít, něco vylepšit a zkusit o jeden tábor dál.

- **Hrát:** https://vojtechstef-rgb.github.io/hrdina-dne/ (iPhone: Safari → Sdílet → Přidat na plochu)
- **Bez závislostí:** čisté HTML, CSS a JavaScript. Grafika i zvuky vznikají v kódu.
- **Zkušební hra:** Úspěchy → Nastavení → Kód, slovo `LEGENDA`. Hrdina na libovolné mapě nebo po dohrání, v obvyklé, epické i legendární výbavě. Jde v ní přeskočit den i tábor. Má vlastní uložení, opravdové hry se nedotkne, a druhý den se zase otevře ta opravdová.
- **Data:** zůstávají jen v telefonu (localStorage a IndexedDB). Záloha: Úspěchy → Nastavení. Se zapnutými upozorněními zná server jen jejich časy, texty jsou zašifrované.

## Jak hra funguje

- **Úkoly:** jeden seznam na dnešek, jedna truhla za splnění všeho. Každý sedmý den série je zlatá a počká, dokud se neotevře. Den platí do série od 60 % a s tím přijde i lektvar. Úkoly dávají skoro 90 % zkušeností a zhruba polovinu coinů.
- **Svět:** městečko a 8 map, na každé 6 očíslovaných táborů a boss. Na nový tábor se jde s plnými životy: porážka náčelníka je doplní, příšery kolem zmizí a už se nevrátí.
- **Pád:** hrdina má nula životů a vrátí se k poslednímu dobytému táboru. Životy doplní lektvar (jeden denně za úkoly, dva jdou koupit), nebo nový den ve 4:00. Každý pád v novém táboře přidá 6 % k útoku, dokud tábor nepadne.
- **Farmení:** tlačítko vrátí příšery do dobytých táborů, každý jde projít jednou denně. Jeden tábor zaplatí zhruba jeden lektvar.
- **Výbava:** 10 míst, 8 materiálů a 6 kvalit od mizerné po legendární. Materiál patří k mapě, kvalita je náhoda. Všechno je vidět na hrdinovi a od vzácné kvality to září.
- **Síla kusu:** sčítá materiál a kvalitu. Epický kus porazí obyčejný z další mapy, legendární i ten o dvě mapy dál.
- **Kvalita:** jen padá nebo se kupuje. Kdo plní všechny úkoly, tomu z denní truhly padne epický nebo legendární kus zhruba jednou za tři dny, nejpozději za týden. Šance s každým splněným dnem roste a je napsaná na truhle. Zlatá truhla a boss mapy dají dobrý kus vždycky.
- **Dobrý kus se neztratí:** kovář ho překove na lepší materiál a kvalita zůstane, jde vyměnit na jiné místo a tři stejně dobré se spojí v jeden lepší.
- **Vylepšení:** stojí jen coiny a patří k místu, takže platí i pro další kusy. Nejvýš o pět stupňů nad úroveň hrdiny.
- **Oheň za patami:** odměna za sérii, kterou nejde koupit ani vybojovat. Od 3 dnů jiskry, od 7 ohnivá stopa, od 30 modrá a od 100 hvězdná.
- **Souboje:** denní boss, podzemí a aréna přátel přes kódy. Bojuje se vždy s plnou silou a životů ve světě se to netýká. Podzemí i denní boss mají tři pokusy denně, výhra se nepočítá.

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
| `js/wear.js`, `js/figure.js`, `js/stage.js` | kresby výbavy, skládání hrdiny do vrstev, živý hrdina v aplikaci |
| `js/reveal.js` | otevírání truhly |
| `js/mobs.js`, `js/props.js`, `js/houses.js`, `js/icons.js`, `js/sprites.js` | ostatní kresby |
| `js/app.js`, `js/core.js`, `js/ui.js` | start aplikace, záložky, listy a hlášky |
| `js/tasks.js`, `js/play.js`, `js/fights.js`, `js/hero.js`, `js/wins.js` | pět záložek |
| `js/shops.js`, `js/items.js`, `js/battle.js` | obchody, předměty, souboj jeden na jednoho |
| `js/scene.js`, `js/focus.js`, `js/share.js`, `js/audio.js` | scéna nad úkoly, časovač, sdílení, zvuky |
| `js/push.js`, `sw.js` | rozvrh a šifrování upozornění, jejich zobrazení a hra bez signálu |
| `server/index.js`, `wrangler.jsonc` | server upozornění a jeho nastavení |
| `tools/simulate.mjs` | simulace postupu na 100 dní: `node tools/simulate.mjs` |

Testy: `node --test tests/*.test.mjs`. Každé nahrání do `main` hru otestuje a samo nasadí. Písmo Jersey je pod licencí OFL.
