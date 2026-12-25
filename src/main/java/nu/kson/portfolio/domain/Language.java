package nu.kson.portfolio.domain;

/** The languages the site exists in. */
public enum Language {
    SV, EN;

    public Language other() {
        return this == SV ? EN : SV;
    }

    /** "en" gives EN, anything else the default, SV. */
    public static Language of(String code) {
        return "en".equalsIgnoreCase(code) ? EN : SV;
    }
}
