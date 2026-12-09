package nu.kson.portfolio.application.project;

import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.InMemoryProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static nu.kson.portfolio.support.TestProjects.NOW;
import static nu.kson.portfolio.support.TestProjects.details;
import static nu.kson.portfolio.support.TestProjects.project;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProjectServiceAdminTest {
    private static final Clock FIXED_CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    private ProjectRepository repository;
    private ProjectService service;

    @BeforeEach
    void setUp() {
        repository = new InMemoryProjectRepository();
        service = new ProjectService(repository, FIXED_CLOCK, UUID::randomUUID);
    }

    @Test
    void createProject_uses_id_from_supplier_and_clock_time() {
        // Given
        UUID expectedId = UUID.fromString("305829ca-8a87-4cb8-9177-b29ad9c87a09");
        ProjectService serviceWithFixedId = new ProjectService(repository, FIXED_CLOCK, () -> expectedId);

        // When
        Project result = serviceWithFixedId.createProject(Slug.of("test-slug"), details().title("Title").build());

        // Then
        assertThat(result.id()).isEqualTo(expectedId);
        assertThat(result.slug().value()).isEqualTo("test-slug");
        assertThat(result.details().title()).isEqualTo("Title");
        assertThat(result.createdAt()).isEqualTo(NOW);
        assertThat(result.updatedAt()).isEqualTo(NOW);
    }

    @Test
    void createProject_with_existing_slug_throws_SlugAlreadyExistsException() {
        // Given
        Project existing = repository.save(project("existing-slug"));

        // When/Then
        assertThatThrownBy(() -> service.createProject(Slug.of("existing-slug"), details().title("New Title").build()))
                .isInstanceOf(SlugAlreadyExistsException.class)
                .hasMessage("Slug already exists: existing-slug");

        // Then repository is unchanged
        assertThat(repository.findBySlug(Slug.of("existing-slug"))).contains(existing);
    }

    @Test
    void getProject_returns_ARCHIVED_projects_too() {
        // Given
        Project archived = repository.save(project("old", details().status(ProjectStatus.ARCHIVED).build()));

        // When / Then
        assertThat(service.getProject(Slug.of("old"))).isEqualTo(archived);
    }

    @Test
    void getProject_on_unknown_slug_throws_ProjectNotFoundException() {
        assertThatThrownBy(() -> service.getProject(Slug.of("non-existent")))
                .isInstanceOf(ProjectNotFoundException.class)
                .hasMessage("Project not found: non-existent");
    }

    @Test
    void updateProject_replaces_details_and_updates_updatedAt() {
        // Given
        Project original = repository.save(project("test-slug", details().title("Original Title").build()));

        Instant later = Instant.parse("2026-01-01T11:00:00Z");
        ProjectService serviceWithLaterClock = new ProjectService(repository, Clock.fixed(later, ZoneOffset.UTC), UUID::randomUUID);

        ProjectDetails updatedDetails = details()
                .title("Updated Title")
                .summary("Updated Summary")
                .description("Updated Description")
                .techStack("Java", "Spring")
                .status(ProjectStatus.IN_PROGRESS)
                .featured(true)
                .sortOrder(5)
                .build();

        // When
        Project result = serviceWithLaterClock.updateProject(Slug.of("test-slug"), updatedDetails, original.version());

        // Then
        assertThat(result.id()).isEqualTo(original.id());
        assertThat(result.slug().value()).isEqualTo("test-slug");
        assertThat(result.details()).isEqualTo(updatedDetails);
        assertThat(result.createdAt()).isEqualTo(NOW);
        assertThat(result.updatedAt()).isEqualTo(later);
    }

    @Test
    void updateProject_with_current_version_succeeds_and_increments_the_version() {
        // Given
        Project original = repository.save(project("test-slug"));

        // When
        Project result = service.updateProject(Slug.of("test-slug"), details().title("New").build(), 0);

        // Then
        assertThat(original.version()).isZero();
        assertThat(result.version()).isEqualTo(1L);
        assertThat(result.details().title()).isEqualTo("New");
    }

    @Test
    void updateProject_with_stale_version_throws_ProjectVersionConflictException() {
        // Given: version 0 has already been updated to version 1
        repository.save(project("test-slug", details().title("Original").build()));
        service.updateProject(Slug.of("test-slug"), details().title("First change").build(), 0);

        // When / Then
        assertThatThrownBy(() -> service.updateProject(Slug.of("test-slug"), details().title("Second change").build(), 0))
                .isInstanceOf(ProjectVersionConflictException.class)
                .hasMessage("Version conflict for project test-slug: expected version 0, current version 1");
        assertThat(repository.findBySlug(Slug.of("test-slug"))).get()
                .extracting(p -> p.details().title()).isEqualTo("First change");
    }

    @Test
    void updateProject_on_unknown_slug_throws_ProjectNotFoundException() {
        assertThatThrownBy(() -> service.updateProject(Slug.of("non-existent"), details().build(), 0))
                .isInstanceOf(ProjectNotFoundException.class)
                .hasMessage("Project not found: non-existent");
    }

    @Test
    void deleteProject_removes_the_project() {
        // Given
        repository.save(project("test-slug"));

        // When
        service.deleteProject(Slug.of("test-slug"));

        // Then
        assertThat(repository.findBySlug(Slug.of("test-slug"))).isEmpty();
    }

    @Test
    void deleteProject_on_unknown_slug_throws_ProjectNotFoundException() {
        assertThatThrownBy(() -> service.deleteProject(Slug.of("non-existent")))
                .isInstanceOf(ProjectNotFoundException.class)
                .hasMessage("Project not found: non-existent");
    }

    @Test
    void listAllProjects_includes_ARCHIVED_projects_and_is_sorted_by_DISPLAY_ORDER() {
        // Given
        repository.save(project("alpha", details().title("Alpha").sortOrder(2).build()));
        repository.save(project("beta", details().title("Beta").status(ProjectStatus.ARCHIVED).sortOrder(0).build()));
        repository.save(project("gamma", details().title("Gamma").featured(true).sortOrder(9).build()));

        // When
        List<Project> result = service.listAllProjects();

        // Then: featured first, then sortOrder ascending
        assertThat(result).extracting(p -> p.slug().value()).containsExactly("gamma", "beta", "alpha");
    }
}
