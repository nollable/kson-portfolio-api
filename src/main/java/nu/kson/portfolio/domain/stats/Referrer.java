package nu.kson.portfolio.domain.stats;

import java.net.URI;
import java.util.Locale;

/**
 * Where a visitor came from, reduced to a host such as linkedin.com. Never the full URL:
 * paths and query strings can hold personal data.
 */
public final class Referrer {

    static final int MAX_LENGTH = 64;

    private Referrer() {
    }

    /**
     * The host of {@code url} without www., or null when the visitor came from our own site,
     * typed the address, or the value is not an http(s) URL.
     *
     * @param ownHost the host the request was sent to, e.g. kson.nu or localhost
     */
    public static String sourceOf(String url, String ownHost) {
        if (url == null || url.isBlank()) {
            return null;
        }
        String host;
        try {
            URI uri = URI.create(url.trim());
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if (!scheme.equals("http") && !scheme.equals("https") || uri.getHost() == null) {
                return null;
            }
            host = strip(uri.getHost());
        } catch (IllegalArgumentException e) {
            return null;
        }
        if (host.isEmpty() || host.equals(strip(ownHost)) || host.equals("localhost") || host.equals("127.0.0.1")) {
            return null;
        }
        return host.length() > MAX_LENGTH ? host.substring(0, MAX_LENGTH) : host;
    }

    private static String strip(String host) {
        if (host == null) {
            return "";
        }
        String h = host.trim().toLowerCase(Locale.ROOT);
        return h.startsWith("www.") ? h.substring(4) : h;
    }
}
