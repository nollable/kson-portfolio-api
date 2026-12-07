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
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProjectServiceQueryTest {
    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");
    private static final Clock FIXED_CLOCK = Clock.fixed(NOW, java.time.ZoneId.systemDefault());

    private ProjectRepository repository;
    private ProjectService service;

    @BeforeEach
    void setUp() {
        repository = new InMemoryProjectRepository();
        service = new ProjectService(repository, FIXED_CLOCK, UUID::randomUUID);
    }

    @Test
    void listPublicProjects_returns_empty_list_for_empty_repository() {
        List<Project> result = service.listPublicProjects();
        
        assertThat(result).isEmpty();
    }

    @Test
    void listPublicProjects_excludes_ARCHIVED_projects() {
        // Given
        Project project1 = Project.create(UUID.randomUUID(), Slug.of("project-1"), 
                new ProjectDetails("Title 1", "Summary 1", "Description 1", List.of(), null, null, 
                        ProjectStatus.ACTIVE, false, 0), NOW);
        Project project2 = Project.create(UUID.randomUUID(), Slug.of("project-2"), 
                new ProjectDetails("Title 2", "Summary 2", "Description 2", List.of(), null, null, 
                        ProjectStatus.ARCHIVED, false, 0), NOW);
        
        repository.save(project1);
        repository.save(project2);

        // When
        List<Project> result = service.listPublicProjects();

        // Then
        assertThat(result).hasSize(1);
        assertThat(result.get(0).slug().value()).isEqualTo("project-1");
    }

    @Test
    void listPublicProjects_is_sorted_by_DISPLAY_ORDER() {
        // Given
        Project project1 = Project.create(UUID.randomUUID(), Slug.of("project-1"), 
                new ProjectDetails("Title 1", "Summary 1", "Description 1", List.of(), null, null, 
                        ProjectStatus.ACTIVE, false, 2), NOW);
        Project project2 = Project.create(UUID.randomUUID(), Slug.of("project-2"), 
                new ProjectDetails("Title 2", "Summary 2", "Description 2", List.of(), null, null, 
                        ProjectStatus.ACTIVE, true, 0), NOW);
        Project project3 = Project.create(UUID.randomUUID(), Slug.of("project-3"), 
                new ProjectDetails("Title 3", "Summary 3", "Description 3", List.of(), null, null, 
                        ProjectStatus.ACTIVE, false, 1), NOW);
        
        repository.save(project1);
        repository.save(project2);
        repository.save(project3);

        // When
        List<Project> result = service.listPublicProjects();

        // Then
        assertThat(result).hasSize(3);
        assertThat(result.get(0).slug().value()).isEqualTo("project-2"); // featured first
        assertThat(result.get(1).slug().value()).isEqualTo("project-3"); // then sortOrder ascending
        assertThat(result.get(2).slug().value()).isEqualTo("project-1"); // then sortOrder ascending
    }

    @Test
    void getPublicProject_returns_the_project() {
        // Given
        Project project = Project.create(UUID.randomUUID(), Slug.of("test-slug"), 
                new ProjectDetails("Title", "Summary", "Description", List.of(), null, null, 
                        ProjectStatus.ACTIVE, false, 0), NOW);
        repository.save(project);

        // When
        Project result = service.getPublicProject(Slug.of("test-slug"));

        // Then
        assertThat(result).isSameAs(project);
    }

    @Test
    void getPublicProject_on_unknown_slug_throws_ProjectNotFoundException() {
        // When/Then
        assertThatThrownBy(() -> service.getPublicProject(Slug.of("non-existent")))
                .isInstanceOf(ProjectNotFoundException.class)
                .hasMessage("Project not found: non-existent");
    }

    @Test
    void getPublicProject_on_ARCHIVED_project_throws_ProjectNotFoundException() {
        // Given
        Project project = Project.create(UUID.randomUUID(), Slug.of("archived-slug"), 
                new ProjectDetails("Title", "Summary", "Description", List.of(), null, null, 
                        ProjectStatus.ARCHIVED, false, 0), NOW);
        repository.save(project);

        // When/Then
        assertThatThrownBy(() -> service.getPublicProject(Slug.of("archived-slug")))
                .isInstanceOf(ProjectNotFoundException.class)
                .hasMessage("Project not found: archived-slug");
    }
}
