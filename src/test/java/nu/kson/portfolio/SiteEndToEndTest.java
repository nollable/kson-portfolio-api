package nu.kson.portfolio;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The front page settings through every layer, against Postgres in Testcontainers. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class SiteEndToEndTest {

    private final MockMvc mockMvc;
    private final JdbcClient jdbc;

    @Autowired
    SiteEndToEndTest(WebApplicationContext context, JdbcClient jdbc) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        this.jdbc = jdbc;
    }

    @BeforeEach
    void emptyTables() {
        jdbc.sql("truncate site_version restart identity").update();
        jdbc.sql("update site_draft set content = null, version = 0, updated_at = null").update();
    }

    private ResultActions save(String title, long version) throws Exception {
        return mockMvc.perform(put("/api/admin/site").param("version", String.valueOf(version))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"texts\":{\"hero.title\":{\"sv\":\"" + title + "\"}}}"));
    }

    private void publish(long version) throws Exception {
        mockMvc.perform(post("/api/admin/site/publish").param("version", String.valueOf(version))
                .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isOk());
    }

    private ResultActions publicSite() throws Exception {
        return mockMvc.perform(get("/api/site")).andExpect(status().isOk());
    }

    @Test
    void theDraftIsNotPublicUntilItIsPublished() throws Exception {
        save("Hemligt utkast", 0).andExpect(status().isOk());
        publicSite().andExpect(jsonPath("$.texts").isEmpty());
        publish(1);
        publicSite().andExpect(jsonPath("$.texts['hero.title'].sv").value("Hemligt utkast"));
    }

    @Test
    void aFeatureThatIsTurnedOffIsPublished() throws Exception {
        mockMvc.perform(put("/api/admin/site").param("version", "0").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"features": {"robots": false}}
                        """)).andExpect(status().isOk());
        publicSite().andExpect(jsonPath("$.features.robots").value(true));
        publish(1);
        publicSite().andExpect(jsonPath("$.features.robots").value(false)).andExpect(jsonPath("$.features.game").value(true));
    }

    @Test
    void theHomelabViewsArePublished() throws Exception {
        mockMvc.perform(put("/api/admin/site").param("version", "0").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"homelab": {"view": "RACK"}}
                        """)).andExpect(status().isOk());
        publicSite().andExpect(jsonPath("$.homelab.view").value("GAUGES"));
        publish(1);
        publicSite().andExpect(jsonPath("$.homelab.view").value("RACK"))
                .andExpect(jsonPath("$.homelab.deployView").value("ROCKETS"))
                .andExpect(jsonPath("$.homelab.visitorsCanSwitch").value(false));
    }

    @Test
    void anUnknownHomelabViewIsAValidationError() throws Exception {
        mockMvc.perform(put("/api/admin/site").param("version", "0").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"homelab": {"view": "DISCO"}}
                        """))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("homelab.view"));
    }

    @Test
    void theFixedThemeIsPublished() throws Exception {
        mockMvc.perform(put("/api/admin/site").param("version", "0").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"theme": {"mode": "FIXED", "name": "lucia"}}
                        """)).andExpect(status().isOk());
        publish(1);
        publicSite().andExpect(jsonPath("$.theme.mode").value("FIXED")).andExpect(jsonPath("$.theme.name").value("lucia"));
    }

    @Test
    void anUnknownThemeIsAValidationError() throws Exception {
        mockMvc.perform(put("/api/admin/site").param("version", "0").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"theme": {"mode": "FIXED", "name": "disco"}}
                        """))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("theme.name"));
    }

    @Test
    void theOrderAndTheHiddenSectionsArePublished() throws Exception {
        mockMvc.perform(put("/api/admin/site").param("version", "0").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sections": [{"id": "om", "visible": true}, {"id": "homelab", "visible": false},
                          {"id": "projekt"}, {"id": "karta"}, {"id": "hero"}]}
                        """)).andExpect(status().isOk());
        publish(1);
        publicSite().andExpect(jsonPath("$.sections[*].id", contains("om", "homelab", "projekt", "karta", "hero")))
                .andExpect(jsonPath("$.sections[*].visible", contains(true, false, true, true, true)));
    }

    /** Also in a version from before the text was dropped on save. */
    @Test
    void aCustomSituationThatIsNoLongerChosenIsNotPublic() throws Exception {
        jdbc.sql("""
                insert into site_version (content, published_at) values (cast(:content as jsonb), '2026-01-01T10:00:00Z')""")
                .param("content", """
                        {"situation": {"type": "EMPLOYED", "custom": {"sv": "Hemlig text", "en": ""}}}
                        """).update();
        publicSite().andExpect(jsonPath("$.situation.type").value("EMPLOYED"))
                .andExpect(jsonPath("$.situation.custom").isEmpty())
                .andExpect(content().string(not(containsString("Hemlig text"))));
    }

    /** Nothing new has to be published for the text to go away. */
    @Test
    void aCustomSituationWhoseEndDateHasPassedIsNotPublic() throws Exception {
        jdbc.sql("""
                insert into site_version (content, published_at) values (cast(:content as jsonb), '2026-01-01T10:00:00Z')""")
                .param("content", """
                        {"situation": {"type": "CUSTOM", "until": "2026-01-02", "then": "EMPLOYED",
                          "custom": {"sv": "Hemlig text", "en": ""}}}
                        """).update();
        publicSite().andExpect(jsonPath("$.situation.type").value("EMPLOYED"))
                .andExpect(jsonPath("$.situation.until").isEmpty())
                .andExpect(content().string(not(containsString("Hemlig text"))));
    }

    /** Also in a version from before this was left out. Admin still has the text. */
    @Test
    void theLineOfASituationThatIsNotChosenIsNotPublic() throws Exception {
        jdbc.sql("""
                insert into site_version (content, published_at) values (cast(:content as jsonb), '2026-01-01T10:00:00Z')""")
                .param("content", """
                        {"texts": {"situation.EMPLOYED.line": {"sv": "Hemlig rad", "en": ""},
                          "situation.VACATION.line": {"sv": "Solar", "en": ""}},
                         "situation": {"type": "VACATION"}}
                        """).update();
        publicSite().andExpect(jsonPath("$.texts['situation.VACATION.line'].sv").value("Solar"))
                .andExpect(content().string(not(containsString("Hemlig rad"))));
        mockMvc.perform(get("/api/admin/site"))
                .andExpect(jsonPath("$.settings.texts['situation.EMPLOYED.line'].sv").value("Hemlig rad"));
    }

    @Test
    void aNulCharacterIsAValidationError() throws Exception {
        save("a\\u0000b", 0).andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("texts.hero.title.sv"));
    }

    @Test
    void theSecondTabGets409() throws Exception {
        save("Flik 1", 0).andExpect(status().isOk());
        save("Flik 2", 0).andExpect(status().isConflict()).andExpect(jsonPath("$.currentVersion").value(1));
        mockMvc.perform(get("/api/admin/site")).andExpect(jsonPath("$.settings.texts['hero.title'].sv").value("Flik 1"));
    }

    @Test
    void undoingAddsANewVersion() throws Exception {
        save("Ett", 0);
        publish(1);
        save("Två", 2);
        publish(3);
        mockMvc.perform(post("/api/admin/site/versions/1/restore").param("version", "4")).andExpect(status().isOk());
        publicSite().andExpect(jsonPath("$.texts['hero.title'].sv").value("Två"));
        publish(5);
        publicSite().andExpect(jsonPath("$.texts['hero.title'].sv").value("Ett"));
        mockMvc.perform(get("/api/admin/site/versions")).andExpect(jsonPath("$.length()").value(3));
    }
}
