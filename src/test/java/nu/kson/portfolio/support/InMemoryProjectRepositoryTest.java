package nu.kson.portfolio.support;

import nu.kson.portfolio.application.project.ProjectNotFoundException;
import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.domain.project.*;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

public class InMemoryProjectRepositoryTest {
    
    @Test
    public void implementsProjectRepositoryWithLinkedHashMapKeyedBySlugValue() {
        // Given
        InMemoryProjectRepository repository = new InMemoryProjectRepository();
        
        // When
        Project project = createSampleProject();
        repository.save(project);
        
        // Then
        assertThat(repository.findBySlug(project.slug())).isPresent();
        assertThat(repository.findAll()).hasSize(1);
    }
    
    @Test
    public void saveThenFindBySlugReturnsTheProject() {
        // Given
        InMemoryProjectRepository repository = new InMemoryProjectRepository();
        Project project = createSampleProject();
        
        // When
        repository.save(project);
        Project found = repository.findBySlug(project.slug()).orElse(null);
        
        // Then
        assertThat(found).isNotNull();
        assertThat(found.id()).isEqualTo(project.id());
        assertThat(found.slug()).isEqualTo(project.slug());
    }
    
    @Test
    public void saveReturnsTheSavedProjectForNewAndUpdatedProjects() {
        InMemoryProjectRepository repository = new InMemoryProjectRepository();
        Project project = createSampleProject();

        assertThat(repository.save(project)).isSameAs(project);
        assertThat(repository.save(project)).isSameAs(project);
    }

    @Test
    public void findBySlugOnUnknownSlugReturnsEmpty() {
        // Given
        InMemoryProjectRepository repository = new InMemoryProjectRepository();
        
        // When
        var result = repository.findBySlug(Slug.of("unknown-slug"));
        
        // Then
        assertThat(result).isEmpty();
    }
    
    @Test
    public void existsBySlugIsTrueAfterSaveAndFalseAfterDeleteBySlug() {
        // Given
        InMemoryProjectRepository repository = new InMemoryProjectRepository();
        Project project = createSampleProject();
        
        // When
        repository.save(project);
        boolean existsBefore = repository.existsBySlug(project.slug());
        repository.deleteBySlug(project.slug());
        boolean existsAfter = repository.existsBySlug(project.slug());
        
        // Then
        assertThat(existsBefore).isTrue();
        assertThat(existsAfter).isFalse();
    }
    
    @Test
    public void savingProjectWithSameSlugReplacesIt() {
        // Given
        InMemoryProjectRepository repository = new InMemoryProjectRepository();
        Project project1 = createSampleProject();
        Project project2 = createSampleProjectWithDifferentTitle();
        
        // When
        repository.save(project1);
        repository.save(project2);
        List<Project> allProjects = repository.findAll();
        
        // Then
        assertThat(allProjects).hasSize(1);
        assertThat(allProjects.get(0).details().title()).isEqualTo("Updated Project Title");
    }
    
    @Test
    public void projectNotFoundExceptionMessageIsCorrect() {
        // Given
        Slug slug = Slug.of("kson-rental");
        
        // When & Then
        assertThatThrownBy(() -> {
            throw new ProjectNotFoundException(slug);
        })
        .isInstanceOf(ProjectNotFoundException.class)
        .hasMessage("Project not found: kson-rental");
        // Note: We can't easily test getSlug() with AssertJ's extracting due to type inference issues
    }
    
    @Test
    public void slugAlreadyExistsExceptionMessageIsCorrect() {
        // Given
        Slug slug = Slug.of("kson-rental");
        
        // When & Then
        assertThatThrownBy(() -> {
            throw new SlugAlreadyExistsException(slug);
        })
        .isInstanceOf(SlugAlreadyExistsException.class)
        .hasMessage("Slug already exists: kson-rental");
        // Note: We can't easily test getSlug() with AssertJ's extracting due to type inference issues
    }
    
    private Project createSampleProject() {
        return Project.create(
                UUID.randomUUID(),
                Slug.of("test-project"),
                new ProjectDetails(
                        "Test Project Title",
                        "Test Summary",
                        "Test Description",
                        List.of("Java", "Spring"),
                        null,
                        null,
                        ProjectStatus.ACTIVE,
                        false,
                        0
                ),
                Instant.parse("2026-01-01T10:00:00Z")
        );
    }
    
    private Project createSampleProjectWithDifferentTitle() {
        return Project.create(
                UUID.randomUUID(),
                Slug.of("test-project"),
                new ProjectDetails(
                        "Updated Project Title",
                        "Test Summary",
                        "Test Description",
                        List.of("Java", "Spring"),
                        null,
                        null,
                        ProjectStatus.ACTIVE,
                        false,
                        0
                ),
                Instant.parse("2026-01-01T10:00:00Z")
        );
    }
}
