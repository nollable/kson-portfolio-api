package nu.kson.portfolio.application.motorcycle.port.in;

import nu.kson.portfolio.domain.motorcycle.LogCategory;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.motorcycle.LogImageRole;
import nu.kson.portfolio.domain.project.Slug;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** The build log of one motorcycle, hidden ones included. */
public interface MotorcycleLogAdminUseCase {
    LogEntry addEntry(Slug slug, LogDraft draft);

    /** Throws {@code LogEntryVersionConflictException} when the entry was changed after {@code expectedVersion} was read. */
    LogEntry updateEntry(Slug slug, UUID entryId, LogDraft draft, long expectedVersion);

    void deleteEntry(Slug slug, UUID entryId);

    /** @param images from the gallery of the same motorcycle, in the order they are shown */
    record LogDraft(LocalDate date, LogCategory category, String title, String titleEn, String body, String bodyEn,
                    List<ImageUse> images) {
        public LogDraft {
            images = images == null ? List.of() : List.copyOf(images);
        }
    }

    record ImageUse(UUID imageId, LogImageRole role, boolean thumbnail, String caption, String captionEn) {
    }
}
