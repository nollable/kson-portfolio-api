package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.stats.port.in.RecordClickUseCase;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.stats.ClientRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class EventControllerTest {

    /** Accepts contact:github only, like a one-entry allow list. */
    private static final class FakeClicks implements RecordClickUseCase {
        String target;
        ClientRequest request;

        @Override
        public void recordClick(String target, ClientRequest request) {
            if (!"contact:github".equals(target)) {
                throw new DomainValidationException("target", "Target is not tracked: " + target);
            }
            this.target = target;
            this.request = request;
        }
    }

    private final FakeClicks clicks = new FakeClicks();
    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new EventController(clicks))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();

    @Test
    void aClickGives204AndPassesTheTargetAndClient() throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"contact:github\"}")
                        .header("CF-Connecting-IP", "203.0.113.7")
                        .header("User-Agent", "Firefox/146.0"))
                .andExpect(status().isNoContent());
        assertThat(clicks.target).isEqualTo("contact:github");
        assertThat(clicks.request).isEqualTo(new ClientRequest("203.0.113.7", "Firefox/146.0"));
    }

    @Test
    void anUntrackedTargetGives400() throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"contact:myspace\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("target"));
    }

    @Test
    void aMissingBodyGives400() throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());
    }
}
