package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.application.stats.port.in.RecordClickUseCase;
import nu.kson.portfolio.application.stats.port.in.RecordEventUseCase;
import nu.kson.portfolio.application.stats.port.in.StatsQueryUseCase;
import nu.kson.portfolio.application.stats.port.out.EventStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.stats.AreaStats;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.RecentVisit;
import nu.kson.portfolio.domain.stats.StatsSummary;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Collection;
import java.util.List;

/**
 * Event counting and the admin statistics. Only targets on the allow list are counted, so nobody
 * can fill the table with made-up targets.
 */
public class StatsService implements RecordClickUseCase, RecordEventUseCase, StatsQueryUseCase {

    static final int MAX_RECENT = 200;

    private final VisitorIdentifier identifier;
    private final EventStore events;
    private final Clock clock;
    private final ZoneId zone;
    private final TargetAllowList allowList;
    private final int maxDays;

    public StatsService(VisitorIdentifier identifier, EventStore events, Clock clock, ZoneId zone,
                        TargetAllowList allowList, int maxDays) {
        this.identifier = identifier;
        this.events = events;
        this.clock = clock;
        this.zone = zone;
        this.allowList = allowList;
        this.maxDays = Math.max(1, maxDays);
    }

    /** Clicks only. */
    public StatsService(VisitorIdentifier identifier, EventStore events, Clock clock, ZoneId zone,
                        Collection<String> allowedClickTargets, int maxDays) {
        this(identifier, events, clock, zone, TargetAllowList.clicksOnly(allowedClickTargets), maxDays);
    }

    @Override
    public void recordClick(String target, ClientRequest request) {
        recordEvent(EventType.CLICK, target, request);
    }

    @Override
    public void recordEvent(EventType type, String target, ClientRequest request) {
        if (type == null || type == EventType.VISIT) {
            throw new DomainValidationException("type", "Type must be click, pageview or section");
        }
        EventTarget parsed = EventTarget.of(target);
        if (!allowList.allows(type, parsed.value())) {
            throw new DomainValidationException("target", "Target is not tracked: " + parsed.value());
        }
        identifier.identify(request).ifPresent(visitor -> events.record(visitor.event(type, parsed)));
    }

    @Override
    public StatsSummary summary(int days) {
        int span = Math.max(1, Math.min(maxDays, days));
        LocalDate to = LocalDate.ofInstant(clock.instant(), zone);
        LocalDate from = to.minusDays(span - 1L);
        LocalDate previousFrom = from.minusDays(span);
        LocalDate previousTo = from.minusDays(1);
        return events.summarize(from, to)
                .withEmptyDaysFilled()
                .withPrevious(events.totals(previousFrom, previousTo))
                .withAreas(AreaStats.compared(events.areas(from, to), events.areas(previousFrom, previousTo)));
    }

    @Override
    public List<RecentVisit> recent(int limit) {
        LocalDate today = LocalDate.ofInstant(clock.instant(), zone);
        return events.recent(today.minusDays(maxDays - 1L), Math.max(1, Math.min(MAX_RECENT, limit)));
    }
}
