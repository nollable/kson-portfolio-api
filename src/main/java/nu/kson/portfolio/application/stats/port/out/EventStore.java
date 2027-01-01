package nu.kson.portfolio.application.stats.port.out;

import nu.kson.portfolio.domain.stats.AreaStats;
import nu.kson.portfolio.domain.stats.PeriodTotals;
import nu.kson.portfolio.domain.stats.RecentVisit;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.StatsSummary;

import java.time.LocalDate;
import java.util.List;

public interface EventStore {

    /** Stores the event unless the same type, target, visitor and day is already stored. True if stored. */
    boolean record(StatsEvent event);

    /** Everything for the admin page, for from to to inclusive. The previous period and the areas are left empty. */
    StatsSummary summarize(LocalDate from, LocalDate to);

    /** Visits, clicks and visitors who clicked, for from to to inclusive. */
    PeriodTotals totals(LocalDate from, LocalDate to);

    /** Every part of the site, for from to to inclusive. The clickers before it are left at zero. */
    List<AreaStats> areas(LocalDate from, LocalDate to);

    /** The latest visits from the day from on, one per visitor and day, newest first. */
    List<RecentVisit> recent(LocalDate from, int limit);
}
