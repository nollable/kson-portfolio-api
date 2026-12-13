package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.stats.port.in.TrackedLinkUseCase;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.TrackedLink;
import nu.kson.portfolio.domain.stats.TrackedLinkStats;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminLinkControllerTest {

    private static final Instant NOON = Instant.parse("2026-12-13T11:00:00Z");

    private final List<String> calls = new ArrayList<>();
    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AdminLinkController(new TrackedLinkUseCase() {
        @Override
        public List<TrackedLinkStats> list() {
            return List.of(new TrackedLinkStats(new TrackedLink("seb-ai", "SEB", "AI", LocalDate.of(2026, 12, 13), NOON),
                    2, NOON, List.of("Stockholm"), List.of(new LabelCount("contact:cv", 1))));
        }

        @Override
        public void save(String code, String company, String role, LocalDate sentOn) {
            if (company == null) {
                throw new DomainValidationException("company", "Company must not be blank");
            }
            calls.add("save " + code + " " + company + " " + role + " " + sentOn);
        }

        @Override
        public void delete(String code) {
            calls.add("delete " + code);
        }
    })).setControllerAdvice(new ApiExceptionHandler()).build();

    @Test
    void listsTheLinks() throws Exception {
        mockMvc.perform(get("/api/admin/links"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$[0].code").value("seb-ai"))
                .andExpect(jsonPath("$[0].company").value("SEB"))
                .andExpect(jsonPath("$[0].sentOn").value("2026-12-13"))
                .andExpect(jsonPath("$[0].visits").value(2))
                .andExpect(jsonPath("$[0].clicks[0].label").value("contact:cv"));
    }

    @Test
    void savesALink() throws Exception {
        mockMvc.perform(put("/api/admin/links/seb-ai").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"company\":\"SEB\",\"role\":\"AI\",\"sentOn\":\"2026-12-13\"}"))
                .andExpect(status().isNoContent());
        assertThat(calls).containsExactly("save seb-ai SEB AI 2026-12-13");
    }

    @Test
    void aMissingCompanyGives400() throws Exception {
        mockMvc.perform(put("/api/admin/links/seb").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("company"));
    }

    @Test
    void deletesALink() throws Exception {
        mockMvc.perform(delete("/api/admin/links/test")).andExpect(status().isNoContent());
        assertThat(calls).containsExactly("delete test");
    }
}
