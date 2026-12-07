package nu.kson.portfolio.application.project;

import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.*;
import nu.kson.portfolio.support.InMemoryProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProjectServiceAdminTest {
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
    void createProject_uses_id_from_supplier_and_clock_time() {
        // Given
        UUID expectedId = UUID.fromString("305829ca-8a87-4cb8-9177-b29ad9c87a09");
        ProjectRepository repository = new InMemoryProjectRepository();
        ProjectService serviceWithFixedId = new ProjectService(repository, FIXED_CLOCK, () -> expectedId);
        ProjectDetails details = new ProjectDetails("Title", "Summary", "Description", List.of(), null, null, 
                ProjectStatus.ACTIVE, false, 0);
        
        // When
        Project result = serviceWithFixedId.createProject(Slug.of("test-slug"), details);
        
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
        Project project = Project.create(UUID.randomUUID(), Slug.of("existing-slug"), 
                new ProjectDetails("Title", "Summary", "Description", List.of(), null, null, 
                        ProjectStatus.ACTIVE, false, 0), NOW);
        repository.save(project);
        
        ProjectDetails details = new ProjectDetails("New Title", "New Summary", "New Description", List.of(), null, null, 
                ProjectStatus.ACTIVE, false, 0);
        
        // When/Then
        assertThatThrownBy(() -> service.createProject(Slug.of("existing-slug"), details))
                .isInstanceOf(SlugAlreadyExistsException.class)
                .hasMessage("Slug already exists: existing-slug");
        
        // Then repository is unchanged
        assertThat(repository.findBySlug(Slug.of("existing-slug"))).isPresent();
    }

    @Test
    void updateProject_replaces_details_and_updates_updatedAt() {
        // Given
        Project original = Project.create(UUID.randomUUID(), Slug.of("test-slug"), 
                new ProjectDetails("Original Title", "Original Summary", "Original Description", List.of(), null, null, 
                        ProjectStatus.ACTIVE, false, 0), NOW);
        repository.save(original);
        
        Instant later = Instant.parse("2026-01-01T11:00:00Z");
        Clock laterClock = Clock.fixed(later, java.time.ZoneId.systemDefault());
        ProjectService serviceWithLaterClock = new ProjectService(repository, laterClock, UUID::randomUUID);
        
        ProjectDetails updatedDetails = new ProjectDetails("Updated Title", "Updated Summary", "Updated Description", 
                List.of("Java", "Spring"), null, null, ProjectStatus.IN_PROGRESS, true, 5);
        
        // When
        Project result = serviceWithLaterClock.updateProject(Slug.of("test-slug"), updatedDetails);
        
        // Then
        assertThat(result.id()).isEqualTo(original.id());
        assertThat(result.slug().value()).isEqualTo("test-slug");
        assertThat(result.details().title()).isEqualTo("Updated Title");
        assertThat(result.details().summary()).isEqualTo("Updated Summary");
        assertThat(result.details().description()).isEqualTo("Updated Description");
        assertThat(result.details().techStack()).containsExactly("Java", "Spring");
        assertThat(result.details().status()).isEqualTo(ProjectStatus.IN_PROGRESS);
        assertThat(result.details().featured()).isTrue();
        assertThat(result.details().sortOrder()).isEqualTo(5);
        assertThat(result.createdAt()).isEqualTo(NOW);
        assertThat(result.updatedAt()).isEqualTo(later);
    }

    @Test
    void updateProject_on_unknown_slug_throws_ProjectNotFoundException() {
        // Given
        ProjectDetails details = new ProjectDetails("Title", "Summary", "Description", List.of(), null, null, 
                ProjectStatus.ACTIVE, false, 0);
        
        // When/Then
        assertThatThrownBy(() -> service.updateProject(Slug.of("non-existent"), details))
                .isInstanceOf(ProjectNotFoundException.class)
                .hasMessage("Project not found: non-existent");
    }

    @Test
    void deleteProject_removes_the_project() {
        // Given
        Project project = Project.create(UUID.randomUUID(), Slug.of("test-slug"), 
                new ProjectDetails("Title", "Summary", "Description", List.of(), null, null, 
                        ProjectStatus.ACTIVE, false, 0), NOW);
        repository.save(project);
        
        // When
        service.deleteProject(Slug.of("test-slug"));
        
        // Then
        assertThat(repository.findBySlug(Slug.of("test-slug"))).isEmpty();
    }

    @Test
    void deleteProject_on_unknown_slug_throws_ProjectNotFoundException() {
        // When/Then
        assertThatThrownBy(() -> service.deleteProject(Slug.of("non-existent")))
                .isInstanceOf(ProjectNotFoundException.class)
                .hasMessage("Project not found: non-existent");
    }

    @Test
    void listAllProjects_includes_ARCHIVED_projects_and_is_sorted_by_DISPLAY_ORDER() {
        // Given
        Project project1 = Project.create(UUID.randomUUID(), Slug.of("alpha"), 
                new ProjectDetails("Alpha", "Summary", "Description", List.of(), null, null, 
                        ProjectStatus.ACTIVE, false, 2), NOW);
        Project project2 = Project.create(UUID.randomUUID(), Slug.of("beta"), 
                new ProjectDetails("Beta", "Summary", "Description", List.of(), null, null, 
                        ProjectStatus.ARCHIVED, false, 0), NOW);
        Project project3 = Project.create(UUID.randomUUID(), Slug.of("gamma"), 
                new ProjectDetails("Gamma", "Summary", "Description", List.of(), null, null, 
                        ProjectStatus.ACTIVE, true, 9), NOW);
        
        repository.save(project1);
        repository.save(project2);
        repository.save(project3);

        // When
        List<Project> result = service.listAllProjects();

        // Then
        assertThat(result).hasSize(3);
        assertThat(result.get(0).slug().value()).isEqualTo("gamma"); // featured first
        assertThat(result.get(1).slug().value()).isEqualTo("beta");  // then sortOrder ascending
        assertThat(result.get(2).slug().value()).isEqualTo("alpha"); // then sortOrder ascending
    }
}
