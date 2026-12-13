package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;

import java.time.Instant;
import java.time.LocalDate;

/**
 * A tracked link, kson.nu/?r=code, with the owner's notes on where it was sent.
 *
 * @param company null for a code that was opened before anyone wrote notes on it
 * @param role    optional
 * @param sentOn  the day the application was sent, optional
 */
public record TrackedLink(String code, String company, String role, LocalDate sentOn, Instant createdAt) {

    public static final int MAX_TEXT = 100;

    public TrackedLink {
        if (code == null || !code.equals(Campaign.of(code))) {
            throw new DomainValidationException("code", "Code must be 1 to " + Campaign.MAX_LENGTH
                    + " lowercase letters, digits and hyphens");
        }
        if (createdAt == null) {
            throw new DomainValidationException("createdAt", "Created at must not be null");
        }
        company = text("company", company);
        role = text("role", role);
    }

    /** The company if known, otherwise the code. */
    public String name() {
        return company != null ? company : code;
    }

    private static String text(String field, String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String v = value.strip();
        if (v.length() > MAX_TEXT) {
            throw new DomainValidationException(field, "Must be at most " + MAX_TEXT + " characters");
        }
        return v;
    }
}
