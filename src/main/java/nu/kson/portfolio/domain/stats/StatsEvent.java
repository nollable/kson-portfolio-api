package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.regex.Pattern;

/**
 * One counted event. A VISIT is stored once per visitor (IP) and day, everything else once per type,
 * target, tab session and day.
 *
 * @param visitorHash sha256 of the day's salt and the IP, 64 hex characters
 * @param day         the local date the event belongs to; the salt is per day too
 * @param referrer    host the visitor came from, only for visits and opened links; null when unknown or direct
 * @param campaign    the tracked link code, only for LINK_OPEN; null otherwise
 * @param location    never null
 * @param sessionId   the tab session, checked by {@link SessionId}; null when the browser sent none
 */
public record StatsEvent(EventType type, EventTarget target, String visitorHash, ClientInfo client,
                         LocalDate day, Instant at, String referrer, String campaign, Location location,
                         String sessionId) {

    private static final Pattern HASH = Pattern.compile("^[0-9a-f]{64}$");

    public StatsEvent {
        if (type == null || target == null || client == null || day == null || at == null) {
            throw new DomainValidationException("event", "Event fields must not be null");
        }
        if (visitorHash == null || !HASH.matcher(visitorHash).matches()) {
            throw new DomainValidationException("visitorHash", "Visitor hash must be 64 lowercase hex characters");
        }
        if (referrer != null && (referrer.isBlank() || referrer.length() > Referrer.MAX_LENGTH)) {
            throw new DomainValidationException("referrer", "Referrer must be a host of at most " + Referrer.MAX_LENGTH + " characters");
        }
        if (campaign != null && !campaign.equals(Campaign.of(campaign))) {
            throw new DomainValidationException("campaign", "Campaign must be 1 to " + Campaign.MAX_LENGTH
                    + " lowercase letters, digits and hyphens");
        }
        if (sessionId != null && !sessionId.equals(SessionId.of(sessionId))) {
            throw new DomainValidationException("sessionId", "Session id must be 16 to " + SessionId.MAX_LENGTH
                    + " lowercase hex digits and hyphens");
        }
        location = location == null ? Location.UNKNOWN : location;
    }

    /** Without a session. */
    public StatsEvent(EventType type, EventTarget target, String visitorHash, ClientInfo client, LocalDate day,
                      Instant at, String referrer, String campaign, Location location) {
        this(type, target, visitorHash, client, day, at, referrer, campaign, location, null);
    }

    public StatsEvent(EventType type, EventTarget target, String visitorHash, ClientInfo client, LocalDate day,
                      Instant at, String referrer) {
        this(type, target, visitorHash, client, day, at, referrer, null, Location.UNKNOWN);
    }

    /** Without a referrer. */
    public StatsEvent(EventType type, EventTarget target, String visitorHash, ClientInfo client, LocalDate day, Instant at) {
        this(type, target, visitorHash, client, day, at, null);
    }
}
