package nu.kson.portfolio.application.motorcycle;

import java.util.UUID;

/** Someone else changed the recording after it was read. */
public class EngineRecordingVersionConflictException extends RuntimeException {

    public EngineRecordingVersionConflictException(UUID id, long expectedVersion) {
        super("Version conflict for engine recording " + id + ": it has changed since version " + expectedVersion);
    }
}
