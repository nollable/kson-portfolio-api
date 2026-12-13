package nu.kson.portfolio.application.visitor;

import nu.kson.portfolio.application.stats.VisitorIdentifier;
import nu.kson.portfolio.application.visitor.port.out.VisitorCounter;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.support.InMemoryEventStore;
import nu.kson.portfolio.support.InMemorySaltStore;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;

import static nu.kson.portfolio.support.TestUserAgents.FIREFOX_LINUX;
import static nu.kson.portfolio.support.TestUserAgents.GOOGLEBOT;
import static org.assertj.core.api.Assertions.assertThat;

class VisitorServiceTest {

    /** Counts like the SQL: one more only when the visit was not already stored. */
    private static final class FakeCounter implements VisitorCounter {
        final InMemoryEventStore store = new InMemoryEventStore();
        long total = 41;

        @Override
        public long incrementIfFirstVisit(StatsEvent visit) {
            if (store.record(visit)) {
                total++;
            }
            return total;
        }

        @Override
        public void recordLinkOpen(StatsEvent open) {
            store.record(open);
        }

        @Override
        public long current() {
            return total;
        }
    }

    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-12T10:00:00Z"));
    private final FakeCounter counter = new FakeCounter();
    private final VisitorService service = new VisitorService(counter,
            new VisitorIdentifier(new InMemorySaltStore(), clock, ZoneId.of("Europe/Stockholm")));

    private static ClientRequest visitor(String ip) {
        return new ClientRequest(ip, FIREFOX_LINUX);
    }

    @Test
    void theFirstVisitCounts() {
        assertThat(service.registerVisit(visitor("203.0.113.7"))).isEqualTo(42);
        assertThat(counter.store.events).singleElement()
                .satisfies(e -> assertThat(e.type()).isEqualTo(EventType.VISIT));
    }

    @Test
    void aRepeatVisitTheSameDayDoesNotCount() {
        service.registerVisit(visitor("203.0.113.7"));
        assertThat(service.registerVisit(visitor("203.0.113.7"))).isEqualTo(42);
    }

    @Test
    void anotherVisitorCounts() {
        service.registerVisit(visitor("203.0.113.7"));
        assertThat(service.registerVisit(visitor("198.51.100.1"))).isEqualTo(43);
    }

    @Test
    void theSameVisitorCountsAgainTomorrow() {
        service.registerVisit(visitor("203.0.113.7"));
        clock.advance(Duration.ofDays(1));
        assertThat(service.registerVisit(visitor("203.0.113.7"))).isEqualTo(43);
    }

    @Test
    void botsGetTheTotalWithoutCounting() {
        assertThat(service.registerVisit(new ClientRequest("203.0.113.7", GOOGLEBOT))).isEqualTo(41);
        assertThat(counter.store.events).isEmpty();
    }

    @Test
    void aTrackedLinkIsStoredEveryTimeWithItsOwnTimeEvenAfterAnEarlierVisit() {
        service.registerVisit(visitor("203.0.113.7"));
        clock.advance(Duration.ofHours(3));
        long total = service.registerVisit(new ClientRequest("203.0.113.7", FIREFOX_LINUX, null, "volvo",
                nu.kson.portfolio.domain.stats.Location.UNKNOWN, false, "0f8e2c1a-7b3d-4e5f-9a6b-1c2d3e4f5a6b"));
        assertThat(total).as("the visit is not counted twice").isEqualTo(42);
        assertThat(counter.store.events).filteredOn(e -> e.type() == EventType.LINK_OPEN).singleElement()
                .satisfies(e -> {
                    assertThat(e.campaign()).isEqualTo("volvo");
                    assertThat(e.at()).isEqualTo(clock.instant());
                    assertThat(e.sessionId()).isEqualTo("0f8e2c1a-7b3d-4e5f-9a6b-1c2d3e4f5a6b");
                });
    }

    @Test
    void currentDoesNotCount() {
        assertThat(service.currentCount()).isEqualTo(41);
    }

    @Test
    void everyCountedVisitIsPassedToTheLinks() {
        java.util.List<String> seen = new java.util.ArrayList<>();
        VisitorService withLinks = new VisitorService(counter,
                new VisitorIdentifier(new InMemorySaltStore(), clock, ZoneId.of("Europe/Stockholm")),
                v -> seen.add(String.valueOf(v.campaign())));
        withLinks.registerVisit(new ClientRequest("203.0.113.9", FIREFOX_LINUX, null, "volvo",
                nu.kson.portfolio.domain.stats.Location.UNKNOWN, false));
        withLinks.registerVisit(new ClientRequest("203.0.113.9", GOOGLEBOT));
        assertThat(seen).containsExactly("volvo");
    }
}
