package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

/** The text rules shared by the records in this package. */
final class MotorcycleText {

    static final int MAX_LONG_TEXT = 5000;
    private static final int MAX_URL = 500;

    private MotorcycleText() {
    }

    static String required(String field, String value, int max) {
        String text = optional(field, value, max);
        if (text.isEmpty()) {
            throw new DomainValidationException(field, field + " must not be blank");
        }
        return text;
    }

    /** Null becomes an empty text. */
    static String optional(String field, String value, int max) {
        String text = value == null ? "" : value.strip();
        if (text.length() > max) {
            throw new DomainValidationException(field, field + " must not exceed " + max + " characters");
        }
        return text;
    }

    /** Pictures are always served by the site itself, for example /sprites/mc/ktm-690-smc.png. */
    static String imagePath(String field, String value) {
        String path = required(field, value, MAX_URL);
        if (!path.startsWith("/") || path.startsWith("//")) {
            throw new DomainValidationException(field, field + " must be a path starting with /");
        }
        return path;
    }

    static <T> T notNull(String field, T value) {
        if (value == null) {
            throw new DomainValidationException(field, field + " is required");
        }
        return value;
    }
}
