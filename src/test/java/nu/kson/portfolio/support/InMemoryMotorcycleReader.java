package nu.kson.portfolio.support;

import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.LatestLogEntry;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.motorcycle.Sprite;
import nu.kson.portfolio.domain.project.Slug;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Behaves like the database: hidden motorcycles are included, and the log comes newest first. */
public class InMemoryMotorcycleReader implements MotorcycleReader {

    private final List<MotorcycleProfile> profiles = new ArrayList<>();

    public void add(Motorcycle motorcycle, LogEntry... log) {
        add(motorcycle, null, List.of(), log);
    }

    public void add(Motorcycle motorcycle, Sprite sprite, List<MotorcycleImage> images, LogEntry... log) {
        profiles.add(new MotorcycleProfile(new GarageMotorcycle(motorcycle, sprite), images,
                List.of(log).stream().sorted(Comparator.comparing(LogEntry::date).reversed()).toList()));
    }

    @Override
    public List<GarageMotorcycle> findAll() {
        return profiles.stream().map(MotorcycleProfile::garage).toList();
    }

    @Override
    public Optional<MotorcycleProfile> findBySlug(Slug slug) {
        return profiles.stream().filter(p -> p.motorcycle().slug().equals(slug)).findFirst();
    }

    @Override
    public List<LatestLogEntry> latestLogEntries(Collection<UUID> motorcycleIds, int limit) {
        return profiles.stream().filter(p -> motorcycleIds.contains(p.motorcycle().id()))
                .flatMap(p -> p.log().stream().map(e -> new LatestLogEntry(e.id(), e.date(), e.title(), e.titleEn(),
                        p.motorcycle().slug(), p.motorcycle().details().name())))
                .sorted(Comparator.comparing(LatestLogEntry::date).reversed())
                .limit(limit).toList();
    }
}
