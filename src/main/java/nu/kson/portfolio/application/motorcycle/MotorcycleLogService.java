package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleLogAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleLogStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.motorcycle.LogImage;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.project.Slug;

import java.time.Clock;
import java.util.UUID;
import java.util.function.Supplier;

public class MotorcycleLogService implements MotorcycleLogAdminUseCase {

    private final MotorcycleReader reader;
    private final MotorcycleLogStore log;
    private final Clock clock;
    private final Supplier<UUID> idGenerator;

    public MotorcycleLogService(MotorcycleReader reader, MotorcycleLogStore log, Clock clock, Supplier<UUID> idGenerator) {
        this.reader = reader;
        this.log = log;
        this.clock = clock;
        this.idGenerator = idGenerator;
    }

    @Override
    public LogEntry addEntry(Slug slug, LogDraft draft) {
        MotorcycleProfile profile = profile(slug);
        LogEntry entry = entry(idGenerator.get(), draft, profile, 0);
        log.add(profile.motorcycle().id(), entry, clock.instant());
        return entry;
    }

    @Override
    public LogEntry updateEntry(Slug slug, UUID entryId, LogDraft draft, long expectedVersion) {
        MotorcycleProfile profile = profile(slug);
        LogEntry existing = profile.log().stream().filter(e -> e.id().equals(entryId)).findFirst()
                .orElseThrow(() -> MotorcyclePartNotFoundException.logEntry(slug, entryId));
        if (existing.version() != expectedVersion) {
            throw new LogEntryVersionConflictException(entryId, expectedVersion, existing.version());
        }
        if (!log.update(profile.motorcycle().id(), entry(entryId, draft, profile, expectedVersion), clock.instant())) {
            throw new LogEntryVersionConflictException(entryId, expectedVersion, null);
        }
        return entry(entryId, draft, profile, expectedVersion + 1);
    }

    @Override
    public void deleteEntry(Slug slug, UUID entryId) {
        if (!log.delete(profile(slug).motorcycle().id(), entryId)) {
            throw MotorcyclePartNotFoundException.logEntry(slug, entryId);
        }
    }

    private MotorcycleProfile profile(Slug slug) {
        return reader.findBySlug(slug).orElseThrow(() -> new MotorcycleNotFoundException(slug));
    }

    private static LogEntry entry(UUID id, LogDraft draft, MotorcycleProfile profile, long version) {
        return new LogEntry(id, draft.date(), draft.category(), draft.title(), draft.titleEn(), draft.body(),
                draft.bodyEn(), draft.images().stream().map(use -> logImage(use, profile)).toList(), version);
    }

    private static LogImage logImage(ImageUse use, MotorcycleProfile profile) {
        return profile.images().stream().filter(i -> i.id().equals(use.imageId())).findFirst()
                .map(image -> new LogImage(image, use.role(), use.thumbnail(), use.caption(), use.captionEn()))
                .orElseThrow(() -> new DomainValidationException("images",
                        "The image is not in the gallery of this motorcycle: " + use.imageId()));
    }
}
