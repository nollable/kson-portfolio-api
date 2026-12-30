package nu.kson.portfolio.application.motorcycle.port.out;

import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.LatestLogEntry;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.project.Slug;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Reads everything, hidden motorcycles included. The application decides what is public. */
public interface MotorcycleReader {
    /** In no particular order. */
    List<GarageMotorcycle> findAll();

    Optional<MotorcycleProfile> findBySlug(Slug slug);

    /** Newest first, only from the given motorcycles. */
    List<LatestLogEntry> latestLogEntries(Collection<UUID> motorcycleIds, int limit);
}
