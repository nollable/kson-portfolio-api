# kson portfolio-api

The code behind kson.nu: a Spring Boot 4 / Java 25 backend with hexagonal architecture, and a React 19 + TypeScript + Vite frontend in `frontend/`.
A merge to `main` deploys to the live site automatically.

## Checks

- Backend: `./mvnw -B verify` (needs Docker for Testcontainers and JDK 25).
- Frontend, from `frontend/`: `npm run build` (runs TypeScript first) and `npm run lint`.

## General rules

- The repository is public. Never commit secrets, private addresses or phone numbers.
- Never delete, weaken or skip tests to get a green build. Never use `@Disabled`.
- Do not add dependencies without asking.
- Never change a Flyway migration that already exists. Add a new one with the next number.

## Backend architecture (enforced by `ArchitectureTest`, the build fails if you break it)

```
nu.kson.portfolio
  domain/            plain Java only (java.*). No Spring, Jakarta, Jackson, Hibernate.
  application/       plain Java + domain. No Spring annotations at all.
    <feature>/port/in/    use case interfaces (called by web adapter)
    <feature>/port/out/   interfaces the application needs (implemented by adapters)
  adapter/in/web/        REST controllers and DTOs (Spring allowed)
  adapter/in/scheduling/ scheduled jobs
  adapter/out/<name>/    persistence, homeassistant, mail and so on (Spring allowed)
  config/                Spring wiring (@Configuration, @Bean)
```

- Adapters never depend on other adapters or on `config`.
- The web adapter only uses inbound ports.
- Application services are plain classes. They become beans in `config/`.
- `@RestController` only in `adapter.in.web`. `@Entity` only in `adapter.out.persistence`.
- Admin endpoints live under `/api/admin`, which Cloudflare Access protects in production. The backend checks the Access token too (`AdminSecurityConfig`).

## Backend style

- Records for value objects, DTOs and responses. No Lombok.
- Constructor injection only. No `@Autowired` on fields.
- Code, comments and identifiers in English.
- HTTP client: `org.springframework.web.client.RestClient`.

## Spring Boot 4 tests

- Do NOT use `@WebMvcTest`, `@DataJpaTest`, `@AutoConfigureMockMvc` or `@MockBean`.
- Controller unit tests: `MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new ApiExceptionHandler()).build()`.
- Integration tests: `@SpringBootTest` + `@Import(TestcontainersConfiguration.class)`, and build MockMvc with `MockMvcBuilders.webAppContextSetup(context).build()`. Never write your own container setup.
- Write JSON as Java text blocks and assert responses with `jsonPath(...)`.
- External HTTP: `com.github.tomakehurst.wiremock.WireMockServer` on a dynamic port.
- JUnit 5 + AssertJ. One behaviour per test method, with a descriptive name such as `rejectsUppercaseSlug()`.
- Fixed time only: `Instant.parse("2026-01-01T10:00:00Z")`, `Clock.fixed(...)`. Never `Instant.now()` in tests.
- Shared test helpers live in `src/test/java/nu/kson/portfolio/support/`.

## Frontend

- Import from `react-router`, not `react-router-dom`. Data fetching uses `@tanstack/react-query`.
- API functions and types are in `src/api/`. An example of the homelab response is in `docs/homelab-summary.example.json`.
- The site is in Swedish and English. Visible text goes in both language files in `src/i18n/locales/`, never directly in the JSX.
- Plain CSS with the classes and variables in `src/index.css`, or a CSS file next to the component. No Tailwind or CSS-in-JS.
- TypeScript is strict: `import type` for types, no `any`, no `enum`.
- Function components with named props interfaces.
