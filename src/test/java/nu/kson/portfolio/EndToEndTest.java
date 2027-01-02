package nu.kson.portfolio;

import nu.kson.portfolio.adapter.out.persistence.ProjectJpaRepository;
import nu.kson.portfolio.support.TestUserAgents;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// The Glances node list replaces the real nodes in application.yaml, so the test never calls the homelab.
// 192.0.2.0/24 is for documentation, so nothing ever answers there.
@SpringBootTest(properties = {
        "homelab.home-assistant.base-url=http://localhost:1",
        "homelab.prometheus.base-url=http://localhost:1",
        "homelab.glances.nodes[0].id=test-node",
        "homelab.glances.nodes[0].display-name=Test node",
        "homelab.glances.nodes[0].base-url=http://192.0.2.10:61208"})
@Import(TestcontainersConfiguration.class)
class EndToEndTest {

    private static final String BODY = """
            {"slug":"e2e-project","title":"E2E","summary":"End to end","description":"",
             "techStack":["Java"],"repoUrl":null,"demoUrl":null,"status":"ACTIVE","featured":false,"sortOrder":0}
            """;

    private final MockMvc mockMvc;
    private final ProjectJpaRepository projectJpaRepository;
    private final JdbcClient jdbc;

    @Autowired
    EndToEndTest(WebApplicationContext context, ProjectJpaRepository projectJpaRepository, JdbcClient jdbc) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        this.projectJpaRepository = projectJpaRepository;
        this.jdbc = jdbc;
    }

    @BeforeEach
    void cleanDatabase() {
        projectJpaRepository.deleteAll();
    }

    private void createProject() throws Exception {
        mockMvc.perform(post("/api/admin/projects").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated());
    }

    @Test
    void createdProjectIsListedAndReadable() throws Exception {
        createProject();
        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("e2e-project"));
        mockMvc.perform(get("/api/projects/e2e-project"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("E2E"));
    }

    /** BODY with a new title and the version the client read. */
    private static String putBody(String title, long version) {
        return BODY.replace("\"E2E\"", "\"" + title + "\"")
                .replace("\"sortOrder\":0}", "\"sortOrder\":0,\"version\":" + version + "}");
    }

    @Test
    void updatedTitleIsVisible() throws Exception {
        createProject();
        mockMvc.perform(put("/api/admin/projects/e2e-project").contentType(MediaType.APPLICATION_JSON)
                        .content(putBody("Updated", 0)))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/projects/e2e-project"))
                .andExpect(jsonPath("$.title").value("Updated"));
    }

    @Test
    void secondUpdateFromTheSameVersionGets409() throws Exception {
        createProject();
        mockMvc.perform(get("/api/admin/projects/e2e-project"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(0));

        mockMvc.perform(put("/api/admin/projects/e2e-project").contentType(MediaType.APPLICATION_JSON)
                        .content(putBody("First tab", 0)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1));

        mockMvc.perform(put("/api/admin/projects/e2e-project").contentType(MediaType.APPLICATION_JSON)
                        .content(putBody("Second tab", 0)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title").value("Version conflict"))
                .andExpect(jsonPath("$.currentVersion").value(1));

        mockMvc.perform(get("/api/projects/e2e-project"))
                .andExpect(jsonPath("$.title").value("First tab"));
    }

    @Test
    void deletedProjectIsGone() throws Exception {
        createProject();
        mockMvc.perform(delete("/api/admin/projects/e2e-project")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/projects/e2e-project")).andExpect(status().isNotFound());
    }

    @Test
    void healthIsUp() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void envEndpointIsNotExposed() throws Exception {
        mockMvc.perform(get("/actuator/env")).andExpect(status().isNotFound());
    }

    @Test
    void homelabSummaryIsOfflineWhenSourcesAreUnreachable() throws Exception {
        mockMvc.perform(get("/api/homelab/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OFFLINE"));
    }

    @Test
    void theMachinesInTheConfigurationAreMovedToTheDatabaseAtStart() {
        assertThat(jdbc.sql("select id || ' ' || address || ':' || port from machine").query(String.class).list())
                .containsExactly("test-node 192.0.2.10:61208");
        assertThat(jdbc.sql("select count(*) from machine_import").query(Integer.class).single()).isEqualTo(1);
    }

    /** Only hashed, so any unique string works and the tests never share a visitor. */
    private static String randomIp() {
        return "test-" + UUID.randomUUID();
    }

    private long postVisit(String ip, String userAgent) throws Exception {
        String body = mockMvc.perform(post("/api/visitors").header("CF-Connecting-IP", ip).header("User-Agent", userAgent))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(body.replaceAll("\\D", ""));
    }

    @Test
    void aVisitorIsCountedOncePerDay() throws Exception {
        String ip = randomIp();
        long first = postVisit(ip, TestUserAgents.FIREFOX_LINUX);
        assertThat(postVisit(ip, TestUserAgents.FIREFOX_LINUX)).isEqualTo(first);
        assertThat(postVisit(randomIp(), TestUserAgents.CHROME_ANDROID)).isEqualTo(first + 1);
    }

    @Test
    void botVisitsAreNotCounted() throws Exception {
        long before = postVisit(randomIp(), TestUserAgents.FIREFOX_LINUX);
        assertThat(postVisit(randomIp(), TestUserAgents.GOOGLEBOT)).isEqualTo(before);
    }

    @Test
    void aTrackedClickShowsUpInTheAdminStatistics() throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"contact:github\"}")
                        .header("CF-Connecting-IP", randomIp())
                        .header("User-Agent", TestUserAgents.FIREFOX_LINUX))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/admin/stats").param("days", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.days.length()").value(1))
                .andExpect(jsonPath("$.clicks[?(@.label == 'contact:github')]").exists())
                .andExpect(jsonPath("$.browsers[?(@.label == 'Firefox')]").exists());
    }

    @ParameterizedTest
    @CsvSource({"pageview, page:mc", "pageview, page:mc:suzuki-gs-550-1978", "click, fun:garage-lamp", "click, fun:fuse-box",
            "click, fun:garage-bike", "click, fun:garage-engine", "click, fun:garage-cones", "click, fun:garage-snake",
            "click, fun:garage-music", "click, fun:garage-bike:gs-550", "click, nav:lang:en", "click, terminal:whoami"})
    void theMotorcyclePagesAreCounted(String type, String target) throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"%s\",\"target\":\"%s\"}".formatted(type, target))
                        .header("CF-Connecting-IP", randomIp())
                        .header("User-Agent", TestUserAgents.FIREFOX_LINUX))
                .andExpect(status().isNoContent());
        String list = type.equals("click") ? "$.clicks" : "$.details.pages";
        mockMvc.perform(get("/api/admin/stats").param("days", "1"))
                .andExpect(jsonPath(list + "[?(@.label == '" + target + "')]").exists());
    }

    @Test
    void anUntrackedClickGives400() throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"contact:myspace\"}"))
                .andExpect(status().isBadRequest());
    }

    private void reportRound(String json, int expectedStatus) throws Exception {
        mockMvc.perform(post("/api/game-rounds").contentType(MediaType.APPLICATION_JSON).content(json)
                        .header("CF-Connecting-IP", randomIp()).header("User-Agent", TestUserAgents.FIREFOX_LINUX))
                .andExpect(status().is(expectedStatus));
    }

    @Test
    void aPlayedRoundShowsUpInTheGameStatistics() throws Exception {
        String start = """
                {"round":"7a1c1c52-0c55-4a53-9a55-3f1f6f0f2f11","game":"k-race","track":"e2e-banan","bike":"exc","seconds":0,"finished":false}""";
        reportRound(start, 204);
        reportRound(start.replace("\"seconds\":0,\"finished\":false", "\"seconds\":42,\"finished\":true"), 204);
        mockMvc.perform(get("/api/admin/stats/games").param("days", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.games[?(@.game == 'k-race')]").exists())
                .andExpect(jsonPath("$.tracks[?(@.label == 'e2e-banan')].count").value(1))
                .andExpect(jsonPath("$.recent[?(@.track == 'e2e-banan')].seconds").value(42))
                .andExpect(jsonPath("$.recent[?(@.track == 'e2e-banan')].finished").value(true));
    }

    @Test
    void aMalformedRoundGives400() throws Exception {
        reportRound("{\"round\":\"7a1c1c52-0c55-4a53-9a55-3f1f6f0f2f12\",\"game\":\"tetris\",\"seconds\":0,\"finished\":false}", 400);
        reportRound("{\"game\":\"k-race\",\"seconds\":0,\"finished\":false}", 400);
        reportRound("{\"round\":\"nej\",\"game\":\"k-race\",\"seconds\":0,\"finished\":false}", 400);
    }

    @Test
    void aPageViewWithALocationShowsUpInTheDetailsAndRecentVisits() throws Exception {
        String ip = randomIp();
        mockMvc.perform(post("/api/visitors").param("c", "e2e")
                        .header("CF-Connecting-IP", ip).header("User-Agent", TestUserAgents.FIREFOX_LINUX)
                        .header("CF-IPCountry", "SE").header("cf-ipcity", "Stockholm"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"pageview\",\"target\":\"page:home\"}")
                        .header("CF-Connecting-IP", ip).header("User-Agent", TestUserAgents.FIREFOX_LINUX)
                        .header("CF-IPCountry", "SE").header("cf-ipcity", "Stockholm"))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/admin/stats").param("days", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.details.pages[?(@.label == 'page:home')]").exists())
                .andExpect(jsonPath("$.details.cities[?(@.label == 'Stockholm, SE')]").exists())
                .andExpect(jsonPath("$.details.campaigns[?(@.code == 'e2e')]").exists());
        mockMvc.perform(get("/api/admin/stats/recent"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.campaign == 'e2e')].city").value("Stockholm"));
    }

    @Test
    void theSiteOwnerIsNotCounted() throws Exception {
        String ip = randomIp();
        long before = postVisit(randomIp(), TestUserAgents.FIREFOX_LINUX);
        String body = mockMvc.perform(post("/api/visitors").header("CF-Connecting-IP", ip)
                        .header("User-Agent", TestUserAgents.FIREFOX_LINUX)
                        .cookie(new jakarta.servlet.http.Cookie("CF_Authorization", "x")))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(Long.parseLong(body.replaceAll("\\D", ""))).isEqualTo(before);
    }
}
