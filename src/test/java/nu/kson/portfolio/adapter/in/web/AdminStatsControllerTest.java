package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.stats.DailyCount;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.StatsSummary;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminStatsControllerTest {

    private static final LocalDate TO = LocalDate.of(2026, 12, 12);

    private int requestedDays;
    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AdminStatsController(days -> {
        requestedDays = days;
        return new StatsSummary(TO.minusDays(1), TO,
                List.of(new DailyCount(TO.minusDays(1), 2, 1), new DailyCount(TO, 3, 4)),
                List.of(new LabelCount("contact:github", 5)),
                List.of(new LabelCount("Android", 3)),
                List.of(new LabelCount("Chrome", 3)),
                List.of(new LabelCount("mobile", 3)));
    })).build();

    @Test
    void returnsTheSummaryAsJson() throws Exception {
        mockMvc.perform(get("/api/admin/stats").param("days", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.from").value("2026-12-11"))
                .andExpect(jsonPath("$.to").value("2026-12-12"))
                .andExpect(jsonPath("$.totalVisits").value(5))
                .andExpect(jsonPath("$.totalClicks").value(5))
                .andExpect(jsonPath("$.days[1].day").value("2026-12-12"))
                .andExpect(jsonPath("$.days[1].visits").value(3))
                .andExpect(jsonPath("$.clicks[0].label").value("contact:github"))
                .andExpect(jsonPath("$.os[0].label").value("Android"))
                .andExpect(jsonPath("$.browsers[0].count").value(3))
                .andExpect(jsonPath("$.devices[0].label").value("mobile"));
        assertThat(requestedDays).isEqualTo(2);
    }

    @Test
    void defaultsToThirtyDays() throws Exception {
        mockMvc.perform(get("/api/admin/stats")).andExpect(status().isOk());
        assertThat(requestedDays).isEqualTo(30);
    }

    @Test
    void theStatisticsAreNeverCached() throws Exception {
        mockMvc.perform(get("/api/admin/stats"))
                .andExpect(header().string("Cache-Control", "no-store"));
    }
}
