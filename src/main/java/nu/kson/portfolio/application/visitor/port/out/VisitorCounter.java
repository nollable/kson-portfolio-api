package nu.kson.portfolio.application.visitor.port.out;

import nu.kson.portfolio.domain.stats.StatsEvent;

public interface VisitorCounter {

    /**
     * Stores the VISIT event and adds one to the total, atomically, unless the same visitor
     * already visited that day. Returns the total either way.
     */
    long incrementIfFirstVisit(StatsEvent visit);

    /** Stores a LINK_OPEN event, once per link, tab session and day. Does not touch the total. */
    void recordLinkOpen(StatsEvent open);

    long current();
}
