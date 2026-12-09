package nu.kson.portfolio.application.project;

import nu.kson.portfolio.domain.project.Slug;

/**
 * The client (or a concurrent request) based its change on a version that is no longer current.
 * {@code currentVersion} is {@code null} when the conflict is detected by the database and the
 * current version is not known.
 */
public class ProjectVersionConflictException extends RuntimeException {
    private final Slug slug;
    private final Long expectedVersion;
    private final Long currentVersion;

    public ProjectVersionConflictException(Slug slug, Long expectedVersion, Long currentVersion) {
        super(message(slug, expectedVersion, currentVersion));
        this.slug = slug;
        this.expectedVersion = expectedVersion;
        this.currentVersion = currentVersion;
    }

    private static String message(Slug slug, Long expectedVersion, Long currentVersion) {
        String message = "Version conflict for project " + slug.value() + ": expected version " + expectedVersion;
        return currentVersion == null ? message : message + ", current version " + currentVersion;
    }

    public Slug getSlug() {
        return slug;
    }

    public Long getExpectedVersion() {
        return expectedVersion;
    }

    public Long getCurrentVersion() {
        return currentVersion;
    }
}
