package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.homelab.HistoryPoint;
import nu.kson.portfolio.domain.homelab.NodeHistory;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class HomelabHistoryControllerTest {

    private static final Instant AT = Instant.parse("2026-01-01T10:00:00Z");

    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new HomelabHistoryController(() -> List.of(
            new NodeHistory("pi", "Pi", List.of(new HistoryPoint(AT, 12.5, null, 40.0)))))).build();

    @Test
    void returnsThePointsOfEveryMachine() throws Exception {
        mockMvc.perform(get("/api/homelab/history"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("max-age=60")))
                .andExpect(jsonPath("$.nodes[0].id").value("pi"))
                .andExpect(jsonPath("$.nodes[0].displayName").value("Pi"))
                .andExpect(jsonPath("$.nodes[0].points[0].at").value("2026-01-01T10:00:00Z"))
                .andExpect(jsonPath("$.nodes[0].points[0].cpuPercent").value(12.5))
                .andExpect(jsonPath("$.nodes[0].points[0].tempC").value(nullValue()))
                .andExpect(jsonPath("$.nodes[0].points[0].memPercent").value(40.0));
    }
}
