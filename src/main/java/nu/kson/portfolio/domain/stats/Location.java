package nu.kson.portfolio.domain.stats;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Roughly where a visitor is, as Cloudflare reported it in its location headers. Any part can be null.
 *
 * @param country ISO 3166 code such as SE, null when unknown or Tor
 */
public record Location(String country, String region, String city) {

    public static final Location UNKNOWN = new Location(null, null, null);

    static final int MAX_LENGTH = 64;

    private static final Pattern COUNTRY = Pattern.compile("^[A-Z]{2}$");
    private static final Pattern CONTROL = Pattern.compile("\\p{Cntrl}");

    public Location {
        if (country != null && !COUNTRY.matcher(country).matches()) {
            country = null;
        }
        region = clean(region);
        city = clean(city);
    }

    /** From the raw header values. XX (unknown) and T1 (Tor) count as no country. */
    public static Location of(String country, String region, String city) {
        String c = country == null ? null : country.trim().toUpperCase(Locale.ROOT);
        if ("XX".equals(c) || "T1".equals(c)) {
            c = null;
        }
        return new Location(c, decode(region), decode(city));
    }

    public boolean isUnknown() {
        return country == null && region == null && city == null;
    }

    /** Cloudflare may percent-encode names with letters outside ASCII, e.g. G%C3%B6teborg. */
    private static String decode(String value) {
        if (value == null || !value.contains("%")) {
            return value;
        }
        try {
            return URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            return value;
        }
    }

    private static String clean(String value) {
        if (value == null) {
            return null;
        }
        String v = CONTROL.matcher(value).replaceAll("").trim();
        if (v.isEmpty()) {
            return null;
        }
        return v.length() > MAX_LENGTH ? v.substring(0, MAX_LENGTH) : v;
    }
}
