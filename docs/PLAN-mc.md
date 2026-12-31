# Plan: mc-garaget

En ny del av kson.nu: `/mc` visar Andreas motorcyklar i ett pixelgarage, och varje hoj får en egen sida med galleri och bygglogg. Allt sköts från admin, så en köpt, såld eller ombyggd hoj kräver ingen ny kod.

Skisserna i `docs/mc/skisser/` är facit för utseendet. `garaget.html` och `hojsida.html` går att öppna i en webbläsare och klicka i. Koden i dem är skisskod: återanvänd idéerna, kopiera den inte.

## Så används planen

- Planen är facit. En tråd bygger **en del** (M0, M1 ...) och läser hela planen och `CLAUDE.md` först.
- Gå ut från `feature/mc` och öppna PR mot den. **Aldrig mot `main`**, den går live direkt.
- Varje mål har ett ID, till exempel `M1.3`. PR-texten listar varje mål med bevis: testnamn, kommando eller skärmbild.
- Kan ett mål inte uppfyllas: stanna och skriv varför. Ändra inte målet och försvaga inget test.
- Den som bygger bockar inte av. Det gör granskningstråden, efter att ha kontrollerat målet själv.
- Bygg bara det som står här. Nya idéer skrivs i PR-texten.
- Rör bara filerna som delen äger (se varje del). Behövs en ändring i en annan dels fil: skriv det i PR-texten.
- Två undantag, så att trådar kan köra samtidigt: varje del lägger sina texter i en egen sektion i textfilerna (`garage`, `bike`, `admin.list` ...), och M3 och M4 lägger sina beans i var sin ny `@Configuration`-klass i stället för i `ApplicationConfig`.

**Kontroller före varje PR:** `./mvnw -B verify`, och i `frontend/`: `npm run lint`, `npm test` och `npm run build`.

## Ordning

| Etapp | Delar | Samtidigt | Beror på |
|---|---|---|---|
| 1. Grund | M0 | ensam | |
| 2. Synligt | M1, M2 | ja | M0 |
| 3. Backend för admin | M3, M4 | ja | M0 |
| 4. Admin | M5, sedan M6 | en i taget | M5 efter M3. M6 efter M4 och M5 |
| 5. Klart | M7, sedan M8 | en i taget | allt |

Högst två delar åt gången. Etapp 2 och 3 är oberoende av varandra och kan byta plats.
Till `main` går allt på en gång, efter M8 och när Andreas säger till.

---

## Gemensam grund

### Begrepp

| Ord | Betydelse |
|---|---|
| Garaget | Hojar som inte är sålda, på golvet |
| Väggen | Sålda hojar, i ram med mässingsskylt |
| Pixelbild | 120x64 PNG som visas i garaget. Skild från galleriet |
| Visningsbild | Bilden i galleriet som visas överst på hojsidan |

"Såld" och "ta bort" är olika saker. En såld hoj behåller sida, bilder och logg. Ta bort raderar allt och är till för misstag.

### Status

| Värde | Svenska | Engelska | Färg |
|---|---|---|---|
| `RIDING` | Rullar | On the road | `--ok` |
| `DONE` | Klar | Finished | `--ok` |
| `IN_PROGRESS` | Pågår | In progress | `--warn` |
| `RENOVATING` | Renoveras | Being restored | `--warn` |
| `SOLD` | Såld | Sold | `--muted` |

Att en hoj är dold är ett eget fält, så att statusen inte går förlorad.

### Databasen

Nästa lediga nummer är `V19` när planen skrivs. Kontrollera innan.

**`motorcycle`**

| Kolumn | Typ | Regel |
|---|---|---|
| `id` | uuid | primärnyckel |
| `slug` | varchar(60) | unik, samma regler som `Slug` |
| `name` | varchar(100) | krävs, utan årsmodell |
| `model_year` | integer | valfri, 1900 till nästa år |
| `summary`, `summary_en` | varchar(300) | svenska krävs, engelska valfri |
| `description`, `description_en` | text | högst 5000 tecken |
| `status` | varchar(20) | tabellen ovan |
| `hidden` | boolean | standard `false` |
| `acquired_year`, `sold_year` | integer | valfria. `sold_year` bara när status är `SOLD`, och inte före `acquired_year` |
| `on_lift` | boolean | hojen står på lyften i garaget |
| `fuse_box` | boolean | säkringsleken visas på hojsidan |
| `specs` | jsonb | högst 12 rader, se `SpecRow` |
| `fallback_shape` | varchar(10) | `CHOPPER`, `NAKED` eller `SPORT` |
| `sort_order`, `version`, `created_at`, `updated_at` | | som på `project` |

**`motorcycle_sprite`** (flera rader per hoj redan från start, för ombyggnader)

| Kolumn | Typ | Regel |
|---|---|---|
| `id`, `motorcycle_id` | uuid | `on delete cascade` |
| `image_url` | varchar(500) | |
| `lamp_x`, `lamp_y`, `lamp_w`, `lamp_h` | integer | strålkastaren i pixelbildens egna pixlar. Alla fyra eller ingen |
| `from_year` | integer | valfri, används senare |
| `is_current` | boolean | högst en per hoj, unikt delindex |
| `created_at` | timestamptz | |

**`motorcycle_image`**: `id`, `motorcycle_id` (cascade), `image_url`, `width`, `height`, `alt`, `alt_en` (varchar 200), `cover` (högst en per hoj, unikt delindex), `sort_order`, `created_at`.

**`motorcycle_log_entry`**: `id`, `motorcycle_id` (cascade), `entry_date` date, `category` (`ENGINE`, `ELECTRICAL`, `CHASSIS`, `PAINT`, `OTHER`), `title`, `title_en` (varchar 120), `body`, `body_en` (text, högst 5000), `version`, `created_at`, `updated_at`.

**`motorcycle_log_image`**: `entry_id` (cascade), `image_id` (cascade), `role` (`NORMAL`, `BEFORE`, `AFTER`), `sort_order`. Primärnyckel `(entry_id, image_id)`.

Loggens innehåll är vanlig text delad i stycken, som projektens beskrivning. Blocksystemet ingår inte, men `body` kan flyttas dit senare.

### API-kontraktet

Skrivs i `frontend/src/api/types.ts` och speglas av records i `adapter.in.web`. **Efter M0 ändras det inte** utan att Andreas godkänt det.

```ts
export type MotorcycleStatus = 'RIDING' | 'DONE' | 'IN_PROGRESS' | 'RENOVATING' | 'SOLD'
export type FallbackShape = 'CHOPPER' | 'NAKED' | 'SPORT'
export type LogCategory = 'ENGINE' | 'ELECTRICAL' | 'CHASSIS' | 'PAINT' | 'OTHER'
export type LogImageRole = 'NORMAL' | 'BEFORE' | 'AFTER'

export interface Lamp { x: number; y: number; w: number; h: number }
export interface Sprite { imageUrl: string; lamp: Lamp | null }
export interface SpecRow { label: string; labelEn: string; value: string; valueEn: string }

/** Ett kort i garaget eller en tavla på väggen. */
export interface MotorcycleCard {
  slug: string
  name: string
  modelYear: number | null
  summary: string
  summaryEn: string
  status: MotorcycleStatus
  acquiredYear: number | null
  soldYear: number | null
  onLift: boolean
  fallbackShape: FallbackShape
  /** null: visa reservhojen för fallbackShape. */
  sprite: Sprite | null
}

export interface MotorcycleImage {
  id: string
  imageUrl: string
  width: number
  height: number
  alt: string
  altEn: string
  cover: boolean
}

export interface LogEntry {
  id: string
  date: string // YYYY-MM-DD
  category: LogCategory
  title: string
  titleEn: string
  body: string
  bodyEn: string
  images: { image: MotorcycleImage; role: LogImageRole }[]
  version: number
}

export interface MotorcycleDetail extends MotorcycleCard {
  description: string
  descriptionEn: string
  fuseBox: boolean
  specs: SpecRow[]
  images: MotorcycleImage[] // i ordning
  log: LogEntry[]           // nyast först
}

/** Senaste ur loggen på /mc. */
export interface LatestLogEntry {
  id: string
  date: string
  title: string
  titleEn: string
  motorcycleSlug: string
  motorcycleName: string
}

export interface AdminMotorcycle extends MotorcycleDetail {
  hidden: boolean
  sortOrder: number
  version: number
  createdAt: string
  updatedAt: string
}
```

| Metod och adress | Svar | Del |
|---|---|---|
| `GET /api/motorcycles` | `MotorcycleCard[]`. Osålda i ordning, sedan sålda (senast såld först, okänt år sist). Dolda aldrig med | M0 |
| `GET /api/motorcycles/{slug}` | `MotorcycleDetail`. 404 om den saknas eller är dold | M0 |
| `GET /api/motorcycle-log?limit=3` | `LatestLogEntry[]`, högst 10. Inget från dolda hojar | M0 |
| `GET /api/admin/motorcycles` | `AdminMotorcycle[]` | M3 |
| `POST /api/admin/motorcycles` | 201 med `Location`. 409 om slugen finns | M3 |
| `GET`, `PUT`, `DELETE /api/admin/motorcycles/{slug}` | `PUT` kräver `version`, annars 409 | M3 |
| `PUT /api/admin/motorcycle-order` | `{ "slugs": [...] }`, alla hojar exakt en gång. 204 | M3 |
| `POST /api/admin/motorcycles/{slug}/images` | multipart `file`. 201 med `MotorcycleImage` | M4 |
| `PUT /api/admin/motorcycles/{slug}/images` | hela listan i ordning: `[{ id, alt, altEn, cover }]`. 204 | M4 |
| `DELETE /api/admin/motorcycles/{slug}/images/{id}` | 204. Försvinner även ur loggen | M4 |
| `PUT /api/admin/motorcycles/{slug}/sprite` | multipart `file`, `lampX`, `lampY`, `lampW`, `lampH` (lampan valfri). `Sprite` | M4 |
| `PUT /api/admin/motorcycles/{slug}/sprite/lamp` | flyttar lampan utan ny fil: `Lamp` eller `null` | M4 |
| `DELETE /api/admin/motorcycles/{slug}/sprite` | 204. Reservhojen visas igen | M4 |
| `POST /api/admin/motorcycles/{slug}/log` | 201 med `LogEntry` | M4 |
| `PUT`, `DELETE /api/admin/motorcycles/{slug}/log/{id}` | `PUT` kräver `version`, annars 409 | M4 |

Bilder i loggen skickas som `[{ imageId, role }]` och måste tillhöra samma hoj, annars 400.
Fel är `ProblemDetail` med `field`, som i resten av API:t.

### Hojarna från start

En migrering lägger in dem, så att garaget är fullt direkt efter driftsättning. Pixelbilderna finns i `frontend/public/sprites/mc/` och nås på `/sprites/mc/<slug>.png`.

| Slug | Namn | Årsmodell | Status | Sammanfattning | Lampa x, y, w, h | Reserv |
|---|---|---|---|---|---|---|
| `harley-chopper` | Harley-Davidson, chopper | | `DONE` | Helt isärplockad, motorn renoverad och hela elsystemet nytt. | 77, 17, 3, 4 | `CHOPPER` |
| `suzuki-gs-1000-1982` | Suzuki GS 1000 | 1982 | `RENOVATING`, på lyften | Renoveras. Byggloggen fylls på efter hand. | 83, 15, 4, 7 | `NAKED` |
| `suzuki-gs-550-1978` | Suzuki GS 550 | 1978 | `IN_PROGRESS`, säkringslek | Café racer med brun tank. Eget elsystem på ESP32 är på gång. | 82, 16, 3, 6 | `NAKED` |
| `suzuki-gs-550-1980` | Suzuki GS 550 | 1980 | `RIDING` | Svart med blå tankdekor och gula linjer. | 84, 15, 3, 7 | `NAKED` |
| `suzuki-bandit-1200s-2002` | Suzuki Bandit 1200S | 2002 | `RIDING` | Blå GSF 1200S med halvkåpa. | 86, 20, 5, 5 | `SPORT` |
| `harley-night-train-1999` | Harley Night Train | 1999 | `SOLD` | Svart med röda eldflammor på tanken. | 85, 13, 3, 6 | `CHOPPER` |
| `suzuki-bandit-1200s-silver` | Suzuki Bandit 1200S | | `SOLD` | Likadan som den blå, fast i silver. | 86, 20, 5, 5 | `SPORT` |
| `ktm-690-smc` | KTM 690 SMC | | `SOLD` | Orange fälgar och en dekor full av klistermärken. | 88, 19, 3, 4 | `NAKED` |

Statusen `RIDING` på GS 550 1980 och Banditen är en gissning. Försäljningsåren är okända och lämnas tomma. Andreas ändrar i admin. Engelska texter skrivs av den som bygger M0.

### Bilder och integritet

Uppladdade foton sparas i dag precis som de är. Mobilfoton innehåller ofta GPS-koordinater, och de skulle visa var hojarna står. Därför gäller för mc-foton:

- Webbläsaren gör om fotot till WebP före uppladdning: högst 2000 px på längsta sidan, kvalitet 0,85, rätt roterat. Då försvinner all metadata, och bilder över 5 MB fungerar.
- Backend är det riktiga skyddet: fotoadressen tar bara emot WebP och nekar filer med `EXIF`- eller `XMP`-block.
- Pixelbilder är undantagna: PNG, exakt 120x64, sparas oförändrade.

Inget foto läggs i repot. Det är publikt. Registreringsnummer och ägare finns inte som fält någonstans.

### Utseendet

- Bara CSS-variablerna i `index.css`, så att alla säsongsteman fungerar. Undantag: pixelbilderna och garagets rekvisita (ram, mässingsskylt, lampa, kon, lyft, verktygstavla) har fasta färger.
- Pixelbilder visas med `image-rendering: pixelated`, helst i heltalsskala (360 px bredd i garaget).
- Rekvisitan ritas som svg, som `components/decor/PixelImage.tsx`.
- Texterna ligger i egna filer: `mc.sv.json` och `mc.en.json` för besökare, `admin.mc.sv.json` och `admin.mc.en.json` för admin. De laddas som `i18n/admin.ts` gör, med `satisfies` så att en saknad text ger byggfel.

---

## Etapp 1

### M0. Grunden
Bygger det som alla andra delar står på, och hela vägen från databas till webbläsare en gång.
**Äger:** migreringarna, `domain/motorcycle/`, `application/motorcycle/`, `api/types.ts`, `router.tsx`, textfilerna, `ApplicationConfig`.

- [x] **M0.1** `docs/PLAN-mc.md`, `docs/mc/` och `frontend/public/sprites/mc/` ligger i `feature/mc`.
- [x] **M0.2** En migrering skapar tabellerna ovan med regler och index. En egen migrering lägger in de åtta hojarna.
- [x] **M0.3** Domänen validerar alla regler ovan och ger rätt `field` i felet (ett test per regel). `sold_year` utan `SOLD` nekas.
- [x] **M0.4** De tre publika adresserna svarar enligt kontraktet. Dolda hojar och deras logg kan aldrig komma ut (test för varje adress).
- [x] **M0.5** Lagringen testas mot riktig Postgres med Testcontainers, även `specs` som jsonb och de unika delindexen.
- [x] **M0.6** `FileSystemImageStore` tar mappnamn som parameter och kan ta bort en fil. Projektbilderna fungerar som förut (befintliga tester orörda och gröna).
- [x] **M0.7** Typerna och funktionerna i `api/motorcycles.ts` följer kontraktet. Rutterna `/mc`, `/mc/:slug`, `/admin/mc`, `/admin/mc/new` och `/admin/mc/:slug` finns, alla `lazy`, med enkla sidor som fylls av M1, M2 och M5.
- [x] **M0.8** `/mc` visar namnen från API:t som en enkel lista. Den ersätts av M1.
- [x] **M0.9** Startsidan ser ut som förut.

---

## Etapp 2

### M1. Garaget
**Äger:** `pages/McPage.tsx`, `components/mc/garage/`.

- [x] **M1.1** Sidan ser ut som skisserna `1-garaget.png`, `2-garaget-slackt.png` och `3-garaget-mobil.png`.
- [x] **M1.2** Rubriken räknar hojarna på golvet, på båda språken. Rätt för 0, 1 och flera (test).
- [x] **M1.3** Varje hoj på golvet är en länk till sin sida, med status, namn, årsmodell och sammanfattning. `onLift` ritar lyften och spännbandet.
- [x] **M1.4** Sålda hojar hänger på väggen. Skylten visar namn och "Såld 2019", eller bara "Såld" utan år (test).
- [x] **M1.5** Knappen släcker och tänder lampan. Släckt tänds strålkastaren på varje hoj utifrån `lamp`, och en hoj utan `lamp` förblir mörk (test).
- [x] **M1.6** Utan pixelbild visas reservhojen (test).
- [x] **M1.7** En ledig plats med kon ligger sist. Tomt garage visar bara den.
- [x] **M1.8** På mobil går väggen att svepa i sidled, så att hojarna på golvet syns utan lång rullning. Sidan själv rullar aldrig i sidled på 390 px.
- [x] **M1.9** "Ur byggloggen" visar de tre senaste inläggen och döljs helt när det inte finns några.
- [x] **M1.10** Laddning, fel och tomt läge är hanterade som på övriga sidor.
- [x] **M1.11** Allt går att nå med tangentbord. Med `prefers-reduced-motion` tänds och släcks allt utan övergång.
- [x] **M1.12** Skärmbilder i neutralt, jul-, sommar- och midsommartema. Hojarna syns tydligt i alla.

### M2. Hojsidan
**Äger:** `pages/McBikePage.tsx`, `components/mc/bike/`.

- [x] **M2.1** Sidan ser ut som `4-hojsida.png`, `5-hojsida-sakring-ute.png` och `6-hojsida-mobil.png`.
- [x] **M2.2** Överst: status, namn, beskrivning, specar och visningsbilden. Är ingen vald används den första i galleriet. Utan bilder visas pixelbilden stort (test för alla tre).
- [x] **M2.3** Galleriet visar övriga bilder. Klick öppnar bilden stort, med piltangenter, Escape och fokus tillbaka där man var. Göms när det inte finns fler bilder.
- [x] **M2.4** Byggloggen är en tidslinje, nyast först, med datum på valt språk och kategori. `BEFORE` och `AFTER` visas bredvid varandra med etikett. Göms när den är tom.
- [x] **M2.5** Säkringsleken visas bara när `fuseBox` är sant. Logiken är en ren funktion skild från ritandet, med test för varje rad:

| Läge | Resultat |
|---|---|
| Nyckeln av | inget händer |
| ESP32-säkringen ute | alla kretsar strömlösa, lyset släckt, motorn dör |
| Startmotorns säkring ute | helt tyst |
| Tändningens säkring ute | motorn dras runt men startar inte, går den så dör den |
| Belysningens säkring ute | motorn går, lyset släckt |
| Allt i | motorn går och lyset är tänt |

Kretsarna är ESP32, belysning, tändning och startmotor. De ligger som data på ett ställe, så att de är lätta att byta när det riktiga elsystemet är klart. Elsystemet är inte färdigbyggt: texten vid leken säger att den visar hur det är tänkt att fungera, på båda språken.

- [x] **M2.6** Meddelandet läses upp av skärmläsare när det ändras. Leken går att köra med bara tangentbord.
- [x] **M2.7** En såld hoj visar åren den ägdes, så långt de är kända.
- [x] **M2.8** Okänd eller dold slug visar samma "finns inte" som projektsidorna.
- [x] **M2.9** Saknas engelsk text visas den svenska, överallt på sidan (test).
- [x] **M2.10** Bilder har `width`, `height` och alt-text, så att sidan inte hoppar.

---

## Etapp 3

### M3. Admin-API: hojarna
**Äger:** `AdminMotorcycleController` och tjänsten bakom.

- [x] **M3.1** Lista, hämta, skapa, ändra och ta bort enligt kontraktet, dolda hojar inräknade.
- [x] **M3.2** `PUT` med gammal `version` ger 409 och ändrar inget (test).
- [x] **M3.3** Ta bort en hoj raderar allt i databasen, och filerna när transaktionen är klar. Bara filer under `/api/images/motorcycles/` raderas, aldrig de medföljande i `/sprites/mc/` (test).
- [x] **M3.4** Ändrad ordning sparas i en transaktion. Saknad, okänd eller dubbel slug ger 400 och ingen ändring (test).
- [x] **M3.5** Slugen går inte att ändra i efterhand.

### M4. Admin-API: bilder, pixelbild och logg
**Äger:** `AdminMotorcycleImageController`, `AdminMotorcycleSpriteController`, `AdminMotorcycleLogController` och tjänsterna bakom.

- [x] **M4.1** Foton: bara WebP, högst 5 MB, sparas under slumpat namn i `motorcycles/`. Bredd och höjd läses ur filen. Annat format ger 400.
- [x] **M4.2** En WebP med `EXIF`- eller `XMP`-block nekas med 400 (test med en riktig fil som innehåller GPS).
- [x] **M4.3** Pixelbild: bara PNG på exakt 120x64, sparad byte för byte som den kom (test). Lampan måste ligga inom bilden.
- [x] **M4.4** Ny pixelbild blir den aktuella. Den gamla raden och filen finns kvar, för framtida ombyggnadshistorik.
- [x] **M4.5** Högst en visningsbild per hoj. Tas den bort väljs ingen ny automatiskt.
- [x] **M4.6** Loggen: skapa, ändra och ta bort, med 409 vid gammal `version`. En bild från en annan hoj ger 400 (test).
- [x] **M4.7** Misslyckas databasen efter att filen sparats tas filen bort (test).

---

## Etapp 4

### M5. Admin: listan och formuläret
**Äger:** `pages/AdminMcPage.tsx`, `pages/AdminMcEditPage.tsx`, `components/admin/mc/`, raden i `AdminNav.tsx`.

- [x] **M5.1** Ny flik "MC" i admin. Listan visar pixelbild, namn, status och om hojen är dold, uppdelad i garaget och sålda.
- [x] **M5.2** Ordningen ändras med `useDragSort`, som i de andra listorna.
- [x] **M5.3** Formuläret följer `AdminProjectEditPage`: fältfel från backend, slug från namnet, varning för osparat, och "Ladda om" vid 409.
- [x] **M5.4** Väljer man `SOLD` visas försäljningsåret, som får vara tomt. Byter man tillbaka töms det.
- [x] **M5.5** Specar är rader med svenska och engelska: lägg till, ta bort, ändra ordning.
- [x] **M5.6** En snabbknapp i listan, "Markera som såld". Går att ångra genom att byta status.
- [x] **M5.7** "Ta bort" frågar först, och föreslår "Markera som såld" i stället.
- [x] **M5.8** Formuläret har tydliga platser för galleri, pixelbild och logg som M6 fyller. De visas först när hojen är sparad.

### M6. Admin: galleri, pixelbild och logg
**Äger:** `components/admin/mc/gallery/`, `components/admin/mc/sprite/`, `components/admin/mc/log/`.

- [x] **M6.1** Flera foton går att välja på en gång. Varje foto görs om enligt "Bilder och integritet" före uppladdning. Kan webbläsaren inte skapa WebP visas ett tydligt fel, och originalet skickas aldrig (test).
- [x] **M6.2** Galleriet: dra för att sortera, skriv alt-text, stjärnmarkera visningsbilden, ta bort med fråga. Används bilden i loggen säger frågan det.
- [x] **M6.3** Pixelbilden laddas upp och visas förstorad. Fel storlek ger ett besked som nämner 120x64.
- [x] **M6.4** Lampan placeras genom att dra en ruta på förstoringen, eller med sifferfält. En knapp visar hur hojen ser ut med släckt lampa.
- [x] **M6.5** Loggen: skapa, ändra och ta bort inlägg på samma sida. Bilder väljs ur hojens galleri, med roll per bild.
- [x] **M6.6** Varningen för osparat gäller även ett påbörjat logginlägg.
- [x] **M6.7** Fungerar på mobil, 390 px. Loggen ska gå att skriva i garaget.

---

## Etapp 5

### M7. Koppla in
**Äger:** `nginx.conf`, `Header.tsx`, `useCanonical.ts`, `SitemapController`, statistikens inställningar, `features.ts` och `SiteSettings.FEATURES`, `README.md`.

- [x] **M7.1** `nginx.conf` släpper igenom `/mc` och `/mc/<slug>` med rätt canonical och `og:url`, på samma sätt som projektsidorna. `/sprites/` ger riktiga filer. En okänd adress ger fortfarande 404. Kontrollerat i den byggda webbimagen.
- [x] **M7.2** `useCanonical` och flikens titel stämmer på `/mc` och hojsidorna, även när man byter språk (test).
- [x] **M7.3** Sitemapen innehåller `/mc` och alla synliga hojar, även sålda. Aldrig dolda (test).
- [x] **M7.4** Funktionen `mc` går att stänga av i admin. Då försvinner länken i headern, och `/mc` visar "finns inte". Sidor sparade före `mc` fanns har den på (test).
- [x] **M7.5** "MC" ligger i headern på båda språken. Headern får plats på 390 px.
- [x] **M7.6** Statistiken räknar `page:mc`, `page:mc:*`, `fun:garage-lamp` och `fun:fuse-box`. Adminsidorna räknas inte.
- [x] **M7.7** Backupen innehåller mc-bilderna. De ligger i samma volym, så visa det, ändra inget i onödan.
- [x] **M7.8** `README.md` beskriver mc-delen kort, i samma stil som resten.

### M8. Granskning
En ny tråd som inte har byggt något går igenom varje mål, kör kontrollerna själv och bockar av. Avvikelser skrivs som en lista. Granskaren rättar inte själv.

- [x] **M8.1** Sätt tillfälligt en hoj till dold och ta bort filtret i den publika tjänsten. Testerna ska bli röda. Återställ.
- [x] **M8.2** Ta tillfälligt bort EXIF-kontrollen, och sedan versionskontrollen. Testerna ska bli röda båda gångerna. Återställ.
- [x] **M8.3** Gå igenom hela livscykeln i admin: skapa en hoj utan bilder, ladda upp pixelbild och foton, skriv ett logginlägg med före och efter, markera som såld, ta bort. Kontrollera den publika sidan efter varje steg.
- [x] **M8.4** Skärmbilder av `/mc` och en hojsida på 390 och 1280 px, på svenska och engelska, i alla teman.
- [x] **M8.5** Migreringarna går att köra på en kopia av databasen med befintliga projekt, utan att något annat ändras.

Därefter provar Andreas själv innan PR till `main`.

---

## Granskning

Gjord 2026-12-30 av en tråd som inte byggt något. Alla mål är kontrollerade och avbockade. Inget är rättat här.

**Avvikelser, viktigast först**

1. **En hoj med slugen `new` går inte att öppna i admin.** `/admin/mc/new` är sidan för en ny hoj. Den går att skapa och syns publikt, men måste tas bort via API:t. Händer om namnet är "New". Projekten är byggda på samma sätt.
2. **"Ur byggloggen" skiljer inte på hojar med samma namn.** Årsmodellen är inte med, så båda GS 550 heter "Suzuki GS 550". Den saknas i `LatestLogEntry`, så det kräver en ändring i kontraktet.
3. **Sitemapen listar mc-sidorna även när funktionen `mc` är av.** De visar då "Sidan finns inte" med status 200. Målen säger inget om det.
4. **Väggen blir ojämn med fyra sålda hojar eller fler på 1280 px.** Ramarna på första raden sprids ut, och resten hamnar till vänster på nästa rad.
5. **"MC" ligger sist i headern.** I skissen ligger den mellan Homelab och Om mig.
6. **Fältfel från backend visas på engelska i admin**, som för projekten.

**Inte provat**

- M8.5 är körd på en databas som skapats av koden i `main`, med de tre projekten i `tools/seed`. Inte på en kopia av den riktiga databasen.
- En riktig telefon, en riktig skärmläsare och backupens kopia till Samba.

---

## Ingår inte

- Tidsreglaget och bläddring mellan pixelversioner. Tabellen är förberedd.
- Blocksystemet i loggen.
- MotoRegister, Wryder och turer på karta.
- Ett interaktivt kopplingsschema utöver säkringsleken.
- En pixelritare i admin. Pixelbilder ritas utanför och laddas upp.

## Frågor till Andreas

Inget av det här stoppar bygget. Allt går att ändra i admin.

1. Stämmer `RIDING` på GS 550 1980 och Banditen?
2. Försäljningsår för de tre på väggen.
