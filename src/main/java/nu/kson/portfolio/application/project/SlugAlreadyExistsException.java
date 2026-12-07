package nu.kson.portfolio.application.project;

import nu.kson.portfolio.domain.project.Slug;

public class SlugAlreadyExistsException extends RuntimeException {
    private final Slug slug;

    public SlugAlreadyExistsException(Slug slug) {
        super("Slug already exists: " + slug.value());
        this.slug = slug;
    }

    public Slug getSlug() {
        return slug;
    }
}
