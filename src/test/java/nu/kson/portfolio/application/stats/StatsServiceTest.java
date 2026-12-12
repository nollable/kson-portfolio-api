package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.StatsSummary;
import nu.kson.portfolio.support.InMemoryEventStore;
import nu.kson.portfolio.support.InMemorySaltStore;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static nu.kson.portfolio.support.TestUserAgents.FIREFOX_LINUX;
import static nu.kson.portfolio.support.TestUserAgents.GOOGLEBOT;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class StatsServiceTest {

    private static final ZoneId STOCKHOLM = ZoneId.of("Europe/Stockholm");
    private static final ClientRequest VISITOR = new ClientRequest("203.0.113.7", FIREFOX_LINUX);

    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-12T10:00:00Z"));
    private final InMemoryEventStore events = new InMemoryEventStore();
    private final StatsService service = new StatsService(
            new VisitorIdentifier(new InMemorySaltStore(), clock, STOCKHOLM), events, clock, STOCKHOLM,
            List.of("contact:linkedin", "project:*"), 90);

    @Test
    void countsATrackedClick() {
        service.recordClick("contact:linkedin", VISITOR);
        assertThat(events.events).singleElement().satisfies(e -> {
            assertThat(e.type()).isEqualTo(EventType.CLICK);
            assertThat(e.target().value()).isEqualTo("contact:linkedin");
            assertThat(e.client().browser()).isEqualTo("Firefox");
        });
    }

    @Test
    void countsTheSameClickOncePerDay() {
        service.recordClick("contact:linkedin", VISITOR);
        service.recordClick("contact:linkedin", VISITOR);
        assertThat(events.events).hasSize(1);
    }

    @Test
    void aPrefixEntryAllowsEveryTargetUnderIt() {
        service.recordClick("project:kson-rental:repo", VISITOR);
        service.recordClick("project:startsida:demo", VISITOR);
        assertThat(events.events).hasSize(2);
    }

    @Test
    void anUntrackedTargetIsRejected() {
        assertThatThrownBy(() -> service.recordClick("contact:myspace", VISITOR))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "target");
        assertThatThrownBy(() -> service.recordClick("projects:x", VISITOR))
                .isInstanceOf(DomainValidationException.class);
        assertThat(events.events).isEmpty();
    }

    @Test
    void aMalformedTargetIsRejected() {
        assertThatThrownBy(() -> service.recordClick("Contact:LinkedIn", VISITOR))
                .isInstanceOf(DomainValidationException.class);
    }

    @Test
    void botClicksAreIgnored() {
        service.recordClick("contact:linkedin", new ClientRequest("203.0.113.7", GOOGLEBOT));
        assertThat(events.events).isEmpty();
    }

    @Test
    void theSummaryCoversTheLastDaysIncludingToday() {
        StatsSummary summary = service.summary(7);
        assertThat(events.summarizedFrom).isEqualTo(LocalDate.of(2026, 12, 6));
        assertThat(events.summarizedTo).isEqualTo(LocalDate.of(2026, 12, 12));
        assertThat(summary.days()).hasSize(7);
    }

    @Test
    void theSummaryPeriodIsClamped() {
        service.summary(0);
        assertThat(events.summarizedFrom).isEqualTo(events.summarizedTo);
        service.summary(10_000);
        assertThat(events.summarizedFrom).isEqualTo(LocalDate.of(2026, 12, 12).minusDays(89));
    }
}
