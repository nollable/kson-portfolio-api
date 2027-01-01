package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.stats.port.in.StatsQueryUseCase;
import nu.kson.portfolio.domain.stats.AreaStats;
import nu.kson.portfolio.domain.stats.CampaignStats;
import nu.kson.portfolio.domain.stats.DailyCount;
import nu.kson.portfolio.domain.stats.DayVisits;
import nu.kson.portfolio.domain.stats.HourCount;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.PeriodTotals;
import nu.kson.portfolio.domain.stats.RecentVisit;
import nu.kson.portfolio.domain.stats.SiteArea;
import nu.kson.portfolio.domain.stats.StatsDetails;
import nu.kson.portfolio.domain.stats.StatsSummary;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminStatsControllerTest {

    private static final LocalDate TO = LocalDate.of(2026, 12, 12);

    private static final Instant NOON = Instant.parse("2026-12-12T11:00:00Z");

    private int requestedDays;
    private int requestedLimit;
    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AdminStatsController(new StatsQueryUseCase() {
        @Override
        public StatsSummary summary(int days) {
            requestedDays = days;
            StatsDetails details = new StatsDetails(
                    List.of(new LabelCount("page:home", 4)),
                    List.of(new LabelCount("section:kontakt", 2)),
                    List.of(new LabelCount("SE", 3)),
                    List.of(new LabelCount("Stockholm, SE", 3)),
                    List.of(new CampaignStats("volvo", 2, NOON, List.of("Stockholm"), List.of(new LabelCount("contact:cv", 1)))),
                    List.of(new HourCount(6, 12, 3, List.of(new DayVisits(TO, 3)))),
                    new PeriodTotals(5, 5, 2), new PeriodTotals(1, 0, 0), NOON)
                    .withAreas(List.of(new AreaStats(SiteArea.GARAGE, 4, 2, 1, List.of(new LabelCount("fun:garage-lamp", 2)))));
            return new StatsSummary(TO.minusDays(1), TO,
                    List.of(new DailyCount(TO.minusDays(1), 2, 1), new DailyCount(TO, 3, 4)),
                    List.of(new LabelCount("contact:github", 5)),
                    List.of(new LabelCount("Android", 3)),
                    List.of(new LabelCount("Chrome", 3)),
                    List.of(new LabelCount("mobile", 3)),
                    List.of(), details);
        }

        @Override
        public List<RecentVisit> recent(int limit) {
            requestedLimit = limit;
            return List.of(new RecentVisit(NOON, NOON.plusSeconds(60), "linkedin.com", "volvo",
                    Location.of("SE", "Stockholm County", "Stockholm"), "Android", "Chrome", "mobile",
                    List.of("page:home"), List.of("section:kontakt"), List.of("contact:cv")));
        }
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

    @Test
    void theDetailsAreInTheSummary() throws Exception {
        mockMvc.perform(get("/api/admin/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.details.pages[0].label").value("page:home"))
                .andExpect(jsonPath("$.details.sections[0].count").value(2))
                .andExpect(jsonPath("$.details.cities[0].label").value("Stockholm, SE"))
                .andExpect(jsonPath("$.details.campaigns[0].code").value("volvo"))
                .andExpect(jsonPath("$.details.campaigns[0].clicks[0].label").value("contact:cv"))
                .andExpect(jsonPath("$.details.hours[0].weekday").value(6))
                .andExpect(jsonPath("$.details.hours[0].days[0].visits").value(3))
                .andExpect(jsonPath("$.details.current.clickers").value(2))
                .andExpect(jsonPath("$.details.previous.visits").value(1))
                .andExpect(jsonPath("$.details.areas[0].id").value("GARAGE"))
                .andExpect(jsonPath("$.details.areas[0].reached").value(4))
                .andExpect(jsonPath("$.details.areas[0].previousClickers").value(1))
                .andExpect(jsonPath("$.details.areas[0].clicks[0].label").value("fun:garage-lamp"))
                .andExpect(jsonPath("$.details.lastSeen").exists());
    }

    @Test
    void returnsTheRecentVisits() throws Exception {
        mockMvc.perform(get("/api/admin/stats/recent").param("limit", "10"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$[0].city").value("Stockholm"))
                .andExpect(jsonPath("$[0].campaign").value("volvo"))
                .andExpect(jsonPath("$[0].clicks[0]").value("contact:cv"))
                .andExpect(jsonPath("$[0].visitorHash").doesNotExist());
        assertThat(requestedLimit).isEqualTo(10);
    }
}
