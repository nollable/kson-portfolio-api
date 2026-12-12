package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.application.stats.port.in.RecordClickUseCase;
import nu.kson.portfolio.application.stats.port.in.StatsQueryUseCase;
import nu.kson.portfolio.application.stats.port.out.EventStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.StatsSummary;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Collection;
import java.util.List;

/**
 * Click counting and the admin statistics. Only targets on the allow list are counted, so nobody
 * can fill the table with made-up targets. An entry ending in * allows every target that starts
 * with the rest, e.g. {@code project:*}.
 */
public class StatsService implements RecordClickUseCase, StatsQueryUseCase {

    private final VisitorIdentifier identifier;
    private final EventStore events;
    private final Clock clock;
    private final ZoneId zone;
    private final List<String> exactTargets;
    private final List<String> targetPrefixes;
    private final int maxDays;

    public StatsService(VisitorIdentifier identifier, EventStore events, Clock clock, ZoneId zone,
                        Collection<String> allowedTargets, int maxDays) {
        this.identifier = identifier;
        this.events = events;
        this.clock = clock;
        this.zone = zone;
        this.exactTargets = allowedTargets.stream().filter(t -> !t.endsWith("*")).toList();
        this.targetPrefixes = allowedTargets.stream().filter(t -> t.endsWith("*"))
                .map(t -> t.substring(0, t.length() - 1)).toList();
        this.maxDays = Math.max(1, maxDays);
    }

    @Override
    public void recordClick(String target, ClientRequest request) {
        EventTarget parsed = EventTarget.of(target);
        if (!isTracked(parsed.value())) {
            throw new DomainValidationException("target", "Target is not tracked: " + parsed.value());
        }
        identifier.identify(request).ifPresent(visitor -> events.record(visitor.event(EventType.CLICK, parsed)));
    }

    @Override
    public StatsSummary summary(int days) {
        int span = Math.max(1, Math.min(maxDays, days));
        LocalDate to = LocalDate.ofInstant(clock.instant(), zone);
        return events.summarize(to.minusDays(span - 1L), to).withEmptyDaysFilled();
    }

    private boolean isTracked(String target) {
        return exactTargets.contains(target) || targetPrefixes.stream().anyMatch(target::startsWith);
    }
}
