package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.site.SiteService;
import nu.kson.portfolio.support.InMemorySiteStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static nu.kson.portfolio.support.TestSiteSettings.titled;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SiteControllerTest {

    private SiteService service;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        service = new SiteService(new InMemorySiteStore(), Clock.fixed(Instant.parse("2026-01-01T10:00:00Z"), ZoneOffset.UTC));
        mockMvc = MockMvcBuilders.standaloneSetup(new SiteController(service))
                .setControllerAdvice(new ApiExceptionHandler()).build();
    }

    @Test
    void givesTheWholeStandardDocumentWhenNothingIsPublished() throws Exception {
        mockMvc.perform(get("/api/site"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-cache"))
                .andExpect(jsonPath("$.texts").isEmpty())
                .andExpect(jsonPath("$.lists.timeline").value(nullValue()))
                .andExpect(jsonPath("$.sections[*].id", contains("hero", "karta", "projekt", "homelab", "om")))
                .andExpect(jsonPath("$.sections[0].visible").value(true))
                .andExpect(jsonPath("$.features.terminal").value(true))
                .andExpect(jsonPath("$.situation.type").value("JOB_SEEKING"))
                .andExpect(jsonPath("$.theme.mode").value("AUTO"))
                .andExpect(jsonPath("$.figure.idle").value("bob"))
                .andExpect(jsonPath("$.weather.enabled").value(true))
                .andExpect(jsonPath("$.garage.view").value("CLASSIC"))
                .andExpect(jsonPath("$.garage.style").value("AUTO"))
                .andExpect(jsonPath("$.garage.decor").value(true))
                .andExpect(jsonPath("$.garage.items.sofa").value(true));
    }

    @Test
    void theDraftIsNeverGivenOut() throws Exception {
        service.saveDraft(titled("Hemligt utkast"), 0);
        mockMvc.perform(get("/api/site"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.texts").isEmpty());
    }

    @Test
    void givesThePublishedVersionWhileANewDraftIsWritten() throws Exception {
        service.saveDraft(titled("Publicerad"), 0);
        service.publish(1, null);
        service.saveDraft(titled("Hemligt utkast"), 2);
        mockMvc.perform(get("/api/site"))
                .andExpect(jsonPath("$.texts['hero.title'].sv").value("Publicerad"));
    }
}
