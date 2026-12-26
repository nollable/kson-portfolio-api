# Plan: redigerbar startsida

Startsidan på kson.nu ska gå att ändra från admin utan ny kod: texter, ordning, situation, teman och figuren.
Varje ändring ligger som utkast tills den publiceras, och går att ångra.

## Så används planen

- Planen är facit. En tråd bygger **en del** (S0, S1 ...) och läser hela planen och `CLAUDE.md` först.
- Gå ut från `feature/redigerbar-startsida` och öppna PR mot den. **Aldrig mot `main`**, den går live direkt.
- Varje mål har ett ID, till exempel `S1.3`. PR-texten listar varje mål med bevis: testnamn, kommando eller skärmbild.
- Kan ett mål inte uppfyllas: stanna och skriv varför. Ändra inte målet och försvaga inget test.
- Den som bygger bockar inte av. Det gör granskningstråden, efter att ha kontrollerat målet själv.
- Bygg bara det som står här. Nya idéer skrivs i PR-texten.

**Kontroller före varje PR:** `./mvnw -B verify`, och i `frontend/`: `npm run lint`, `npm test` (finns från S0) och `npm run build`.

## Ordning

| Etapp | Delar | Får köras samtidigt | Till main |
|---|---|---|---|
| 1. Redigerbar | S0, S1, S2, S3, S4, S5 | S0 och S1 en i taget. Sedan högst två åt gången | Efter granskning av S0-S5 |
| 2. Rolig | S6, S7, S8, S9 | S6 och S7 samtidigt. S8 efter S7, S9 sist | Efter granskning av S6-S9 |
| 3. Mjukare och mer pynt | S10, S11, S12, S13 | S10 och S11 samtidigt. S12 efter S11, S13 sist | När Andreas säger till, efter granskning av S10-S13 |

S2-S5 lägger alla till saker i samma adminsida. Den som mergas sist löser konflikterna.

## Gemensam grund

### Inställningarna
Allt sparas som **ett** JSON-dokument per version. Då behövs bara en migrering (S1), och en ångring tar tillbaka allt på en gång.

```json
{
  "texts": { "hero.title": { "sv": "...", "en": "..." } },
  "lists": {
    "timeline": [{ "when": {"sv":"","en":""}, "title": {"sv":"","en":""}, "text": {"sv":"","en":""} }],
    "offline":  [{ "sv": "", "en": "" }],
    "lines":    [{ "sv": "", "en": "" }]
  },
  "sections": [{ "id": "hero", "visible": true }],
  "features": { "terminal": true },
  "situation": { "type": "JOB_SEEKING", "until": null, "then": null, "custom": null },
  "theme": { "mode": "AUTO", "name": null },
  "figure": { "head": "AUTO", "eyes": "AUTO", "neck": "AUTO", "body": "AUTO", "extra": "NONE", "idle": "bob", "click": "pop" },
  "weather": { "enabled": true }
}
```

- Ett fält som saknas betyder standardvärdet. Gamla versioner måste gå att läsa efter att nya fält har tillkommit.
- `texts` innehåller bara det som skiljer sig från `sv.json` och `en.json`. De filerna är standard och reserv.
- Domänen är vanliga Java-records utan Jackson. Översättningen till JSON sker i adaptrarna.
- All text visas som ren text, aldrig som HTML.

### Om något inte svarar
Startsidan ska alltid visas. Svarar inte API:t används standardtexterna, standardordningen och neutralt tema.

---

## Etapp 1

### S0. Förberedelser
- [x] **S0.1** `./mvnw -B verify` är grönt i trådens miljö med JDK 25 och Docker. Går det inte: säg vad som saknas och använd CI på den pushade grenen som bevis.
- [x] **S0.2** Vitest finns som devDependency (godkänt för den här planen). `npm test` kör klart utan watch-läge, med minst ett test av befintlig ren logik, till exempel `moveItem`.
- [x] **S0.3** `ci.yml` har ett frontend-jobb: `npm ci`, `npm run lint`, `npm test`, `npm run build`. Det är grönt i PR:en. I dag testar CI bara backend.
- [x] **S0.4** Ingen synlig ändring på sidan.

### S1. Grunden: utkast, förhandsvisning, publicera, ångra
Den svåraste delen. Resten bygger på den.

**Backend**
- [x] **S1.1** Ny Flyway-migrering med nästa lediga nummer: ett utkast (en rad) och publicerade versioner (id, innehåll som `jsonb`, tidpunkt, valfri kommentar).
- [x] **S1.2** `GET /api/site` ger den publicerade versionen. Utan någon publicerad version kommer standardvärdena med 200. Utkastet kan aldrig komma ut här (test).
- [x] **S1.3** Under `/api/admin/site`: hämta och spara utkast, publicera, lista versioner, återställ en version till utkastet, kasta utkastet.
- [x] **S1.4** Att spara ett gammalt utkast ger 409, så att två flikar inte skriver över varandra (samma idé som `@Version` på projekten).
- [x] **S1.5** Att återställa en gammal version och publicera skapar en **ny** version. Innehållet i en version ändras aldrig. (Senare tillägg: namn och kommentar går att redigera, och äldre versioner går att ta bort.)
- [x] **S1.6** Ogiltiga värden ger 400 med fältets namn: okänd textnyckel, okänd sektion, dubblett, för lång text.
- [x] **S1.7** Ett test läser ett sparat JSON-dokument där senare fält saknas och får standardvärden.
- [x] **S1.8** Lagringen testas mot riktig Postgres med Testcontainers.

**Frontend**
- [x] **S1.9** Ny flik "Startsida" i admin, `/admin/site`, med knapparna Spara utkast, Förhandsvisa, Publicera och Kasta utkast, samt en versionslista med Återställ.
- [x] **S1.10** `/?preview=1` visar riktiga startsidan med utkastet och en tydlig remsa "Förhandsvisning". Utkastet hämtas från `/api/admin/site`, så utan inloggning visas den vanliga sidan.
- [x] **S1.11** Förhandsvisningen räknas inte i statistiken.
- [x] **S1.12** Ingen blinkning från standardtext till ny text: hämtningen startar före första renderingen och väntar högst 800 ms, sedan visas standard.
- [x] **S1.13** Utan backend visas startsidan med standardvärden (kontrollerat med avstängt API).

**Granskning av S1 (egen tråd):** ta tillfälligt bort 409-kontrollen, och låt `GET /api/site` läsa utkastet. Testerna ska bli röda i båda fallen. Återställ sedan. Blir de inte röda är S1 inte klar.

### S2. Funktioner av och på
- [x] **S2.1** Brytare i admin för: terminalen, robotarna (header och konami), överklockningen, spelet, avbrottsknapparna, deploy-tidslinjen, upptidsstaplarna och besökarräknaren.
- [x] **S2.2** Det som är av syns inte, går inte att nå med tangentbordet och hämtar ingen data.
- [x] **S2.3** Allt är på som standard, och då ser sidan ut som i dag.
- [x] **S2.4** Repliken om roboten i headern visas inte när robotarna är av.

### S3. Texter och situation
- [x] **S3.1** Alla synliga texter i hero, Om mig och kontaktkortet går att ändra på svenska och engelska, sida vid sida.
- [x] **S3.2** Fälten visar standardtexten. "Återställ" per fält tar bort ändringen. Saknas engelskan visas en varning, men det går att publicera.
- [x] **S3.3** Tidslinjen, "När jag inte kodar" och pratbubblans repliker är listor: lägg till, ta bort, ändra ordning. Sista punkten i tidslinjen blinkar som i dag.
- [x] **S3.4** Situation med färdiga val. Valet ändrar etiketten i hero, statusen i kontaktkortet och raden under namnet:

| Val | Svenska | Engelska |
|---|---|---|
| `JOB_SEEKING` | Öppen för jobb | Open to work |
| `INTERNSHIP` | På LIA | On internship |
| `EMPLOYED` | Jobbar | Employed |
| `VACATION` | Semester | On vacation |
| `CUSTOM` | egen text | egen text |

- [x] **S3.5** Alla situationer kan få ett slutdatum och vad som gäller efteråt. Dagen efter slutdatumet, svensk tid, byter sidan själv (test med fast klocka).
- [x] **S3.6** `<script>` och `<b>` i ett textfält visas som text på sidan.

### S4. Sektionernas ordning
- [x] **S4.1** En lista i admin med hero, karta, projekt, homelab och om. Dra och släpp med `useDragSort`, som redan klarar mus, finger och piltangenter.
- [x] **S4.2** Varje sektion går att dölja. Inga lås: allt går att flytta och dölja.
- [x] **S4.3** Numren ("01 / Projekt", "02 / Homelab", "03 / Om mig") räknas ut efter synlig ordning. I dag står de i texterna och i `HomelabSection.tsx`.
- [x] **S4.4** Länkar till en dold sektion försvinner ur headern och hero. Kontaktkortet hör till "om" och följer den.
- [x] **S4.5** Kontrollerat på 390 px och 1280 px bredd med omvänd ordning, med skärmbilder i PR:en.

### S5. Varning och genväg till admin
- [x] **S5.1** Lämnar man ett ändrat formulär kommer en fråga, både vid länkar inom sidan och när fliken stängs. En gemensam hook används i startsidans inställningar, projekt, jobb, brevmallar och kontaktformuläret.
- [x] **S5.2** Ingen fråga när inget är ändrat eller när man precis har sparat.
- [x] **S5.3** Slutar hero-rubriken med punkt är punkten en gömd knapp till `/admin`. Den ser ut som en vanlig punkt, även vid hover. Skärmläsare läser rubriken som vanligt.
- [x] **S5.4** Skriver man `admin` på tangentbordet utanför ett textfält kommer man också dit.
- [x] **S5.5** Genvägarna är ingen säkerhet. Låset är Cloudflare Access, och inget i det ändras.

### Granskning av etapp 1
En ny tråd som inte har byggt något går igenom varje mål, kör kontrollerna själv och bockar av. Avvikelser skrivs som en lista. Granskaren rättar inte själv. Därefter provar Andreas via förhandsvisningen innan PR till `main`.

---

## Etapp 2

### S6. Teman
- [x] **S6.1** Teman som bara byter CSS-variabler, via ett attribut på `<html>`: neutral (dagens), vår, sommar, höst, vinter, halloween, lucia, jul, nyår, påsk och midsommar.
- [x] **S6.2** Läge i admin: automatiskt efter datum, ett fast tema, eller neutralt.
- [x] **S6.3** Vilket tema som gäller är en ren funktion av datum i svensk tid. Högtid går före årstid. Tester för påsk och midsommar 2027 och 2028, nyårsafton till nyårsdagen och varje årstidsgräns.
- [x] **S6.4** Text mot bakgrund har minst kontrasten 4,5:1 i alla teman, kontrollerat av ett test.
- [x] **S6.5** Förhandsvisningen kan visa valfritt tema utan att det sparas.

### S7. Kläder och väder
Figuren är 64x64 pixlar och har två poser: armar i kors (`me-arms`) och tummen upp (`me-thumbs`), var och en med en blinkbild.

**Lager**
- [x] **S7.1** Plaggen är genomskinliga PNG på 64x64 som läggs ovanpå figuren i ordningen kropp, hals, ögon, huvud, tillbehör. De följer med i alla rörelser. Bara de plagg som visas laddas ner.
- [x] **S7.2** Kroppsplagg har en bild per pose och följer armarna. Händer och tumme syns. Prova om huvud- och ögonplagg kan dela bild mellan poserna, annars två.
- [x] **S7.3** **Stopp för godkännande:** rita först mössa, solglasögon, halsduk och regnjacka. Lägg en förstoring av båda poserna i PR:en och vänta på Andreas innan fler ritas.
- [x] **S7.4** Därefter minst:
  - huvud: mössa, tomteluva, keps, stråhatt, sydväst, häxhatt, midsommarkrans, hörlurar
  - ögon: solglasögon, runda glasögon, skidglasögon
  - hals: halsduk, bandana, slips
  - kropp: hoodie, regnjacka, vinterjacka, skinnjacka, flanellskjorta, hawaiiskjorta, jultröja, kavaj
  - tillbehör: papegoja på axeln, liten Raspberry Pi
- [x] **S7.5** I admin väljs varje plats för sig: Auto, Inget eller ett bestämt plagg, med figuren bredvid som ändras direkt.
- [x] **S7.6** Ett eget val går före temat, temat före vädret, vädret före standard (test).

**Väder**
- [x] **S7.7** `GET /api/weather` ger temperatur och vädertyp för Stockholm. Backend hämtar från SMHI, med cache i 15 minuter och timeout på 3 sekunder. Besökarens webbläsare pratar aldrig med SMHI.
- [x] **S7.8** Data äldre än 3 timmar används inte. Då gäller vanlig första replik och standardkläder.
- [x] **S7.9** Första repliken blir till exempel "Hej! 4° och regn i Stockholm." och på engelska "Hi! 4° and rain in Stockholm." Orten står alltid med, så att besökare från andra länder förstår kläderna.
- [x] **S7.10** Kläderna väljs av en ren funktion med test för varje rad:

| Väder | Kläder |
|---|---|
| Under 0° | vinterjacka, mössa, halsduk |
| 0 till 7° | vinterjacka, mössa |
| 8 till 14° | hoodie |
| 15° och uppåt | t-shirt |
| Regn eller åska | regnjacka i stället för jacka eller hoodie |
| Snö | vinterjacka, mössa, halsduk |
| Klart och solen uppe | dessutom solglasögon |

- [x] **S7.11** En brytare i admin stänger av vädret helt. Då görs inga anrop till SMHI.
- [x] **S7.12** SMHI anges som källa på sidan.

**SMHI-fakta** (hämtat 2026-12-26). Använd `snow1g`, inte det äldre `pmp3g`:
`https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/18.07/lat/59.33/data.json`
Ett tidssteg ser ut så här (förkortat, tider i UTC):

```json
{
  "time": "2026-12-26T03:00:00Z",
  "data": { "air_temperature": 4.9, "wind_speed": 3.6, "precipitation_amount_mean": 0.0,
            "predominant_precipitation_type_at_surface": 0, "symbol_code": 4 }
}
```

`symbol_code` är 1-27. Bekräfta tabellen i SMHI:s dokumentation innan den kodas. Den äldre tabellen är: 1-2 klart, 3-6 moln, 7 dimma, 8-10 och 18-20 regn, 11 och 21 åska, 12-14 och 22-24 snöblandat, 15-17 och 25-27 snö.
SMHI är troligen spärrat i trådarnas miljö. Testa med WireMock och hela svaret som testfil. Saknas det, be Andreas om det.

### S8. Animationer
- [x] **S8.1** Val för viloläge: gunga (dagens), andas, nicka, stå still. Val vid klick: poppa (dagens), hoppa, skaka på huvudet, snurra.
- [x] **S8.2** Alla fungerar med alla plagg i båda poserna, eftersom hela figuren rör sig som en enhet.
- [x] **S8.3** Med `prefers-reduced-motion` står figuren still.
- [x] **S8.4** Admin visar animationen direkt när man väljer den.
- [x] **S8.5** Inga nya poser i den här planen. Varje ny pose kräver att alla kroppsplagg ritas om.

### S9. Levande scen
- [x] **S9.1** Rutan bakom figuren visar dag, skymning eller natt efter solen i Stockholm, uträknat utan extern tjänst (test för midsommar och midvinter).
- [x] **S9.2** Regn, snö, moln och stjärnor efter vädret. Med vädret avstängt visas bara tiden på dygnet.
- [x] **S9.3** Egen brytare i admin. Avstängd ser rutan ut som i dag.
- [x] **S9.4** Pausar utanför bild och i dolda flikar. Stillastående med `prefers-reduced-motion`.
- [x] **S9.5** Pratbubblan är lika läsbar i alla lägen.

### Granskning av etapp 2
Som etapp 1. Dessutom skärmbilder av figuren i varje tema och varje väderrad.

---

## Etapp 3

Andreas önskemål den 26 december 2026, efter att etapp 1 och 2 hade gått live. Texten på kartan som hamnade bakom maskinerna är redan rättad i PR 52.

### S10. Enklare och mjukare admin
- [x] **S10.1** Punkten i rubriken och ordet `admin` tonar ner startsidan och tonar fram admin. Varken den statiska sidan i `index.html` eller en laddtext blinkar till emellan (film).
- [x] **S10.2** Genvägen laddar fortfarande om sidan på riktigt, så att Cloudflare Access kan visa inloggningen (test). Går man bakåt syns startsidan igen (test).
- [x] **S10.3** Raderna på `/admin/site` glider upp och ner. Det som är skrivet finns kvar, och det går inte att tabba in i en ihopfälld rad.
- [x] **S10.4** Med `prefers-reduced-motion` sker allt i S10.1 och S10.3 direkt, utan rörelse.
- [x] **S10.5** Raderna ligger i tre grupper (test):
  - Utseende och figur: Tema, Figuren och vädret, Pratbubblans repliker
  - Texter: Situation, Överst på sidan, Om mig, Tidslinjen, När jag inte kodar, Kontaktkortet
  - Upplägg: Sektionernas ordning, Funktioner
- [x] **S10.6** Varje rad har en egen ikon och visar vad som är valt, till exempel "Jul, efter datum", även innan det är sparat (test). Alla rader börjar ihopfällda.
- [x] **S10.7** Figuren syns i första gruppen med formulärets tema, kläder, väder och repliker, och ändras direkt (test).
- [x] **S10.8** "Inte sparat", saknad engelska, serverfel, varningen för osparat och förhandsvisningen fungerar som förut.
- [x] **S10.9** Fungerar på svenska och engelska, och på 1280 och 390 pixlars bredd utan att sidan går att rulla i sidled (skärmbilder).

### S11. Julpynt
- [x] **S11.1** I jultemat faller lagom med snö, bakom texten, och en tydlig ljusslinga blinkar under menyn.
- [x] **S11.2** En ren i pixelstil drar en släde med en säck paket förbi ibland.
- [x] **S11.3** Klick på släden släpper ett paket som blir liggande. Missar man släden ligger paketet framme när den har åkt förbi. Öppnar man inte paketet ligger det kvar och släden åker förbi då och då. Har man öppnat det försvinner det en kort stund efter att CV:t har stängts, och sedan kommer släden med ett nytt.
- [x] **S11.4** Paketet öppnar ett litet låtsas-CV i pixelstil med namn, titel och några rader, och en knapp till det riktiga CV:t på det språk som är aktivt. Går att använda med tangentbord. Den vanliga CV-knappen är kvar.
- [x] **S11.5** Pyntet har en egen brytare under Funktioner. Avstängt ser sidan ut som i dag.
- [x] **S11.6** Med `prefers-reduced-motion` rör sig inget och blinkar inget, och paketet går ändå att öppna. Pausar i dolda flikar.
- [x] **S11.7** Pyntet täcker inga knappar eller länkar, all text är lika läsbar, och sidan går inte att rulla i sidled på 390 pixlars bredd.

### S12. Pynt i de andra temana
- [x] **S12.1** Varje tema har eget pynt i samma stil, med samma brytare som S11.5:

| Tema | Pynt |
|---|---|
| Lucia | levande ljus |
| Nyår | fyrverkerier |
| Vinter | lätt snö |
| Vår | kronblad |
| Påsk | ägg och en hare |
| Midsommar | blommor och en midsommarstång |
| Sommar | fjärilar |
| Höst | fallande löv |
| Halloween | fladdermöss och en pumpa |

- [x] **S12.2** Låtsas-CV:t från S11.4 gömmer sig i minst påskägget och pumpan.
- [x] **S12.3** S11.6 och S11.7 gäller i alla teman. Fyrverkerierna blixtrar högst tre gånger i sekunden.
- [x] **S12.4** Det neutrala temat har inget pynt.

### S13. Sparade småsaker
- [x] **S13.1** Slås vädret på i ett utkast när det är av på den publicerade sidan, säger admin att det syns först efter publicering.
- [x] **S13.2** Tester för att startsidan använder de sparade valen för väder och figur (`applySite` i `site/site.ts`). De blir röda om raderna tas bort.
- [x] **S13.3** "Ny ansökan" och intervju frågar innan de stängs med text i (test).

### Granskning av etapp 3
Som etapp 1. Dessutom skärmbilder av pyntet i varje tema, på dator och mobil.

---

## Ingår inte
Fri placering av element, mejl i admin, kaosknapp, riktade länkar per ansökan och lokala AI-modeller.
