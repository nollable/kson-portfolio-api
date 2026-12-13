# PLAN: portfolio-api v1

The loop script picks the first unchecked task (`### [ ]`), and checks it off when the build is green.
Every task: write the tests for the listed behaviours AND the production code. Done when `mvnw.cmd -B -q verify` passes.
Never edit files not listed under **Files**.
From T11 on, files may start as skeletons from `blocks/` (replace every TODO(loop)). Files under **Given tests:** are complete, read-only tests written in advance.

---

### [x] T01: DomainValidationException and Slug
SPEC: sections 1 and 2.1 (Slug)
**Files:**
- `src/main/java/nu/kson/portfolio/domain/DomainValidationException.java`
- `src/main/java/nu/kson/portfolio/domain/project/Slug.java`
- `src/test/java/nu/kson/portfolio/domain/project/SlugTest.java`

**Behaviours (one test each):**
- `Slug.of("kson-rental").value()` is `kson-rental`, and `toString()` returns `kson-rental`
- accepts `abc`, `a1-b2` and a 60 character slug
- rejects null, `""`, `ab`, a 61 character slug, `Kson`, `kson_rental`, `-kson`, `kson-`, `kson--rental`, `kson rental`; each throws DomainValidationException with `getField()` = `slug`
- two slugs with the same value are equal

---

### [x] T02: ProjectStatus and ProjectDetails
SPEC: section 2.1 (ProjectStatus, ProjectDetails)
**Files:**
- `src/main/java/nu/kson/portfolio/domain/project/ProjectStatus.java`
- `src/main/java/nu/kson/portfolio/domain/project/ProjectDetails.java`
- `src/test/java/nu/kson/portfolio/domain/project/ProjectDetailsTest.java`

**Behaviours (one test each):**
- valid input creates details; title and summary are trimmed
- blank title, title of 101 chars: field `title`
- blank summary, summary of 301 chars: field `summary`
- null description becomes `""`; description of 5001 chars: field `description`
- null techStack becomes empty list; 11 items, a blank item or a 31 char item: field `techStack`
- techStack items are trimmed and the list is unmodifiable
- repoUrl `http://github.com/x`: field `repoUrl`; demoUrl `http://kson.nu`: field `demoUrl`; `https://github.com/nollable/x` and null are accepted. Do not write tests for a missing host and do not use `URI.create("https://")`
- null status: field `status`; sortOrder -1: field `sortOrder`

---

### [x] T03: Project aggregate
SPEC: section 2.1 (Project)
**Files:**
- `src/main/java/nu/kson/portfolio/domain/project/Project.java`
- `src/test/java/nu/kson/portfolio/domain/project/ProjectTest.java`

**Behaviours (one test each):**
- `create` sets id, slug, details and createdAt = updatedAt = now
- `update` replaces details, sets updatedAt, keeps id, slug and createdAt
- null id, slug, details, createdAt or updatedAt throws DomainValidationException with that field name
- updatedAt before createdAt: field `updatedAt`
- `isPubliclyVisible` is true for ACTIVE and IN_PROGRESS, false for ARCHIVED
- `DISPLAY_ORDER`: featured before not featured, then lower sortOrder first, then title ignoring case

---

### [x] T04: Project ports, exceptions and in-memory test repository
SPEC: section 2.2
**Files:**
- `src/main/java/nu/kson/portfolio/application/project/port/out/ProjectRepository.java`
- `src/main/java/nu/kson/portfolio/application/project/port/in/ProjectQueryUseCase.java`
- `src/main/java/nu/kson/portfolio/application/project/port/in/ProjectAdminUseCase.java`
- `src/main/java/nu/kson/portfolio/application/project/ProjectNotFoundException.java`
- `src/main/java/nu/kson/portfolio/application/project/SlugAlreadyExistsException.java`
- `src/test/java/nu/kson/portfolio/support/InMemoryProjectRepository.java`
- `src/test/java/nu/kson/portfolio/support/InMemoryProjectRepositoryTest.java`

**Behaviours (one test each):**
- InMemoryProjectRepository implements ProjectRepository with a `LinkedHashMap<String, Project>` keyed by slug value
- save then findBySlug returns the project; findBySlug on unknown slug returns empty
- save returns the project that was passed in, both for a new and an existing slug (do NOT return the result of `Map.put`)
- existsBySlug is true after save and false after deleteBySlug
- saving a project with the same slug again replaces it (findAll size stays 1)
- ProjectNotFoundException message is `Project not found: kson-rental` and getSlug returns the slug
- SlugAlreadyExistsException message is `Slug already exists: kson-rental`

---

### [x] T05: ProjectService queries
SPEC: section 2.2
**Files:**
- `src/main/java/nu/kson/portfolio/application/project/ProjectService.java`
- `src/test/java/nu/kson/portfolio/application/project/ProjectServiceQueryTest.java`

**Read:**
- `src/test/java/nu/kson/portfolio/support/InMemoryProjectRepository.java`

ProjectService implements ONLY ProjectQueryUseCase in this task. Constructor `(ProjectRepository, Clock, Supplier<UUID>)`.
**Behaviours (one test each):**
- listPublicProjects returns empty list for empty repository
- listPublicProjects excludes ARCHIVED projects
- listPublicProjects is sorted by `Project.DISPLAY_ORDER`
- getPublicProject returns the project
- getPublicProject on unknown slug throws ProjectNotFoundException
- getPublicProject on an ARCHIVED project throws ProjectNotFoundException

---

### [x] T06: ProjectService admin operations
SPEC: section 2.2
**Files:**
- `src/main/java/nu/kson/portfolio/application/project/ProjectService.java`
- `src/test/java/nu/kson/portfolio/application/project/ProjectServiceAdminTest.java`

**Read:**
- `src/test/java/nu/kson/portfolio/support/InMemoryProjectRepository.java`
- `src/test/java/nu/kson/portfolio/application/project/ProjectServiceQueryTest.java`

ProjectService now implements BOTH ProjectQueryUseCase and ProjectAdminUseCase. Keep the query methods unchanged.
**Behaviours (one test each):**
- createProject uses the id from the supplier and the clock time for createdAt and updatedAt, and saves it
- createProject with an existing slug throws SlugAlreadyExistsException and does not change the repository
- updateProject replaces details, keeps createdAt, sets updatedAt to the clock time (use a second service with a later Clock.fixed sharing the same repository)
- updateProject on unknown slug throws ProjectNotFoundException
- deleteProject removes the project
- deleteProject on unknown slug throws ProjectNotFoundException
- listAllProjects includes ARCHIVED projects and is sorted by DISPLAY_ORDER. Use exactly this data: `alpha` (ACTIVE, featured false, sortOrder 2), `beta` (ARCHIVED, featured false, sortOrder 0), `gamma` (ACTIVE, featured true, sortOrder 9). Expected order: `gamma`, `beta`, `alpha` (featured first, then lower sortOrder; status does not affect order)

---

### [x] T07: Flyway migration, JPA entity and Spring Data repository
SPEC: section 2.3
**Files:**
- `src/main/resources/db/migration/V1__create_project_table.sql`
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ProjectJpaEntity.java`
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ProjectJpaRepository.java`

**Behaviours:**
- copy the SQL from SPEC 2.3 exactly
- the existing context test starts, Flyway runs and Hibernate `ddl-auto: validate` accepts the entity (no new test needed in this task)

---

### [x] T08: Entity mapper
SPEC: section 2.3
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ProjectEntityMapper.java`
- `src/test/java/nu/kson/portfolio/adapter/out/persistence/ProjectEntityMapperTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ProjectJpaEntity.java`

**Behaviours (one test each, plain unit tests, no Spring):**
- domain to entity to domain gives an equal Project
- null repoUrl and demoUrl stay null both ways
- techStack keeps its order
- status is mapped to the same enum value

---

### [x] T09: Persistence adapter with Testcontainers
SPEC: section 2.3
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ProjectPersistenceAdapter.java`
- `src/test/java/nu/kson/portfolio/adapter/out/persistence/ProjectPersistenceAdapterTest.java`

**Read:**
- `src/test/java/nu/kson/portfolio/TestcontainersConfiguration.java`
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ProjectEntityMapper.java`

`ProjectEntityMapper` has STATIC methods: call `ProjectEntityMapper.toEntity(...)` and `ProjectEntityMapper.toDomain(...)` directly. Do NOT inject the mapper; the adapter constructor takes only `ProjectJpaRepository`.
Start the test class EXACTLY like this (copy it, then add the test methods):
```java
package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ProjectPersistenceAdapterTest {

    private final ProjectRepository projectRepository;
    private final ProjectJpaRepository projectJpaRepository;

    @Autowired
    ProjectPersistenceAdapterTest(ProjectRepository projectRepository, ProjectJpaRepository projectJpaRepository) {
        this.projectRepository = projectRepository;
        this.projectJpaRepository = projectJpaRepository;
    }
```
Then add a `@BeforeEach` method that calls `projectJpaRepository.deleteAll()`. Use whole-second Instants (Postgres stores microseconds).
**Behaviours (one test each):**
- save then findBySlug returns an equal Project
- findBySlug on unknown slug returns empty
- saving again with the same id updates the row (findAll size 1, new title)
- existsBySlug true after save, false after deleteBySlug
- techStack with 3 items survives the round trip
- findAll returns all saved projects

---

### [x] T10: Homelab domain
SPEC: section 3.1
**Files:**
- `src/main/java/nu/kson/portfolio/domain/homelab/SensorReading.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/ClusterStatus.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/HomelabStatus.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/HomelabSummary.java`
- `src/test/java/nu/kson/portfolio/domain/homelab/HomelabDomainTest.java`

**Behaviours (one test each):**
- SensorReading: blank entityId (field `entityId`), blank label (field `label`); null value becomes `unknown`; null unit becomes `""`
- ClusterStatus: negative numbers rejected; nodesReady 3 with nodesTotal 2 rejected (field `nodesReady`); cpu 100.5 rejected (field `cpuUsagePercent`)
- HomelabSummary: null sensors becomes empty list; sensors list is unmodifiable; cluster may be null
- `HomelabSummary.offline(now)` is OFFLINE, empty, null cluster, fetchedAt now, stale false
- `asStale()` keeps sensors, cluster and fetchedAt, sets OFFLINE and stale true

---

### [x] T11: Homelab ports and MutableClock test helper
SPEC: section 3.2
**Files:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SensorReader.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/ClusterStatusReader.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SourceUnavailableException.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/in/GetHomelabSummaryUseCase.java`
- `src/test/java/nu/kson/portfolio/support/MutableClock.java`
- `src/test/java/nu/kson/portfolio/support/MutableClockTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/domain/homelab/SensorReading.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/ClusterStatus.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/HomelabSummary.java`

`MutableClock extends java.time.Clock`: constructor `(Instant start)`, zone UTC, methods `advance(Duration)` and `set(Instant)`, implements `instant()`, `getZone()`, `withZone(ZoneId)`.
**Behaviours (one test each):**
- instant() returns the start instant
- advance(30 seconds) moves instant() 30 seconds forward
- set(...) replaces the current instant
- SourceUnavailableException keeps message and cause

---

### [x] T12: HomelabSummaryService, fetching and caching
SPEC: section 3.2
**Files:**
- `src/main/java/nu/kson/portfolio/application/homelab/HomelabSummaryService.java`
- `src/test/java/nu/kson/portfolio/application/homelab/HomelabSummaryServiceTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SensorReader.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/ClusterStatusReader.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/in/GetHomelabSummaryUseCase.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/HomelabSummary.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/HomelabStatus.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/SensorReading.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/ClusterStatus.java`
- `src/test/java/nu/kson/portfolio/support/MutableClock.java`

Use simple fake readers written inside the test class that count calls and can be switched to throw. cacheTtl = 30 seconds.
**Behaviours (one test each):**
- both readers ok: ONLINE, sensors and cluster present, fetchedAt = clock time, stale false
- sensor reader throws: DEGRADED, empty sensors, cluster present
- cluster reader throws: DEGRADED, sensors present, cluster null
- both throw and nothing earlier: equals `HomelabSummary.offline(now)`
- an IllegalStateException from a reader also counts as failure
- second call within 29 seconds returns the cached summary and readers are called once
- call after 30 seconds calls the readers again

Facit for the cache tests: clock starts at `2026-01-01T10:00:00Z`. Call 1 at 10:00:00 calls each reader once. Advance 29 s, call 2 returns the SAME object (`isSameAs`), each reader still called once. Advance 1 s more (10:00:30, age exactly 30 s), call 3 calls each reader again (twice in total).
- a failed (OFFLINE) result is also cached for 30 seconds

---

### [x] T13: HomelabSummaryService, stale fallback
SPEC: section 3.2 (rule "both fail and an earlier ONLINE/DEGRADED summary exists")
**Files:**
- `src/main/java/nu/kson/portfolio/application/homelab/HomelabSummaryService.java`
- `src/test/java/nu/kson/portfolio/application/homelab/HomelabSummaryServiceFallbackTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SensorReader.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/ClusterStatusReader.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/HomelabSummary.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/SensorReading.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/ClusterStatus.java`
- `src/test/java/nu/kson/portfolio/support/MutableClock.java`
- `src/test/java/nu/kson/portfolio/application/homelab/HomelabSummaryServiceTest.java`

Do not break the T12 tests.
**Behaviours (one test each):**
- success, then 31 seconds later both fail: returns previous sensors and cluster, status OFFLINE, stale true, fetchedAt from the successful fetch
  Facit: success at `2026-01-01T10:00:00Z` (fetchedAt 10:00:00). Advance 31 s, make both readers throw, call: OFFLINE, stale true, fetchedAt still 10:00:00, same sensors and cluster as before.
- the stale result is cached for 30 seconds
- after the sources recover (31 more seconds): ONLINE, stale false, new fetchedAt
- a DEGRADED summary also counts as earlier success

---

### [x] T14: Home Assistant adapter
SPEC: section 3.3
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/homeassistant/HomeAssistantProperties.java`
- `src/main/java/nu/kson/portfolio/adapter/out/homeassistant/HaStateResponse.java`
- `src/main/java/nu/kson/portfolio/adapter/out/homeassistant/HomeAssistantSensorReader.java`
- `src/test/java/nu/kson/portfolio/adapter/out/homeassistant/HomeAssistantSensorReaderTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SensorReader.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SourceUnavailableException.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/SensorReading.java`

Test: plain JUnit (no Spring). Properties: baseUrl `baseUrl()`, token `test-token`, timeout 500 ms.
Start the test class EXACTLY like this (copy it, then add the test methods):
```java
package nu.kson.portfolio.adapter.out.homeassistant;

import com.github.tomakehurst.wiremock.WireMockServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class HomeAssistantSensorReaderTest {

    private WireMockServer wireMock;

    @BeforeEach
    void startWireMock() {
        wireMock = new WireMockServer(options().dynamicPort());
        wireMock.start();
    }

    @AfterEach
    void stopWireMock() {
        wireMock.stop();
    }

    private URI baseUrl() {
        return URI.create("http://localhost:" + wireMock.port());
    }
```
Stub with `wireMock.stubFor(...)` and verify with `wireMock.verify(...)` (use the instance, not the static `stubFor`).
**Behaviours (one test each):**
- maps state and unit_of_measurement, label comes from config
- sends header `Authorization: Bearer test-token` (verify with WireMock)
- missing unit_of_measurement gives unit `""`
- 404 for one sensor skips it, the others are returned in config order
- 500 throws SourceUnavailableException
- response delayed 2000 ms throws SourceUnavailableException
- no configured sensors returns empty list and makes no requests

---

### [x] T15: Prometheus adapter
SPEC: section 3.4
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/prometheus/PrometheusProperties.java`
- `src/main/java/nu/kson/portfolio/adapter/out/prometheus/PrometheusQueryResponse.java`
- `src/main/java/nu/kson/portfolio/adapter/out/prometheus/PrometheusClusterStatusReader.java`
- `src/test/java/nu/kson/portfolio/adapter/out/prometheus/PrometheusClusterStatusReaderTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/ClusterStatusReader.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SourceUnavailableException.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/ClusterStatus.java`

Plain JUnit (no Spring). Stub with `get(urlPathEqualTo("/api/v1/query")).withQueryParam("query", equalTo(...))` and `okJson(...)`.
Start the test class EXACTLY like this (copy it, then add the test methods):
```java
package nu.kson.portfolio.adapter.out.prometheus;

import com.github.tomakehurst.wiremock.WireMockServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PrometheusClusterStatusReaderTest {

    private WireMockServer wireMock;

    @BeforeEach
    void startWireMock() {
        wireMock = new WireMockServer(options().dynamicPort());
        wireMock.start();
    }

    @AfterEach
    void stopWireMock() {
        wireMock.stop();
    }

    private URI baseUrl() {
        return URI.create("http://localhost:" + wireMock.port());
    }
```
Stub with `wireMock.stubFor(...)` and verify with `wireMock.verify(...)` (use the instance, not the static `stubFor`).
Example body:
`{"status":"success","data":{"resultType":"vector","result":[{"metric":{},"value":[1767261600,"2"]}]}}`
**Behaviours (one test each):**
- maps all four queries to ClusterStatus (2 ready, 2 total, 17 pods, cpu 23.4)
- a query containing braces and quotes, `count(up{job="node"})`, is sent correctly
- empty result list gives 0 for that value
- cpu 130 is clamped to 100; nodesReady larger than nodesTotal is clamped to nodesTotal
  Facit: cpu value `"130"` gives `cpuUsagePercent` 100.0. nodesReady `"3"` with nodesTotal `"2"` gives nodesReady 2 and nodesTotal 2.
- `"status":"error"` throws SourceUnavailableException
- HTTP 503 throws SourceUnavailableException
- response delayed 2000 ms throws SourceUnavailableException

---

### [x] T16: Spring wiring
SPEC: section 3.5
**Files:**
- `src/main/java/nu/kson/portfolio/config/HomelabProperties.java`
- `src/main/java/nu/kson/portfolio/config/ApplicationConfig.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/config/ApplicationConfigTest.java`

**Read:**
- `src/test/java/nu/kson/portfolio/TestcontainersConfiguration.java`

`@ConfigurationPropertiesScan` is already on PortfolioApiApplication (added during setup).
The test class is given (see **Given tests:**). Do not create or change it.
**Behaviours (one test each):**
- a ProjectQueryUseCase bean and a ProjectAdminUseCase bean exist
- a GetHomelabSummaryUseCase bean exists
- the Clock bean uses zone UTC
- HomelabProperties cacheTtl is 30 seconds (from application.yaml)

---

### [x] T17: Web DTOs and mapper
SPEC: section 4 (DTOs)
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectResponse.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectRequest.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectWebMapper.java`
- `src/test/java/nu/kson/portfolio/adapter/in/web/ProjectWebMapperTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/domain/project/Project.java`
- `src/main/java/nu/kson/portfolio/domain/project/ProjectDetails.java`
- `src/main/java/nu/kson/portfolio/domain/project/ProjectStatus.java`
- `src/main/java/nu/kson/portfolio/domain/project/Slug.java`
- `src/main/java/nu/kson/portfolio/domain/DomainValidationException.java`

**Behaviours (one test each, plain unit tests):**
- toResponse copies all fields, urls as strings, status as name, no id
- toDetails maps a full request
- featured null becomes false, sortOrder null becomes 0
- blank repoUrl becomes null
- status `active` (lowercase) or null throws DomainValidationException with field `status`
- repoUrl `ht tp://bad url` throws DomainValidationException with field `repoUrl`

---

### [x] T18: Exception handler and public project controller
SPEC: section 4 (errors, endpoints)
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/ApiExceptionHandler.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectController.java`
- `src/test/java/nu/kson/portfolio/adapter/in/web/ProjectControllerTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/project/port/in/ProjectQueryUseCase.java`
- `src/main/java/nu/kson/portfolio/application/project/ProjectService.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectResponse.java`
- `src/test/java/nu/kson/portfolio/support/InMemoryProjectRepository.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectWebMapper.java`

ProjectController depends on `ProjectQueryUseCase`. Test: real ProjectService with InMemoryProjectRepository and Clock.fixed, `MockMvcBuilders.standaloneSetup(new ProjectController(service)).setControllerAdvice(new ApiExceptionHandler()).build()`.
**Behaviours (one test each):**
- GET /api/projects returns 200 and public projects in display order (`$[0].slug`, `$[1].slug`)
- GET /api/projects does not include archived projects
- GET /api/projects/kson-rental returns 200 with `$.title`
- GET /api/projects/unknown-slug returns 404 with `$.title` = `Not found`
- GET /api/projects/Bad_Slug returns 400 with `$.field` = `slug`

---

### [x] T19: Admin project controller
SPEC: section 4 (endpoints)
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/AdminProjectController.java`
- `src/test/java/nu/kson/portfolio/adapter/in/web/AdminProjectControllerTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/project/port/in/ProjectAdminUseCase.java`
- `src/main/java/nu/kson/portfolio/application/project/ProjectService.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectRequest.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectResponse.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectWebMapper.java`
- `src/test/java/nu/kson/portfolio/support/InMemoryProjectRepository.java`
- `src/test/java/nu/kson/portfolio/adapter/in/web/ProjectControllerTest.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ApiExceptionHandler.java`

AdminProjectController depends on `ProjectAdminUseCase`. Same test setup as T18. Request bodies as text blocks.
**Behaviours (one test each):**
- GET /api/admin/projects includes archived projects
- POST valid body returns 201, header `Location` = `/api/projects/<slug>`, body `$.slug`
- POST with blank title returns 400 with `$.field` = `title`
- POST with existing slug returns 409
- PUT /api/admin/projects/kson-rental returns 200 with the new title
- PUT on unknown slug returns 404
- DELETE returns 204, a second DELETE returns 404

---

### [x] T20: Homelab endpoint
SPEC: section 4 (HomelabSummaryResponse)
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/HomelabSummaryResponse.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/HomelabController.java`
- `src/test/java/nu/kson/portfolio/adapter/in/web/HomelabControllerTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/in/GetHomelabSummaryUseCase.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/HomelabSummary.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/SensorReading.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/ClusterStatus.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/HomelabStatus.java`

Test: standalone MockMvc, the use case is a lambda returning a fixed HomelabSummary.
**Behaviours (one test each):**
- GET /api/homelab/summary returns 200 with status, stale, sensors[0].label, value, unit and cluster.nodesReady
- the response never contains entityId (`$.sensors[0].entityId` does not exist)
- cluster is null in JSON when the summary has no cluster
- response header `Cache-Control` contains `max-age=30`

---

### [x] T21: CORS
SPEC: section 4 (CORS)
**Files:**
- `src/main/java/nu/kson/portfolio/config/CorsProperties.java`
- `src/main/java/nu/kson/portfolio/config/WebConfig.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/config/WebConfigTest.java`

**Read:**
- `src/test/java/nu/kson/portfolio/config/ApplicationConfigTest.java`

The test class is given (see **Given tests:**). Do not create or change it.
**Behaviours (one test each):**
- preflight OPTIONS /api/projects from `http://localhost:5173` with `Access-Control-Request-Method: GET` returns 200 and `Access-Control-Allow-Origin: http://localhost:5173`
- preflight from `http://evil.example` returns 403

---

### [x] T22: End-to-end test
SPEC: sections 4 and 5
**Given tests:**
- `src/test/java/nu/kson/portfolio/EndToEndTest.java`

**Read:**
- `src/test/java/nu/kson/portfolio/config/WebConfigTest.java`

The test class is given (see **Given tests:**). Do not create or change it.
**Behaviours (one test each):**
- create via POST, then GET /api/projects contains it, GET /api/projects/{slug} returns it
- update via PUT, then GET shows the new title
- delete via DELETE, then GET /api/projects/{slug} returns 404
- GET /actuator/health returns 200 with `$.status` = `UP`
- GET /actuator/env returns 404
- GET /api/homelab/summary returns 200 with `$.status` = `OFFLINE` (sources unreachable)

---

# Review fixes (from REVIEW.md)

T23–T30 were finally done by Claude directly: the local model could not make these small edits to existing code reliably.
From here on the code already exists. Every task changes existing code to make the **Given tests** pass.
Do not write new tests: the given tests are complete. Change only what the behaviours describe.

---

### [x] T23: Reject NaN and Infinity from Prometheus
REVIEW: 1+15, 7
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/prometheus/PrometheusClusterStatusReader.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/ClusterStatus.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/out/prometheus/PrometheusClusterStatusReaderTest.java`
- `src/test/java/nu/kson/portfolio/domain/homelab/HomelabDomainTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SourceUnavailableException.java`

**Behaviours:**
- `PrometheusClusterStatusReader.query`: after `Double.parseDouble`, if `!Double.isFinite(value)` throw `new SourceUnavailableException("Invalid Prometheus value for: " + promQl, null)`. Keep the existing try/catch for parse errors.
- `ClusterStatus`: change the cpu check to `if (!Double.isFinite(cpuUsagePercent) || cpuUsagePercent < 0 || cpuUsagePercent > 100)`, same exception and message as today.
- `ClusterStatus`: remove the unused import `java.util.Objects`.

---

### [x] T24: ProjectDetails techStack validation without peek
REVIEW: 2, 3, 7
**Files:**
- `src/main/java/nu/kson/portfolio/domain/project/ProjectDetails.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/domain/project/ProjectDetailsTest.java`

**Behaviours:**
- Replace the whole block from `var trimmedTechStack = techStack.stream()` to `techStack = List.copyOf(trimmedTechStack);` with a plain for loop:
  ```java
  List<String> trimmedTechStack = new ArrayList<>();
  for (String item : techStack) {
      if (item == null || item.isBlank()) {
          throw new DomainValidationException("techStack", "Tech stack items must not be blank");
      }
      String trimmed = item.trim();
      if (trimmed.length() > 30) {
          throw new DomainValidationException("techStack", "Tech stack items must not exceed 30 characters");
      }
      trimmedTechStack.add(trimmed);
  }
  techStack = List.copyOf(trimmedTechStack);
  ```
- Add `import java.util.ArrayList;` and remove the import `java.util.Objects` if it is no longer used.
- `techStack == null` still becomes `List.of()`, and the size check (max 10) stays before the loop.

---

### [x] T25: Case-insensitive title order and Slug cleanup
REVIEW: 4, 7
**Files:**
- `src/main/java/nu/kson/portfolio/domain/project/Project.java`
- `src/main/java/nu/kson/portfolio/domain/project/Slug.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/domain/project/ProjectTest.java`

**Behaviours:**
- `Project.DISPLAY_ORDER`: replace `.thenComparing(Project::title, Comparator.nullsLast(Comparator.naturalOrder()))` with `.thenComparing(Project::title, String.CASE_INSENSITIVE_ORDER)`.
- `Project`: remove the unused import `java.util.List`.
- `Slug`: remove the `if (value.isEmpty())` block. The length check already rejects `""`. Keep the null check.

---

### [x] T26: Optional handling in ProjectService
REVIEW: 13
**Files:**
- `src/main/java/nu/kson/portfolio/application/project/ProjectService.java`

**Behaviours:**
- `getPublicProject` becomes:
  `return repository.findBySlug(slug).filter(Project::isPubliclyVisible).orElseThrow(() -> new ProjectNotFoundException(slug));`
- `updateProject`: `Project existing = repository.findBySlug(slug).orElseThrow(() -> new ProjectNotFoundException(slug));` then update and save as today.
- `deleteProject`: `if (!repository.existsBySlug(slug)) { throw new ProjectNotFoundException(slug); }` then `repository.deleteBySlug(slug);`
- Remove the import `java.util.Optional` when it is no longer used. Do not change `getProject`, `createProject` or the list methods.

---

### [x] T27: Home Assistant edge cases
REVIEW: 19, 20
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/homeassistant/HomeAssistantSensorReader.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/out/homeassistant/HomeAssistantSensorReaderTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/adapter/out/homeassistant/HaStateResponse.java`
- `src/main/java/nu/kson/portfolio/adapter/out/homeassistant/HomeAssistantProperties.java`

**Behaviours:**
- Add a field `private final boolean hasToken;` set to `properties.token() != null && !properties.token().isBlank()` in the constructor.
- Add `private static final Logger log = LoggerFactory.getLogger(HomeAssistantSensorReader.class);` (`org.slf4j.Logger`, `org.slf4j.LoggerFactory`). In the constructor, if `!hasToken`, call `log.warn("Home Assistant token is not configured; sensors will be reported as unavailable")`.
- Only add the `Authorization` default header when `hasToken` is true.
- `readSensors`: if `!hasToken`, throw `new SourceUnavailableException("Home Assistant token is not configured", null)` as the first statement, before any request.
- `readSensors`: if `response == null`, throw `new SourceUnavailableException("Empty response for sensor " + sensor.entityId(), null)`.
- `readSensors`: if `response.state()` is `"unavailable"` or `"unknown"`, skip that sensor (do not add it to the result).

---

### [x] T28: Homelab web layer: configured max-age and a mapper
REVIEW: 24, 28
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/HomelabController.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/HomelabSummaryResponse.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/HomelabWebMapper.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/in/web/HomelabControllerTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/ProjectWebMapper.java`

**Behaviours:**
- Create `HomelabWebMapper`: `public final class`, a private no-arg constructor, and `public static HomelabSummaryResponse toResponse(HomelabSummary summary)` whose body is the body of today's `HomelabSummaryResponse.from`.
- `HomelabSummaryResponse`: remove the `from` method and the import of `HomelabSummary`. Keep the records `Sensor` and `Cluster`.
- `HomelabController`: constructor `public HomelabController(GetHomelabSummaryUseCase summaries, @Value("${homelab.cache-ttl:30s}") Duration cacheTtl)` (`org.springframework.beans.factory.annotation.Value`), store `cacheTtl` in a field, use `CacheControl.maxAge(cacheTtl).cachePublic()` and `HomelabWebMapper.toResponse(...)`.

---

### [x] T29: Catch-all error handler
REVIEW: 27
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/ApiExceptionHandler.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/in/web/ApiExceptionHandlerTest.java`

**Behaviours:**
- `ApiExceptionHandler` extends `org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler`. That base class turns Spring's own errors (malformed JSON, wrong HTTP method) into the right 4xx `ProblemDetail`. Keep `@RestControllerAdvice` and the three existing handlers unchanged.
- Add `private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);` (`org.slf4j`). Do not name it `logger`: the base class already has a field with that name.
- Add:
  ```java
  @ExceptionHandler(Exception.class)
  public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
      log.error("Unexpected error", ex);
      ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.INTERNAL_SERVER_ERROR);
      return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(problem);
  }
  ```
  Never put `ex.getMessage()` in the response.

---

### [x] T30: Persistence cleanup
REVIEW: 23
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ProjectJpaRepository.java`
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ProjectEntityMapper.java`

**Behaviours:**
- `ProjectJpaRepository`: remove `@Repository` and its import. Spring Data finds the interface without it.
- `ProjectEntityMapper`: add `private ProjectEntityMapper() {}` as the first member. Change nothing else.

---

### [x] T31: Node domain
SPEC: section 3.6 (Domain)
**Files:**
- `src/main/java/nu/kson/portfolio/domain/homelab/NodeMetrics.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/NodeStatus.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/domain/homelab/NodeDomainTest.java`

**Behaviours:**
- Both files are skeletons. Replace every `TODO(loop)` following the comments in the skeleton. Keep the record components, method names and signatures.
- Use exactly the exception messages written in the skeleton comments. The given test checks them.

---

### [x] T32: Nodes in HomelabSummary
SPEC: section 3.6 (Domain)
**Files:**
- `src/main/java/nu/kson/portfolio/domain/homelab/HomelabSummary.java`
- `src/main/java/nu/kson/portfolio/application/homelab/HomelabSummaryService.java`
- `src/test/java/nu/kson/portfolio/adapter/in/web/HomelabControllerTest.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/domain/homelab/HomelabDomainTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/domain/homelab/NodeStatus.java`

**Behaviours:**
- `HomelabSummary`: the components become `(HomelabStatus status, List<SensorReading> sensors, ClusterStatus cluster, List<NodeStatus> nodes, Instant fetchedAt, boolean stale)`. In the compact constructor add `nodes = nodes == null ? List.of() : List.copyOf(nodes);` after the sensors line.
- `HomelabSummary.offline(now)`: `new HomelabSummary(HomelabStatus.OFFLINE, List.of(), null, List.of(), now, false)`.
- `HomelabSummary.asStale()`: pass `this.nodes` after `this.cluster`.
- `HomelabSummaryService.fetch`: change `new HomelabSummary(status, sensors.orElse(List.of()), cluster.orElse(null), now, false)` to `new HomelabSummary(status, sensors.orElse(List.of()), cluster.orElse(null), List.of(), now, false)`. Change nothing else in that file.
- `HomelabControllerTest.online()`: change `new ClusterStatus(2, 2, 17, 23.4), NOW, false);` to `new ClusterStatus(2, 2, 17, 23.4), List.of(), NOW, false);`. Change nothing else in that file.

---

### [x] T33: Glances responses, uptime parser and mapper
SPEC: section 3.7
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesProperties.java`
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesQuicklook.java`
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesLoad.java`
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesFs.java`
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesSensor.java`
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesContainer.java`
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesUptimeParser.java`
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesMapper.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/out/glances/GlancesUptimeParserTest.java`
- `src/test/java/nu/kson/portfolio/adapter/out/glances/GlancesMapperTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/domain/homelab/NodeMetrics.java`

**Behaviours:**
- `GlancesProperties` and the five response records are complete. Do not change them.
- `GlancesUptimeParser.parse` and every method in `GlancesMapper`: replace each `TODO(loop)` following the comment above it. Keep the `UPTIME` pattern as it is.

---

### [x] T34: Glances node reader
SPEC: section 3.7
**Files:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/NodeStatusReader.java`
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesNodeReader.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/out/glances/GlancesNodeReaderTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesMapper.java`
- `src/main/java/nu/kson/portfolio/adapter/out/glances/GlancesProperties.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SourceUnavailableException.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/NodeStatus.java`

**Behaviours:**
- `NodeStatusReader` is complete. Do not change it.
- `GlancesNodeReader`: the constructor is complete. Replace the `TODO(loop)` in `enabled`, `readNodes`, `readNode` and `readOptional` following the comments.
- A node that does not answer must be returned offline. `readNodes` never throws because a node is down.

---

### [x] T35: Three sources in HomelabSummaryService
SPEC: section 3.6 (Application) and 3.8
**Files:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/SensorReader.java`
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/ClusterStatusReader.java`
- `src/main/java/nu/kson/portfolio/application/homelab/HomelabSummaryService.java`
- `src/main/java/nu/kson/portfolio/config/ApplicationConfig.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/support/FakeNodeReader.java`
- `src/test/java/nu/kson/portfolio/application/homelab/HomelabSummaryServiceTest.java`
- `src/test/java/nu/kson/portfolio/application/homelab/HomelabSummaryServiceFallbackTest.java`
- `src/test/java/nu/kson/portfolio/application/homelab/HomelabSummaryServiceConcurrencyTest.java`
- `src/test/java/nu/kson/portfolio/application/homelab/HomelabSummaryServiceNodesTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/homelab/port/out/NodeStatusReader.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/NodeStatus.java`

**Behaviours:**
- `SensorReader` and `ClusterStatusReader`: add exactly the same `default boolean enabled() { return true; }` with the same Javadoc as in `NodeStatusReader`.
- `HomelabSummaryService`: add the field `private final NodeStatusReader nodeReader;`. All three constructors get `NodeStatusReader nodeReader` as third parameter, right after `ClusterStatusReader clusterReader`, and pass it on. The package-private constructor assigns it.
- `HomelabSummaryService`: add these imports: `NodeStatusReader`, `nu.kson.portfolio.domain.homelab.NodeStatus`, `java.util.Map`, `java.util.concurrent.Callable`, `java.util.function.Function`, `java.util.stream.Collectors`.
- `HomelabSummaryService.fetch`: replace the whole method with:
  ```java
  private HomelabSummary fetch(Instant now) {
      long deadline = System.nanoTime() + fetchTimeout.toNanos();
      Future<List<SensorReading>> sensorsFuture = submitIf(sensorReader.enabled(), sensorReader::readSensors);
      Future<ClusterStatus> clusterFuture = submitIf(clusterReader.enabled(), clusterReader::readClusterStatus);
      Future<List<NodeStatus>> nodesFuture = submitIf(nodeReader.enabled(), nodeReader::readNodes);

      Optional<List<SensorReading>> sensors = await(sensorsFuture, deadline, "Home Assistant");
      Optional<ClusterStatus> cluster = await(clusterFuture, deadline, "Prometheus");
      List<NodeStatus> nodes = await(nodesFuture, deadline, "Glances").map(this::keepLastKnown).orElse(List.of());
      boolean nodesOk = nodes.stream().anyMatch(NodeStatus::online);

      int enabled = count(sensorReader.enabled(), clusterReader.enabled(), nodeReader.enabled());
      int succeeded = count(sensors.isPresent(), cluster.isPresent(), nodesOk);
      if (succeeded == 0) {
          return lastSuccessful != null ? lastSuccessful.asStale() : HomelabSummary.offline(now);
      }
      boolean allNodesOnline = nodes.stream().allMatch(NodeStatus::online);
      HomelabStatus status = succeeded == enabled && allNodesOnline
              ? HomelabStatus.ONLINE
              : HomelabStatus.DEGRADED;
      HomelabSummary result = new HomelabSummary(status, sensors.orElse(List.of()), cluster.orElse(null), nodes, now, false);
      lastSuccessful = result;
      return result;
  }
  ```
- `HomelabSummaryService`: add three private methods after `fetch`:
  - `private <T> Future<T> submitIf(boolean enabled, Callable<T> read)`: `return enabled ? executor.submit(read) : null;`
  - `private static int count(boolean... values)`: the number of `true` values.
  - `private List<NodeStatus> keepLastKnown(List<NodeStatus> nodes)`: if `lastSuccessful == null` return `nodes`. Otherwise build `Map<String, NodeStatus> previous` from `lastSuccessful.nodes()` with `Collectors.toMap(NodeStatus::id, Function.identity(), (first, second) -> first)` and return `nodes.stream().map(node -> node.keepingLastKnown(previous.get(node.id()))).toList()`.
- `HomelabSummaryService.await`: add as first statement `if (future == null) { return Optional.empty(); }` (a disabled source).
- `ApplicationConfig.homelabSummaryService`: add parameter `NodeStatusReader nodes` after `ClusterStatusReader cluster` and pass it as third argument to the `HomelabSummaryService` constructor.

---

### [x] T36: Nodes in the homelab response
SPEC: section 4 (HomelabSummaryResponse)
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/HomelabSummaryResponse.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/HomelabWebMapper.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/in/web/HomelabControllerTest.java`
- `src/test/java/nu/kson/portfolio/adapter/in/web/HomelabWebMapperTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/domain/homelab/NodeStatus.java`
- `src/main/java/nu/kson/portfolio/domain/homelab/NodeMetrics.java`

**Behaviours:**
- `HomelabSummaryResponse`: add the component `List<Node> nodes` last, and the nested record `Node(String id, String displayName, String role, boolean online, Double cpuPercent, Double memPercent, Double diskPercent, Double tempC, Double load1, String uptime, Integer containersRunning, Instant lastSeen)`.
- `HomelabWebMapper.toResponse`: map `summary.nodes()` with `toNode` and pass the list last.
- `HomelabWebMapper`: add `static HomelabSummaryResponse.Node toNode(NodeStatus node)`. When `node.metrics()` is null all metric fields and `uptime` are null. Otherwise copy the metrics and use `formatUptime(metrics.uptime())`. `lastSeen` is always `node.lastSeen()`.
- `HomelabWebMapper`: add `public static String formatUptime(Duration uptime)`: null gives null; `toDays() > 0` gives `days + "d " + toHoursPart() + "h"`; else `toHoursPart() > 0` gives `hours + "h " + toMinutesPart() + "m"`; else `toMinutesPart() + "m"`.

---

### [x] T37: Disable sources and configure Glances
SPEC: section 3.8
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/homeassistant/HomeAssistantSensorReader.java`
- `src/main/java/nu/kson/portfolio/adapter/out/prometheus/PrometheusClusterStatusReader.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/HomelabController.java`
- `src/main/resources/application.yaml`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/out/SourceEnabledTest.java`
- `src/test/java/nu/kson/portfolio/EndToEndTest.java`

**Behaviours:**
- `HomeAssistantSensorReader` and `PrometheusClusterStatusReader`: override `enabled()` right before `readSensors` / `readClusterStatus`:
  ```java
  /** Disabled when base-url is missing or blank. */
  @Override
  public boolean enabled() {
      return properties.baseUrl() != null && !properties.baseUrl().toString().isBlank();
  }
  ```
- `HomelabController`: `@Tag` description becomes `Live status from Home Assistant, Prometheus and Glances, cached.` and the `@Operation` summary becomes `Homelab status, sensors, cluster and nodes. Always 200, OFFLINE when sources are down`.
- `application.yaml`: add the `homelab.glances` block from SPEC section 3.8 at the end of the `homelab` block. Keep everything that is already there.

---

# Contact inbox (T38–T41)

The contact form already exists (written by Claude): `POST /api/contact` validates in `domain/contact/ContactMessage`,
stores rows in `contact_message` (Flyway V8) through `ContactMessageJdbcAdapter`, and mails them.
These tasks add the admin inbox on top: list, read/unread and delete. No new migration: V8 already has `read_at`.
There is no skeleton and no reference code. The contract in each task (names, signatures, URLs) is exact; the code is yours.
Read the files under **Read:** first and write in the same style.

---

### [x] T38: ReceivedContactMessage
SPEC: none, the contract is below
**Files:**
- `src/main/java/nu/kson/portfolio/domain/contact/ReceivedContactMessage.java`
- `src/test/java/nu/kson/portfolio/domain/contact/ReceivedContactMessageTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/domain/contact/ContactMessage.java`
- `src/main/java/nu/kson/portfolio/domain/DomainValidationException.java`
- `src/test/java/nu/kson/portfolio/domain/contact/ContactMessageTest.java`

**Contract:** `public record ReceivedContactMessage(long id, ContactMessage message, Instant receivedAt, Instant readAt)`,
validated in the compact constructor, plus `public boolean read()` that returns `readAt != null`. Plain Java only (domain rule).
In the tests, build the ContactMessage with `new ContactMessage("Anna", "anna@example.com", "Hej", "Text", null)`
and use `Instant.parse("2026-12-13T10:00:00Z")` as receivedAt.

**Behaviours (one test each):**
- a valid message with readAt null is created and `read()` is false
- with readAt one minute after receivedAt, `read()` is true
- id 0 throws DomainValidationException with `getField()` = `id`
- a null message throws DomainValidationException with `getField()` = `message`
- a null receivedAt throws DomainValidationException with `getField()` = `receivedAt`
- readAt one second before receivedAt throws DomainValidationException with `getField()` = `readAt`

---

### [x] T39: The inbox use case
SPEC: none, the contract is below
**Files:**
- `src/main/java/nu/kson/portfolio/application/contact/port/in/ContactInboxUseCase.java`
- `src/main/java/nu/kson/portfolio/application/contact/port/out/ContactInbox.java`
- `src/main/java/nu/kson/portfolio/application/contact/ContactMessageNotFoundException.java`
- `src/main/java/nu/kson/portfolio/application/contact/ContactInboxService.java`
- `src/test/java/nu/kson/portfolio/application/contact/ContactInboxServiceTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/application/contact/ContactService.java`
- `src/main/java/nu/kson/portfolio/application/project/ProjectNotFoundException.java`
- `src/main/java/nu/kson/portfolio/domain/contact/ReceivedContactMessage.java`
- `src/test/java/nu/kson/portfolio/application/contact/ContactServiceTest.java`

**Contract:**
- `ContactInboxUseCase` (interface): `List<ReceivedContactMessage> list()`, `void markRead(long id, boolean read)`, `void delete(long id)`.
- `ContactInbox` (interface, outbound port): `List<ReceivedContactMessage> findAll()` (newest first),
  `boolean setReadAt(long id, Instant readAt)` (null means unread; false when no row has that id),
  `boolean delete(long id)` (false when no row has that id).
- `ContactMessageNotFoundException extends RuntimeException`: constructor `(long id)`, message `"Contact message not found: " + id`.
- `ContactInboxService implements ContactInboxUseCase`: constructor `(ContactInbox inbox, Clock clock)`, no Spring annotations.
  `markRead(id, true)` stores `clock.instant()`, `markRead(id, false)` stores null. When the port returns false, throw ContactMessageNotFoundException.
- In the test: a small fake ContactInbox as a private static class inside the test, and `Clock.fixed(Instant.parse("2026-12-13T12:00:00Z"), ZoneOffset.UTC)`.

**Behaviours (one test each):**
- list returns exactly what findAll returns, in the same order
- markRead(7, true) calls setReadAt(7, 2026-12-13T12:00:00Z)
- markRead(7, false) calls setReadAt(7, null)
- markRead on an id the inbox does not have throws ContactMessageNotFoundException
- delete(7) calls the port's delete(7)
- delete on an id the inbox does not have throws ContactMessageNotFoundException

---

### [ ] T40: The inbox in Postgres
SPEC: none, the contract is below
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ContactInboxJdbcAdapter.java`
- `src/main/java/nu/kson/portfolio/config/ApplicationConfig.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/out/persistence/ContactInboxJdbcAdapterTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/adapter/out/persistence/ContactMessageJdbcAdapter.java`
- `src/main/resources/db/migration/V8__create_contact_message.sql`
- `src/main/java/nu/kson/portfolio/application/contact/port/out/ContactInbox.java`
- `src/main/java/nu/kson/portfolio/domain/contact/ReceivedContactMessage.java`
- `src/main/java/nu/kson/portfolio/application/contact/ContactInboxService.java`

The test class is given (see **Given tests:**). Do not create or change it.

**Contract:**
- `ContactInboxJdbcAdapter implements ContactInbox`, `@Component`, constructor `(DataSource dataSource)` with `JdbcClient.create(dataSource)`, like ContactMessageJdbcAdapter.
- findAll: `select id, name, email, subject, message, company, received_at, read_at from contact_message order by received_at desc, id desc`.
  Each row becomes `new ReceivedContactMessage(id, new ContactMessage(name, email, subject, message, company), receivedAt, readAt)`.
  ReceivedContactMessage has exactly these four components: there is no `name()` on it, the name is `message().name()`.
  Read timestamps with `rs.getTimestamp(...).toInstant()`; read_at may be null, check before calling toInstant.
- setReadAt: `update contact_message set read_at = :readAt where id = :id`, return `update() == 1`.
  readAt may be null: bind it as `.param("readAt", readAt == null ? null : Timestamp.from(readAt), Types.TIMESTAMP)`, like company in ContactMessageJdbcAdapter.
- delete: `delete from contact_message where id = :id`, return `update() == 1`.
- `ApplicationConfig`: add the import `nu.kson.portfolio.application.contact.ContactInboxService` and one bean method, last in the class:
  `@Bean public ContactInboxService contactInboxService(ContactInbox inbox, Clock clock)` that returns `new ContactInboxService(inbox, clock)`.
  The return type is ContactInboxService, never ContactInbox. Change nothing else in the file.

**Behaviours:**
- findAll contains a saved message with all fields, receivedAt and `read()` false
- a missing company comes back as null
- a newer message comes before an older one in findAll
- setReadAt stores the time and returns true
- setReadAt(id, null) makes the message unread again
- setReadAt on an unknown id returns false
- delete removes the message and returns true
- delete on an unknown id returns false
- the ContactInboxUseCase bean lists the stored messages

---

### [ ] T41: Admin endpoints for the inbox
SPEC: none, the contract is below
**Files:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/ContactMessageResponse.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ContactReadRequest.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/AdminContactController.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ApiExceptionHandler.java`

**Given tests:**
- `src/test/java/nu/kson/portfolio/adapter/in/web/AdminContactControllerTest.java`

**Read:**
- `src/main/java/nu/kson/portfolio/adapter/in/web/AdminStatsController.java`
- `src/main/java/nu/kson/portfolio/adapter/in/web/ContactController.java`
- `src/main/java/nu/kson/portfolio/application/contact/port/in/ContactInboxUseCase.java`
- `src/main/java/nu/kson/portfolio/domain/contact/ReceivedContactMessage.java`

The test class is given (see **Given tests:**). Do not create or change it.

**Contract:**
- `AdminContactController`: `@RestController`, `@RequestMapping("/api/admin/contact-messages")`, `@Tag(name = "Admin: Contact")`,
  constructor `(ContactInboxUseCase inbox)`.
- `GET` → 200 with a JSON array of ContactMessageResponse, in the order the use case returns, and `.cacheControl(CacheControl.noStore())` like AdminStatsController.
- `ContactMessageResponse`: record `(long id, String name, String email, String subject, String message, String company, Instant receivedAt, boolean read)`
  with `static ContactMessageResponse from(ReceivedContactMessage m)`. name, email, subject, message and company come from `m.message()`.
- `PUT /{id}/read` with body ContactReadRequest → 204. `ContactReadRequest` is a record `(Boolean read)`.
  When read is null, throw `new DomainValidationException("read", "read is required")`. Otherwise call `inbox.markRead(id, read)`.
- `DELETE /{id}` → `inbox.delete(id)`, then 204.
- `ApiExceptionHandler`: add one handler for ContactMessageNotFoundException, a copy of handleCvNotFound with the other exception type
  (404, title `"Not found"`), placed directly after handleCvNotFound. Add its import. Change nothing else in the file.

**Behaviours:**
- GET lists the messages in the given order with every field
- GET has `Cache-Control` containing `no-store`
- PUT /7/read with `{"read":true}` returns 204 and calls markRead(7, true)
- PUT /7/read with `{"read":false}` returns 204 and calls markRead(7, false)
- PUT /7/read with `{}` returns 400 with `$.field` = `read`
- PUT /404/read returns 404 with `$.title` = `Not found`
- DELETE /7 returns 204 and calls delete(7)
- DELETE /404 returns 404
