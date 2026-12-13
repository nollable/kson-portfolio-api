package nu.kson.portfolio.domain.stats;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * The code of a tracked link, the r in kson.nu/?r=volvo. One code per application or CV,
 * so the admin page can show which ones were opened.
 */
public final class Campaign {

    public static final int MAX_LENGTH = 32;

    private static final Pattern PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");

    private Campaign() {
    }

    /** The code in lower case, or null when it is missing or not 1 to 32 letters, digits and hyphens. */
    public static String of(String raw) {
        if (raw == null) {
            return null;
        }
        String code = raw.trim().toLowerCase(Locale.ROOT);
        if (code.isEmpty() || code.length() > MAX_LENGTH || !PATTERN.matcher(code).matches()) {
            return null;
        }
        return code;
    }
}
