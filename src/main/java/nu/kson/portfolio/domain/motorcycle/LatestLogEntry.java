package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.project.Slug;

import java.time.LocalDate;
import java.util.UUID;

/** A log entry in the list of the latest ones, with the motorcycle it belongs to. */
public record LatestLogEntry(UUID id, LocalDate date, String title, String titleEn, Slug motorcycleSlug,
                             String motorcycleName) {
}
