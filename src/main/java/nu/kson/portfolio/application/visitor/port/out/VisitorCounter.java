package nu.kson.portfolio.application.visitor.port.out;

import nu.kson.portfolio.domain.stats.StatsEvent;

public interface VisitorCounter {

    /**
     * Stores the VISIT event and adds one to the total, atomically, unless the same visitor
     * already visited that day. Returns the total either way.
     */
    long incrementIfFirstVisit(StatsEvent visit);

    long current();
}
