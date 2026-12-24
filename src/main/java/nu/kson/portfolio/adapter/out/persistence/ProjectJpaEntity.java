package nu.kson.portfolio.adapter.out.persistence;

import jakarta.persistence.*;
import nu.kson.portfolio.domain.project.ProjectStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "project")
public class ProjectJpaEntity {
    @Id
    @Column(name = "id")
    private UUID id;

    @Column(name = "slug")
    private String slug;

    @Column(name = "title")
    private String title;

    @Column(name = "summary")
    private String summary;

    @Column(name = "description")
    private String description;

    @Column(name = "summary_en")
    private String summaryEn;

    @Column(name = "description_en")
    private String descriptionEn;

    @Column(name = "tech_stack", columnDefinition = "text[]")
    private List<String> techStack;

    @Column(name = "repo_url")
    private String repoUrl;

    @Column(name = "demo_url")
    private String demoUrl;

    @Column(name = "image_url")
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private ProjectStatus status;

    @Column(name = "featured")
    private boolean featured;

    @Column(name = "sort_order")
    private int sortOrder;

    @Column(name = "created_at")
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    /** {@code null} tells Spring Data the entity is new, so save() runs persist (one INSERT) instead of merge. */
    @Version
    @Column(name = "version")
    private Long version;

    // Protected no-arg constructor required by JPA
    protected ProjectJpaEntity() {
    }

    public ProjectJpaEntity(UUID id, String slug, String title, String summary, String description,
                            List<String> techStack, String repoUrl, String demoUrl, ProjectStatus status,
                            boolean featured, int sortOrder, Instant createdAt, Instant updatedAt, Long version,
                            String imageUrl, String summaryEn, String descriptionEn) {
        this.id = id;
        this.slug = slug;
        this.title = title;
        this.summary = summary;
        this.description = description;
        this.techStack = techStack;
        this.repoUrl = repoUrl;
        this.demoUrl = demoUrl;
        this.status = status;
        this.featured = featured;
        this.sortOrder = sortOrder;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.version = version;
        this.imageUrl = imageUrl;
        this.summaryEn = summaryEn;
        this.descriptionEn = descriptionEn;
    }

    // Getters
    public UUID getId() {
        return id;
    }

    public String getSlug() {
        return slug;
    }

    public String getTitle() {
        return title;
    }

    public String getSummary() {
        return summary;
    }

    public String getDescription() {
        return description;
    }

    public String getSummaryEn() {
        return summaryEn;
    }

    public String getDescriptionEn() {
        return descriptionEn;
    }

    public List<String> getTechStack() {
        return techStack;
    }

    public String getRepoUrl() {
        return repoUrl;
    }

    public String getDemoUrl() {
        return demoUrl;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public ProjectStatus getStatus() {
        return status;
    }

    public boolean isFeatured() {
        return featured;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Long getVersion() {
        return version;
    }
}
