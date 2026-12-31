package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.motorcycle.MotorcycleService;
import nu.kson.portfolio.application.project.ProjectService;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.InMemoryMotorcycleReader;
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

import static nu.kson.portfolio.support.TestMotorcycles.motorcycle;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SitemapControllerTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private InMemoryProjectRepository repository;
    private final InMemoryMotorcycleReader motorcycles = new InMemoryMotorcycleReader();
    private MockMvc mockMvc;

    private void givenProject(String slug, ProjectStatus status) {
        repository.save(Project.create(UUID.randomUUID(), Slug.of(slug),
                new ProjectDetails("Title", "Summary", "", List.of("Java"), null, null, status, false, 0), NOW));
    }

    @BeforeEach
    void setUp() {
        repository = new InMemoryProjectRepository();
        ProjectService service = new ProjectService(repository, Clock.fixed(NOW, ZoneOffset.UTC), UUID::randomUUID);
        mockMvc = MockMvcBuilders.standaloneSetup(new SitemapController(service, new MotorcycleService(motorcycles))).build();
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

    @Test
    void listsTheGarageAlsoWithoutMotorcycles() throws Exception {
        mockMvc.perform(get("/api/sitemap.xml"))
                .andExpect(content().string(containsString("<url><loc>https://kson.nu/mc</loc></url>")));
    }

    @Test
    void listsMotorcyclesAlsoWhenSold() throws Exception {
        motorcycles.add(motorcycle().withSlug("gs-550"));
        motorcycles.add(motorcycle().sold(2019).withSlug("ktm-690"));

        mockMvc.perform(get("/api/sitemap.xml"))
                .andExpect(content().string(containsString("<loc>https://kson.nu/mc/gs-550</loc><lastmod>2026-01-01</lastmod>")))
                .andExpect(content().string(containsString("<loc>https://kson.nu/mc/ktm-690</loc><lastmod>2026-01-01</lastmod>")));
    }

    @Test
    void leavesOutHiddenMotorcycles() throws Exception {
        motorcycles.add(motorcycle().hidden().withSlug("secret"));

        mockMvc.perform(get("/api/sitemap.xml"))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("secret"))));
    }
}
