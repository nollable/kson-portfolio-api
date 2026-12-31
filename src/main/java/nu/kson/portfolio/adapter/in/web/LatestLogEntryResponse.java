package nu.kson.portfolio.adapter.in.web;

import java.time.LocalDate;
import java.util.UUID;

public record LatestLogEntryResponse(UUID id, LocalDate date, String title, String titleEn, String motorcycleSlug,
                                     String motorcycleName) {
}
