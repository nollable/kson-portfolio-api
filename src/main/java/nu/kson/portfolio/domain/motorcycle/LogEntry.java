package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** One entry in the build log. The body is plain text, split into paragraphs at empty lines. */
public record LogEntry(UUID id, LocalDate date, LogCategory category, String title, String titleEn, String body,
                       String bodyEn, List<LogImage> images, long version) {

    public static final int MAX_THUMBNAILS = 4;

    public LogEntry {
        MotorcycleText.notNull("id", id);
        MotorcycleText.notNull("date", date);
        MotorcycleText.notNull("category", category);
        title = MotorcycleText.required("title", title, 120);
        titleEn = MotorcycleText.optional("titleEn", titleEn, 120);
        body = MotorcycleText.optional("body", body, MotorcycleText.MAX_LONG_TEXT);
        bodyEn = MotorcycleText.optional("bodyEn", bodyEn, MotorcycleText.MAX_LONG_TEXT);
        images = images == null ? List.of() : List.copyOf(images);
        if (images.stream().map(i -> i.image().id()).distinct().count() < images.size()) {
            throw new DomainValidationException("images", "An image can only be used once in the same entry");
        }
        if (images.stream().filter(LogImage::thumbnail).count() > MAX_THUMBNAILS) {
            throw new DomainValidationException("images", "At most " + MAX_THUMBNAILS + " images can be thumbnails");
        }
    }

    public LogEntry withoutHiddenImages() {
        return new LogEntry(id, date, category, title, titleEn, body, bodyEn,
                images.stream().filter(i -> !i.image().isHidden()).toList(), version);
    }
}
