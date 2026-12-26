package nu.kson.portfolio.domain.site;

import java.time.Instant;

/** A published version in the history. {@code name} and {@code comment} may be {@code null}. */
public record SiteVersion(long id, Instant publishedAt, String name, String comment) {
}
