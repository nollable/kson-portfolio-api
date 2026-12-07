package nu.kson.portfolio.domain.project;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.regex.Pattern;

public record Slug(String value) {
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final int MIN_LENGTH = 3;
    private static final int MAX_LENGTH = 60;

    public Slug {
        if (value == null) {
            throw new DomainValidationException("slug", "Slug must not be null");
        }
        
        if (value.isEmpty()) {
            throw new DomainValidationException("slug", "Slug must not be empty");
        }
        
        if (value.length() < MIN_LENGTH || value.length() > MAX_LENGTH) {
            throw new DomainValidationException("slug", "Slug must be between " + MIN_LENGTH + " and " + MAX_LENGTH + " characters long");
        }
        
        if (!SLUG_PATTERN.matcher(value).matches()) {
            throw new DomainValidationException("slug", "Slug must contain only lowercase letters, digits and hyphens, and cannot start or end with a hyphen");
        }
    }

    public static Slug of(String value) {
        return new Slug(value);
    }

    @Override
    public String toString() {
        return value;
    }
}
