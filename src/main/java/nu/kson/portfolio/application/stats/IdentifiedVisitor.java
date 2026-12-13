package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.domain.stats.ClientInfo;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.StatsEvent;

import java.time.Instant;
import java.time.LocalDate;

/** A visitor who is not a bot, reduced to a hash, a rough client and a rough location. */
public record IdentifiedVisitor(String hash, ClientInfo client, LocalDate day, Instant at, String referrer,
                                String campaign, Location location) {

    public IdentifiedVisitor(String hash, ClientInfo client, LocalDate day, Instant at, String referrer) {
        this(hash, client, day, at, referrer, null, Location.UNKNOWN);
    }

    public IdentifiedVisitor(String hash, ClientInfo client, LocalDate day, Instant at) {
        this(hash, client, day, at, null);
    }

    /**
     * The referrer and campaign are kept only on visits: they say how someone found the site, not where
     * a click came from. The location is kept on every event.
     */
    public StatsEvent event(EventType type, EventTarget target) {
        boolean visit = type == EventType.VISIT;
        return new StatsEvent(type, target, hash, client, day, at, visit ? referrer : null, visit ? campaign : null,
                location);
    }
}
