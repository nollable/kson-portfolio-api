package nu.kson.portfolio.application.site.port.out;

import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.SiteVersion;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * One draft and a history of published versions. The content of a version never changes.
 * The changes of the draft return {@code false}, and do nothing, unless the draft still has the expected version.
 */
public interface SiteStore {

    /** @param settings {@code null} when there is no draft */
    record StoredDraft(SiteSettings settings, long version, Instant updatedAt) {
    }

    StoredDraft draft();

    /** Keeps the name that the draft got when a version was restored. */
    boolean saveDraft(SiteSettings settings, long expectedVersion, Instant at);

    /** Like {@link #saveDraft}, but the draft gets {@code name}, which may be {@code null}. */
    boolean restoreDraft(SiteSettings settings, String name, long expectedVersion, Instant at);

    boolean clearDraft(long expectedVersion, Instant at);

    /** Adds the draft, with its name, to the history and clears it, both or neither. {@code false} also when there is no draft. */
    boolean publishDraft(long expectedVersion, String comment, Instant at);

    Optional<SiteSettings> latestPublished();

    Optional<SiteSettings> published(long versionId);

    /** Newest first. */
    List<SiteVersion> versions();

    /** @return {@code false} when there is no such version */
    boolean describeVersion(long versionId, String name, String comment);

    /** @return {@code false}, and nothing is removed, when there is no such version or it is the newest one */
    boolean deleteVersion(long versionId);
}
