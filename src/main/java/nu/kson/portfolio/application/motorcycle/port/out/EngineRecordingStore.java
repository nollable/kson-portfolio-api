package nu.kson.portfolio.application.motorcycle.port.out;

import nu.kson.portfolio.domain.motorcycle.EngineRecording;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EngineRecordingStore {
    /** By name. */
    List<EngineRecording> findAll();

    Optional<EngineRecording> findById(UUID id);

    void add(EngineRecording recording, Instant at);

    /** Increments the version. False when it is gone, or has another version than {@code recording}. */
    boolean update(EngineRecording recording, Instant at);

    /** The motorcycles that had it go back to their simple sound. */
    void delete(UUID id);
}
