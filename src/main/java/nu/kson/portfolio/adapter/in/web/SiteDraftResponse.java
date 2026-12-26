package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.site.SiteDraft;
import nu.kson.portfolio.domain.site.SiteSettings;

import java.time.Instant;

/** hasDraft is false when settings is what is already published. */
public record SiteDraftResponse(SiteSettings settings, boolean hasDraft, long version, Instant updatedAt) {

    static SiteDraftResponse of(SiteDraft draft) {
        return new SiteDraftResponse(draft.settings(), draft.exists(), draft.version(), draft.updatedAt());
    }
}
