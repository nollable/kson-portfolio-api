package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.domain.stats.ClientInfo;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.StatsEvent;

import java.time.Instant;
import java.time.LocalDate;

/** A visitor who is not a bot, reduced to a hash and a rough client. */
public record IdentifiedVisitor(String hash, ClientInfo client, LocalDate day, Instant at, String referrer) {

    public IdentifiedVisitor(String hash, ClientInfo client, LocalDate day, Instant at) {
        this(hash, client, day, at, null);
    }

    /** The referrer is kept only on visits: it says how someone found the site, not where a click came from. */
    public StatsEvent event(EventType type, EventTarget target) {
        return new StatsEvent(type, target, hash, client, day, at, type == EventType.VISIT ? referrer : null);
    }
}
