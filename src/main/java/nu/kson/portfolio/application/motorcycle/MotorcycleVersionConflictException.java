package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.domain.project.Slug;

/** The change was based on a version that is no longer current. Nothing was saved. */
public class MotorcycleVersionConflictException extends RuntimeException {

    private final Long currentVersion;

    /** @param currentVersion null when the database found the conflict, and the version is not known */
    public MotorcycleVersionConflictException(Slug slug, long expectedVersion, Long currentVersion) {
        super("Version conflict for motorcycle " + slug.value() + ": expected version " + expectedVersion
                + (currentVersion == null ? "" : ", current version " + currentVersion));
        this.currentVersion = currentVersion;
    }

    public Long getCurrentVersion() {
        return currentVersion;
    }
}
