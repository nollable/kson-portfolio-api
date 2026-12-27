package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.jobs.JobApplicationService;
import nu.kson.portfolio.support.InMemoryJobApplicationStore;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminJobControllerTest {

    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AdminJobController(new JobApplicationService(
                    new InMemoryJobApplicationStore(), Clock.fixed(Instant.parse("2026-12-10T10:00:00Z"), ZoneOffset.UTC),
                    ZoneId.of("Europe/Stockholm"), 30)))
            .setControllerAdvice(new ApiExceptionHandler()).build();

    private void create(String json) throws Exception {
        mockMvc.perform(post("/api/admin/jobs").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/admin/jobs/1"));
    }

    @Test
    void createsAndListsWithoutTheAdText() throws Exception {
        create("""
                {"company":"Acme","role":"Dev","appliedOn":"2026-12-09","adText":"Lång annons","technologies":["Java"]}""");
        mockMvc.perform(get("/api/admin/jobs"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$[0].company").value("Acme"))
                .andExpect(jsonPath("$[0].appliedOn").value("2026-12-09"))
                .andExpect(jsonPath("$[0].status").value("SENT"))
                .andExpect(jsonPath("$[0].technologies[0]").value("Java"))
                .andExpect(jsonPath("$[0].adText").isEmpty());
        mockMvc.perform(get("/api/admin/jobs/1")).andExpect(jsonPath("$.job.adText").value("Lång annons"));
    }

    @Test
    void aStatusChangeShowsInTheHistory() throws Exception {
        create("{\"company\":\"Acme\",\"appliedOn\":\"2026-12-01\"}");
        mockMvc.perform(post("/api/admin/jobs/1/status").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"INTERVIEW\",\"on\":\"2026-12-05\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.job.status").value("INTERVIEW"))
                .andExpect(jsonPath("$.job.repliedOn").value("2026-12-05"))
                .andExpect(jsonPath("$.events.length()").value(2))
                .andExpect(jsonPath("$.events[1].on").value("2026-12-05"));
    }

    @Test
    void mistakesGiveTheRightErrors() throws Exception {
        mockMvc.perform(post("/api/admin/jobs").contentType(MediaType.APPLICATION_JSON).content("{\"appliedOn\":\"2026-12-01\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("company"));
        mockMvc.perform(post("/api/admin/jobs/1/status").contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"MAYBE\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(delete("/api/admin/jobs/7")).andExpect(status().isNotFound());
    }
}
