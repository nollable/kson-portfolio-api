# Kodgranskning: kson-portfolio-api v1

Granskad 2026-12-07 på branch `agent/v1` (commit `d8bd3df`). `mvnw verify` är grönt.

**Status:** Claudes prio 1-punkter är rättade: 8+18, 10+16, 11, 31, 33, 37 och 38. Med dem försvann också 12 och 34 (`HomelabSummaryService` skrevs om) och 32 (testet fick constructor injection). Claudes prio 2-punkter är också klara: 26 (beslut: `GET /api/admin/projects/{slug}`, och `Location` pekar dit) och 36 (`support/FakeSensorReader`, `FakeClusterReader` och `TestProjects`). 35 och 30 gjordes också av Claude (30 ingår i det givna testet för T23). Resten är tasks T23–T30 i PLAN.md. `HaStateResponse` i punkt 23 behålls med snake_case: namnen speglar Home Assistants JSON, och AGENTS.md förbjuder Jackson-annoteringar för modellen.

Bakgrund: T01–T14 skrevs av den lokala modellen (qwen3-coder:30b via aider). T15–T22 skrevs av Claude. Kolumnen **Skrev** anger vem som skrev koden, och kolumnen **Fixas av** anger vem som bör rätta den (se avsnittet om ansvarsfördelning sist).

**Storlek, i uppskattad Claude-usage:** XS ≈ 2k tokens · S ≈ 5k · M ≈ 15k · L ≈ 30k. Siffrorna gäller en ny session och inkluderar läsning, kod, tester och en rättning om bygget blir rött.

---

## Prio 1: rätta först

Riktiga fel, eller sådant som syns direkt vid en kodgranskning eller på en intervju.

| # | Fil | Problem | Åtgärd | Storlek | Skrev | Fixas av |
|---|---|---|---|---|---|---|
| 1+15 | `adapter/out/prometheus/PrometheusClusterStatusReader`, `domain/homelab/ClusterStatus` | Prometheus kan svara `"NaN"` eller `"+Inf"`. `Double.parseDouble` godtar dem och `Math.max`/`Math.min` släpper igenom `NaN`. Kontrollen i `ClusterStatus` missar också `NaN`, eftersom `NaN < 0` och `NaN > 100` båda är `false`. | Avvisa med `Double.isFinite` i adaptern (kasta `SourceUnavailableException`) och i `ClusterStatus`. Lägg till WireMock-test med `"NaN"` och domäntest. | S | Claude/modellen | Modellen, med färdiga tester |
| 8+18 | `application/project/ProjectService.createProject`, `adapter/out/persistence/ProjectPersistenceAdapter.save` | Check-then-act: `existsBySlug` och sedan `save`. Två samtidiga anrop kan båda passera kontrollen. Databasens unique-constraint stoppar dubbletten, men `DataIntegrityViolationException` når webben som 500 i stället för 409. | I adaptern: `saveAndFlush`, fånga `DataIntegrityViolationException` för slug-constrainten och kasta `SlugAlreadyExistsException`. Testcontainers-test som sparar två projekt med samma slug och olika id. | M | Modellen | Claude |
| 10+16 | `application/homelab/HomelabSummaryService`, båda homelab-adaptrarna | `synchronized getSummary()` håller låset under nätverksanropen. Alla anrop görs efter varandra (4 PromQL-frågor och N sensorer), och var och ett kan vänta connect- och read-timeout. När labbet är nere köar alla besökare i många sekunder. | Hämta utanför låset, kör källorna parallellt (virtuella trådar eller `CompletableFuture`) med en total tidsgräns, och låt bara en tråd uppdatera cachen åt gången medan andra får det cachade värdet. Tester för samtidighet och tidsgräns. | L | Modellen/Claude | Claude |
| 11 | `HomelabSummaryService` | `catch (RuntimeException)` fångar allt, även buggar som punkt 1, och loggar ingenting. Felet syns bara som `DEGRADED`. | Fånga `SourceUnavailableException` som förväntat fel. Fånga övriga `RuntimeException` separat och logga dem på `WARN` eller `ERROR` med stacktrace. Testet `anyRuntimeExceptionCountsAsFailure` (punkt 34) skrivs om. | S | Modellen | Claude (loggningsbeslut) |
| 2 | `domain/project/ProjectDetails` | `peek()` används för att validera techStack. `peek` är tänkt för felsökning, och undantag därifrån är ett känt antimönster. | Ersätt med en vanlig `for`-loop eller `map` med en valideringsmetod. Befintliga tester ska fortsätta vara gröna. | S | Modellen | Modellen |
| 12 | `HomelabSummaryService` | Statuslogiken har en gren som aldrig nås ("shouldn't happen") och kontrollerar samma villkor två gånger. | Skriv om till några få tydliga rader. Befintliga tester täcker beteendet. | S | Modellen | Modellen |
| 30 | `test/.../domain/homelab/HomelabDomainTest`, `README.md` | `Instant.now()` används fyra gånger, vilket bryter mot AGENTS.md. README påstår att testerna aldrig gör det. | Ersätt med en konstant `Instant.parse("2026-01-01T10:00:00Z")`. README behöver då inte ändras. | S | Modellen | Modellen |
| 31 | `test/.../persistence/ProjectPersistenceAdapterTest` | Round-trip-testet jämför det inlästa med `savedProject`, som också kommer från databasen. Ett mappningsfel åt båda hållen passerar. | Jämför med originalet `project` med `usingRecursiveComparison()`. | XS | Modellen | Claude |
| 33 | `test/.../domain/project/ProjectTest` | I `displayOrderSortsFeaturedFirstThenSortOrderThenTitle` avgör titeln aldrig ordningen. Kommentarerna är fel. Den tredje sorteringsregeln är otestad. | Lägg till ett eget test med två projekt där `featured` och `sortOrder` är lika och bara titeln skiljer. | XS | Modellen | Claude |
| 37 | `test/.../TestcontainersConfiguration` | `postgres:latest` gör bygget icke-reproducerbart. En ny huvudversion kan göra bygget rött utan kodändring. | Lås till en fast version, t.ex. `postgres:17`. | XS | Initializr | Claude/för hand |
| 38 | `test/.../ArchitectureTest` | `allowEmptyShould(true)` behövdes innan paketen fanns. Nu slutar en regel tyst att gälla om ett paket byter namn. Ingen regel hindrar controllers från att bero direkt på services. | Ta bort `allowEmptyShould(true)`. Lägg till regel: `adapter.in.web` får bero på `application..port.in..` men inte på övriga klasser i `application`. | S | Claude | Claude |

**Summa prio 1: cirka 80k**

---

## Prio 2: snabba småsaker

| # | Fil | Problem | Åtgärd | Storlek | Skrev | Fixas av |
|---|---|---|---|---|---|---|
| 3 | `ProjectDetails` | `filter(Objects::nonNull)` slänger `null`-poster tyst medan tomma strängar ger fel. Antalet räknas innan `null` filtreras bort. | Avvisa `null`-poster med `DomainValidationException("techStack", ...)`. Test. | S | Modellen | Modellen, med färdigt test |
| 4 | `domain/project/Project` | `DISPLAY_ORDER` jämför titlar skiftlägeskänsligt ("kson" efter "Zebra"). `nullsLast` är död kod. | `String.CASE_INSENSITIVE_ORDER`, ta bort `nullsLast`. Test. | S | Modellen | Modellen, med färdigt test |
| 7 | `Project`, `ClusterStatus`, `ProjectDetails`, `Slug` | Oanvända importer, överflödig `List.copyOf` efter `toList()`, `isEmpty`-kontroll i `Slug` som längdkontrollen redan täcker. | Städa. Befintliga tester ska vara gröna (observera att ett `Slug`-test kan förvänta sig meddelandet för tom sträng). | XS | Modellen | Modellen |
| 13 | `ProjectService` | `isEmpty()` följt av `get()` på `Optional`. | `findBySlug(slug).filter(Project::isPubliclyVisible).orElseThrow(...)` och motsvarande i update och delete. | XS | Modellen | Modellen |
| 19 | `adapter/out/homeassistant/HomeAssistantSensorReader` | Tomt svar ger `NullPointerException` på `response.attributes()`. Värdet `"unavailable"`/`"unknown"` från HA skickas ut som mätvärde. | `null`-svar ger `SourceUnavailableException`. Sensorer med `unavailable`/`unknown` hoppas över. WireMock-tester. | S | Modellen | Modellen, med färdiga tester |
| 20 | `HomeAssistantSensorReader` | Utan token skickas `Authorization: Bearer ` ändå. | Tom token: anropa inte HA, kasta `SourceUnavailableException`, och logga en varning en gång vid start. Test. | S | Modellen | Modellen, med färdigt test |
| 23 | `ProjectJpaRepository`, `ProjectEntityMapper`, `HaStateResponse` | `@Repository` behövs inte på Spring Data-interfacet. Mappern saknar privat konstruktor. `HaStateResponse` har snake_case i fältnamn. | Ta bort annotationen, lägg till privat konstruktor, använd camelCase med `@JsonProperty`. | XS | Modellen/Claude | Modellen |
| 24 | `adapter/in/web/HomelabController` | `max-age=30` är hårdkodat och följer inte `homelab.cache-ttl`. | Skicka in TTL:en (via konstruktor från config). Uppdatera `HomelabControllerTest`. | XS | Claude | Modellen |
| 26 | `AdminProjectController.create` | `Location` pekar på den publika URL:en, som svarar 404 för arkiverade projekt. | Beslut: behåll och dokumentera, eller lägg till `GET /api/admin/projects/{slug}` och peka dit. | XS | Claude | Claude (beslut) |
| 27 | `ApiExceptionHandler` | Oväntade fel blir Springs standardsvar för 500, inte `ProblemDetail`, och loggas inte av oss. | `@ExceptionHandler(Exception.class)` som loggar och svarar 500 med neutral `ProblemDetail`. Test. | S | Claude | Modellen, med färdigt test |
| 28 | `HomelabSummaryResponse` | Homelab-mappningen ligger i DTO:n (`from()`), medan projekt har en egen mapper. Inkonsekvent. | Flytta till `HomelabWebMapper`. | XS | Claude | Modellen |
| 32 | `ProjectPersistenceAdapterTest` | `@Autowired` på fält bryter mot AGENTS.md. | Constructor injection, som i `EndToEndTest`. | XS | Modellen | Modellen |
| 35 | `InMemoryProjectRepositoryTest`, `MutableClockTest` | Undantagstester ligger i fel klasser. Testnamn nämner `LinkedHashMap` men koden använder `ConcurrentHashMap`. Kommentaren "can't test getSlug" stämmer inte. | Flytta undantagstesterna till egna klasser, rätta namn och kommentarer, testa `getSlug()`. | XS | Modellen | Modellen |
| 36 | `HomelabSummaryServiceTest`, `HomelabSummaryServiceFallbackTest` m.fl. | `FakeSensorReader` och `FakeClusterReader` är kopierade i två klasser. `ProjectDetails`-testdata upprepas många gånger. | Flytta fakes till `support/`. Inför en testdata-builder (t.ex. `TestProjects.details().title("x").build()`). | M | Modellen | Claude |

**Summa prio 2: cirka 50k**

---

## Prio 3: senare faser

| # | Problem | Åtgärd | Storlek | När |
|---|---|---|---|---|
| 9+17 | Inget versionsfält: samtidiga ändringar skriver över varandra (lost update). Projektet har redan ett UUID när det sparas, så Spring Data kör `merge` (SELECT + INSERT) vid varje create. | `@Version` på entiteten, Flyway `V2__add_version.sql`, domänen bär versionen, `OptimisticLockingFailureException` blir 409. | M | Före deploy |
| 21 | `RestClient` byggs för hand i adaptrarna, så metrics, tracing och gemensam konfiguration försvinner. | Injicera Springs `RestClient.Builder` och klona den per adapter. | S | Med observability |
| 25 | `allowCredentials(true)` i CORS behövs inte förrän cookies används. | Behåll eller lägg till i BFF-fasen, med en origin-lista per miljö. | XS | BFF-fasen |
| 29 | Ingen API-dokumentation. | `springdoc-openapi` (ny dependency), Swagger UI, länk i README. | M | Före frontend |

**Summa prio 3: cirka 35k**

---

## Prio 4: behöver inte göras

Bra att kunna förklara, men inget att ändra nu.

| # | Vad | Varför det är okej |
|---|---|---|
| 5 | Homelab-records kastar `IllegalArgumentException` i stället för `DomainValidationException`. | Datan kommer inte från användaren, så ett 400-svar med `field` vore fel ändå. |
| 6 | `HomelabSummary` tillåter orimliga kombinationer, t.ex. `ONLINE` utan data. | Servicen är den enda som skapar dem och testerna täcker den. |
| 14 | `listPublicProjects` filtrerar och sorterar i minnet. | Några tiotal projekt. Byt till en fråga med `ORDER BY` om det någonsin blir tusentals. |
| 22 | Data läses in genom domänvalideringen, så en gammal rad kan ge 500 om en regel skärps. | Avvägning: en regeländring kräver då en datamigrering, vilket är rätt beteende. |
| 34 | `anyRuntimeExceptionCountsAsFailure` testar in punkt 11. | Försvinner när punkt 11 rättas. |

---

## Totalt

| Omfång | Uppskattad Claude-usage |
|---|---|
| Prio 1 | cirka 80k |
| Prio 1 + 2 | cirka 130k, med byggrundor 150–180k |
| Allt | cirka 200k |
| Prio 1 + 2 med modellen på sina punkter | cirka 90–110k Claude (tasks och tester) plus lokal modelltid |

---

## Ansvarsfördelning: modellen eller Claude

Utgångspunkt från `kson-agent-kit/runs/2026-12-07-portfolio-api/EVALUATION.md`: modellen skriver bra produktionskod i avgränsade luckor, men är dålig på att skriva tester och felsöka.

**Modellen får göra en punkt när alla fyra stämmer:**
1. Ändringen ryms i en eller två filer.
2. Beteendet går att beskriva rad för rad i planen.
3. Claude har skrivit testerna i förväg, eller så täcker befintliga tester redan beteendet (ren refaktorering).
4. Det finns inget designbeslut att fatta.

**Claude gör punkten när något av detta gäller:**
- Samtidighet, transaktioner eller JPA-beteende (8+18, 9+17, 10+16).
- Testerna i sig är problemet (31, 33, 36). Modellen skriver fel tester.
- Arkitekturregler (38).
- Ett beslut krävs (11 loggning, 26 Location).

**Säkerhetsnät för modellens punkter:**
- Färdiga tester som "Given tests" i varje task. Modellen får inte ändra dem.
- ArchUnit och `verify` i loopen, som i dag.
- Claude granskar diffen efter körningen (cirka 2–5k per task), innan merge till `main`.
