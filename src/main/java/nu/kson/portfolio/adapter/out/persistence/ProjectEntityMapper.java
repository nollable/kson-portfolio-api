package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ProjectEntityMapper {

    private ProjectEntityMapper() {
    }
    
    public static ProjectJpaEntity toEntity(Project project) {
        return new ProjectJpaEntity(
                project.id(),
                project.slug().value(),
                project.details().title(),
                project.details().summary(),
                project.details().description(),
                project.details().techStack(),
                project.details().repoUrl() != null ? project.details().repoUrl().toString() : null,
                project.details().demoUrl() != null ? project.details().demoUrl().toString() : null,
                project.details().status(),
                project.details().featured(),
                project.details().sortOrder(),
                project.createdAt(),
                project.updatedAt(),
                project.version(),
                project.details().imageUrl() != null ? project.details().imageUrl().toString() : null,
                project.details().summaryEn(),
                project.details().descriptionEn()
        );
    }
    
    public static Project toDomain(ProjectJpaEntity entity) {
        return new Project(
                entity.getId(),
                new Slug(entity.getSlug()),
                new ProjectDetails(
                        entity.getTitle(),
                        entity.getSummary(),
                        entity.getDescription(),
                        entity.getTechStack(),
                        entity.getRepoUrl() != null ? URI.create(entity.getRepoUrl()) : null,
                        entity.getDemoUrl() != null ? URI.create(entity.getDemoUrl()) : null,
                        entity.getStatus(),
                        entity.isFeatured(),
                        entity.getSortOrder(),
                        entity.getImageUrl() != null ? URI.create(entity.getImageUrl()) : null,
                        entity.getSummaryEn(),
                        entity.getDescriptionEn()
                ),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getVersion()
        );
    }
}
