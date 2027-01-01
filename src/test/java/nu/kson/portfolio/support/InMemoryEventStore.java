package nu.kson.portfolio.support;

import nu.kson.portfolio.application.stats.port.out.EventStore;
import nu.kson.portfolio.domain.stats.AreaStats;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.PeriodTotals;
import nu.kson.portfolio.domain.stats.RecentVisit;
import nu.kson.portfolio.domain.stats.SiteArea;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.StatsSummary;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/** Dedups like the unique indexes in V11: VISIT per visitor and day, the rest per session too. Records the summarize call. */
public class InMemoryEventStore implements EventStore {

    public final List<StatsEvent> events = new ArrayList<>();
    public LocalDate summarizedFrom;
    public LocalDate summarizedTo;
    public LocalDate totalsFrom;
    public LocalDate totalsTo;
    public LocalDate recentFrom;
    public int recentLimit;
    public PeriodTotals totals = new PeriodTotals(4, 3, 2);

    @Override
    public boolean record(StatsEvent event) {
        boolean exists = events.stream().anyMatch(e -> e.type() == event.type()
                && e.target().equals(event.target())
                && e.visitorHash().equals(event.visitorHash())
                && e.day().equals(event.day())
                && (event.type() == EventType.VISIT || Objects.equals(e.sessionId(), event.sessionId())));
        if (!exists) {
            events.add(event);
        }
        return !exists;
    }

    @Override
    public StatsSummary summarize(LocalDate from, LocalDate to) {
        summarizedFrom = Objects.requireNonNull(from);
        summarizedTo = Objects.requireNonNull(to);
        return new StatsSummary(from, to, List.of(), List.of(), List.of(), List.of(), List.of());
    }

    @Override
    public PeriodTotals totals(LocalDate from, LocalDate to) {
        totalsFrom = Objects.requireNonNull(from);
        totalsTo = Objects.requireNonNull(to);
        return totals;
    }

    /** The clickers in the garage are the day of the month of from, so that two periods differ. */
    @Override
    public List<AreaStats> areas(LocalDate from, LocalDate to) {
        return List.of(new AreaStats(SiteArea.GARAGE, 40, from.getDayOfMonth(), 0, List.of()));
    }

    @Override
    public List<RecentVisit> recent(LocalDate from, int limit) {
        recentFrom = Objects.requireNonNull(from);
        recentLimit = limit;
        return List.of();
    }
}
