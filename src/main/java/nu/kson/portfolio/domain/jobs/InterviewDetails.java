package nu.kson.portfolio.domain.jobs;

import nu.kson.portfolio.domain.DomainValidationException;

import java.time.Instant;

/**
 * @param kind  e.g. "Teknisk intervju"
 * @param place an address or a meeting link
 */
public record InterviewDetails(Instant startsAt, String kind, String place, String notes) {

    public InterviewDetails {
        if (startsAt == null) {
            throw new DomainValidationException("startsAt", "Starts at must not be null");
        }
        kind = JobText.optional("kind", kind, 100);
        place = JobText.optional("place", place, 500);
        notes = JobText.optional("notes", notes, 20_000);
    }
}
