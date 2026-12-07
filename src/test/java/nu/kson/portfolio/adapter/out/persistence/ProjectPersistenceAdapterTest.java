package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ProjectPersistenceAdapterTest {

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private ProjectJpaRepository projectJpaRepository;

    @BeforeEach
    void beforeEach() {
        projectJpaRepository.deleteAll();
    }

    @Test
    void save_then_findBySlug_returns_an_equal_Project() {
        // Given
        Instant now = Instant.parse("2026-01-01T10:00:00Z");
        Slug slug = new Slug("test-project");
        ProjectDetails details = new ProjectDetails(
                "Test Title",
                "Test Summary",
                "Test Description",
                List.of("Java", "Spring"),
                URI.create("https://github.com/test/repo"),
                URI.create("https://demo.test.com"),
                ProjectStatus.ACTIVE,
                true,
                1
        );
        Project project = Project.create(UUID.randomUUID(), slug, details, now);

        // When
        Project savedProject = projectRepository.save(project);
        Optional<Project> foundProject = projectRepository.findBySlug(slug);

        // Then
        assertThat(foundProject).isPresent();
        assertThat(foundProject.get()).usingRecursiveComparison().isEqualTo(savedProject);
    }

    @Test
    void findBySlug_on_unknown_slug_returns_empty() {
        // When
        Optional<Project> result = projectRepository.findBySlug(new Slug("unknown-slug"));

        // Then
        assertThat(result).isEmpty();
    }

    @Test
    void saving_again_with_the_same_id_updates_the_row() {
        // Given
        Instant now = Instant.parse("2026-01-01T10:00:00Z");
        Slug slug = new Slug("test-project");
        ProjectDetails details = new ProjectDetails(
                "Test Title",
                "Test Summary",
                "Test Description",
                List.of("Java", "Spring"),
                URI.create("https://github.com/test/repo"),
                URI.create("https://demo.test.com"),
                ProjectStatus.ACTIVE,
                true,
                1
        );
        Project project = Project.create(UUID.randomUUID(), slug, details, now);
        Project savedProject = projectRepository.save(project);

        // When
        ProjectDetails updatedDetails = new ProjectDetails(
                "Updated Title",
                "Test Summary",
                "Test Description",
                List.of("Java", "Spring"),
                URI.create("https://github.com/test/repo"),
                URI.create("https://demo.test.com"),
                ProjectStatus.ACTIVE,
                true,
                1
        );
        Project updatedProject = savedProject.update(updatedDetails, now);
        Project savedUpdatedProject = projectRepository.save(updatedProject);

        // Then
        Optional<Project> foundProject = projectRepository.findBySlug(slug);
        assertThat(foundProject).isPresent();
        assertThat(foundProject.get().details().title()).isEqualTo("Updated Title");
        assertThat(projectRepository.findAll()).hasSize(1);
    }

    @Test
    void existsBySlug_true_after_save_false_after_deleteBySlug() {
        // Given
        Instant now = Instant.parse("2026-01-01T10:00:00Z");
        Slug slug = new Slug("test-project");
        ProjectDetails details = new ProjectDetails(
                "Test Title",
                "Test Summary",
                "Test Description",
                List.of("Java", "Spring"),
                URI.create("https://github.com/test/repo"),
                URI.create("https://demo.test.com"),
                ProjectStatus.ACTIVE,
                true,
                1
        );
        Project project = Project.create(UUID.randomUUID(), slug, details, now);
        projectRepository.save(project);

        // When & Then
        assertThat(projectRepository.existsBySlug(slug)).isTrue();
        
        // When
        projectRepository.deleteBySlug(slug);
        
        // Then
        assertThat(projectRepository.existsBySlug(slug)).isFalse();
    }

    @Test
    void techStack_with_3_items_survives_the_round_trip() {
        // Given
        Instant now = Instant.parse("2026-01-01T10:00:00Z");
        Slug slug = new Slug("test-project");
        ProjectDetails details = new ProjectDetails(
                "Test Title",
                "Test Summary",
                "Test Description",
                List.of("Java", "Spring", "PostgreSQL"),
                URI.create("https://github.com/test/repo"),
                URI.create("https://demo.test.com"),
                ProjectStatus.ACTIVE,
                true,
                1
        );
        Project project = Project.create(UUID.randomUUID(), slug, details, now);

        // When
        Project savedProject = projectRepository.save(project);
        Optional<Project> foundProject = projectRepository.findBySlug(slug);

        // Then
        assertThat(foundProject).isPresent();
        assertThat(foundProject.get().details().techStack()).containsExactly("Java", "Spring", "PostgreSQL");
    }

    @Test
    void findAll_returns_all_saved_projects() {
        // Given
        Instant now = Instant.parse("2026-01-01T10:00:00Z");
        Slug slug1 = new Slug("project-1");
        Slug slug2 = new Slug("project-2");
        
        ProjectDetails details1 = new ProjectDetails(
                "Test Title 1",
                "Test Summary 1",
                "Test Description 1",
                List.of("Java"),
                URI.create("https://github.com/test/repo1"),
                null,
                ProjectStatus.ACTIVE,
                true,
                1
        );
        
        ProjectDetails details2 = new ProjectDetails(
                "Test Title 2",
                "Test Summary 2",
                "Test Description 2",
                List.of("Spring"),
                null,
                URI.create("https://demo.test.com/2"),
                ProjectStatus.IN_PROGRESS,
                false,
                2
        );
        
        Project project1 = Project.create(UUID.randomUUID(), slug1, details1, now);
        Project project2 = Project.create(UUID.randomUUID(), slug2, details2, now);

        // When
        projectRepository.save(project1);
        projectRepository.save(project2);
        List<Project> allProjects = projectRepository.findAll();

        // Then
        assertThat(allProjects).hasSize(2);
    }
}
