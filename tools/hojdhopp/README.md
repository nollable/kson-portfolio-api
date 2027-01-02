# K-race

Spelet hette först Hojdhopp. Mappar, adresser, statistiknyckeln och sparade rekord heter fortfarande `hojdhopp`, så att inget tappas bort.

Spelet på tv:n i mancaven. Det byggs till en enda fil, `frontend/public/spel/hojdhopp.html`, som checkas in. Ändra aldrig den filen för hand.

```
cd frontend && npm ci && cd ..
node tools/hojdhopp/bygg.mjs
```

| Fil | Vad |
|---|---|
| `src/bikes.js` | Hojarna, trimmen och däcken. Här finjusterar man känslan. |
| `src/tracks.js` | Banorna |
| `src/physics.js` | Fysiken och datorföraren. Går att köra utan webbläsare. |
| `src/looks.js` | Förarnas garderob: plagg, färger och färdiga förare |
| `src/rider.js` | Ritar föraren plagg för plagg |
| `src/art.js`, `src/scene.js` | Allt som ritas |
| `src/game.js` | Menyer, kontroller, tid och rekord |
| `src/mall.txt` | Sidan och stilarna |
| `src/sprites.js`, `src/times.js` | Skapas av verktygen nedan |

Verktyg, körs från den här mappen:

- `python3 verktyg/delar.py ../../docs/mc2/hojar` delar hojarna från garaget i kaross och hjul.
- `node verktyg/tider.mjs w` mäter tiderna som medaljerna bygger på. **Kör den när en hoj eller bana har ändrats.**
- `node verktyg/trim.mjs` visar vilken trim som är snabbast på varje bana.
- `node verktyg/volt.mjs` kollar att volterna går att landa.

Typsnittet är Jersey 15, se `font/LICENSE.txt`.
