package nu.kson.portfolio.application.site.port.in;

import nu.kson.portfolio.domain.site.SiteDraft;
import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.SiteVersion;

import java.util.List;

/**
 * Editing the front page. Every change takes the draft version the client read and returns the new draft.
 * If the draft has changed since then, nothing happens and a conflict is thrown.
 */
public interface SiteAdminUseCase {

    SiteDraft draft();

    SiteDraft saveDraft(SiteSettings settings, long expectedVersion);

    /** Publishes the draft as a new version. {@code comment} may be {@code null}. */
    SiteDraft publish(long expectedVersion, String comment);

    SiteDraft discardDraft(long expectedVersion);

    /** Newest first. */
    List<SiteVersion> versions();

    /**
     * Copies a published version to the draft. Nothing changes for visitors until it is published.
     * The name of the version comes along, also if the draft is changed before that.
     */
    SiteDraft restore(long versionId, long expectedVersion);

    /** Replaces the name and comment of a published version. Blank or {@code null} removes the text. */
    SiteVersion describe(long versionId, String name, String comment);

    /** Removes a published version for good. Not the newest one, which is what visitors see. */
    void delete(long versionId);
}
