package nu.kson.portfolio.support;

import nu.kson.portfolio.application.stats.port.out.EventStore;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.StatsSummary;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/** Dedups on type, target, visitor and day like the unique key in V5. Records the summarize call. */
public class InMemoryEventStore implements EventStore {

    public final List<StatsEvent> events = new ArrayList<>();
    public LocalDate summarizedFrom;
    public LocalDate summarizedTo;

    @Override
    public boolean record(StatsEvent event) {
        boolean exists = events.stream().anyMatch(e -> e.type() == event.type()
                && e.target().equals(event.target())
                && e.visitorHash().equals(event.visitorHash())
                && e.day().equals(event.day()));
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
}
