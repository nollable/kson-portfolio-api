package nu.kson.portfolio.application.site;

/** The change was based on an older draft than the current one, for example from another tab. */
public class SiteDraftConflictException extends RuntimeException {
    private final long currentVersion;

    public SiteDraftConflictException(long expectedVersion, long currentVersion) {
        super("Version conflict for the site draft: expected version " + expectedVersion + ", current version " + currentVersion);
        this.currentVersion = currentVersion;
    }

    public long getCurrentVersion() {
        return currentVersion;
    }
}
