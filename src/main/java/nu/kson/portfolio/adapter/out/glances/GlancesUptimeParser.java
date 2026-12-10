package nu.kson.portfolio.adapter.out.glances;

import java.time.Duration;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Parses the uptime text from GET /api/4/uptime, e.g. {@code "7 days, 17:00:00"}. */
public final class GlancesUptimeParser {

    /** group(1) = days (null when missing), group(2) = hours, group(3) = minutes, group(4) = seconds. */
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
        text = text.trim();
        if (text.length() >= 2 && text.startsWith("\"") && text.endsWith("\"")) {
            text = text.substring(1, text.length() - 1).trim();
        }
        Matcher m = UPTIME.matcher(text);
        if (!m.matches()) {
            return null;
        }
        int days = m.group(1) == null ? 0 : Integer.parseInt(m.group(1));
        int hours = Integer.parseInt(m.group(2));
        int minutes = Integer.parseInt(m.group(3));
        int seconds = Integer.parseInt(m.group(4));
        return Duration.ofDays(days).plusHours(hours).plusMinutes(minutes).plusSeconds(seconds);
    }
}
