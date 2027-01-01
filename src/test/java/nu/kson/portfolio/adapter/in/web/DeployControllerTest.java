package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployHistory;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class DeployControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-10T10:00:00Z");

    private static MockMvc mockMvcReturning(DeployHistory history) {
        return MockMvcBuilders.standaloneSetup(new DeployController(() -> history)).build();
    }

    private static DeployHistory twoDeploys() {
        return DeployHistory.of(List.of(
                new Deploy("b8e21f3bbbbbbb", "style: pixeletiketter", NOW.minusSeconds(3600), Duration.ofSeconds(48),
                        DeployOutcome.FAILED, "Build and test", "https://github.com/nollable/kson-portfolio-api/actions/runs/2",
                        "kson-portfolio-api"),
                new Deploy("0c9d4a8ccccccc", "feat: React-frontend", NOW.minusSeconds(7200), Duration.ofSeconds(242),
                        DeployOutcome.SUCCEEDED, null, null, "kson-portfolio-api")), NOW);
    }

    @Test
    void returnsTheDeploysNewestFirst() throws Exception {
        mockMvcReturning(twoDeploys()).perform(get("/api/deploys"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.stale").value(false))
                .andExpect(jsonPath("$.deploys[0].shortSha").value("b8e21f3"))
                .andExpect(jsonPath("$.deploys[0].outcome").value("FAILED"))
                .andExpect(jsonPath("$.deploys[0].failedStep").value("Build and test"))
                .andExpect(jsonPath("$.deploys[1].message").value("feat: React-frontend"))
                .andExpect(jsonPath("$.deploys[1].durationSeconds").value(242));
    }

    /** The times of the jobs are not read yet. */
    @Test
    void everyDeployHasItsRepoAndRoomForTheTimes() throws Exception {
        mockMvcReturning(twoDeploys()).perform(get("/api/deploys"))
                .andExpect(jsonPath("$.deploys[0].repo").value("kson-portfolio-api"))
                .andExpect(jsonPath("$.deploys[0].testsSeconds").value(nullValue()))
                .andExpect(jsonPath("$.deploys[0].buildSeconds").value(nullValue()));
    }

    @Test
    void anUnavailableHistoryIsStill200() throws Exception {
        mockMvcReturning(DeployHistory.unavailable(NOW)).perform(get("/api/deploys"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false))
                .andExpect(jsonPath("$.deploys").isEmpty());
    }

    @Test
    void browsersMayCacheForOneMinute() throws Exception {
        mockMvcReturning(twoDeploys()).perform(get("/api/deploys"))
                .andExpect(header().string("Cache-Control", containsString("max-age=60")));
    }
}
