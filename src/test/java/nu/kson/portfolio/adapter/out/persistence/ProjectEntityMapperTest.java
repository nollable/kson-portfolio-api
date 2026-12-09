package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

public class ProjectEntityMapperTest {
    
    @Test
    public void domainToEntityToDomainGivesEqualProjectIncludingVersion() {
        // Given
        UUID id = UUID.randomUUID();
        Slug slug = new Slug("test-slug");
        ProjectDetails details = new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of("Java", "Spring"),
                URI.create("https://github.com/test/repo"),
                URI.create("https://demo.test.com"),
                ProjectStatus.ACTIVE,
                true,
                10
        );
        Instant now = Instant.parse("2026-01-01T10:00:00Z");
        
        Project originalProject = new Project(id, slug, details, now, now, 3L);
        
        // When
        ProjectJpaEntity entity = ProjectEntityMapper.toEntity(originalProject);
        Project resultProject = ProjectEntityMapper.toDomain(entity);
        
        // Then
        assertThat(resultProject).usingRecursiveComparison().isEqualTo(originalProject);
    }
    
    @Test
    public void nullRepoUrlAndDemoUrlStayNullBothWays() {
        // Given
        UUID id = UUID.randomUUID();
        Slug slug = new Slug("test-slug");
        ProjectDetails details = new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of("Java", "Spring"),
                null,
                null,
                ProjectStatus.ACTIVE,
                true,
                10
        );
        Instant now = Instant.parse("2026-01-01T10:00:00Z");
        
        Project originalProject = new Project(id, slug, details, now, now, null);
        
        // When
        ProjectJpaEntity entity = ProjectEntityMapper.toEntity(originalProject);
        Project resultProject = ProjectEntityMapper.toDomain(entity);
        
        // Then
        assertThat(resultProject.details().repoUrl()).isNull();
        assertThat(resultProject.details().demoUrl()).isNull();
    }
    
    @Test
    public void techStackKeepsItsOrder() {
        // Given
        UUID id = UUID.randomUUID();
        Slug slug = new Slug("test-slug");
        ProjectDetails details = new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of("First", "Second", "Third"),
                URI.create("https://github.com/test/repo"),
                URI.create("https://demo.test.com"),
                ProjectStatus.ACTIVE,
                true,
                10
        );
        Instant now = Instant.parse("2026-01-01T10:00:00Z");
        
        Project originalProject = new Project(id, slug, details, now, now, null);
        
        // When
        ProjectJpaEntity entity = ProjectEntityMapper.toEntity(originalProject);
        Project resultProject = ProjectEntityMapper.toDomain(entity);
        
        // Then
        assertThat(resultProject.details().techStack()).containsExactly("First", "Second", "Third");
    }
    
    @Test
    public void statusIsMappedToTheSameEnumValue() {
        // Given
        UUID id = UUID.randomUUID();
        Slug slug = new Slug("test-slug");
        ProjectDetails details = new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of("Java", "Spring"),
                URI.create("https://github.com/test/repo"),
                URI.create("https://demo.test.com"),
                ProjectStatus.IN_PROGRESS,
                true,
                10
        );
        Instant now = Instant.parse("2026-01-01T10:00:00Z");
        
        Project originalProject = new Project(id, slug, details, now, now, null);
        
        // When
        ProjectJpaEntity entity = ProjectEntityMapper.toEntity(originalProject);
        Project resultProject = ProjectEntityMapper.toDomain(entity);
        
        // Then
        assertThat(resultProject.details().status()).isEqualTo(ProjectStatus.IN_PROGRESS);
    }
}
