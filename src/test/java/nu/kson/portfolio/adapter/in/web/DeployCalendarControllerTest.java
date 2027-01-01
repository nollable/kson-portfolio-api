package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.deploy.DeployDay;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class DeployCalendarControllerTest {

    @Test
    void returnsTheDaysWithTheirCounts() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new DeployCalendarController(
                () -> List.of(new DeployDay(LocalDate.of(2026, 1, 1), 3)))).build();

        mockMvc.perform(get("/api/deploys/calendar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.days[0].day").value("2026-01-01"))
                .andExpect(jsonPath("$.days[0].count").value(3));
    }
}
