# Plan: mc-garaget 2.0

`/mc` blir ett rum man ser snett uppifrån, med garage till vänster och mancave till höger. Väljer man en hoj rullar den ut på vridplattan och dess sida öppnas bredvid. Stänger man backar den in igen. Rummet redigeras i admin med utkast och publicering, som startsidan.

`docs/mc2/skiss/garaget.html` är facit för utseende och beteende. Öppna den i en webbläsare och klicka runt. Bilderna `1` till `6` i samma mapp visar de viktigaste lägena.

**Ritkoden i skissen får återanvändas.** Flytta den till TypeScript, dela upp den per fil och ge saker riktiga namn. Rita inte om något som redan ser rätt ut.

## Så används planen

- Planen är facit. En tråd bygger **en del** (G0, G1 ...) och läser hela planen och `CLAUDE.md` först.
- Gå ut från `feature/mc-2` och öppna PR mot den. **Aldrig mot `main`**, den går live direkt.
- Varje mål har ett ID, till exempel `G1.3`. PR-texten listar varje mål med bevis: testnamn, kommando eller skärmbild.
- Kan ett mål inte uppfyllas: stanna och skriv varför. Ändra inte målet och försvaga inget test.
- Den som bygger bockar inte av. Det gör granskningstråden.
- Bygg bara det som står här. Nya idéer skrivs i PR-texten.
- Rör bara filerna som delen äger. Behövs en ändring i en annan dels fil: skriv det i PR-texten.
- Texter läggs i en egen sektion per del i `mc.sv.json`, `mc.en.json`, `admin.mc.sv.json` och `admin.mc.en.json`.
- Inga nya beroenden. Rummet ritas på en vanlig canvas.

**Kontroller före varje PR:** `./mvnw -B verify`, och i `frontend/`: `npm run lint`, `npm test` och `npm run build`.

## Ordning och pauser

| Etapp | Del | Samtidigt | Beror på | Det här finns efteråt |
|---|---|---|---|---|
| 1 | G0 Grunden | ensam | | Inget syns, men allt gammalt fungerar |
| 2 | G1 Garaget | ensam | G0 | Garaget med hojar, lampa och mobil |
| 3 | G2 Utrullning och hojsida | ja, med G3 | G1 | Hojarna rullar ut och öppnar sin sida |
| 3 | G3 Mancave och teman | ja, med G2 | G1 | Hela rummet, pyntat efter tema |
| 4 | G4 Ljud och spel | ja, med G5 | G2, G3 | Motorljud, musik, tv-spel och biljard |
| 4 | G5 Admin | ja, med G4 | G3 | Allt går att redigera |
| 5 | G6 Koppla in | ensam | G4, G5 | Klart att granska |
| 6 | G7 Granskning | ny tråd | allt | Klart för `main` |

**Det går att pausa efter varje etapp**, hur länge som helst. Fältet `garage.view` avgör vad besökaren ser. Det står på `CLASSIC` (dagens garage) tills Andreas byter till `ROOM` i admin. Halvfärdigt arbete syns därför aldrig, och utkastet med `?preview=1` visar det nya rummet under tiden.

---

## Gemensam grund

### Beslut

- Temat följer startsidans tema. Garaget har en egen av-knapp för pyntet, men väljer inte eget tema.
- Stilen kan följa klockan: `KSON` på dagen och `NEON` på kvällen, efter `isSunUp` i `site/sun.ts`. `BRICK` går bara att välja fast.
- Sålda hojar får en tavla. Väggen har fem platser, i ordningen garage 1 till 3, mancave till höger, mancave till vänster. Vid fler bläddrar den sista tavlan mellan resten.
- El-mountainbiken lånar den femte platsen och tas ner när en tavla behöver den.
- Har hojen ingen golvplats, eller är platserna slut, visas den under garaget i listan. Den försvinner aldrig.
- Det klassiska garaget behålls i koden tills Andreas säger att det kan tas bort.

### Rummet

| Sak | Värde |
|---|---|
| Hela rummet | 1140 x 420 pixlar |
| Synligt på dator | 720 pixlar i bredd, med knappar för Mekhörnan och Mancave |
| Golvplatser | `LEFT_1` till `LEFT_3`, `RIGHT_1` till `RIGHT_3`, `LIFT` |
| Vridplatta | mitt i garaget, samma läge som i skissen |

Exakta lägen står i skissen: `SLOTS`, `WALL` och `STAGE`.

### Databasen

Nästa lediga nummer är `V21` när planen skrivs. Kontrollera innan. Ändra aldrig `V19` och `V20`.

| Tabell | Ändring |
|---|---|
| `motorcycle` | ny `garage_spot` varchar(10), valfri, värdena ovan. Unik bland hojar som inte är sålda (delindex) |
| `motorcycle` | ny `engine_sound` varchar(10): `V_TWIN`, `FOUR`, `SINGLE` eller `NONE`, standard `NONE` |
| `motorcycle` | `status` tillåter även `PLANNED` (Ska renoveras, To be restored, `--warn`) |
| `motorcycle` | `on_lift` förs över till `garage_spot = 'LIFT'` och kolumnen tas bort |
| `motorcycle_sprite` | nya `rear_x`, `rear_y`, `front_x`, `front_y`, `wheel_r`. Alla fem eller ingen, inom 120x64 |

Hjulpunkterna är navens mitt i pixelbildens egna pixlar. `wheel_r` är fälgens radie. Utan hjulpunkter rullar hojen ut utan att hjulen snurrar.

Startvärden, i en egen migrering. Den ändrar bara hojar som fortfarande finns och lägger inte tillbaka borttagna.

| Slug | Plats | Ljud | Bak x, y | Fram x, y | Radie |
|---|---|---|---|---|---|
| `harley-chopper` | `LEFT_1` | `V_TWIN` | 19, 47 | 97, 47 | 11 |
| `suzuki-gs-1000-1982` | `LIFT` | `FOUR` | 22, 50 | 90, 50 | 9 |
| `suzuki-gs-550-1978` | `LEFT_2` | `FOUR` | 22, 50 | 90, 50 | 9 |
| `suzuki-gs-550-1980` | `RIGHT_1` | `FOUR` | 22, 50 | 90, 50 | 9 |
| `suzuki-bandit-1200s-2002` | `RIGHT_2` | `FOUR` | 22, 50 | 90, 50 | 9 |
| `crescent-1260` (ny) | `LEFT_3` | `SINGLE` | 36, 53 | 83, 53 | 6 |

**Ny hoj:** `crescent-1260`, namn "Crescent 1260", status `PLANNED`, lampa 88, 24, 3, 5, reserv `NAKED`. Sammanfattning: "Farfars gamla moped. Nu är det min tur att ta hand om den." Engelska: "My grandfather's old moped. Now it's my turn to look after it." Farfar lever, så skriv aldrig något som låter som en minnestext.

### Kontraktet

Skrivs i `frontend/src/api/types.ts` och speglas av records. **Efter G0 ändras det inte** utan att Andreas godkänt det.

```ts
export type GarageSpot = 'LEFT_1' | 'LEFT_2' | 'LEFT_3' | 'RIGHT_1' | 'RIGHT_2' | 'RIGHT_3' | 'LIFT'
export type EngineSound = 'V_TWIN' | 'FOUR' | 'SINGLE' | 'NONE'
export interface Wheels { rearX: number; rearY: number; frontX: number; frontY: number; radius: number }

export interface Sprite { imageUrl: string; lamp: Lamp | null; wheels: Wheels | null }

// MotorcycleCard: onLift tas bort, de här läggs till
garageSpot: GarageSpot | null
engineSound: EngineSound

// SiteSettings: nytt fält. Saknas det, eller något i det, gäller standard.
export type GarageItem = 'engine' | 'air' | 'sofa' | 'speakers' | 'arcade' | 'pool' | 'desk' | 'bike' | 'printer' | 'rack'
export interface GarageSettings {
  view: 'CLASSIC' | 'ROOM'                       // standard CLASSIC
  style: 'AUTO' | 'KSON' | 'BRICK' | 'NEON'      // standard AUTO
  decor: boolean                                 // standard true
  items: Partial<Record<GarageItem, boolean>>    // en som saknas är på
}
```

| Metod och adress | Svar | Del |
|---|---|---|
| `PUT /api/admin/motorcycle-spots` | `{ "spots": { "LEFT_1": "harley-chopper", ... } }`. Hela golvet på en gång, i en transaktion, så att två hojar kan byta plats. Okänd eller såld hoj, eller samma hoj två gånger, ger 400. 204 | G5 |
| `PUT /api/admin/motorcycles/{slug}/sprite/wheels` | `Wheels` eller `null`, som `sprite/lamp` | G5 |

Blir en hoj `SOLD` töms `garage_spot`.

### Hastighet och tillgänglighet

Gäller alla delar:

- Rummet laddas `lazy` och påverkar inte startsidans storlek.
- Ritandet pausar när fliken är dold eller rummet inte syns. Stillastående saker ritas på en egen canvas en gång, inte varje bildruta.
- Allt som går att klicka på är en riktig knapp eller länk ovanpå canvasen, med namn för skärmläsare och synligt fokus.
- Med `prefers-reduced-motion` flyttas hojen direkt, och inget blinkar.
- Ljud startar aldrig av sig självt.
- Rummets innehåll finns också som vanlig lista med länkar, för sökmotorer och för den som inte kan se canvasen.

---

## Etapp 1

### G0. Grunden
**Äger:** migreringarna, `domain/motorcycle/`, `domain/site/`, `application/motorcycle/`, `api/types.ts`, textfilernas nya sektioner.

- [x] **G0.1** `docs/PLAN-mc2.md`, `docs/mc2/` och de två nya pixelbilderna ligger i `feature/mc-2`.
- [x] **G0.2** Migreringarna gör ändringarna ovan. Testat mot en databas som redan har `V20` och en egen ändrad hoj, som inte skrivs över.
- [x] **G0.3** Domänen validerar nya fält med rätt `field` i felet (ett test per regel).
- [x] **G0.4** `SiteSettings` har `garage`. En version sparad före ändringen går att läsa, publicera och återställa, och får `CLASSIC` (test).
- [x] **G0.5** Kontraktet är infört. Det klassiska garaget och admin fungerar som förut, med lyften från `garageSpot`.
- [x] **G0.6** Status `PLANNED` visas rätt i garaget, på hojsidan och i admin, på båda språken.

---

## Etapp 2

### G1. Garaget
**Äger:** `pages/McPage.tsx`, `components/mc/room/` (utom undermapparna som andra delar äger).

- [x] **G1.1** `McPage` visar rummet när `garage.view` är `ROOM`, annars det klassiska.
- [x] **G1.2** Garagedelen ser ut som `1-garaget.png` i alla tre stilar: vägg, golv, platser, verktygstavla, bänk med isärskruvad motor, lyft, verktygsskåp, hylla, tryckluft, däck, 3D-skrivare, fönster och klocka.
- [x] **G1.3** Hojarna får djup ur den vanliga pixelbilden, som i skissens `thick`. Ingen extra bild behövs. Hojar till höger speglas.
- [x] **G1.4** Hojarna står på sin `garageSpot`. Tomma platser visar kon eller kartong. Regeln för hojar utan plats är en ren funktion med test.
- [x] **G1.5** Väggens fem platser fylls enligt besluten. Ren funktion med test för 0, 3, 5 och 8 sålda, med och utan cykel.
- [x] **G1.6** Lampan går att släcka. Då tänds strålkastarna, och en hoj utan `lamp` förblir mörk.
- [x] **G1.7** Stilen följer inställningen, och `AUTO` byter själv vid soluppgång och solnedgång (test).
- [x] **G1.8** Mobil: rummet fyller höjden, man sveper i sidled, och fyra knappar flyttar kameran. Sidan själv rullar aldrig i sidled på 390 px.
- [x] **G1.9** Pixlarna är skarpa på vanliga skärmar och skärmar med hög upplösning.
- [x] **G1.10** Mätt med webbläsarens prestandaverktyg: en bildruta tar högst 8 ms på en vanlig dator, och högst 16 ms med fyra gånger långsammare processor.
- [x] **G1.11** Koden är delad per ansvar: rummets mått, ljus, kamera, varje möbelgrupp och klickytor i egna filer. Mancaven är en tom yta som G3 fyller.

---

## Etapp 3

### G2. Utrullning och hojsida
**Äger:** `components/mc/room/ride/`, `components/mc/room/panel/`.

- [x] **G2.1** Vald hoj rullar ut på vridplattan med snurrande hjul, kameran åker in och panelen öppnas, som `3-hojen-ute.png`. Hela rörelsen tar högst 1,2 sekunder.
- [x] **G2.2** Stäng, Escape eller bakåtknappen backar in hojen. Fokus går tillbaka till hojen.
- [x] **G2.3** Vald hoj står i adressen som `/mc#<slug>`, så att bakåt och framåt fungerar. Okänd slug visar bara garaget.
- [x] **G2.4** Panelen visar status, namn, sammanfattning, specar, de tre första bilderna och en tydlig länk till hela hojsidan. `/mc/<slug>` är oförändrad.
- [x] **G2.5** Byter man hoj medan en är ute åker den gamla in samtidigt som den nya åker ut.
- [x] **G2.6** En tavla öppnar panelen utan utrullning. Bänken visar de senaste logginläggen.
- [x] **G2.7** På mobil ligger panelen under rummet, som `6-mobil.png`.
- [x] **G2.8** Lägena (inne, på väg ut, ute, på väg in) är en ren funktion med test för varje övergång, även snabba klick.

### G3. Mancave och teman
**Äger:** `components/mc/room/mancave/`, `components/mc/room/decor/`.

- [x] **G3.1** Mancaven ser ut som `2-mancave.png`. Tv, bord och soffa ligger på samma mittlinje.
- [x] **G3.2** Varje pryl i `GarageItem` går att stänga av, och rummet ser helt ut utan den. Skärmbild med allt av.
- [x] **G3.3** Pynt för alla tio teman, på samma dagar som startsidan (`useTheme`). Ett nytt tema läggs till i en enda fil.
- [x] **G3.4** Saknar ett framtida tema pynt visas rummet utan, i stället för att något går sönder (test).
- [x] **G3.5** `decor: false` tar bort pyntet men inte prylarna. Då hänger den varma ljusslingan i mancaven.
- [x] **G3.6** Fönstret visar vädret från `useWeather`: regn, snö, dimma, moln och klart. Utan väder visas bara dag eller natt.

---

## Etapp 4

### G4. Ljud och spel
**Äger:** `components/mc/room/sound/`, `components/mc/room/games/`.

- [x] **G4.1** "Starta motorn" i panelen ger ljud efter `engineSound`, avgaser och en skakning. Knappen saknas vid `NONE`. Motorn stannar när panelen stängs.
- [x] **G4.2** Musiken startar från knappen eller högtalarna och stannar när man lämnar sidan. Allt ljud skapas i webbläsaren, inga ljudfiler.
- [x] **G4.3** **KONtrollförlust** (tv:n och den blå arkadmaskinen): hoppa över koner med valfri hoj, även sålda. Hojarna känns olika, enligt `FEEL` i skissen. En ny hoj utan egna värden får standard.
- [x] **G4.4** Spelets logik är en ren funktion. Ett test låter en robot spela med varje hoj i 60 sekunder, så att ingen hoj är omöjlig.
- [x] **G4.5** Vald hoj och rekord per hoj sparas i webbläsaren. Går det inte att spara fungerar spelet ändå.
- [x] **G4.6** **Luftslangen** (den röda arkadmaskinen) går att spela med piltangenter och knappar.
- [x] **G4.7** Biljardbordet: klick ger sprängskott, nästa klick ställer upp bollarna.
- [x] **G4.8** Mellanslag och piltangenter rullar inte sidan medan man spelar, men fungerar som vanligt annars.

### G5. Admin
**Äger:** `components/admin/site/GarageFields.tsx` med raden i `AdminSitePage`, `components/admin/mc/spots/`, `components/admin/mc/sprite/`, de två nya adresserna.

- [x] **G5.1** Ett nytt kort "Garaget" i gruppen mc på startsidans admin: vy, stil, pynt och prylar. Samma utkast, förhandsvisning och publicering som resten.
- [x] **G5.2** "Golvet" på `/admin/mc`: dra hojar mellan platserna, även med tangentbord. Två hojar kan byta plats. Sparas direkt.
- [x] **G5.3** Hjulen placeras på den förstorade pixelbilden, som lampan. En knapp provrullar hojen.
- [x] **G5.4** Motorljud väljs i hojens formulär, med en knapp för att lyssna.
- [x] **G5.5** "Markera som såld" frigör golvplatsen, och hojen får en tavla.
- [x] **G5.6** Fungerar på mobil, 390 px.

---

## Etapp 5

### G6. Koppla in
**Äger:** `components/mc/room/extras/`, statistikens inställningar, `App.tsx`, `README.md`.

- [x] **G6.1** Datorn i hörnet öppnar terminalen på kson.nu. Serverracket går till homelab. Är terminalen avstängd i admin händer inget vid datorn, och den går inte att klicka på.
- [x] **G6.2** Det som står i `docs/mc2/HEMLIGT.md` är byggt. Nämn det bara som "G6.2" i PR-texten, eftersom Andreas inte vill veta.
- [x] **G6.3** Statistiken räknar utrullade hojar, motorstart, spelade spel och musik, på samma sätt som `fun:garage-lamp`.
- [x] **G6.4** All text finns på svenska och engelska. "KONtrollförlust" heter "Cone Rage" på engelska.
- [x] **G6.5** `README.md` beskriver rummet kort.

---

## Etapp 6

### G7. Granskning
En ny tråd som inte har byggt något går igenom varje mål, kör kontrollerna själv och bockar av. Avvikelser skrivs som en lista. Granskaren rättar inte själv.

- [x] **G7.1** Jämför med skissen sida vid sida: dator och 390 px, tre stilar, tänt och släckt.
- [x] **G7.2** Skärmbilder i alla tio teman och utan tema.
- [x] **G7.3** Hela vägen i admin: lägg till en hoj utan hjulpunkter, ge den plats och hjul, byt plats med en annan, markera som såld, ta bort. Kontrollera rummet efter varje steg.
- [x] **G7.4** Bara tangentbord, och med `prefers-reduced-motion`.
- [x] **G7.5** Sätt `view` till `CLASSIC` och kontrollera att det gamla garaget är oförändrat.
- [x] **G7.6** Låt rummet stå öppet i tio minuter. Minnet ska inte växa.
- [x] **G7.7** Migreringarna går att köra på en kopia av databasen utan att något annat ändras.

### Resultat

Granskat 2026-12-31 på `d80a857`, i Chromium på en dator utan grafikkort. Alla mål är uppfyllda. Backend har 1207 gröna tester och frontend 1025, och lint och bygge går igenom.

| Mätning | Resultat |
|---|---|
| Bildruta, skriptets tid | högst 2,4 ms. Med fyra gånger långsammare processor under 14 ms, utom en enda på 28 ms som inte kom tillbaka i två omkörningar |
| Minne efter elva minuter | orört rum 5,6 till 6,0 MB. Med hojar som rullade ut och in hela tiden 6,0 till 7,7 MB, nästan stilla de sista fyra minuterna. Antalet element och lyssnare växer inte |
| Panelen öppen efter klick | ungefär 1 sekund |
| Klassiska garaget | pixel för pixel lika som före G0, på dator och 390 px, tänt och släckt |
| Migreringarna | bara `motorcycle` och `motorcycle_sprite` ändrades, och bara de nya kolumnerna och den nya mopeden |

Avvikelser, ingen stoppar bytet till `ROOM`:

1. **Knapparna under rummet hamnar utanför skärmen när sidan har ett tema.** Temats pynt under menyn tar 90 pixlar som rummets höjd i `Room.css` inte räknar med. Knapparna slutar 21 pixlar nedanför skärmen på 1366x768, 1440x900 och 1920x1080. Utan tema får allt plats.
2. **På 390x844 ligger kameraknapparna också nedanför skärmen**, eftersom menyn tar tre rader. Att svepa fungerar direkt.
3. **Lampan ser tänd ut på mobil efter att man har släckt den.** Den gröna ramen från `:hover` sitter kvar tills man trycker någon annanstans. Texten byter färg som den ska.
4. **"Starta motorn" finns även för sålda hojar som har ett motorljud.** Så är det inte i skissen, och planen säger inget om det.

Inte provat: en riktig telefon, och hur motorerna och musiken låter.

Därefter provar Andreas själv, även på en riktig telefon, och byter till `ROOM`.

---

## Ingår inte

- Besöksliggare på väggen.
- Gemensam topplista. Rekorden sparas bara i besökarens egen webbläsare.
- Flytta möbler i admin. Prylar är av eller på.
- MotoRegister och Wryder.

## Frågor till Andreas

Inget av det här stoppar bygget.

1. Vilken färg har el-mountainbiken? Bilden är en gissning.
2. Hur ska motorn och musiken låta? Ingen har lyssnat på ljuden än, bara kontrollerat att de startar.
