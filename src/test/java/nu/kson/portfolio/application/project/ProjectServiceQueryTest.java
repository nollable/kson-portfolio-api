package nu.kson.portfolio.application.project;

import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectStatus;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.InMemoryProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.ZoneOffset;
import java.util.UUID;

import static nu.kson.portfolio.support.TestProjects.NOW;
import static nu.kson.portfolio.support.TestProjects.details;
import static nu.kson.portfolio.support.TestProjects.project;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProjectServiceQueryTest {
    private static final Clock FIXED_CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    private ProjectRepository repository;
    private ProjectService service;

    @BeforeEach
    void setUp() {
        repository = new InMemoryProjectRepository();
        service = new ProjectService(repository, FIXED_CLOCK, UUID::randomUUID);
    }

    @Test
    void listPublicProjects_returns_empty_list_for_empty_repository() {
        assertThat(service.listPublicProjects()).isEmpty();
    }

    @Test
    void listPublicProjects_excludes_HIDDEN_projects() {
        // Given
        repository.save(project("project-1"));
        repository.save(project("project-2", details().status(ProjectStatus.HIDDEN).build()));

        // When / Then
        assertThat(service.listPublicProjects()).extracting(p -> p.slug().value()).containsExactly("project-1");
    }

    @Test
    void listPublicProjects_includes_ARCHIVED_projects_last() {
        // Given
        repository.save(project("old", details().status(ProjectStatus.ARCHIVED).featured(true).build()));
        repository.save(project("new", details().sortOrder(3).build()));

        // When / Then
        assertThat(service.listPublicProjects()).extracting(p -> p.slug().value()).containsExactly("new", "old");
    }

    @Test
    void listPublicProjects_is_sorted_by_DISPLAY_ORDER() {
        // Given
        repository.save(project("project-1", details().sortOrder(2).build()));
        repository.save(project("project-2", details().featured(true).sortOrder(0).build()));
        repository.save(project("project-3", details().sortOrder(1).build()));

        // When / Then: featured first, then sortOrder ascending
        assertThat(service.listPublicProjects()).extracting(p -> p.slug().value())
                .containsExactly("project-2", "project-3", "project-1");
    }

    @Test
    void getPublicProject_returns_the_project() {
        // Given
        Project saved = repository.save(project("test-slug"));

        // When / Then
        assertThat(service.getPublicProject(Slug.of("test-slug"))).isEqualTo(saved);
    }

    @Test
    void getPublicProject_on_unknown_slug_throws_ProjectNotFoundException() {
        assertThatThrownBy(() -> service.getPublicProject(Slug.of("non-existent")))
                .isInstanceOf(ProjectNotFoundException.class)
                .hasMessage("Project not found: non-existent");
    }

    @Test
    void getPublicProject_on_HIDDEN_project_throws_ProjectNotFoundException() {
        // Given
        repository.save(project("hidden-slug", details().status(ProjectStatus.HIDDEN).build()));

        // When/Then
        assertThatThrownBy(() -> service.getPublicProject(Slug.of("hidden-slug")))
                .isInstanceOf(ProjectNotFoundException.class)
                .hasMessage("Project not found: hidden-slug");
    }

    @Test
    void getPublicProject_returns_ARCHIVED_project() {
        // Given
        Project saved = repository.save(project("archived-slug", details().status(ProjectStatus.ARCHIVED).build()));

        // When / Then
        assertThat(service.getPublicProject(Slug.of("archived-slug"))).isEqualTo(saved);
    }
}
