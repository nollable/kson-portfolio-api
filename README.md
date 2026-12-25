<a id="readme-top"></a>

<div align="center">

# kson portfolio-api

**REST-API:t bakom portfoliosajten kson.nu, byggt task för task med en lokal AI-modell**

[![CI](https://github.com/nollable/kson-portfolio-api/actions/workflows/ci.yml/badge.svg)](https://github.com/nollable/kson-portfolio-api/actions/workflows/ci.yml)
![Java](https://img.shields.io/badge/Java-25-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.2.0-6DB33F?logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Flyway](https://img.shields.io/badge/Flyway-CC0200?logo=flyway&logoColor=white)
![Testcontainers](https://img.shields.io/badge/Testcontainers-2496ED?logo=docker&logoColor=white)
![ArchUnit](https://img.shields.io/badge/ArchUnit-1.4.2-5A5A5A)

[Kom igång](#kom-igång) · [Endpoints](#endpoints) · [Arkitektur](#arkitektur) · [Agentloopen](#agentloopen)

</div>

API:t driver portfoliosajten **kson.nu**. Det gör två saker:

- **Projekt:** en publik lista över mina projekt och ett admin-API för att skapa, ändra och ta bort dem.
- **Homelab:** en liten statusruta med sensorvärden från Home Assistant och klusterstatus från Prometheus.

Det roliga ligger i *hur* koden kom till. Jag skrev specen ([`SPEC.md`](SPEC.md)) och delade upp den i 22 små tasks ([`PLAN.md`](PLAN.md)). Sedan fick en lokal modell, qwen3-coder via aider, bygga en task i taget, medan ett PowerShell-skript kontrollerade varje steg innan något committades. Den lokala modellen klarade T01–T14, och Claude tog över resten. Hur det gick till står under [Agentloopen](#agentloopen).

<details>
<summary><b>Innehåll</b></summary>

- [Teknik](#teknik)
- [Kom igång](#kom-igång)
- [Datamodell](#datamodell)
- [Endpoints](#endpoints)
- [Exempel](#exempel)
- [Validering och statuskoder](#validering-och-statuskoder)
- [Affärsregler](#affärsregler)
- [Tester](#tester)
- [Arkitektur](#arkitektur)
- [Agentloopen](#agentloopen)
- [Projektstruktur](#projektstruktur)
- [Designval](#designval)

</details>

## Teknik

| Del | Val | Version |
|---|---|---|
| Språk | Java | 25 |
| Ramverk | Spring Boot (webmvc, data-jpa, validation, actuator) | 4.2.0 |
| Databas | PostgreSQL | |
| Migreringar | Flyway (`flyway-database-postgresql`) | via Spring Boot |
| HTTP-klient | Spring `RestClient` | via Spring Boot |
| Bygg | Maven Wrapper | Maven 3.10.2 |
| Tester | JUnit 5, AssertJ, MockMvc | via Spring Boot |
| Integrationstester | Testcontainers (PostgreSQL) | via Spring Boot |
| HTTP-mockar | WireMock (`wiremock-standalone`) | 3.13.2 |
| Arkitekturtester | ArchUnit (`archunit-junit5`) | 1.4.2 |
| Agentloop | aider + Ollama, modell `qwen3-coder:30b` | |

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Kom igång

**Krav:** JDK 25 och Docker. Testerna och den lokala starten kör PostgreSQL i en container via Testcontainers.

```bash
git clone https://github.com/nollable/kson-portfolio-api.git
```

```bash
cd kson-portfolio-api
```

```bash
git switch agent/v1
```

Bygg och kör alla tester (på Windows: `mvnw.cmd verify`):

```bash
./mvnw verify
```

> [!IMPORTANT]
> Docker måste vara igång. Annars går alla tester som startar PostgreSQL röda.

### Starta appen lokalt

Enklast är att starta via `TestPortfolioApiApplication`. Den kopplar in `TestcontainersConfiguration`, så PostgreSQL startar automatiskt i Docker och Flyway skapar tabellen:

```bash
./mvnw spring-boot:test-run
```

När appen är igång finns API-dokumentationen här:

- **Swagger UI:** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html), där du kan läsa och prova alla endpoints.
- **OpenAPI-specen (JSON):** [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs), för verktyg som genererar klientkod.

Vill du köra mot en egen PostgreSQL anger du anslutningen med Spring Boots vanliga miljövariabler: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` och `SPRING_DATASOURCE_PASSWORD`. Ingen connection string ligger i repot.

### Konfiguration

Allt ligger i [`application.yaml`](src/main/resources/application.yaml):

| Nyckel | Standard | Vad det är |
|---|---|---|
| `app.cors.allowed-origins` | `http://localhost:5173` | Frontends som får anropa `/api/**` |
| `homelab.cache-ttl` | `30s` | Hur länge homelab-sammanfattningen cachas |
| `homelab.home-assistant.base-url` | `http://homeassistant.local:8123` | Home Assistant |
| `homelab.home-assistant.token` | `${HA_TOKEN:}` | Token, läses från miljövariabeln `HA_TOKEN` |
| `homelab.home-assistant.timeout` | `2s` | Tidsgräns per anrop |
| `homelab.home-assistant.sensors` | `sensor.office_temperature` | Sensorer som visas, med etikett |
| `homelab.prometheus.base-url` | `http://prometheus.local:9090` | Prometheus |
| `homelab.prometheus.queries.*` | PromQL | Noder redo, noder totalt, poddar och CPU |

> [!TIP]
> Home Assistant och Prometheus behöver inte finnas för att appen ska starta. Svarar de inte visar `/api/homelab/summary` bara status `OFFLINE`.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Datamodell

Databasen har en tabell, `project`, skapad av Flyway-migreringen [`V1__create_project_table.sql`](src/main/resources/db/migration/V1__create_project_table.sql). [`V2__add_project_version.sql`](src/main/resources/db/migration/V2__add_project_version.sql) lägger till kolumnen `version` för optimistisk låsning. Det finns inga relationer än. Homelab-datan sparas inte, den hämtas live och cachas i minnet.

```mermaid
erDiagram
    PROJECT {
        uuid id PK
        varchar slug UK
        varchar title
        varchar status
        bigint version
    }
```

<details>
<summary><b>Alla kolumner</b></summary>

```mermaid
erDiagram
    PROJECT {
        uuid id PK
        varchar slug UK "max 60, not null"
        varchar title "max 100, not null"
        varchar summary "max 300, not null"
        text description "default ''"
        text tech_stack "text[], default tom"
        varchar repo_url "max 500, nullable"
        varchar demo_url "max 500, nullable"
        varchar status "ACTIVE, IN_PROGRESS, ARCHIVED"
        boolean featured "default false"
        integer sort_order "default 0"
        timestamptz created_at "not null"
        timestamptz updated_at "not null"
        bigint version "not null, default 0"
    }
```

</details>

`version` räknas upp av databasen (Hibernate) vid varje ändring och används för att upptäcka samtidiga ändringar.

`id` används bara internt. Utåt identifieras ett projekt alltid med sin `slug`, till exempel `kson-rental`.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Endpoints

**`ProjectController`**, publikt

| Metod | Route | Beskrivning |
|---|---|---|
| `GET` | `/api/projects` | Alla publika projekt i visningsordning |
| `GET` | `/api/projects/{slug}` | Ett publikt projekt |

**`AdminProjectController`**

| Metod | Route | Beskrivning |
|---|---|---|
| `GET` | `/api/admin/projects` | Alla projekt, även arkiverade |
| `GET` | `/api/admin/projects/{slug}` | Ett projekt, även arkiverat |
| `POST` | `/api/admin/projects` | Skapa ett projekt. Svarar `201` med `Location: /api/admin/projects/{slug}` |
| `PUT` | `/api/admin/projects/{slug}` | Ändra ett projekt. Kroppen måste ha med `version` som klienten läste. En `slug` i kroppen ignoreras |
| `DELETE` | `/api/admin/projects/{slug}` | Ta bort ett projekt. Svarar `204` |

> [!WARNING]
> Admin-endpoints saknar inloggning i v1. Autentisering kommer i en senare fas, så API:t ska inte deployas publikt innan dess.

**`AdminJobController`** och **`AdminJobSheetController`**, jobbsöket

| Metod | Route | Beskrivning |
|---|---|---|
| `GET` `POST` | `/api/admin/jobs` | Alla ansökningar, eller en ny. Utan svar på `jobs.ghost-after-days` dagar visas en ansökan som `GHOSTED` |
| `GET` `PUT` `DELETE` | `/api/admin/jobs/{id}` | En ansökan med historik och intervjuer |
| `POST` | `/api/admin/jobs/{id}/status` | Ny status. De gamla ligger kvar i historiken |
| `DELETE` | `/api/admin/jobs/{id}/events/{eventId}` | Ta bort en status som blev fel |
| `POST` | `/api/admin/jobs/{id}/interviews` | Boka en intervju. `PUT` och `DELETE` på `/interviews/{interviewId}` |
| `GET` | `/api/admin/job-letters` | De generella breven. `PUT` på `/sv` eller `/en` sparar ett |
| `GET` `POST` | `/api/admin/job-sheet` | Exportera till, eller importera från, Excel. Rader som redan finns hoppas över |

**`HomelabController`**

| Metod | Route | Beskrivning |
|---|---|---|
| `GET` | `/api/homelab/summary` | Status, sensorer och kluster. Svarar alltid `200`, med `Cache-Control: max-age=30, public` |

**Övrigt**

| Metod | Route | Beskrivning |
|---|---|---|
| `GET` | `/actuator/health` | Hälsokontroll. Det är den enda actuator-endpointen som är öppen |
| `GET` | `/v3/api-docs` | OpenAPI-specen som JSON, genererad från koden av springdoc |
| `GET` | `/swagger-ui.html` | Swagger UI, interaktiv dokumentation |

CORS gäller för `/api/**`, med metoderna `GET`, `POST`, `PUT` och `DELETE` från originen i `app.cors.allowed-origins`. Ingen endpoint har query-parametrar eller paginering.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Exempel

<details>
<summary><b>Skapa projekt</b> <code>POST /api/admin/projects</code></summary>

```json
{
  "slug": "kson-rental",
  "title": "Kson Rental",
  "summary": "Car rental demo",
  "description": "",
  "techStack": ["Java"],
  "repoUrl": null,
  "demoUrl": null,
  "status": "ACTIVE",
  "featured": false,
  "sortOrder": 0
}
```

`description`, `techStack`, `repoUrl`, `demoUrl`, `featured` och `sortOrder` får utelämnas.

</details>

<details>
<summary><b>Ändra projekt</b> <code>PUT /api/admin/projects/kson-rental</code></summary>

Samma kropp som vid skapande, plus `version` från det senaste svaret:

```json
{
  "title": "Kson Rental",
  "summary": "Car rental demo, now with invoices",
  "techStack": ["Java", "Spring"],
  "status": "ACTIVE",
  "version": 0
}
```

Svaret har `"version": 1`. Skickar någon annan sedan `"version": 0` igen blir svaret `409`.

</details>

<details>
<summary><b>Svar för ett projekt</b> <code>GET /api/projects/kson-rental</code></summary>

```json
{
  "slug": "kson-rental",
  "title": "Kson Rental",
  "summary": "Car rental demo",
  "description": "",
  "techStack": ["Java"],
  "repoUrl": null,
  "demoUrl": null,
  "status": "ACTIVE",
  "featured": false,
  "sortOrder": 0,
  "createdAt": "2026-01-01T10:00:00Z",
  "updatedAt": "2026-01-01T10:00:00Z",
  "version": 0
}
```

</details>

<details>
<summary><b>Homelab-sammanfattning</b> <code>GET /api/homelab/summary</code></summary>

```json
{
  "status": "ONLINE",
  "fetchedAt": "2026-01-01T10:00:00Z",
  "stale": false,
  "sensors": [
    { "label": "Kontor", "value": "21.5", "unit": "C" }
  ],
  "cluster": {
    "nodesReady": 2,
    "nodesTotal": 2,
    "podsRunning": 17,
    "cpuUsagePercent": 23.4
  }
}
```

`cluster` är `null` när Prometheus inte svarar. Sensorernas `entityId` från Home Assistant skickas aldrig ut.

</details>

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Validering och statuskoder

Valideringen sker i domänen, i konstruktorerna till `Slug` och `ProjectDetails`. Bryts en regel kastas `DomainValidationException` med namnet på fältet.

| Fält | Regel |
|---|---|
| `slug` | 3–60 tecken, bara `a-z`, `0-9` och enkla bindestreck, inte först eller sist |
| `title` | Trimmas, får inte vara tom, max 100 tecken |
| `summary` | Trimmas, får inte vara tom, max 300 tecken |
| `description` | `null` blir `""`, max 5000 tecken |
| `techStack` | Max 10 poster, varje post trimmas och får vara max 30 tecken |
| `repoUrl`, `demoUrl` | Valfria, men måste vara `https` med en host |
| `status` | Krävs, exakt `ACTIVE`, `IN_PROGRESS` eller `ARCHIVED` (versaler) |
| `sortOrder` | `0` eller större |
| `version` | Krävs vid `PUT` (fältet `version`), ignoreras vid `POST` |

`ApiExceptionHandler` gör om undantagen till `ProblemDetail` (RFC 9457):

| Undantag | Status | `title` | Extra |
|---|---|---|---|
| `DomainValidationException` | 400 | `Validation failed` | `field` |
| `ProjectNotFoundException` | 404 | `Not found` | |
| `SlugAlreadyExistsException` | 409 | `Conflict` | |
| `ProjectVersionConflictException` | 409 | `Version conflict` | `currentVersion`, när den är känd |

<details>
<summary><b>Exempel på felsvar</b> <code>400</code></summary>

```json
{
  "type": "about:blank",
  "title": "Validation failed",
  "status": 400,
  "detail": "Title must not be blank",
  "field": "title"
}
```

</details>

<details>
<summary><b>Exempel på versionskonflikt</b> <code>409</code></summary>

```json
{
  "type": "about:blank",
  "title": "Version conflict",
  "status": 409,
  "detail": "Version conflict for project kson-rental: expected version 0, current version 1",
  "currentVersion": 1
}
```

Klienten läser projektet igen, visar den nya versionen och låter användaren göra om ändringen.

</details>

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Affärsregler

**Projekt**
- Arkiverade projekt (`ARCHIVED`) syns bara i admin. Publikt svarar de `404`, precis som projekt som inte finns.
- Visningsordningen (`Project.DISPLAY_ORDER`) är: utvalda (`featured`) först, sedan lägst `sortOrder`, sedan titel.
- Vid ändring behålls `id`, `slug` och `createdAt`. `updatedAt` sätts till nuvarande tid.
- Ett nytt projekt får `version` 0, och varje ändring räknar upp den. En ändring som utgår från en gammal version avvisas med `409`. `DELETE` kontrollerar inte versionen än.

**Homelab** (`HomelabSummaryService`)

| Läge | Resultat |
|---|---|
| Båda källorna svarar | `ONLINE` |
| En källa fallerar | `DEGRADED`. Sensorerna blir en tom lista eller klustret `null` |
| Båda fallerar, tidigare lyckad hämtning finns | Senast lyckade data, med `OFFLINE` och `stale: true` |
| Båda fallerar, ingen tidigare data | `OFFLINE` utan data |

Resultatet cachas i 30 sekunder, även när hämtningen misslyckas. Home Assistant-sensorer som svarar `404` hoppas över. Prometheus-värden rundas av, CPU begränsas till 0–100, och `nodesReady` kan aldrig bli större än `nodesTotal`.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Tester

Det finns **149 tester** i 23 testklasser, plus 6 ArchUnit-regler. Alla körs med `./mvnw verify`.

| Lager | Testklasser | Så testas det |
|---|---|---|
| Domän | `SlugTest`, `ProjectDetailsTest`, `ProjectTest`, `HomelabDomainTest` | Rena enhetstester |
| Application | `ProjectServiceQueryTest`, `ProjectServiceAdminTest`, `HomelabSummaryServiceTest`, `HomelabSummaryServiceFallbackTest` | Med `InMemoryProjectRepository`, fejkade readers och `MutableClock` |
| Persistence | `ProjectEntityMapperTest`, `ProjectPersistenceAdapterTest` | Mappern utan Spring, adaptern mot riktig PostgreSQL i Testcontainers |
| Home Assistant, Prometheus | `HomeAssistantSensorReaderTest`, `PrometheusClusterStatusReaderTest` | WireMock: svar, 404, 500, fördröjning och timeout |
| Web | `ProjectControllerTest`, `AdminProjectControllerTest`, `HomelabControllerTest`, `ProjectWebMapperTest` | Fristående MockMvc med riktig service |
| Config | `ApplicationConfigTest`, `WebConfigTest` | Spring-kontext: beans, `Clock` i UTC och CORS |
| Hela kedjan | `EndToEndTest`, `PortfolioApiApplicationTests` | Skapa, läsa, ändra och ta bort via HTTP, health och homelab utan källor |
| Arkitektur | `ArchitectureTest` | Lagerreglerna, se nedan |

Testerna använder alltid fast tid (`Instant.parse(...)`, `Clock.fixed(...)`), aldrig `Instant.now()`.

CI ([`ci.yml`](.github/workflows/ci.yml)) kör `./mvnw -B verify` med Temurin 25 vid push till alla brancher och vid pull requests mot `main`.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Arkitektur

Projektet följer hexagonal arkitektur. Kärnan (domän och application) är ren Java utan Spring. Allt som pratar med omvärlden ligger i adaptrar runt omkring och kopplas ihop i `config`.

```mermaid
flowchart LR
    web["adapter/in/web<br/>controllers + DTO:er"] --> portIn["application<br/>port/in<br/>use cases"]
    portIn --> app["application<br/>ProjectService<br/>HomelabSummaryService"]
    app --> domain["domain<br/>Project, Slug,<br/>HomelabSummary"]
    app --> portOut["application<br/>port/out"]
    persistence["adapter/out/persistence<br/>JPA + PostgreSQL"] -. implementerar .-> portOut
    ha["adapter/out/homeassistant<br/>RestClient"] -. implementerar .-> portOut
    prom["adapter/out/prometheus<br/>RestClient"] -. implementerar .-> portOut
    config["config<br/>ApplicationConfig"] -. skapar beans .-> app
```

Reglerna är inte bara en överenskommelse. [`ArchitectureTest`](src/test/java/nu/kson/portfolio/ArchitectureTest.java) kör dem med ArchUnit i varje bygge:

| Regel | Innebär |
|---|---|
| `domainIsPlainJava` | `domain` får bara bero på sig själv och `java.*` |
| `applicationDependsOnlyOnDomain` | `application` får bara bero på sig själv, `domain` och `java.*` |
| `adaptersDoNotDependOnEachOther` | En adapter får aldrig anropa en annan adapter |
| `adaptersDoNotDependOnConfig` | Adaptrar får inte bero på `config` |
| `controllersOnlyInWebAdapter` | `@RestController` bara i `adapter.in.web` |
| `entitiesOnlyInPersistenceAdapter` | `@Entity` bara i `adapter.out.persistence` |

### Ett anrop från början till slut

Så här går `GET /api/projects/{slug}` genom lagren:

```mermaid
sequenceDiagram
    autonumber
    actor Klient
    participant C as ProjectController
    participant S as ProjectService
    participant A as ProjectPersistenceAdapter
    participant R as ProjectJpaRepository
    participant DB as PostgreSQL
    participant H as ApiExceptionHandler

    Klient->>C: GET /api/projects/kson-rental
    Note over C: ProjectWebMapper.toSlug(slug)<br/>ogiltig slug ger 400 redan här
    C->>S: getPublicProject(slug)
    S->>A: findBySlug(slug)
    A->>R: findBySlug("kson-rental")
    R->>DB: select ... where slug = ?
    DB-->>R: rad eller ingenting
    R-->>A: Optional<ProjectJpaEntity>
    A-->>S: Optional<Project> via ProjectEntityMapper

    alt Projektet finns och är inte arkiverat
        rect rgba(46, 160, 67, 0.2)
            S-->>C: Project
            C-->>Klient: 200 OK, ProjectResponse
        end
    else Saknas eller ARCHIVED
        rect rgba(219, 109, 40, 0.2)
            S--)C: ProjectNotFoundException
            C--)H: undantaget bubblar upp
            Note over H: fångas av handleNotFound
            H-->>Klient: 404, ProblemDetail "Not found"
        end
    end
```

| Symbol | Betyder |
|---|---|
| Heldragen pil | Anrop |
| Streckad pil | Svar |
| Öppen pilspets | Undantag som kastas |
| Grön ruta | Lyckat svar (2xx) |
| Orange ruta | Klientfel (4xx) |
| `alt` / `else` | Som if/else: bara en av rutorna händer |

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Agentloopen

[`run-loop.ps1`](run-loop.ps1) låter en lokal modell bygga projektet enligt [`PLAN.md`](PLAN.md). Grundidén: **modellen får aldrig själv bestämma att den är klar**. Skriptet kontrollerar allt med saker som går att köra.

```mermaid
flowchart TD
    start([Start]) --> pre{"Förkontroller<br/>arbetsbranch, Docker,<br/>Ollama, grönt bygge"}
    pre -- fel --> stop([Stopp])
    pre -- ok --> next{"Nästa omarkerade<br/>task i PLAN.md?"}
    next -- nej --> done([Alla tasks klara])
    next -- ja --> aider["aider implementerar tasken<br/>med AGENTS.md och SPEC.md"]
    aider --> heal["Självläkning<br/>flyttar felplacerade filer"]
    heal --> guard{"Vakten<br/>bara tillåtna filer?<br/>tillräckligt många @Test?"}
    guard -- nej --> retry["Spara felet, städa"]
    guard -- ja --> verify{"mvnw verify grönt<br/>och alla testklasser körda?"}
    verify -- nej --> retry
    retry -- "försök kvar" --> aider
    retry -- "slut på försök" --> stop
    verify -- ja --> commit["Bocka av i PLAN.md<br/>commit + push"]
    commit --> next
```

Varje task i `PLAN.md` listar exakt vilka filer som får ändras och vilka beteenden som ska testas. [`AGENTS.md`](AGENTS.md) innehåller reglerna som modellen läser före varje task. [`LOOP.md`](LOOP.md) förklarar varje skydd: felplacerade filer, fusk med tester, hängande processer, Docker som försvinner och mer.

### Så gick det

T01–T14 byggdes helt av den lokala modellen, en task och en commit i taget. Mönstret blev tydligt: modellen skrev bra kod när uppgiften var en avgränsad lucka. Däremot skrev den ofta fel tester, gissade fel om testuppsättningen i Spring Boot 4 och hade svårt att rätta sina egna kompileringsfel.

Därför skrev Claude byggstenar till de återstående tasksen. De ligger i [`blocks/`](blocks/): klasser med färdiga signaturer, importer och annotationer där bara metodkropparna saknas (markerade `TODO(loop)`), plus färdiga tester för Spring-integrationen. Loopen kopierade in dem när en task startade, och modellen fyllde bara i logiken. Med byggstenarna gick T11 och T12 igenom på första försöket.

T15 fastnade ändå, eftersom testerna bara stubbade en av fyra Prometheus-frågor. Då lät jag Claude skriva T15–T22 färdigt direkt utifrån byggstenarna, i en samlad commit, och verifierade med `mvnw verify`.

> [!NOTE]
> Slutsatsen: en lokal modell passar bra för avgränsade luckor i en färdig struktur, men inte för att bygga ett helt projekt från grunden.

**Det här behövs:** Docker, [Ollama](https://ollama.com) med `qwen3-coder:30b` (32k kontext, se [`.aider.model.settings.yml`](.aider.model.settings.yml)) och aider. Skriptet vägrar starta på `main` eller `master`.

```powershell
powershell -ExecutionPolicy Bypass -File .\run-loop.ps1 -MaxTasks 1
```

| Parameter | Standard | Betydelse |
|---|---|---|
| `-MaxTasks` | 100 | Max antal tasks per körning |
| `-MaxAttempts` | 5 | Försök per task innan loopen stannar |
| `-AiderTimeoutMinutes` | 30 | Tidsgräns per aider-körning |
| `-VerifyTimeoutMinutes` | 15 | Tidsgräns per Maven-bygge |
| `-InfraWaitMinutes` | 15 | Hur länge loopen väntar på Docker och Ollama |
| `-NtfyTopic` | av | Pushnotiser till mobilen via ntfy |
| `-NoPush` | av | Committa men pusha inte |

Vill du pausa skapar du en fil som heter `PAUSE` i rotmappen (`New-Item PAUSE`). Loopen stannar efter pågående task.

> [!CAUTION]
> Loopen städar arbetsytan med `git reset --hard` och `git clean`. Ocommittade ändringar sparas först som en diff i `.loop\`, men jobba inte för hand i samma mapp medan loopen kör.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Backup av databasen

Containern `backup` i `deploy/docker-compose.yml` sparar en kopia per dygn i `deploy/backups` och behåller 14 dagar. Kopian ligger på samma disk som databasen, så hämta hem den ibland.

Återställ så här, i mappen `deploy`. Det som finns i databasen nu ersätts av kopian:

```bash
docker compose stop api
docker compose exec -T db pg_restore -U portfolio -d portfolio --clean --if-exists < backups/portfolio-2026-12-25.dump
docker compose start api
```

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Projektstruktur

<details>
<summary><b>Visa mappträdet</b></summary>

```text
kson-portfolio-api/
├── .github/workflows/ci.yml       # bygger och testar vid varje push
├── AGENTS.md                      # regler som modellen läser före varje task
├── SPEC.md                        # vad v1 ska innehålla, i detalj
├── PLAN.md                        # de 22 tasksen, alla avbockade
├── LOOP.md                        # hur agentloopen och dess skydd fungerar
├── run-loop.ps1                   # agentloopen
├── blocks/                        # byggstenar och givna tester för T11–T22
├── pom.xml
└── src/
    ├── main/
    │   ├── java/nu/kson/portfolio/
    │   │   ├── domain/            # Project, Slug, HomelabSummary med flera, ren Java
    │   │   ├── application/       # services och portar (port/in, port/out)
    │   │   ├── adapter/
    │   │   │   ├── in/web/        # controllers, DTO:er, ApiExceptionHandler
    │   │   │   └── out/           # persistence, homeassistant, prometheus
    │   │   └── config/            # ApplicationConfig, WebConfig, properties
    │   └── resources/
    │       ├── application.yaml
    │       └── db/migration/      # Flyway-migreringar
    └── test/java/nu/kson/portfolio/
        ├── support/               # InMemoryProjectRepository, MutableClock
        ├── ArchitectureTest.java
        ├── EndToEndTest.java
        └── ...                    # samma paketstruktur som main
```

</details>

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Designval

- **Lokal modell (qwen3-coder:30b via Ollama och aider).** Den kan bygga över natten utan att använda Claude-kvot, och jag ville ta reda på var gränsen går för vad en lokal modell klarar.
- **Java och Spring Boot.** Java är mitt huvudspråk och jag ville fräscha upp det. kson rental är också byggt i Java.
- **PostgreSQL och Flyway.** För att öva på en riktig databas med versionshanterade migreringar.
- **Hexagonal arkitektur, kontrollerad av ArchUnit.** Tydliga gränser mellan domän och omvärld, lätt att testa utan Spring, och adaptrar som kan bytas ut. Bryter någon mot lagren, människa eller modell, blir bygget rött.
- **Homelab via backend (BFF).** BFF, *backend for frontend*, betyder att frontenden aldrig pratar direkt med labbet. Tokens och interna adresser stannar på servern, och cachen gör att besökare inte belastar labbet.
- **Små tasks med fasta fillistor.** Varje task nämner exakt vilka filer som får röras och vilka beteenden som ska testas. Då kan vakten upptäcka när modellen går utanför.
- **Spring Boot 4-regler i `AGENTS.md`.** Modellens träningsdata är mest Spring Boot 3, så `AGENTS.md` förbjuder till exempel `@WebMvcTest`, `@DataJpaTest` och `@MockBean` och visar vad som ska användas i stället.
- **Records, ingen Lombok, bara constructor injection.** Står som hårda regler i `AGENTS.md`.
- **Validering i domänen.** En `Project` kan inte ens skapas med ogiltiga värden, oavsett var anropet kommer ifrån.
- **`ProblemDetail` för alla fel och inget internt id i API:t.** Slugen är det publika id:t.
- **Optimistisk låsning med `@Version`.** Två flikar som ändrar samma projekt ska inte tyst skriva över varandra. Pessimistisk låsning (`SELECT ... FOR UPDATE`) skulle hålla ett lås i databasen medan någon redigerar i webbläsaren, vilket inte går över HTTP. Konflikter är dessutom sällsynta i ett admin-gränssnitt med en användare. Därför räcker det att upptäcka konflikten när den händer och svara `409`. Versionen kontrolleras både i servicen och i databasen (`UPDATE ... WHERE version = ?`).
- **API-dokumentationen genereras från koden.** springdoc läser controllers och DTO:er när appen startar och bygger OpenAPI-specen. Dokumentationen kan därför inte glida isär från koden, och samma spec kan senare generera TypeScript-typer till frontenden. `@Tag`, `@Operation` och `@ApiResponse` finns bara i webblagret, och domänen vet inget om dokumentationen.
- **Homelab-endpointen svarar alltid 200.** När källorna inte svarar visas senast lyckade data märkt `stale`, eller `OFFLINE` om ingen data finns.
<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

---

<sub>README skriven med hjälp av ett egenbyggt plugin som skapar README-filer utifrån projektets kod.</sub>
