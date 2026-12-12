package nu.kson.portfolio.application.stats.port.in;

import nu.kson.portfolio.domain.stats.StatsSummary;

public interface StatsQueryUseCase {

    /** The last {@code days} days, today included. Clamped to 1 up to the configured maximum. */
    StatsSummary summary(int days);
}
