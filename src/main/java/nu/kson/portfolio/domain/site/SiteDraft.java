package nu.kson.portfolio.domain.site;

import java.time.Instant;

/**
 * What the owner is working on.
 *
 * @param settings  the draft, or what is published when there is no draft
 * @param exists    whether there is a draft to publish
 * @param version   goes up with every change and must be sent back with the next one
 * @param updatedAt last change, {@code null} before the first one
 */
public record SiteDraft(SiteSettings settings, boolean exists, long version, Instant updatedAt) {
}
