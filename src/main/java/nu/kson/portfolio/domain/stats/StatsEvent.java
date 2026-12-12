package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.regex.Pattern;

/**
 * One counted event. The same type, target, visitor and day is stored once.
 *
 * @param visitorHash sha256 of the day's salt and the IP, 64 hex characters
 * @param day         the local date the event belongs to; the salt is per day too
 */
public record StatsEvent(EventType type, EventTarget target, String visitorHash, ClientInfo client,
                         LocalDate day, Instant at) {

    private static final Pattern HASH = Pattern.compile("^[0-9a-f]{64}$");

    public StatsEvent {
        if (type == null || target == null || client == null || day == null || at == null) {
            throw new DomainValidationException("event", "Event fields must not be null");
        }
        if (visitorHash == null || !HASH.matcher(visitorHash).matches()) {
            throw new DomainValidationException("visitorHash", "Visitor hash must be 64 lowercase hex characters");
        }
    }
}
