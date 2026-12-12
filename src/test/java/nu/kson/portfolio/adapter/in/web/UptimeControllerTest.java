package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.homelab.NodeUptime;
import nu.kson.portfolio.domain.homelab.UptimeDay;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class UptimeControllerTest {

    @Test
    void returnsTheDaysPerMachine() throws Exception {
        AtomicInteger askedDays = new AtomicInteger();
        LocalDate day = LocalDate.of(2026, 12, 12);
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new UptimeController(days -> {
            askedDays.set(days);
            return List.of(new NodeUptime("pi5", "Homelab Pi5", List.of(UptimeDay.unknown(day.minusDays(1)), new UptimeDay(day, 1, 2))));
        })).build();

        mockMvc.perform(get("/api/homelab/uptime").param("days", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nodes[0].id").value("pi5"))
                .andExpect(jsonPath("$.nodes[0].displayName").value("Homelab Pi5"))
                .andExpect(jsonPath("$.nodes[0].percent").value(50.0))
                .andExpect(jsonPath("$.nodes[0].days[0].day").value("2026-12-11"))
                .andExpect(jsonPath("$.nodes[0].days[0].percent").doesNotExist())
                .andExpect(jsonPath("$.nodes[0].days[1].percent").value(50.0));
        assertThat(askedDays).hasValue(2);
    }

    @Test
    void defaultsToThirtyDays() throws Exception {
        AtomicInteger askedDays = new AtomicInteger();
        MockMvcBuilders.standaloneSetup(new UptimeController(days -> {
            askedDays.set(days);
            return List.of();
        })).build().perform(get("/api/homelab/uptime")).andExpect(status().isOk());
        assertThat(askedDays).hasValue(30);
    }
}
