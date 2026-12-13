package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.stats.port.in.WeeklyReportUseCase;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminWeeklyReportControllerTest {

    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AdminWeeklyReportController(
            () -> new WeeklyReportUseCase.Result(LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 13), true)))
            .build();

    @Test
    void sendsAndSaysWhichWeek() throws Exception {
        mockMvc.perform(post("/api/admin/stats/weekly-report"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.from").value("2026-12-07"))
                .andExpect(jsonPath("$.to").value("2026-12-13"))
                .andExpect(jsonPath("$.sent").value(true));
    }
}
