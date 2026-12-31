package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.motorcycle.LogCategory;
import nu.kson.portfolio.domain.motorcycle.LogImageRole;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** {@code version} is the version the client read. Required for PUT, ignored for POST. */
public record LogEntryRequest(LocalDate date, LogCategory category, String title, String titleEn, String body,
                              String bodyEn, List<Image> images, Long version) {

    /** A missing {@code thumbnail} is false. */
    public record Image(UUID imageId, LogImageRole role, Boolean thumbnail, String caption, String captionEn) {
    }
}
