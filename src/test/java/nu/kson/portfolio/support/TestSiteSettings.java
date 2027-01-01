package nu.kson.portfolio.support;

import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.Translated;

import java.util.Map;

public final class TestSiteSettings {

    private TestSiteSettings() {
    }

    /** The standard settings with another title in the hero. */
    public static SiteSettings titled(String title) {
        return withText("hero.title", title);
    }

    public static SiteSettings withText(String key, String text) {
        return new SiteSettings(Map.of(key, new Translated(text, "")), null, null, null, null, null, null, null, null, null);
    }
}
