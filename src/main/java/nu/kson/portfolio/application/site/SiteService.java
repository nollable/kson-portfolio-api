package nu.kson.portfolio.application.site;

import nu.kson.portfolio.application.site.port.in.SiteAdminUseCase;
import nu.kson.portfolio.application.site.port.in.SiteQueryUseCase;
import nu.kson.portfolio.application.site.port.out.SiteStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.site.PublicSettings;
import nu.kson.portfolio.domain.site.SiteDraft;
import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.SiteSettingsRules;
import nu.kson.portfolio.domain.site.SiteVersion;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

/** The front page settings: a draft that can be saved and thrown away, and the published versions. */
public class SiteService implements SiteQueryUseCase, SiteAdminUseCase {

    private static final int MAX_COMMENT = 200;
    /** The end date of a situation is a Swedish day, as in situation.ts. */
    private static final ZoneId SWEDEN = ZoneId.of("Europe/Stockholm");

    private final SiteStore store;
    private final Clock clock;

    public SiteService(SiteStore store, Clock clock) {
        this.store = store;
        this.clock = clock;
    }

    @Override
    public SiteSettings published() {
        return PublicSettings.of(latest(), today());
    }

    /** Without a draft it is everything that was published, also the texts that visitors do not get. */
    @Override
    public SiteDraft draft() {
        SiteStore.StoredDraft stored = store.draft();
        boolean exists = stored.settings() != null;
        return new SiteDraft(exists ? stored.settings() : latest().on(today()), exists, stored.version(), stored.updatedAt());
    }

    @Override
    public SiteDraft saveDraft(SiteSettings settings, long expectedVersion) {
        SiteSettingsRules.check(settings);
        return changed(store.saveDraft(settings, expectedVersion, clock.instant()), expectedVersion);
    }

    @Override
    public SiteDraft publish(long expectedVersion, String comment) {
        String text = comment == null || comment.isBlank() ? null : comment.strip();
        if (text != null) {
            SiteSettingsRules.text("comment", text, MAX_COMMENT);
        }
        SiteDraft draft = draft();
        if (draft.version() == expectedVersion && !draft.exists()) {
            throw new DomainValidationException("draft", "There is no draft to publish");
        }
        return changed(store.publishDraft(expectedVersion, text, clock.instant()), expectedVersion);
    }

    @Override
    public SiteDraft discardDraft(long expectedVersion) {
        return changed(store.clearDraft(expectedVersion, clock.instant()), expectedVersion);
    }

    @Override
    public List<SiteVersion> versions() {
        return store.versions();
    }

    @Override
    public SiteDraft restore(long versionId, long expectedVersion) {
        SiteSettings settings = store.published(versionId).orElseThrow(() -> new SiteVersionNotFoundException(versionId));
        return saveDraft(settings, expectedVersion);
    }

    private SiteSettings latest() {
        return store.latestPublished().orElseGet(SiteSettings::defaults);
    }

    private LocalDate today() {
        return LocalDate.ofInstant(clock.instant(), SWEDEN);
    }

    /** The store compares the versions, in the same statement as the change, so two tabs can never both win. */
    private SiteDraft changed(boolean done, long expectedVersion) {
        SiteDraft current = draft();
        if (!done) {
            throw new SiteDraftConflictException(expectedVersion, current.version());
        }
        return current;
    }
}
