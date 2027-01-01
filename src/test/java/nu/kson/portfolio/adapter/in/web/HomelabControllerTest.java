package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.homelab.ClusterStatus;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.MachineKind;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeState;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import nu.kson.portfolio.domain.homelab.SensorReading;
import nu.kson.portfolio.support.TestMachines;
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
                new ClusterStatus(2, 2, 17, 23.4),
                List.of(TestMachines.online("homelab-pi5", "Homelab Pi5", "Docker host / apps",
                                new NodeMetrics(3.5, 40.8, 13.2, 50.0, 0.09, Duration.ofDays(7).plusHours(17), 5), NOW),
                        TestMachines.offline("ha-pi4", "HA Pi4", "Home Assistant")),
                NOW, false);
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

    @Test
    void returnsNodes() throws Exception {
        mockMvcReturning(online()).perform(get("/api/homelab/summary"))
                .andExpect(jsonPath("$.nodes[0].id").value("homelab-pi5"))
                .andExpect(jsonPath("$.nodes[0].displayName").value("Homelab Pi5"))
                .andExpect(jsonPath("$.nodes[0].role").value("Docker host / apps"))
                .andExpect(jsonPath("$.nodes[0].online").value(true))
                .andExpect(jsonPath("$.nodes[0].cpuPercent").value(3.5))
                .andExpect(jsonPath("$.nodes[0].memPercent").value(40.8))
                .andExpect(jsonPath("$.nodes[0].diskPercent").value(13.2))
                .andExpect(jsonPath("$.nodes[0].tempC").value(50.0))
                .andExpect(jsonPath("$.nodes[0].load1").value(0.09))
                .andExpect(jsonPath("$.nodes[0].uptime").value("7d 17h"))
                .andExpect(jsonPath("$.nodes[0].containersRunning").value(5))
                .andExpect(jsonPath("$.nodes[0].lastSeen").value("2026-01-01T10:00:00Z"));
    }

    @Test
    void returnsHowTheMachineIsSetUp() throws Exception {
        NodeStatus laptop = new NodeStatus("laptop", "Laptop", "Utveckling", "Development", MachineKind.LAPTOP,
                NodeState.RESTING, 80, false, true, null, null);

        mockMvcReturning(online().withNodes(List.of(laptop))).perform(get("/api/homelab/summary"))
                .andExpect(jsonPath("$.nodes[0].role").value("Utveckling"))
                .andExpect(jsonPath("$.nodes[0].roleEn").value("Development"))
                .andExpect(jsonPath("$.nodes[0].kind").value("LAPTOP"))
                .andExpect(jsonPath("$.nodes[0].state").value("RESTING"))
                .andExpect(jsonPath("$.nodes[0].online").value(false))
                .andExpect(jsonPath("$.nodes[0].tempWarn").value(80))
                .andExpect(jsonPath("$.nodes[0].onMap").value(false));
    }

    @Test
    void neverSeenNodeHasNullMetrics() throws Exception {
        mockMvcReturning(online()).perform(get("/api/homelab/summary"))
                .andExpect(jsonPath("$.nodes[1].online").value(false))
                .andExpect(jsonPath("$.nodes[1].cpuPercent").value(nullValue()))
                .andExpect(jsonPath("$.nodes[1].uptime").value(nullValue()))
                .andExpect(jsonPath("$.nodes[1].lastSeen").value(nullValue()));
    }

    @Test
    void neverExposesAddresses() throws Exception {
        mockMvcReturning(online()).perform(get("/api/homelab/summary"))
                .andExpect(jsonPath("$.nodes[0].baseUrl").doesNotExist())
                .andExpect(jsonPath("$.nodes[0].metrics").doesNotExist());
    }

    @Test
    void offlineSummaryHasEmptyNodeList() throws Exception {
        mockMvcReturning(HomelabSummary.offline(NOW)).perform(get("/api/homelab/summary"))
                .andExpect(jsonPath("$.nodes").isEmpty());
    }
}
