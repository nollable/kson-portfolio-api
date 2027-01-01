package nu.kson.portfolio.application.homelab;

/** The change was based on a version that is no longer current. Nothing was saved. */
public class MachineVersionConflictException extends RuntimeException {

    private final Long currentVersion;

    /** @param currentVersion null when the database found the conflict, and the version is not known */
    public MachineVersionConflictException(String id, long expectedVersion, Long currentVersion) {
        super("Version conflict for machine " + id + ": expected version " + expectedVersion
                + (currentVersion == null ? "" : ", current version " + currentVersion));
        this.currentVersion = currentVersion;
    }

    public Long getCurrentVersion() {
        return currentVersion;
    }
}
