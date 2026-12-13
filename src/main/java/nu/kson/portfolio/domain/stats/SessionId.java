package nu.kson.portfolio.domain.stats;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * A random id the browser makes once per tab (sessionStorage) and sends with every event. It tells apart
 * people behind the same IP, e.g. two people at home, and an incognito window from a normal one.
 * It says nothing about who someone is and is gone when the tab is closed.
 */
public final class SessionId {

    public static final int MAX_LENGTH = 36;

    private static final Pattern PATTERN = Pattern.compile("^[0-9a-f]+(-[0-9a-f]+)*$");
    private static final int MIN_LENGTH = 16;

    private SessionId() {
    }

    /** The id in lower case, or null when it is missing or not 16 to 36 hex digits and hyphens. */
    public static String of(String raw) {
        if (raw == null) {
            return null;
        }
        String id = raw.trim().toLowerCase(Locale.ROOT);
        if (id.length() < MIN_LENGTH || id.length() > MAX_LENGTH || !PATTERN.matcher(id).matches()) {
            return null;
        }
        return id;
    }
}
