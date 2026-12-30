package nu.kson.portfolio.adapter.in.web;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record LogEntryResponse(UUID id, LocalDate date, String category, String title, String titleEn, String body,
                               String bodyEn, List<LogImageResponse> images, long version) {
}
