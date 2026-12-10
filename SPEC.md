# SPEC: kson portfolio-api v1

Backend for the portfolio site kson.nu. Base package: `nu.kson.portfolio`.
Paths below use `M/` = `src/main/java/nu/kson/portfolio/` and `T/` = `src/test/java/nu/kson/portfolio/`.

## 1. Shared domain

`domain/DomainValidationException` extends `RuntimeException`.
Constructor `(String field, String message)`. `getField()` returns field, `getMessage()` returns message.
All domain validation errors throw this exception with the field name given in this spec.

## 2. Projects

### 2.1 Domain (`domain/project`)

**Slug** `record Slug(String value)`, factory `Slug.of(String)` (same validation as constructor).
- Regex `^[a-z0-9]+(-[a-z0-9]+)*$`, length 3 to 60. Otherwise field `slug`.
- `toString()` returns `value`.

**ProjectStatus** enum: `ACTIVE`, `IN_PROGRESS`, `ARCHIVED`.

**ProjectDetails** record:
`(String title, String summary, String description, List<String> techStack, URI repoUrl, URI demoUrl, ProjectStatus status, boolean featured, int sortOrder)`
Compact constructor normalizes and validates:
| Field | Rule | Error field |
|---|---|---|
| title | trimmed, not blank, max 100 chars | `title` |
| summary | trimmed, not blank, max 300 | `summary` |
| description | null becomes "", max 5000 | `description` |
| techStack | null becomes empty list; max 10 items; each item trimmed, not blank, max 30; stored with `List.copyOf` | `techStack` |
| repoUrl, demoUrl | may be null; if present scheme must be `https` and host not null | `repoUrl` / `demoUrl` |
| status | not null | `status` |
| sortOrder | >= 0 | `sortOrder` |

**Project** record: `(UUID id, Slug slug, ProjectDetails details, Instant createdAt, Instant updatedAt, Long version)`
- All components except `version` not null (error field = component name). `updatedAt` not before `createdAt` (field `updatedAt`).
- `version` is the optimistic-locking version. `null` means not saved yet. Must not be negative (field `version`).
- `static Project create(UUID id, Slug slug, ProjectDetails details, Instant now)`: createdAt = updatedAt = now, version = null.
- `Project update(ProjectDetails newDetails, Instant now)`: keeps id, slug, createdAt and version; sets details and updatedAt = now.
  The domain never increments the version, the database does.
- `boolean isPubliclyVisible()`: status is not `ARCHIVED`.
- `static final Comparator<Project> DISPLAY_ORDER`: featured first, then sortOrder ascending, then title case-insensitive ascending.

### 2.2 Application (`application/project`)

Port out `port/out/ProjectRepository`:
```java
Optional<Project> findBySlug(Slug slug);
List<Project> findAll();
boolean existsBySlug(Slug slug);
Project save(Project project);   // version null: insert, version 0. Otherwise update if the version is current,
                                 // and return the project with version + 1. Stale version: ProjectVersionConflictException
void deleteBySlug(Slug slug);
```
Port in `port/in/ProjectQueryUseCase`:
```java
List<Project> listPublicProjects();        // visible only, DISPLAY_ORDER
Project getPublicProject(Slug slug);       // missing or ARCHIVED -> ProjectNotFoundException
```
Port in `port/in/ProjectAdminUseCase`:
```java
List<Project> listAllProjects();                          // all, DISPLAY_ORDER
Project createProject(Slug slug, ProjectDetails details); // duplicate -> SlugAlreadyExistsException
Project updateProject(Slug slug, ProjectDetails details, long expectedVersion);
                                                          // missing -> ProjectNotFoundException
                                                          // expectedVersion != current -> ProjectVersionConflictException
void deleteProject(Slug slug);                            // missing -> ProjectNotFoundException
```
Exceptions (all extend `RuntimeException`, all have `getSlug()`):
- `ProjectNotFoundException(Slug slug)`, message `Project not found: <slug>`
- `SlugAlreadyExistsException(Slug slug)`, message `Slug already exists: <slug>`
- `ProjectVersionConflictException(Slug slug, Long expectedVersion, Long currentVersion)`, message
  `Version conflict for project <slug>: expected version <n>` followed by `, current version <m>` when `currentVersion` is not null.
  `currentVersion` is null when the database detects the conflict.

`deleteProject` does not check the version yet.

`ProjectService(ProjectRepository repository, Clock clock, Supplier<UUID> idGenerator)` implements both use cases. Time = `clock.instant()`, new ids from `idGenerator.get()`.

### 2.3 Persistence (`adapter/out/persistence`)

Flyway file `src/main/resources/db/migration/V1__create_project_table.sql`:
```sql
create table project (
    id          uuid primary key,
    slug        varchar(60)  not null unique,
    title       varchar(100) not null,
    summary     varchar(300) not null,
    description text         not null default '',
    tech_stack  text[]       not null default '{}',
    repo_url    varchar(500),
    demo_url    varchar(500),
    status      varchar(20)  not null,
    featured    boolean      not null default false,
    sort_order  integer      not null default 0,
    created_at  timestamp with time zone not null,
    updated_at  timestamp with time zone not null
);
```
`ProjectJpaEntity`: `@Entity @Table(name = "project")`, imports from `jakarta.persistence`.
Fields: `UUID id` (`@Id`, assigned, no generator), `String slug`, `String title`, `String summary`, `String description`,
`List<String> techStack` with `@JdbcTypeCode(SqlTypes.ARRAY)` and `@Column(name = "tech_stack", columnDefinition = "text[]")`
(`org.hibernate.annotations.JdbcTypeCode`, `org.hibernate.type.SqlTypes`),
`String repoUrl`, `String demoUrl`, `ProjectStatus status` with `@Enumerated(EnumType.STRING)`,
`boolean featured`, `int sortOrder`, `Instant createdAt`, `Instant updatedAt`.
`Long version` with `@Version @Column(name = "version")`.
Protected no-arg constructor, public all-args constructor in the field order above, public getters.

Flyway file `V2__add_project_version.sql`: `alter table project add column version bigint not null default 0;`
A null version makes Spring Data treat the entity as new, so `save` runs `persist` (one INSERT) instead of `merge` (SELECT + INSERT).

`ProjectJpaRepository extends JpaRepository<ProjectJpaEntity, UUID>`: `Optional<ProjectJpaEntity> findBySlug(String slug)`, `boolean existsBySlug(String slug)`, `void deleteBySlug(String slug)`.

`ProjectEntityMapper` (final class, static methods): `toEntity(Project)`, `toDomain(ProjectJpaEntity)`. URI <-> String with `toString()` / `URI.create`, null stays null.

`ProjectPersistenceAdapter` `@Component` implements `ProjectRepository`, uses the JPA repository and mapper. `save` and `deleteBySlug` are `@Transactional`.
`save` uses `saveAndFlush`. A violation of `project_slug_key` becomes `SlugAlreadyExistsException`.
`ObjectOptimisticLockingFailureException` becomes `ProjectVersionConflictException` with `currentVersion` null.

## 3. Homelab summary

### 3.1 Domain (`domain/homelab`)

- `SensorReading(String entityId, String label, String value, String unit)`: entityId and label not blank (fields `entityId`, `label`); value null becomes `"unknown"`; unit null becomes `""`.
- `ClusterStatus(int nodesReady, int nodesTotal, int podsRunning, double cpuUsagePercent)`: all >= 0; nodesReady <= nodesTotal (field `nodesReady`); cpu between 0 and 100 (field `cpuUsagePercent`).
- `HomelabStatus` enum: `ONLINE`, `DEGRADED`, `OFFLINE`.
- `HomelabSummary(HomelabStatus status, List<SensorReading> sensors, ClusterStatus cluster, Instant fetchedAt, boolean stale)`: status and fetchedAt not null; sensors null becomes empty, stored with `List.copyOf`; cluster may be null.
  - `static HomelabSummary offline(Instant now)`: OFFLINE, empty sensors, null cluster, now, stale false.
  - `HomelabSummary asStale()`: same sensors, cluster, fetchedAt; status OFFLINE; stale true.

### 3.2 Application (`application/homelab`)

- `port/out/SensorReader`: `List<SensorReading> readSensors();`
- `port/out/ClusterStatusReader`: `ClusterStatus readClusterStatus();`
- `port/out/SourceUnavailableException(String message, Throwable cause)` extends `RuntimeException`. Adapters throw it when a source cannot be read.
- `port/in/GetHomelabSummaryUseCase`: `HomelabSummary getSummary();`

`HomelabSummaryService(SensorReader sensors, ClusterStatusReader cluster, Clock clock, Duration cacheTtl)` implements the use case. `getSummary()` is `synchronized`.
1. If a cached summary exists and `now - cachedAt < cacheTtl`: return it without calling the readers.
2. Otherwise call both readers. ANY `RuntimeException` from a reader counts as failure.
   - both ok: ONLINE, data, fetchedAt now, stale false
   - one fails: DEGRADED, the failed part empty (sensors) or null (cluster)
   - both fail and an earlier ONLINE/DEGRADED summary exists: `lastSuccessful.asStale()`
   - both fail and nothing earlier: `HomelabSummary.offline(now)`
3. Cache the result (also failures) with cachedAt = now. Remember the last ONLINE/DEGRADED summary separately.

### 3.3 Home Assistant adapter (`adapter/out/homeassistant`)

`HomeAssistantProperties` `@ConfigurationProperties("homelab.home-assistant")` record:
`(URI baseUrl, String token, Duration timeout, List<Sensor> sensors)`, nested `record Sensor(String entityId, String label)`.
Compact constructor: timeout null becomes 2 seconds, sensors null becomes empty list.

`HaStateResponse(String entity_id, String state, Map<String, Object> attributes)` (snake_case names on purpose, no annotations).

`HomeAssistantSensorReader` `@Component` implements `SensorReader`. Constructor takes `HomeAssistantProperties` and builds a `RestClient`:
`SimpleClientHttpRequestFactory` with connect and read timeout = `timeout`, `baseUrl`, default header `Authorization: Bearer <token>`.
`readSensors()` for each configured sensor, in order:
- `GET /api/states/{entityId}` via `.uri("/api/states/{id}", entityId)`
- 200: `SensorReading(entityId, label from config, state, attributes.unit_of_measurement as String or null)`
- 404: skip this sensor
- any other error, connection failure or timeout: throw `SourceUnavailableException`
- no configured sensors: return empty list without HTTP calls

### 3.4 Prometheus adapter (`adapter/out/prometheus`)

`PrometheusProperties` `@ConfigurationProperties("homelab.prometheus")` record:
`(URI baseUrl, Duration timeout, Queries queries)`, nested `record Queries(String nodesReady, String nodesTotal, String podsRunning, String cpuUsagePercent)`. timeout null becomes 2 seconds.

`PrometheusQueryResponse(String status, Data data)`, nested `Data(String resultType, List<Result> result)`, `Result(Map<String, String> metric, List<Object> value)`.

`PrometheusClusterStatusReader` `@Component` implements `ClusterStatusReader`. RestClient built like 3.3 but without auth header.
For each of the 4 queries: `GET` with `.uri("/api/v1/query?query={q}", query)` (template variable so braces and quotes get encoded).
- value = `Double.parseDouble(String.valueOf(result.get(0).value().get(1)))`; empty result list gives 0
- status not `success`, HTTP error, timeout or unparsable number: throw `SourceUnavailableException`
- map: ints with `Math.round`, cpu clamped to 0..100, nodesReady clamped to at most nodesTotal

### 3.5 Wiring (`config`)

- `HomelabProperties` `@ConfigurationProperties("homelab")` record `(Duration cacheTtl)`, null becomes 30 seconds.
- `ApplicationConfig` `@Configuration`: beans `Clock clock()` = `Clock.systemUTC()`,
  `ProjectService projectService(ProjectRepository, Clock)` with `UUID::randomUUID`,
  `HomelabSummaryService homelabSummaryService(SensorReader, ClusterStatusReader, NodeStatusReader, Clock, HomelabProperties)` (NodeStatusReader from section 3.6).
- `PortfolioApiApplication` already has `@ConfigurationPropertiesScan` (added during setup), so all `@ConfigurationProperties` records are picked up.

### 3.6 Nodes (Glances)

Live status per Raspberry Pi from Glances API v4, as a third source next to Home Assistant and Prometheus.
No IP address, hostname or process list ever reaches the response.

**Domain (`domain/homelab`)**
- `NodeMetrics(double cpuPercent, double memPercent, Double diskPercent, Double tempC, double load1, Duration uptime, Integer containersRunning)`:
  cpu and mem 0..100 (`<field> must be between 0 and 100`); disk 0..100 when not null; tempC finite when not null (`tempC must be a finite number`);
  load1 finite and >= 0 (`load1 must be >= 0`); uptime not negative (`uptime cannot be negative`); containersRunning >= 0 (`containersRunning must be >= 0`).
  The boxed fields may be null. All errors are `IllegalArgumentException`.
- `NodeStatus(String id, String displayName, String role, boolean online, NodeMetrics metrics, Instant lastSeen)`:
  id and displayName not blank; role null becomes `""`; online requires metrics and lastSeen (`an online node needs metrics and lastSeen`).
  - `static online(id, displayName, role, metrics, lastSeen)`, `static offline(id, displayName, role)` (metrics and lastSeen null)
  - `keepingLastKnown(NodeStatus previous)`: an offline node takes metrics and lastSeen from previous (same id, previous has metrics). Otherwise returns `this`.
- `HomelabSummary` gets `List<NodeStatus> nodes` after `cluster` (null becomes empty, `List.copyOf`). `offline(now)` has no nodes, `asStale()` keeps them.

**Application (`application/homelab`)**
- `port/out/NodeStatusReader`: `List<NodeStatus> readNodes();` returns every configured node, a node that does not answer is offline.
- `SensorReader`, `ClusterStatusReader` and `NodeStatusReader` have `default boolean enabled() { return true; }`.
- `HomelabSummaryService(SensorReader, ClusterStatusReader, NodeStatusReader, Clock, Duration cacheTtl[, Duration fetchTimeout])`:
  - a disabled reader is never called and does not count
  - Glances succeeds when at least one node is online
  - offline nodes keep metrics and lastSeen from the last successful summary (matched on id)
  - no enabled source succeeds: `lastSuccessful.asStale()` or `HomelabSummary.offline(now)` as before
  - every enabled source succeeds and every node is online: `ONLINE`, otherwise `DEGRADED`

### 3.7 Glances adapter (`adapter/out/glances`)

`GlancesProperties` `@ConfigurationProperties("homelab.glances")` record `(Duration timeout, List<Node> nodes)`, nested
`Node(String id, String displayName, String role, URI baseUrl, String diskMountPoint, String tempSensorLabel)`.
timeout null becomes 2 seconds, nodes null becomes empty. No nodes means the source is disabled.

Response records (snake_case names on purpose, `@JsonIgnoreProperties(ignoreUnknown = true)`):
`GlancesQuicklook(double cpu, double mem)`, `GlancesLoad(double min1)`, `GlancesFs(String mnt_point, double percent)`,
`GlancesSensor(String label, Double value, String unit)`, `GlancesContainer(String name, String status)`.

| Endpoint | Used for | Missing or error |
|---|---|---|
| `/api/4/quicklook` | `cpu`, `mem` | node offline |
| `/api/4/load` | `min1` | node offline |
| `/api/4/fs` | `percent` where `mnt_point` = `diskMountPoint` | node offline; no match gives disk null |
| `/api/4/uptime` | JSON string `"7 days, 17:00:00"` | node offline |
| `/api/4/sensors` | `value` where `label` = `tempSensorLabel` | temp null, node stays online |
| `/api/4/containers` | number with `status` = `running` (ignore case) | count null, node stays online |

- `GlancesUptimeParser.parse(String)`: `"7 days, 17:00:00"`, `"1 day, 2:03:04"`, `"17:00:00"`, with or without the JSON quotes. Anything else gives null.
- `GlancesMapper.toMetrics(...)`: percentages clamped to 0..100, load1 at least 0.
- `GlancesNodeReader` `@Component` implements `NodeStatusReader`, constructor `(GlancesProperties, Clock)`. One `RestClient` per node with connect and read timeout = `timeout`.
  Nodes are read in parallel on virtual threads, results in config order. `lastSeen` = `clock.instant()`.

### 3.8 Disabling sources and configuration

Home Assistant and Prometheus are disabled when `base-url` is missing or blank; Glances when `nodes` is empty.

```yaml
homelab:
  glances:
    timeout: 2s
    nodes:
      - id: homelab-pi5
        display-name: Homelab Pi5
        role: Docker host / apps
        base-url: http://192.168.0.161:61208
        disk-mount-point: /etc/hostname
        temp-sensor-label: cpu_thermal 0
      - id: ha-pi4
        display-name: HA Pi4
        role: Home Assistant / Tailscale subnet router
        base-url: http://192.168.0.227:61208
        disk-mount-point: /data
        temp-sensor-label: cpu_thermal 0
```
`disk-mount-point` and `temp-sensor-label` must be checked against the real `/api/4/fs` and `/api/4/sensors` of each node.

## 4. REST API (`adapter/in/web`)

All errors are `ProblemDetail` (RFC 9457) from `ApiExceptionHandler` (`@RestControllerAdvice`):
| Exception | Status | title | extra property |
|---|---|---|---|
| DomainValidationException | 400 | `Validation failed` | `field` |
| ProjectNotFoundException | 404 | `Not found` | |
| SlugAlreadyExistsException | 409 | `Conflict` | |
| ProjectVersionConflictException | 409 | `Version conflict` | `currentVersion` (only when not null) |
`detail` = exception message.

### DTOs
`ProjectResponse(String slug, String title, String summary, String description, List<String> techStack, String repoUrl, String demoUrl, String status, boolean featured, int sortOrder, Instant createdAt, Instant updatedAt, long version)`. The id is never exposed.

`ProjectRequest(String slug, String title, String summary, String description, List<String> techStack, String repoUrl, String demoUrl, String status, Boolean featured, Integer sortOrder, Long version)`.
`version` is required for PUT and ignored for POST.

`ProjectWebMapper` (final class, static): `toResponse(Project)`, `toSlug(String)`, `toDetails(ProjectRequest)`, `toExpectedVersion(ProjectRequest)`
(version null: `DomainValidationException("version", ...)`).
`toDetails`:
status null or not an exact enum name: `DomainValidationException("status", ...)`; featured null = false; sortOrder null = 0;
url null or blank = null, else `URI.create`, `IllegalArgumentException` becomes `DomainValidationException` with field `repoUrl`/`demoUrl`.

### Endpoints
| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/api/projects` | 200, list of public projects | |
| GET | `/api/projects/{slug}` | 200 | 400 invalid slug, 404 missing/archived |
| GET | `/api/admin/projects` | 200, all projects | |
| GET | `/api/admin/projects/{slug}` | 200, the project (any status) | 404 |
| POST | `/api/admin/projects` | 201, `Location: /api/admin/projects/{slug}`, body | 400, 409 |
| PUT | `/api/admin/projects/{slug}` | 200, body (slug in body ignored, version required) | 400, 404, 409 stale version |
| DELETE | `/api/admin/projects/{slug}` | 204 | 404 |
| GET | `/api/homelab/summary` | 200, `Cache-Control: max-age=30, public` | never fails |

| GET | `/v3/api-docs` | 200, OpenAPI spec (springdoc) | |
| GET | `/swagger-ui.html` | redirect to Swagger UI | |

Admin endpoints are unprotected in v1. Authentication comes in a later phase. Do not deploy publicly before that.

`HomelabSummaryResponse(String status, Instant fetchedAt, boolean stale, List<Sensor> sensors, Cluster cluster, List<Node> nodes)`,
nested `Sensor(String label, String value, String unit)` (no entityId), `Cluster(int nodesReady, int nodesTotal, int podsRunning, double cpuUsagePercent)`, cluster null when missing.
`Node(String id, String displayName, String role, boolean online, Double cpuPercent, Double memPercent, Double diskPercent, Double tempC, Double load1, String uptime, Integer containersRunning, Instant lastSeen)`:
metric fields and uptime null when the node has never been seen; uptime formatted by `HomelabWebMapper.formatUptime` as `"7d 17h"`, `"5h 12m"` or `"12m"`. Never baseUrl.

### OpenAPI (springdoc)
Dependency `org.springdoc:springdoc-openapi-starter-webmvc-ui` 3.2.1 (the 3.x line supports Spring Boot 4).
Paths in `application.yaml`: `springdoc.api-docs.path=/v3/api-docs`, `springdoc.swagger-ui.path=/swagger-ui.html`.
`config/OpenApiConfig` has an `OpenAPI` bean with title `kson portfolio-api`, version `v1` and a description that says admin is unprotected in v1.
Controllers have `@Tag` ("Projects", "Admin: Projects", "Homelab") and `@Operation(summary = ...)` on every endpoint.
Admin endpoints document their errors with `@ApiResponse` (400, 404, 409, as `ProblemDetail`).
`io.swagger` annotations are only allowed in `config` and `adapter.in.web`.

### CORS (`config/WebConfig`, `config/CorsProperties`)
`CorsProperties` `@ConfigurationProperties("app.cors")` record `(List<String> allowedOrigins)`, null becomes empty.
`WebConfig implements WebMvcConfigurer`: mapping `/api/**`, origins from properties, methods GET, POST, PUT, DELETE, allowCredentials true.

## 5. Actuator
Only `/actuator/health` is exposed (already configured in `application.yaml`).
