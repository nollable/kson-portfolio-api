package nu.kson.portfolio.application.motorcycle.port.out;

import nu.kson.portfolio.domain.motorcycle.SoundClip;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SoundStore {
    /** By name. */
    List<SoundClip> findAll();

    Optional<SoundClip> findById(UUID id);

    void add(SoundClip recording, Instant at);

    /** Increments the version. False when it is gone, or has another version than {@code recording}. */
    boolean update(SoundClip recording, Instant at);

    /** The motorcycles that had it go back to their simple sound. */
    void delete(UUID id);
}
