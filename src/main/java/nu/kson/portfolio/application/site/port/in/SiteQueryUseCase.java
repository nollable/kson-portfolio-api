package nu.kson.portfolio.application.site.port.in;

import nu.kson.portfolio.domain.site.SiteSettings;

/** What visitors see. */
public interface SiteQueryUseCase {

    /** The latest published settings, or the standard ones. Never the draft, and only what the page shows. */
    SiteSettings published();
}
