package nu.kson.portfolio.application.stats.port.in;

import nu.kson.portfolio.domain.stats.RecentVisit;
import nu.kson.portfolio.domain.stats.StatsSummary;

import java.util.List;

public interface StatsQueryUseCase {

    /**
     * The last {@code days} days, today included, clamped to 1 up to the configured maximum,
     * with the totals of the period just before for comparison.
     */
    StatsSummary summary(int days);

    /** The latest visits, one per visitor and day, newest first. limit is clamped to 1 up to 200. */
    List<RecentVisit> recent(int limit);
}
