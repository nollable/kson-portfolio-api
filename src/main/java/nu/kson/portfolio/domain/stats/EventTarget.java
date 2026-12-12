package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.regex.Pattern;

/** What was clicked, e.g. {@code contact:linkedin} or {@code project:kson-rental:repo}. */
public record EventTarget(String value) {

    private static final Pattern PATTERN = Pattern.compile("^[a-z0-9]+([-:][a-z0-9]+)*$");
    private static final int MAX_LENGTH = 80;

    /** The target of every VISIT event. */
    public static final EventTarget SITE = new EventTarget("site");

    public EventTarget {
        if (value == null || value.isBlank()) {
            throw new DomainValidationException("target", "Target must not be blank");
        }
        if (value.length() > MAX_LENGTH) {
            throw new DomainValidationException("target", "Target must be at most " + MAX_LENGTH + " characters long");
        }
        if (!PATTERN.matcher(value).matches()) {
            throw new DomainValidationException("target",
                    "Target must contain only lowercase letters, digits, hyphens and colons");
        }
    }

    public static EventTarget of(String value) {
        return new EventTarget(value);
    }

    @Override
    public String toString() {
        return value;
    }
}
