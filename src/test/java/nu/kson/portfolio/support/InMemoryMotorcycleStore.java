package nu.kson.portfolio.support;

import nu.kson.portfolio.application.motorcycle.MotorcycleVersionConflictException;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleWriter;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.LatestLogEntry;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.project.Slug;

import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;

/** Behaves like the database: a new motorcycle gets version 0, and every update increments it. */
public class InMemoryMotorcycleStore implements MotorcycleReader, MotorcycleWriter {

    private final Map<Slug, MotorcycleProfile> profiles = new LinkedHashMap<>();
    /** The order given to {@link #saveOrder}, or null when nothing was saved. */
    public List<Slug> savedOrder;
    /** The floor given to {@link #saveSpots}, or null when nothing was saved. */
    public Map<GarageSpot, Slug> savedSpots;
    /** Thrown by {@link #delete} when set. */
    public RuntimeException deleteFailure;

    public void add(MotorcycleProfile profile) {
        profiles.put(profile.motorcycle().slug(), profile);
    }

    @Override
    public List<GarageMotorcycle> findAll() {
        return profiles.values().stream().map(MotorcycleProfile::garage).toList();
    }

    @Override
    public Optional<MotorcycleProfile> findBySlug(Slug slug) {
        return Optional.ofNullable(profiles.get(slug));
    }

    @Override
    public List<LatestLogEntry> latestLogEntries(Collection<UUID> motorcycleIds, int limit) {
        throw new UnsupportedOperationException();
    }

    @Override
    public void insert(Motorcycle m) {
        add(new MotorcycleProfile(new GarageMotorcycle(withVersion(m, 0), null), List.of(), List.of()));
    }

    @Override
    public void update(Motorcycle m) {
        MotorcycleProfile stored = profiles.get(m.slug());
        if (!stored.motorcycle().version().equals(m.version())) {
            throw new MotorcycleVersionConflictException(m.slug(), m.version(), null);
        }
        add(new MotorcycleProfile(new GarageMotorcycle(withVersion(m, m.version() + 1), stored.garage().sprite()),
                stored.images(), stored.log()));
    }

    @Override
    public List<String> delete(Slug slug) {
        if (deleteFailure != null) {
            throw deleteFailure;
        }
        MotorcycleProfile gone = profiles.remove(slug);
        Stream<String> sprite = gone.garage().sprite() == null ? Stream.of() : Stream.of(gone.garage().sprite().imageUrl());
        return Stream.concat(gone.images().stream().map(MotorcycleImage::imageUrl), sprite).toList();
    }

    @Override
    public void saveOrder(List<Slug> slugs) {
        savedOrder = slugs;
    }

    @Override
    public void saveSpots(Map<GarageSpot, Slug> spots, Instant at) {
        savedSpots = spots;
    }

    public static Motorcycle withVersion(Motorcycle m, long version) {
        return new Motorcycle(m.id(), m.slug(), m.details(), m.createdAt(), m.updatedAt(), version);
    }
}
