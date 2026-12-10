package nu.kson.portfolio.adapter.out.glances;

import java.time.Duration;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Parses the uptime text from GET /api/4/uptime, e.g. {@code "7 days, 17:00:00"}. */
public final class GlancesUptimeParser {

    private static final Pattern UPTIME = Pattern.compile("(?:(\\d+) days?, )?(\\d+):(\\d{2}):(\\d{2})");

    private GlancesUptimeParser() {
    }

    /**
     * Accepts {@code "7 days, 17:00:00"}, {@code "1 day, 2:03:04"} and {@code "17:00:00"}, with or without
     * the surrounding double quotes of the JSON string. Returns null for null or any other text.
     */
    public static Duration parse(String text) {
        if (text == null) {
            return null;
        }
        String trimmed = text.trim();
        if (trimmed.length() >= 2 && trimmed.startsWith("\"") && trimmed.endsWith("\"")) {
            trimmed = trimmed.substring(1, trimmed.length() - 1).trim();
        }
        Matcher m = UPTIME.matcher(trimmed);
        if (!m.matches()) {
            return null;
        }
        long days = m.group(1) == null ? 0 : Long.parseLong(m.group(1));
        return Duration.ofDays(days)
                .plusHours(Long.parseLong(m.group(2)))
                .plusMinutes(Long.parseLong(m.group(3)))
                .plusSeconds(Long.parseLong(m.group(4)));
    }
}
