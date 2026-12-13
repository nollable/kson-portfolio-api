package nu.kson.portfolio.domain.stats;

import java.util.regex.Pattern;

/**
 * A rough reading of a User-Agent: enough for statistics, never enough to tell visitors apart.
 * The raw string is not kept.
 *
 * @param bot true for crawlers, scripts and empty User-Agents; their events are not counted
 */
public record ClientInfo(String os, String browser, String device, boolean bot) {

    public static final String OTHER = "Other";
    public static final String DESKTOP = "desktop";
    public static final String MOBILE = "mobile";
    public static final String TABLET = "tablet";

    private static final Pattern BOT = Pattern.compile(
            "bot|crawl|spider|slurp|headless|lighthouse|curl|wget|python|java/|go-http|okhttp|axios|node-fetch|postman"
                    + "|preview|facebookexternalhit|whatsapp/|monitor|uptime|scan|httpclient"
                    + "|feedfetcher|validator|phantom|selenium|puppeteer|playwright",
            Pattern.CASE_INSENSITIVE);

    public static ClientInfo fromUserAgent(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) {
            return new ClientInfo(OTHER, OTHER, DESKTOP, true);
        }
        return new ClientInfo(os(userAgent), browser(userAgent), device(userAgent), BOT.matcher(userAgent).find());
    }

    /** Order matters: Android says Linux, iOS says Mac OS X. */
    private static String os(String ua) {
        if (ua.contains("Windows")) return "Windows";
        if (ua.contains("Android")) return "Android";
        if (ua.contains("iPhone") || ua.contains("iPad") || ua.contains("iPod")) return "iOS";
        if (ua.contains("CrOS")) return "ChromeOS";
        if (ua.contains("Mac OS X") || ua.contains("Macintosh")) return "macOS";
        if (ua.contains("Linux")) return "Linux";
        return OTHER;
    }

    /** Order matters: Edge, Opera and Samsung all say Chrome, and Chrome says Safari. */
    private static String browser(String ua) {
        if (ua.contains("Edg/") || ua.contains("EdgA/") || ua.contains("EdgiOS/")) return "Edge";
        if (ua.contains("OPR/") || ua.contains("Opera")) return "Opera";
        if (ua.contains("SamsungBrowser")) return "Samsung";
        if (ua.contains("Firefox/") || ua.contains("FxiOS")) return "Firefox";
        if (ua.contains("Chrome/") || ua.contains("CriOS")) return "Chrome";
        if (ua.contains("Safari/")) return "Safari";
        return OTHER;
    }

    private static String device(String ua) {
        if (ua.contains("iPad") || ua.contains("Tablet") || (ua.contains("Android") && !ua.contains("Mobile"))) {
            return TABLET;
        }
        if (ua.contains("Mobi") || ua.contains("iPhone")) return MOBILE;
        return DESKTOP;
    }
}
