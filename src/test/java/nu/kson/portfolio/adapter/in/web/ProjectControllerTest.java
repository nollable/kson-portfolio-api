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

class ProjectControllerTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private InMemoryProjectRepository repository;
    private MockMvc mockMvc;

    private void givenProject(String slug, String title, ProjectStatus status, boolean featured, int sortOrder) {
        repository.save(Project.create(UUID.randomUUID(), Slug.of(slug),
                new ProjectDetails(title, "Summary", "", List.of("Java"), null, null, status, featured, sortOrder), NOW));
    }

    @BeforeEach
    void setUp() {
        repository = new InMemoryProjectRepository();
        ProjectService service = new ProjectService(repository, Clock.fixed(NOW, ZoneOffset.UTC), UUID::randomUUID);
        mockMvc = MockMvcBuilders.standaloneSetup(new ProjectController(service))
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    @Test
    void listReturnsPublicProjectsInDisplayOrder() throws Exception {
        givenProject("alpha", "Alpha", ProjectStatus.ACTIVE, false, 2);
        givenProject("gamma", "Gamma", ProjectStatus.ACTIVE, true, 9);

        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("gamma"))
                .andExpect(jsonPath("$[1].slug").value("alpha"));
    }

    @Test
    void listExcludesArchivedProjects() throws Exception {
        givenProject("old", "Old", ProjectStatus.ARCHIVED, false, 0);

        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void getReturnsTheProject() throws Exception {
        givenProject("kson-rental", "Kson Rental", ProjectStatus.ACTIVE, false, 0);

        mockMvc.perform(get("/api/projects/kson-rental"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Kson Rental"));
    }

    @Test
    void getUnknownSlugReturns404() throws Exception {
        mockMvc.perform(get("/api/projects/unknown-slug"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Not found"));
    }

    @Test
    void getInvalidSlugReturns400() throws Exception {
        mockMvc.perform(get("/api/projects/Bad_Slug"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(containsString("\"field\":\"slug\"")));
    }
}
