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
                                String campaign, Location location, String session) {

    public IdentifiedVisitor(String hash, ClientInfo client, LocalDate day, Instant at, String referrer,
                             String campaign, Location location) {
        this(hash, client, day, at, referrer, campaign, location, null);
    }

    public IdentifiedVisitor(String hash, ClientInfo client, LocalDate day, Instant at, String referrer) {
        this(hash, client, day, at, referrer, null, Location.UNKNOWN);
    }

    public IdentifiedVisitor(String hash, ClientInfo client, LocalDate day, Instant at) {
        this(hash, client, day, at, null);
    }

    /**
     * The referrer is kept on visits and opened links: it says how someone found the site, not where a click
     * came from. The campaign is kept only on LINK_OPEN. The location and the session are kept on every event.
     */
    public StatsEvent event(EventType type, EventTarget target) {
        boolean entry = type == EventType.VISIT || type == EventType.LINK_OPEN;
        return new StatsEvent(type, target, hash, client, day, at, entry ? referrer : null,
                type == EventType.LINK_OPEN ? campaign : null, location, session);
    }

    /** The LINK_OPEN event for the tracked link this visitor came in on, or null without one. */
    public StatsEvent linkOpen() {
        return campaign == null ? null : event(EventType.LINK_OPEN, EventTarget.of("link:" + campaign));
    }
}
