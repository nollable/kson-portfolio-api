package nu.kson.portfolio.application.stats.port.out;

import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.StatsSummary;

import java.time.LocalDate;

public interface EventStore {

    /** Stores the event unless the same type, target, visitor and day is already stored. True if stored. */
    boolean record(StatsEvent event);

    /** Counts per day, clicks per target and the OS, browser and device split, for from to to inclusive. */
    StatsSummary summarize(LocalDate from, LocalDate to);
}
