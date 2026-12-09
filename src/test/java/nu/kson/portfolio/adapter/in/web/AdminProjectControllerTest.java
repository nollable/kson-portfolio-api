package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.project.ProjectService;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.InMemoryProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AdminProjectControllerTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private InMemoryProjectRepository repository;
    private MockMvc mockMvc;

    private void givenProject(String slug, String title, ProjectStatus status, boolean featured, int sortOrder) {
        repository.save(Project.create(UUID.randomUUID(), Slug.of(slug),
                new ProjectDetails(title, "Summary", "", List.of("Java"), null, null, status, featured, sortOrder), NOW));
    }

    private static final String BODY = """
            {"slug":"kson-rental","title":"Kson Rental","summary":"Car rental demo","description":"",
             "techStack":["Java"],"repoUrl":null,"demoUrl":null,"status":"ACTIVE","featured":false,"sortOrder":0}
            """;

    /** The same body with the version the client read. Projects saved by givenProject have version 0. */
    private static String putBody(long version) {
        return BODY.replace("\"sortOrder\":0}", "\"sortOrder\":0,\"version\":" + version + "}");
    }

    @BeforeEach
    void setUp() {
        repository = new InMemoryProjectRepository();
        ProjectService service = new ProjectService(repository, Clock.fixed(NOW, ZoneOffset.UTC), UUID::randomUUID);
        mockMvc = MockMvcBuilders.standaloneSetup(new AdminProjectController(service))
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    @Test
    void listIncludesArchivedProjects() throws Exception {
        givenProject("old", "Old", ProjectStatus.ARCHIVED, false, 0);

        mockMvc.perform(get("/api/admin/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("old"))
                .andExpect(jsonPath("$[0].version").value(0));
    }

    @Test
    void postCreatesProjectWithLocation() throws Exception {
        mockMvc.perform(post("/api/admin/projects").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/admin/projects/kson-rental"))
                .andExpect(jsonPath("$.slug").value("kson-rental"))
                .andExpect(jsonPath("$.version").value(0));
    }

    @Test
    void getReturnsArchivedProject() throws Exception {
        givenProject("old", "Old", ProjectStatus.ARCHIVED, false, 0);

        mockMvc.perform(get("/api/admin/projects/old"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("old"))
                .andExpect(jsonPath("$.status").value("ARCHIVED"));
    }

    @Test
    void getUnknownSlugReturns404() throws Exception {
        mockMvc.perform(get("/api/admin/projects/unknown-slug"))
                .andExpect(status().isNotFound());
    }

    @Test
    void postWithBlankTitleReturns400() throws Exception {
        mockMvc.perform(post("/api/admin/projects").contentType(MediaType.APPLICATION_JSON)
                        .content(BODY.replace("\"Kson Rental\"", "\"  \"")))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(containsString("\"field\":\"title\"")));
    }

    @Test
    void postWithExistingSlugReturns409() throws Exception {
        givenProject("kson-rental", "Kson Rental", ProjectStatus.ACTIVE, false, 0);

        mockMvc.perform(post("/api/admin/projects").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isConflict());
    }

    @Test
    void putUpdatesTitle() throws Exception {
        givenProject("kson-rental", "Old title", ProjectStatus.ACTIVE, false, 0);

        mockMvc.perform(put("/api/admin/projects/kson-rental").contentType(MediaType.APPLICATION_JSON).content(putBody(0)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Kson Rental"))
                .andExpect(jsonPath("$.version").value(1));
    }

    @Test
    void putWithStaleVersionReturns409() throws Exception {
        givenProject("kson-rental", "Old title", ProjectStatus.ACTIVE, false, 0);
        mockMvc.perform(put("/api/admin/projects/kson-rental").contentType(MediaType.APPLICATION_JSON).content(putBody(0)))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/admin/projects/kson-rental").contentType(MediaType.APPLICATION_JSON).content(putBody(0)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title").value("Version conflict"))
                .andExpect(jsonPath("$.currentVersion").value(1));
    }

    @Test
    void putWithoutVersionReturns400WithFieldVersion() throws Exception {
        givenProject("kson-rental", "Old title", ProjectStatus.ACTIVE, false, 0);

        mockMvc.perform(put("/api/admin/projects/kson-rental").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("version"));
    }

    @Test
    void putUnknownSlugReturns404() throws Exception {
        mockMvc.perform(put("/api/admin/projects/unknown-slug").contentType(MediaType.APPLICATION_JSON).content(putBody(0)))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteReturns204ThenSecondDeleteReturns404() throws Exception {
        givenProject("kson-rental", "Kson Rental", ProjectStatus.ACTIVE, false, 0);

        mockMvc.perform(delete("/api/admin/projects/kson-rental")).andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/admin/projects/kson-rental")).andExpect(status().isNotFound());
    }
}
