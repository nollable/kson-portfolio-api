package nu.kson.portfolio.domain.project;

import nu.kson.portfolio.domain.DomainValidationException;

import java.time.Instant;
import java.util.Comparator;
import java.util.UUID;

/**
 * @param version optimistic-locking version. {@code null} means the project has not been saved yet.
 *                The database increments it on every save, the domain never does.
 */
public record Project(UUID id, Slug slug, ProjectDetails details, Instant createdAt, Instant updatedAt, Long version) {
    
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
        if (version != null && version < 0) {
            throw new DomainValidationException("version", "Project version must not be negative");
        }
    }
    
    public static Project create(UUID id, Slug slug, ProjectDetails details, Instant now) {
        return new Project(id, slug, details, now, now, null);
    }
    
    public Project update(ProjectDetails newDetails, Instant now) {
        return new Project(this.id, this.slug, newDetails, this.createdAt, now, this.version);
    }
    
    /** HIDDEN is a draft or a project taken down. ARCHIVED is still shown, last and with its own badge. */
    public boolean isPubliclyVisible() {
        return details.status() != ProjectStatus.HIDDEN;
    }
    
    /** Archived last, then featured first, then sort order, then title. */
    public static final Comparator<Project> DISPLAY_ORDER = Comparator
            .comparing(Project::isArchived)
            .thenComparing(Project::isFeatured, Comparator.reverseOrder())
            .thenComparing(Project::sortOrder)
            .thenComparing(Project::title, String.CASE_INSENSITIVE_ORDER);
    
    private boolean isArchived() {
        return details.status() == ProjectStatus.ARCHIVED;
    }
    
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
