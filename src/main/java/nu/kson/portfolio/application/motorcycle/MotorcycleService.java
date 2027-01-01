package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleQueryUseCase;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.LatestLogEntry;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.project.Slug;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

public class MotorcycleService implements MotorcycleQueryUseCase {

    static final int MAX_LOG_ENTRIES = 10;

    private final MotorcycleReader reader;

    public MotorcycleService(MotorcycleReader reader) {
        this.reader = reader;
    }

    @Override
    public List<GarageMotorcycle> listPublicMotorcycles() {
        return reader.findAll().stream()
                .filter(g -> g.motorcycle().isPubliclyVisible())
                .sorted(Comparator.comparing(GarageMotorcycle::motorcycle, Motorcycle.DISPLAY_ORDER))
                .toList();
    }

    @Override
    public MotorcycleProfile getPublicMotorcycle(Slug slug) {
        return reader.findBySlug(slug)
                .filter(p -> p.motorcycle().isPubliclyVisible())
                .map(MotorcycleProfile::withoutHiddenImages)
                .orElseThrow(() -> new MotorcycleNotFoundException(slug));
    }

    @Override
    public List<LatestLogEntry> latestPublicLogEntries(int limit) {
        List<UUID> visible = listPublicMotorcycles().stream().map(g -> g.motorcycle().id()).toList();
        return reader.latestLogEntries(visible, Math.max(1, Math.min(MAX_LOG_ENTRIES, limit)));
    }
}
