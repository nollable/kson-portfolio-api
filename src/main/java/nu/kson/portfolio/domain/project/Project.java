package nu.kson.portfolio.domain.project;

import nu.kson.portfolio.domain.DomainValidationException;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

public record Project(UUID id, Slug slug, ProjectDetails details, Instant createdAt, Instant updatedAt) {
    
    public Project {
        if (id == null) {
            throw new DomainValidationException("id", "Project id must not be null");
        }
        if (slug == null) {
            throw new DomainValidationException("slug", "Project slug must not be null");
        }
        if (details == null) {
            throw new DomainValidationException("details", "Project details must not be null");
        }
        if (createdAt == null) {
            throw new DomainValidationException("createdAt", "Project created at must not be null");
        }
        if (updatedAt == null) {
            throw new DomainValidationException("updatedAt", "Project updated at must not be null");
        }
        if (updatedAt.isBefore(createdAt)) {
            throw new DomainValidationException("updatedAt", "Project updated at must not be before created at");
        }
    }
    
    public static Project create(UUID id, Slug slug, ProjectDetails details, Instant now) {
        return new Project(id, slug, details, now, now);
    }
    
    public Project update(ProjectDetails newDetails, Instant now) {
        return new Project(this.id, this.slug, newDetails, this.createdAt, now);
    }
    
    public boolean isPubliclyVisible() {
        return details.status() != ProjectStatus.ARCHIVED;
    }
    
    public static final Comparator<Project> DISPLAY_ORDER = Comparator
            .comparing(Project::isFeatured, Comparator.reverseOrder())
            .thenComparing(Project::sortOrder)
            .thenComparing(Project::title, Comparator.nullsLast(Comparator.naturalOrder()));
    
    private boolean isFeatured() {
        return details.featured();
    }
    
    private int sortOrder() {
        return details.sortOrder();
    }
    
    private String title() {
        return details.title();
    }
}
