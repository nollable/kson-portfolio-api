package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.homelab.ClusterStatus;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.SensorReading;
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

class HomelabControllerTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private static MockMvc mockMvcReturning(HomelabSummary summary) {
        return MockMvcBuilders.standaloneSetup(new HomelabController(() -> summary, Duration.ofSeconds(30))).build();
    }

    private static HomelabSummary online() {
        return new HomelabSummary(HomelabStatus.ONLINE,
                List.of(new SensorReading("sensor.office_temperature", "Kontor", "21.5", "C")),
                new ClusterStatus(2, 2, 17, 23.4), List.of(), NOW, false);
    }

    @Test
    void returnsSummary() throws Exception {
        mockMvcReturning(online()).perform(get("/api/homelab/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ONLINE"))
                .andExpect(jsonPath("$.stale").value(false))
                .andExpect(jsonPath("$.sensors[0].label").value("Kontor"))
                .andExpect(jsonPath("$.sensors[0].value").value("21.5"))
                .andExpect(jsonPath("$.sensors[0].unit").value("C"))
                .andExpect(jsonPath("$.cluster.nodesReady").value(2));
    }

    @Test
    void neverExposesEntityId() throws Exception {
        mockMvcReturning(online()).perform(get("/api/homelab/summary"))
                .andExpect(jsonPath("$.sensors[0].entityId").doesNotExist());
    }

    @Test
    void clusterIsNullWhenMissing() throws Exception {
        mockMvcReturning(HomelabSummary.offline(NOW)).perform(get("/api/homelab/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OFFLINE"))
                .andExpect(jsonPath("$.cluster").value(nullValue()));
    }

    @Test
    void setsCacheControlHeader() throws Exception {
        mockMvcReturning(online()).perform(get("/api/homelab/summary"))
                .andExpect(header().string("Cache-Control", containsString("max-age=30")));
    }

    @Test
    void cacheControlMaxAgeFollowsTheConfiguredTtl() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new HomelabController(() -> online(), Duration.ofSeconds(45))).build();

        mockMvc.perform(get("/api/homelab/summary"))
                .andExpect(header().string("Cache-Control", containsString("max-age=45")));
    }
}
