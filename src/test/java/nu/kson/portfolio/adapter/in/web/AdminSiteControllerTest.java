package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.site.SiteService;
import nu.kson.portfolio.support.InMemorySiteStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static nu.kson.portfolio.support.TestSiteSettings.titled;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminSiteControllerTest {

    private static final String TITLE = """
            {"texts":{"hero.title":{"sv":"Ny rubrik","en":"New title"}}}
            """;

    private SiteService service;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        service = new SiteService(new InMemorySiteStore(), Clock.fixed(Instant.parse("2026-01-01T10:00:00Z"), ZoneOffset.UTC));
        mockMvc = MockMvcBuilders.standaloneSetup(new AdminSiteController(service))
                .setControllerAdvice(new ApiExceptionHandler()).build();
    }

    private ResultActions save(String body, long version) throws Exception {
        return mockMvc.perform(put("/api/admin/site").param("version", String.valueOf(version))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private void assertRejected(String body, String field) throws Exception {
        save(body, 0).andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value(field));
    }

    @Test
    void withoutADraftThePublishedSettingsAreGiven() throws Exception {
        mockMvc.perform(get("/api/admin/site"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.hasDraft").value(false))
                .andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.settings.sections.length()").value(5));
    }

    @Test
    void savesTheDraft() throws Exception {
        save(TITLE, 0).andExpect(status().isOk())
                .andExpect(jsonPath("$.hasDraft").value(true))
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.updatedAt").value("2026-01-01T10:00:00Z"));
        mockMvc.perform(get("/api/admin/site"))
                .andExpect(jsonPath("$.settings.texts['hero.title'].en").value("New title"));
    }

    @Test
    void savingAnOldDraftGives409() throws Exception {
        save(TITLE, 0);
        save(TITLE, 0).andExpect(status().isConflict())
                .andExpect(jsonPath("$.title").value("Version conflict"))
                .andExpect(jsonPath("$.currentVersion").value(1));
    }

    @Test
    void theVersionIsRequired() throws Exception {
        mockMvc.perform(put("/api/admin/site").contentType(MediaType.APPLICATION_JSON).content(TITLE))
                .andExpect(status().isBadRequest());
    }

    @Test
    void publishesTheDraftWithAComment() throws Exception {
        save(TITLE, 0);
        mockMvc.perform(post("/api/admin/site/publish").param("version", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"comment\":\"Ny rubrik\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasDraft").value(false));
        mockMvc.perform(get("/api/admin/site/versions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].publishedAt").value("2026-01-01T10:00:00Z"))
                .andExpect(jsonPath("$[0].comment").value("Ny rubrik"));
    }

    @Test
    void listsTheNewestVersionFirst() throws Exception {
        service.saveDraft(titled("Ett"), 0);
        service.publish(1, null);
        service.saveDraft(titled("Två"), 2);
        service.publish(3, null);
        mockMvc.perform(get("/api/admin/site/versions")).andExpect(jsonPath("$[*].id", contains(2, 1)));
    }

    @Test
    void restoresAVersionToTheDraft() throws Exception {
        service.saveDraft(titled("Ett"), 0);
        service.publish(1, null);
        mockMvc.perform(post("/api/admin/site/versions/1/restore").param("version", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasDraft").value(true))
                .andExpect(jsonPath("$.settings.texts['hero.title'].sv").value("Ett"));
    }

    @Test
    void restoringAnUnknownVersionGives404() throws Exception {
        mockMvc.perform(post("/api/admin/site/versions/9/restore").param("version", "0")).andExpect(status().isNotFound());
    }

    @Test
    void discardsTheDraft() throws Exception {
        save(TITLE, 0);
        mockMvc.perform(delete("/api/admin/site").param("version", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasDraft").value(false))
                .andExpect(jsonPath("$.settings.texts").isEmpty());
    }

    @Test
    void rejectsAnUnknownTextKey() throws Exception {
        assertRejected("{\"texts\":{\"hero.nope\":{\"sv\":\"x\"}}}", "texts.hero.nope");
    }

    @Test
    void rejectsAnUnknownSection() throws Exception {
        assertRejected("{\"sections\":[{\"id\":\"blogg\"}]}", "sections[0].id");
    }

    @Test
    void rejectsADuplicateSection() throws Exception {
        assertRejected("{\"sections\":[{\"id\":\"om\"},{\"id\":\"om\"}]}", "sections[1].id");
    }

    @Test
    void rejectsATooLongText() throws Exception {
        assertRejected("{\"texts\":{\"hero.title\":{\"en\":\"" + "x".repeat(1001) + "\"}}}", "texts.hero.title.en");
    }

    @Test
    void savesListsAndASituationWithAnEndDate() throws Exception {
        save("""
                {"lists":{"timeline":[{"when":{"sv":"nu","en":"now"},"title":{"sv":"Ny","en":"New"}}],"offline":[]},
                 "situation":{"type":"VACATION","until":"2026-07-31","then":"EMPLOYED"}}""", 0)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.settings.lists.timeline[0].title.sv").value("Ny"))
                .andExpect(jsonPath("$.settings.lists.offline").isEmpty())
                .andExpect(jsonPath("$.settings.lists.lines").value(nullValue()))
                .andExpect(jsonPath("$.settings.situation.until").value("2026-07-31"))
                .andExpect(jsonPath("$.settings.situation.then").value("EMPLOYED"));
    }

    @Test
    void rejectsAnUnknownSituation() throws Exception {
        assertRejected("{\"situation\":{\"type\":\"SLEEPING\"}}", "situation.type");
    }

    @Test
    void rejectsAVisibilityThatIsNotTrueOrFalse() throws Exception {
        assertRejected("{\"sections\":[{\"id\":\"om\"},{\"id\":\"hero\",\"visible\":\"maybe\"}]}", "sections[1].visible");
    }

    private void publishTwo() {
        service.saveDraft(titled("Ett"), 0);
        service.publish(1, null);
        service.saveDraft(titled("Två"), 2);
        service.publish(3, null);
    }

    @Test
    void changesTheNameAndCommentOfAVersion() throws Exception {
        publishTwo();
        mockMvc.perform(put("/api/admin/site/versions/1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"name":"Semestertemat","comment":"Sol"}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Semestertemat"))
                .andExpect(jsonPath("$.comment").value("Sol"));
        mockMvc.perform(get("/api/admin/site/versions")).andExpect(jsonPath("$[1].name").value("Semestertemat"));
    }

    @Test
    void namingAnUnknownVersionGives404() throws Exception {
        mockMvc.perform(put("/api/admin/site/versions/9").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void deletesAVersion() throws Exception {
        publishTwo();
        mockMvc.perform(delete("/api/admin/site/versions/1")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/admin/site/versions")).andExpect(jsonPath("$[*].id", contains(2)));
    }

    @Test
    void deletingTheVersionThatVisitorsSeeGives409() throws Exception {
        publishTwo();
        mockMvc.perform(delete("/api/admin/site/versions/2"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title").value("Conflict"));
    }

    @Test
    void deletingAnUnknownVersionGives404() throws Exception {
        mockMvc.perform(delete("/api/admin/site/versions/9")).andExpect(status().isNotFound());
    }
}
