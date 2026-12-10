package nu.kson.portfolio;

import nu.kson.portfolio.adapter.out.persistence.ProjectJpaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// The Glances node list replaces the real nodes in application.yaml, so the test never calls the homelab.
@SpringBootTest(properties = {
        "homelab.home-assistant.base-url=http://localhost:1",
        "homelab.prometheus.base-url=http://localhost:1",
        "homelab.glances.nodes[0].id=test-node",
        "homelab.glances.nodes[0].display-name=Test node",
        "homelab.glances.nodes[0].base-url=http://localhost:1"})
@Import(TestcontainersConfiguration.class)
class EndToEndTest {

    private static final String BODY = """
            {"slug":"e2e-project","title":"E2E","summary":"End to end","description":"",
             "techStack":["Java"],"repoUrl":null,"demoUrl":null,"status":"ACTIVE","featured":false,"sortOrder":0}
            """;

    private final MockMvc mockMvc;
    private final ProjectJpaRepository projectJpaRepository;

    @Autowired
    EndToEndTest(WebApplicationContext context, ProjectJpaRepository projectJpaRepository) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        this.projectJpaRepository = projectJpaRepository;
    }

    @BeforeEach
    void cleanDatabase() {
        projectJpaRepository.deleteAll();
    }

    private void createProject() throws Exception {
        mockMvc.perform(post("/api/admin/projects").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated());
    }

    @Test
    void createdProjectIsListedAndReadable() throws Exception {
        createProject();
        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("e2e-project"));
        mockMvc.perform(get("/api/projects/e2e-project"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("E2E"));
    }

    /** BODY with a new title and the version the client read. */
    private static String putBody(String title, long version) {
        return BODY.replace("\"E2E\"", "\"" + title + "\"")
                .replace("\"sortOrder\":0}", "\"sortOrder\":0,\"version\":" + version + "}");
    }

    @Test
    void updatedTitleIsVisible() throws Exception {
        createProject();
        mockMvc.perform(put("/api/admin/projects/e2e-project").contentType(MediaType.APPLICATION_JSON)
                        .content(putBody("Updated", 0)))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/projects/e2e-project"))
                .andExpect(jsonPath("$.title").value("Updated"));
    }

    @Test
    void secondUpdateFromTheSameVersionGets409() throws Exception {
        createProject();
        mockMvc.perform(get("/api/admin/projects/e2e-project"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(0));

        mockMvc.perform(put("/api/admin/projects/e2e-project").contentType(MediaType.APPLICATION_JSON)
                        .content(putBody("First tab", 0)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1));

        mockMvc.perform(put("/api/admin/projects/e2e-project").contentType(MediaType.APPLICATION_JSON)
                        .content(putBody("Second tab", 0)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title").value("Version conflict"))
                .andExpect(jsonPath("$.currentVersion").value(1));

        mockMvc.perform(get("/api/projects/e2e-project"))
                .andExpect(jsonPath("$.title").value("First tab"));
    }

    @Test
    void deletedProjectIsGone() throws Exception {
        createProject();
        mockMvc.perform(delete("/api/admin/projects/e2e-project")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/projects/e2e-project")).andExpect(status().isNotFound());
    }

    @Test
    void healthIsUp() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void envEndpointIsNotExposed() throws Exception {
        mockMvc.perform(get("/actuator/env")).andExpect(status().isNotFound());
    }

    @Test
    void homelabSummaryIsOfflineWhenSourcesAreUnreachable() throws Exception {
        mockMvc.perform(get("/api/homelab/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OFFLINE"));
    }

}
