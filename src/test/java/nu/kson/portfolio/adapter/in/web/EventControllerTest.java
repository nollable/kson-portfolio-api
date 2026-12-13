package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.stats.port.in.RecordEventUseCase;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.EventType;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class EventControllerTest {

    /** Accepts contact:github and page:home only, like a small allow list. */
    private static final class FakeClicks implements RecordEventUseCase {
        EventType type;
        String target;
        ClientRequest request;

        @Override
        public void recordEvent(EventType type, String target, ClientRequest request) {
            if (!"contact:github".equals(target) && !"page:home".equals(target)) {
                throw new DomainValidationException("target", "Target is not tracked: " + target);
            }
            this.type = type;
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
        assertThat(clicks.type).isEqualTo(EventType.CLICK);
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

    @Test
    void theSessionIsPassedOn() throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"contact:github\",\"session\":\"0f8e2c1a-7b3d-4e5f-9a6b-1c2d3e4f5a6b\"}"))
                .andExpect(status().isNoContent());
        assertThat(clicks.request.session()).isEqualTo("0f8e2c1a-7b3d-4e5f-9a6b-1c2d3e4f5a6b");
    }

    @Test
    void theTypeIsPassedOn() throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"pageview\",\"target\":\"page:home\"}"))
                .andExpect(status().isNoContent());
        assertThat(clicks.type).isEqualTo(EventType.PAGEVIEW);
    }

    @Test
    void anUnknownTypeOrAVisitGives400() throws Exception {
        for (String type : new String[]{"visit", "hover"}) {
            mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"type\":\"" + type + "\",\"target\":\"page:home\"}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("type"));
        }
    }

    @Test
    void theLocationComesFromCloudflare() throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                .content("{\"target\":\"contact:github\"}")
                .header("CF-IPCountry", "SE")
                .header("cf-region", "Stockholm County")
                .header("cf-ipcity", "Stockholm"));
        assertThat(clicks.request.location().country()).isEqualTo("SE");
        assertThat(clicks.request.location().region()).isEqualTo("Stockholm County");
        assertThat(clicks.request.location().city()).isEqualTo("Stockholm");
    }

    @Test
    void theAccessCookieMarksTheSiteOwner() throws Exception {
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                .content("{\"target\":\"contact:github\"}")
                .cookie(new Cookie("CF_Authorization", "x")));
        assertThat(clicks.request.admin()).isTrue();
    }
}
