package nu.kson.portfolio.domain.jobs;

import nu.kson.portfolio.domain.DomainValidationException;

/** Shared text rules: blank becomes null, and too long is refused instead of cut. */
final class JobText {

    private JobText() {
    }

    static String optional(String field, String value, int max) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String v = value.strip();
        if (v.length() > max) {
            throw new DomainValidationException(field, "Must be at most " + max + " characters");
        }
        return v;
    }
}
