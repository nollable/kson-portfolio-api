package nu.kson.portfolio.application.project;

import nu.kson.portfolio.domain.project.Slug;

public class ProjectNotFoundException extends RuntimeException {
    private final Slug slug;

    public ProjectNotFoundException(Slug slug) {
        super("Project not found: " + slug.value());
        this.slug = slug;
    }

    public Slug getSlug() {
        return slug;
    }
}
