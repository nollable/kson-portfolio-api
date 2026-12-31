package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.project.Slug;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.UUID;

/**
 * @param version optimistic-locking version. {@code null} means the motorcycle has not been saved yet.
 *                The database increments it on every save, the domain never does.
 */
public record Motorcycle(UUID id, Slug slug, MotorcycleDetails details, Instant createdAt, Instant updatedAt, Long version) {

    /** Those in the garage in their own order, then the sold ones: latest sale first, unknown year last. */
    public static final Comparator<Motorcycle> DISPLAY_ORDER = Comparator
            .comparing(Motorcycle::isSold)
            .thenComparing(m -> m.details().soldYear(), Comparator.nullsLast(Comparator.reverseOrder()))
            .thenComparing(m -> m.details().sortOrder())
            .thenComparing(m -> m.details().name(), String.CASE_INSENSITIVE_ORDER);

    public Motorcycle {
        MotorcycleText.notNull("id", id);
        MotorcycleText.notNull("slug", slug);
        MotorcycleText.notNull("details", details);
        MotorcycleText.notNull("createdAt", createdAt);
        MotorcycleText.notNull("updatedAt", updatedAt);
        if (updatedAt.isBefore(createdAt)) {
            throw new DomainValidationException("updatedAt", "updatedAt must not be before createdAt");
        }
        if (version != null && version < 0) {
            throw new DomainValidationException("version", "version must not be negative");
        }
    }

    public static Motorcycle create(UUID id, Slug slug, MotorcycleDetails details, Instant now) {
        requireModelYearUpToNextYear(details, now);
        return new Motorcycle(id, slug, details, now, now, null);
    }

    /** The slug is part of the address, so it never changes. */
    public Motorcycle update(MotorcycleDetails newDetails, Instant now) {
        requireModelYearUpToNextYear(newDetails, now);
        return new Motorcycle(id, slug, newDetails, createdAt, now, version);
    }

    public boolean isPubliclyVisible() {
        return !details.hidden();
    }

    public boolean isSold() {
        return details.status() == MotorcycleStatus.SOLD;
    }

    /** New models are sold the year before. */
    private static void requireModelYearUpToNextYear(MotorcycleDetails details, Instant now) {
        int nextYear = now.atZone(ZoneOffset.UTC).getYear() + 1;
        if (details != null && details.modelYear() != null && details.modelYear() > nextYear) {
            throw new DomainValidationException("modelYear", "Model year must not be after " + nextYear);
        }
    }
}
