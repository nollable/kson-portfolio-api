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
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SitemapControllerTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private InMemoryProjectRepository repository;
    private MockMvc mockMvc;

    private void givenProject(String slug, ProjectStatus status) {
        repository.save(Project.create(UUID.randomUUID(), Slug.of(slug),
                new ProjectDetails("Title", "Summary", "", List.of("Java"), null, null, status, false, 0), NOW));
    }

    @BeforeEach
    void setUp() {
        repository = new InMemoryProjectRepository();
        ProjectService service = new ProjectService(repository, Clock.fixed(NOW, ZoneOffset.UTC), UUID::randomUUID);
        mockMvc = MockMvcBuilders.standaloneSetup(new SitemapController(service)).build();
    }

    @Test
    void listsHomePageAndPublicProjects() throws Exception {
        givenProject("kson-rental", ProjectStatus.ACTIVE);

        mockMvc.perform(get("/api/sitemap.xml"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_XML))
                .andExpect(content().string(containsString("<loc>https://kson.nu/</loc>")))
                .andExpect(content().string(containsString(
                        "<loc>https://kson.nu/projects/kson-rental</loc><lastmod>2026-01-01</lastmod>")));
    }

    @Test
    void leavesOutHiddenProjects() throws Exception {
        givenProject("draft", ProjectStatus.HIDDEN);

        mockMvc.perform(get("/api/sitemap.xml"))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("draft"))));
    }
}
