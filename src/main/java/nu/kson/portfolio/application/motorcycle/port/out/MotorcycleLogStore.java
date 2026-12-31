package nu.kson.portfolio.application.motorcycle.port.out;

import nu.kson.portfolio.domain.motorcycle.LogEntry;

import java.time.Instant;
import java.util.UUID;

/** Every method is one transaction, which is finished when the method returns. */
public interface MotorcycleLogStore {
    void add(UUID motorcycleId, LogEntry entry, Instant at);

    /** Saves only if the stored version is still {@code entry.version()}, and then increments it. False otherwise. */
    boolean update(UUID motorcycleId, LogEntry entry, Instant at);

    /** False when the motorcycle has no such entry. */
    boolean delete(UUID motorcycleId, UUID entryId);
}
