package nu.kson.portfolio.application.motorcycle;

import java.util.UUID;

/** {@code currentVersion} is null when another request got there first and the database noticed it. */
public class LogEntryVersionConflictException extends RuntimeException {

    private final Long currentVersion;

    public LogEntryVersionConflictException(UUID entryId, long expectedVersion, Long currentVersion) {
        super("Version conflict for log entry " + entryId + ": expected version " + expectedVersion
                + (currentVersion == null ? "" : ", current version " + currentVersion));
        this.currentVersion = currentVersion;
    }

    public Long getCurrentVersion() {
        return currentVersion;
    }
}
