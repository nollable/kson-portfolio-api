# Plan: homelab 2.0

Maskinerna på startsidan läggs till, ändras och tas bort i admin. Både maskinerna och deployerna får flera utseenden att välja mellan. Idag ligger maskinerna i `application.yaml`, och det finns ett utseende av varje.

`docs/homelab/skiss.html` är facit för utseende och beteende, även för admin. Öppna den i en webbläsare, byt sida och vy i listen högst upp och prova "Mobil, 390 px". Värden och texter i skissen är påhittade. Dagens två vyer är förenklade i skissen: där är den riktiga sajten facit.

## Så används planen

- En tråd bygger **en del** (H0, H1 ...) och läser hela planen, skissen och `CLAUDE.md` först.
- Gå ut från `feature/homelab` och öppna PR mot den. **Aldrig mot `main`**, den går live direkt.
- Varje mål har ett ID, till exempel `H1.3`. PR-texten listar varje mål med bevis: testnamn, kommando eller skärmbild.
- Kan ett mål inte uppfyllas: stanna och skriv varför. Ändra inte målet och försvaga inget test.
- Den som bygger bockar inte av. Det gör granskningstråden.
- Bygg bara det som står här. Nya idéer skrivs i PR-texten.
- Rör bara filerna som delen äger. Behövs en ändring i en annan dels fil: skriv det i PR-texten.
- Inga nya beroenden. Allt ritas med HTML, CSS och SVG.
- Molntrådarna når inte hemmanätet. Testa mot WireMock och exempelsvar, aldrig mot riktiga adresser.

**Kontroller före varje PR:** `./mvnw -B verify`, och i `frontend/`: `npm run lint`, `npm test` och `npm run build`.

## Ordning och pauser

| Etapp | Del | Samtidigt | Beror på | Det här finns efteråt |
|---|---|---|---|---|
| 1 | H0 Grunden | ensam | | Maskinerna ligger i databasen. Inget syns |
| 2 | H1 Admin-API | ja, med H2 | H0 | Maskiner kan skapas, ändras och testas via API:t |
| 2 | H2 Historik | ja, med H1 | H0 | Mätvärden och deployer sparas över tid |
| 3 | H3 Maskinvyer | ja, med H4 | H2 | Åtta maskinvyer |
| 3 | H4 Deployvyer | ja, med H3 | H2 | Sex deployvyer |
| 4 | H5 Admin | ensam | H1, H3, H4 | Allt går att sköta från mobil och dator |
| 5 | H6 Koppla in | ensam | H5 | Kartan, statistiken och README stämmer |
| 6 | H7 Granskning | ny tråd | allt | Klart för `main` |

**Det går att pausa efter varje etapp.** Standardvyerna är `GAUGES` och `ROCKETS`, alltså dagens utseende, tills Andreas väljer något annat i admin.

---

## Gemensam grund

### Beslut

- **Maskinerna** har en egen tabell och sparas direkt, som motorcyklarna.
- **Utseendet** ligger i startsidans inställningar, med samma utkast, förhandsvisning och publicering som resten.
- En vy gäller för alla maskiner. Ingen egen vy per maskin.
- Alla vyer får samma data. En ny vy är en ny komponent och en rad i en lista.
- Datakällan är fortfarande Glances, API v4, bakom porten `NodeStatusReader`. Den ska gå att byta till Prometheus senare utan att vyerna ändras.
- En maskin med "får vara avstängd" som inte svarar heter **vilar**. Den räknas inte som ett avbrott.
- Högst 12 maskiner.
- **Dolda maskiner** läses av och sparas i historiken som de andra, men syns aldrig i publika svar. De påverkar inte heller sammanfattningens `status`. Deras läge och mätvärden finns bara i admin-API:t.

### Säkerhet

Backend anropar en adress som någon skrivit i ett formulär. Reglerna gäller både när maskinen sparas och vid varje anrop.

- Adressen är en IPv4-adress och en port, aldrig en URL eller ett namn. Porten är 1024 till 65535, standard 61208.
- Adressen måste ligga i ett nät från `homelab.machines.allowed-networks`, standard `192.168.0.0/24` och `100.64.0.0/10` (Tailscale). Allt annat ger 400, även loopback, `169.254.0.0/16` och Dockers nät.
- Följ aldrig omdirigeringar. Samma tidsgräns som idag (2 s) och en gräns för svarets storlek.
- Testknappen svarar med tolkade mätvärden eller en fast felkod. Aldrig råsvar eller felmeddelanden från maskinen.
- **Adress, port, disk-sökväg och givarens namn finns bara i admin-API:t.** Ett test kontrollerar att de saknas i alla publika svar.
- Repot är publikt. Skriv aldrig riktiga adresser i kod, test, migreringar eller PR-texter. Använd `192.0.2.0/24` i exempel och tillåt det nätet i testernas konfiguration.

### Databasen

Nästa lediga nummer är `V31` när planen skrivs. Kontrollera innan. **Alla tabeller skapas i H0**, så att H1 och H2 inte krockar om numren.

| Tabell | Kolumner |
|---|---|
| `machine` | `id` varchar(64) nyckel, `display_name`, `role_sv`, `role_en` (valfri), `kind` (`PI`, `LAPTOP`, `SERVER`), `address`, `port`, `disk_mount`, `temp_sensor` (båda valfria), `may_sleep`, `visible`, `on_map`, `temp_warn` (40 till 100, standard 65), `position`, `version` |
| `machine_import` | en rad som säger att flytten från `application.yaml` är gjord |
| `node_metric_sample` | `node_id`, `sampled_at`, `cpu`, `mem`, `temp` (valfri). Index på `node_id, sampled_at` |
| `deploy_run` | GitHubs körnings-id som nyckel, `repo`, `sha`, `message`, `started_at`, `duration_s`, `outcome`, `failed_step`, `url`, `tests_s`, `build_s` (valfria) |

`V32` lägger till `uid` i `machine`: ett löpnummer från databasen som aldrig återanvänds och aldrig visas i något svar. Avläsningar hör till den maskin som har det numret, eftersom en ny maskin kan få samma `id` som en borttagen.

`uptime_sample` ändras inte. Maskinernas id är desamma som idag (`homelab-pi5` och `ha-pi4`), så historiken följer med.

**Flytten:** vid första starten läses maskinerna från konfigurationen in i `machine`, en enda gång. Det görs i kod, inte i en migrering, eftersom migreringar är publika. Tar man sedan bort alla maskiner i admin kommer de inte tillbaka vid nästa start.

### Kontraktet

Skrivs i H0, i `frontend/src/api/types.ts` och som records i `adapter.in.web`. **Efter H0 ändras det inte** utan att Andreas godkänt det.

| Anrop | Gör |
|---|---|
| `GET /api/homelab/summary` | som idag, bara synliga maskiner. Varje nod får även `roleEn`, `kind`, `state` (`ONLINE`, `OFFLINE`, `RESTING`), `tempWarn` och `onMap`. Befintliga fält är kvar |
| `GET /api/homelab/history` | senaste 24 h per synlig maskin: CPU, temperatur och RAM, högst 96 punkter var. Dolda maskiner sparas också, men är aldrig med här |
| `GET /api/deploys` | som idag. Varje deploy får även `repo`, `testsSeconds` och `buildSeconds` |
| `GET /api/deploys/calendar` | antal deployer per dag, 140 dagar, i svensk tid |
| `GET, POST /api/admin/machines` | lista, skapa. Dolda är med. Varje maskin har `status`: `state`, mätvärdena ur sammanfattningen och `lastSeen`, även för dolda. `null` tills den har lästs av |
| `GET, PUT, DELETE /api/admin/machines/{id}` | `PUT` kräver `version`. Gammal version ger 409 |
| `PUT /api/admin/machines/order` | hela ordningen på en gång |
| `POST /api/admin/machines/test` | `{address, port}` in. Ut: mätvärden, diskar och temperaturgivare, eller `UNREACHABLE`, `NOT_GLANCES`, `WRONG_VERSION` |

Inställningarna i startsidans JSON, med standardvärden när de saknas:

```json
"homelab": { "view": "GAUGES", "deployView": "ROCKETS", "visitorsCanSwitch": false }
```

`view`: `GAUGES`, `RACK`, `TERMINAL`, `CURVES`, `PIXEL`, `TILES`, `TACHO`, `ORBIT`
`deployView`: `ROCKETS`, `PIPELINE`, `LAUNCH`, `CALENDAR`, `LOG`, `CONTAINERS`

---

## Etapp 1

### H0. Grunden
**Äger:** migreringarna, `domain/homelab`, `application/homelab`, `adapter/out/glances`, `SiteSettings`, `api/types.ts`.

- [x] **H0.1** Tabellerna finns, och migreringarna går att köra på en databas med data utan att något annat ändras.
- [x] **H0.2** Maskinerna flyttas från konfigurationen en gång. Test för första starten, andra starten och när alla har tagits bort.
- [x] **H0.3** Glances-läsaren hämtar maskinerna från databasen. En ändring syns vid nästa uppdatering, utan omstart.
- [x] **H0.4** Adressreglerna är en ren funktion med test för varje regel under Säkerhet.
- [x] **H0.5** `RESTING` fungerar. Viloperioder ger inga prov i upptiden. En maskin helt utan prov visar ingen procent.
- [x] **H0.6** Alla fält i kontraktet som går att fylla är ifyllda. Resten är `null` tills H2.
- [x] **H0.7** `homelab` i inställningarna läses, kontrolleras och får standardvärden. En äldre version går att återställa (test).
- [x] **H0.8** Startsidan ser exakt ut som förut. Skärmbild före och efter, på dator och 390 px.

---

## Etapp 2

### H1. Admin-API
**Äger:** `AdminMachineController` med DTO:er och tjänst.

- [x] **H1.1** Lista, hämta, skapa, ändra och ta bort enligt kontraktet.
- [x] **H1.2** Id skapas ur namnet, är unikt och går inte att ändra.
- [x] **H1.3** Gammal `version` ger 409 och ändrar inget (test).
- [x] **H1.4** Ordningen sparas i en transaktion. Saknat, okänt eller dubbelt id ger 400 och ingen ändring (test).
- [x] **H1.5** Testanropet klarar: svar, ingen kontakt, fel tjänst, Glances 5, omdirigering och för stort svar (WireMock).
- [x] **H1.6** Tar man bort en maskin försvinner även dess historik, i samma transaktion.
- [x] **H1.7** Ett försök att spara eller testa en otillåten adress ger 400 utan att något anrop skickas (test).
- [x] **H1.8** Maskin nummer 13 ger 400 med ett tydligt fel.

### H2. Historik
**Äger:** `UptimeSampler` med grannar, `application/deploy`, `adapter/out/github`, de nya publika anropen.

- [x] **H2.1** Mätvärden sparas var femte minut, samtidigt som upptiden och ur samma läsning, även för dolda maskiner. Äldre än 7 dagar rensas. De dolda är aldrig med i `GET /api/homelab/history` (test).
- [x] **H2.2** Historiken slås ihop till högst 96 punkter. Glapp är `null`, inte noll (test).
- [x] **H2.3** Färdiga deployer sparas i `deploy_run`. Samma körning sparas aldrig två gånger.
- [x] **H2.4** Första gången hämtas 140 dagar bakåt, sida för sida, och sedan bara det nya. Blir det stopp på vägen fortsätter den nästa gång.
- [x] **H2.5** Tiden för tester och bygge räknas ur GitHubs jobb. De två byggena går samtidigt, så räkna från första start till sista slut. Gamla körningar hämtas utan tider, för att spara anrop.
- [x] **H2.6** Svarar inte GitHub visas det som är sparat.
- [x] **H2.7** Flera repon går att ställa in i konfigurationen. Bara kson-portfolio-api är inställt från start.
- [x] **H2.8** Kalendern räknar i svensk tid, även när klockan ställs om (test).

---

## Etapp 3

### H3. Maskinvyer
**Äger:** `components/homelab/`.

Ramen väljer vy. Varje vy är en egen fil i `components/homelab/views/` och laddas först när den behövs. Gemensamma regler för färger och statustext ligger på ett ställe.

- [x] **H3.1** `GAUGES` är dagens kort. Enda ändringen är att temperaturens färg följer maskinens egen gräns: orange från `tempWarn`, rött från `tempWarn` + 15.
- [x] **H3.2** `RACK`: en rad per maskin. Lampan blinkar efter CPU, högst tre gånger i sekunden.
- [x] **H3.3** `TERMINAL`: staplar i text. En skärmläsare får en vanlig lista i stället.
- [x] **H3.4** `CURVES`: 24 timmar ur historiken. Glapp ritas som glapp. Peka eller tryck visar klockslag och värde.
- [x] **H3.5** `PIXEL`: en figur per sort, med eget utseende för lugn, varm, vilar och svarar inte.
- [x] **H3.6** `TILES`: tätast. 12 maskiner får plats på en datorskärm utan att rulla.
- [x] **H3.7** `TACHO`: CPU som varvtal, temperatur som kylvätska och RAM som tank.
- [x] **H3.8** `ORBIT`: planeter runt routern. Alla värden finns också som text under.
- [x] **H3.9** Varje vy klarar 1, 2, 6 och 12 maskiner, alla tre lägena, saknad temperatur och ett långt namn. Skärmbilder på dator och 390 px. Inget rullar i sidled.
- [x] **H3.10** Färg är aldrig enda skillnaden. Rörelse stannar vid `prefers-reduced-motion` och när delen inte syns.
- [x] **H3.11** När besökare får byta finns en knapp för maskinerna och en för deployerna. Valet sparas i webbläsaren, och går det inte fungerar sajten ändå.
- [x] **H3.12** Simulerade avbrott och överklockningen fungerar i alla vyer.

### H4. Deployvyer
**Äger:** `components/deploys/`.

Samma upplägg, i `components/deploys/views/`. Raden med meddelande, sha och byggtid är gemensam.

- [x] **H4.1** `ROCKETS` är dagens tidslinje, oförändrad.
- [x] **H4.2** `PIPELINE`: Commit, Tester, Bygge, Publicerad. Ett fel visas i rätt steg. Saknas tiderna visas stegen utan tid. Skriv "Publicerad", inte "Live", eftersom GitHub inte vet när Pi:n har hämtat den.
- [x] **H4.3** `LAUNCH`: höjden är byggtiden, jämfört med den längsta som visas. Orange är mer än 25 % över medianen.
- [x] **H4.4** `CALENDAR`: 20 veckor. Peka eller tryck visar datum och antal.
- [x] **H4.5** `LOG`: nyast först, med repo när det finns fler än ett.
- [x] **H4.6** `CONTAINERS`: en container per deploy. En som föll har även ett tecken, inte bara röd färg.
- [x] **H4.7** En pågående och en avbruten deploy ser rätt ut i alla vyer.
- [x] **H4.8** Skärmbilder av alla vyer på dator och 390 px. Inget rullar i sidled, och allt går att välja med tangentbord.

---

## Etapp 4

### H5. Admin
**Äger:** `pages/AdminHomelab*`, `components/admin/homelab/`, menyraden i `AdminLayout`.

Ny sida "Homelab" i menyn, med flikarna Maskiner och Utseende. Återanvänd det som finns: `DragHandle`, `useDragSort`, `RowMenu`, `AskDialog` och `af-field`.

**Maskiner**
- [ ] **H5.1** Listan visar figur, namn, läge, temperatur och CPU. Hela raden öppnar maskinen på mobil.
- [ ] **H5.2** Ordningen ändras genom att dra, med finger, mus och tangentbord.
- [ ] **H5.3** Dölj och ta bort ligger i radens meny. Ta bort frågar först och säger att historiken försvinner.
- [ ] **H5.4** Formuläret har tre steg på samma sida, som i skissen. Efter ett lyckat test är disk och temperaturgivare listor med det maskinen faktiskt har.
- [ ] **H5.5** Det går att spara utan lyckat test, eftersom en laptop kan vara avstängd. Då står det tydligt att den inte är testad.
- [ ] **H5.6** Varje fel från testet har en egen text som säger vad man ska göra, till exempel att Glances 4 behövs.
- [ ] **H5.7** "Laptop" bockar i "får vara avstängd" och föreslår 80 grader, men bara när maskinen är ny.
- [ ] **H5.8** Lämnar man sidan med osparade ändringar kommer en fråga. Vid 409 finns det man skrev kvar.

**Utseende**
- [ ] **H5.9** Varje vy är ett kort med en liten bild, ritad av den riktiga vyn och de riktiga maskinerna.
- [ ] **H5.10** Valet hamnar i startsidans utkast. Förhandsvisa och Publicera fungerar som på startsidans admin. Finns andra ändringar i utkastet står det, så att de inte publiceras av misstag.

**Mobil och dator**
- [ ] **H5.11** På 390 px är allt i en spalt. Knapparna Spara och Publicera syns alltid, ovanför menyn, och skymmer inget fält när tangentbordet är uppe.
- [ ] **H5.12** Allt man trycker på är minst 44 px. Sifferfält ger siffertangentbord. Textfält är minst 16 px, så att telefonen inte zoomar.
- [ ] **H5.13** Mätt i webbläsaren: lägga till en maskin kräver högst fyra ifyllda fält, och byta vy högst fyra tryck från adminmenyn till publicerat.
- [ ] **H5.14** Hela flödet går med bara tangentbord. Fel läses upp och fokus hamnar på första felet.

---

## Etapp 5

### H6. Koppla in
**Äger:** `components/map/`, `statsView.ts`, `fx/overclock.ts`, `README.md`, språkfilerna.

- [ ] **H6.1** Kartan ritar maskinerna med `onMap`, högst fyra, jämnt fördelade. Med dagens två ser den ut som nu. Admin säger ifrån vid den femte.
- [ ] **H6.2** Finns inte maskinen som överklockningen gäller göms den.
- [ ] **H6.3** Statistiken visar maskinens namn, även för nya maskiner. En borttagen maskin visas med sitt id.
- [ ] **H6.4** Statistiken räknar byte av vy, på samma sätt som de andra `fun:`-klicken.
- [ ] **H6.5** All text finns på svenska och engelska.
- [ ] **H6.6** `README.md` beskriver kort hur en maskin läggs till, och hur Glances 4.3.1 startas på den med Docker.

---

## Etapp 6

### H7. Granskning
En ny tråd som inte har byggt något går igenom varje mål, kör kontrollerna själv och bockar av. Avvikelser skrivs som en lista. Granskaren rättar inte själv.

- [ ] **H7.1** Jämför med skissen sida vid sida: alla vyer och adminsidor, dator och 390 px, med och utan tema.
- [ ] **H7.2** Hela vägen i admin mot en låtsad Glances: lägg till, testa, ändra, flytta, dölj, ta bort. Kontrollera startsidan efter varje steg.
- [ ] **H7.3** Försök komma runt adressreglerna: loopback, andra nät, omdirigering, ovanliga skrivsätt av en IP.
- [ ] **H7.4** Sök igenom alla publika svar och hela ändringen efter adresser.
- [ ] **H7.5** Ta tillfälligt bort adresskontrollen. Testerna ska bli röda. Återställ.
- [ ] **H7.6** Startsidan med standardvyerna är oförändrad, utom temperaturens färg.
- [ ] **H7.7** Startsidans JavaScript växer högst 5 kB (gzip) innan en annan vy väljs.

Därefter provar Andreas själv, även på en riktig telefon.

---

## Efter `main` (Andreas)

1. Ta en extra backup innan mergen.
2. Kontrollera att båda maskinerna syns och att upptiden är kvar.
3. Lägg till en riktig maskin via admin.
4. När allt fungerar: be om en liten PR som tar bort maskinernas adresser ur `application.yaml`.

## Ingår inte

- Prometheus och k3s. Porten är förberedd, inget mer.
- Larm när en maskin går ner.
- Styra maskiner från sajten, till exempel omstart.
- Egen vy per maskin.

## Frågor till Andreas

Inget av det här stoppar bygget.

1. Ska rental.kson.nu vara med i loggboken? Då behövs repots och workflowens namn.
2. Når containern på Pi:n maskiner via Tailscale-adress? Det går bara att prova hemma.
