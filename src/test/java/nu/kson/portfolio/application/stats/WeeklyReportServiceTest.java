package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.application.stats.port.in.WeeklyReportUseCase;
import nu.kson.portfolio.application.visitor.port.out.VisitorCounter;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.WeeklyReport;
import nu.kson.portfolio.support.InMemoryEventStore;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class WeeklyReportServiceTest {

    private static final ZoneId STOCKHOLM = ZoneId.of("Europe/Stockholm");

    private final InMemoryEventStore events = new InMemoryEventStore();
    private final List<WeeklyReport> sent = new ArrayList<>();
    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-14T07:00:00Z"));
    private boolean configured = true;

    private final VisitorCounter counter = new VisitorCounter() {
        @Override
        public long incrementIfFirstVisit(StatsEvent visit) {
            throw new UnsupportedOperationException();
        }

        @Override
        public void recordLinkOpen(StatsEvent open) {
            throw new UnsupportedOperationException();
        }

        @Override
        public long current() {
            return 1234;
        }
    };

    private final WeeklyReportService service = new WeeklyReportService(events, counter, report -> {
        sent.add(report);
        return configured;
    }, clock, STOCKHOLM);

    @Test
    void onAMondayMorningTheReportIsTheWeekThatEndedYesterday() {
        WeeklyReportUseCase.Result result = service.sendLastWeek();

        assertThat(result).isEqualTo(new WeeklyReportUseCase.Result(
                LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 13), true));
        assertThat(events.summarizedFrom).isEqualTo(LocalDate.of(2026, 12, 7));
        assertThat(events.summarizedTo).isEqualTo(LocalDate.of(2026, 12, 13));
        assertThat(events.totalsFrom).isEqualTo(LocalDate.of(2026, 11, 30));
        assertThat(events.totalsTo).isEqualTo(LocalDate.of(2026, 12, 6));
        assertThat(sent).singleElement().satisfies(r -> {
            assertThat(r.allTimeVisits()).isEqualTo(1234);
            assertThat(r.summary().days()).hasSize(7);
            assertThat(r.summary().details().previous()).isEqualTo(events.totals);
        });
    }

    @Test
    void onASundayTheWeekStillRunningIsLeftOut() {
        clock.set(Instant.parse("2026-12-13T20:00:00Z"));
        WeeklyReportUseCase.Result result = service.sendLastWeek();
        assertThat(result.from()).isEqualTo(LocalDate.of(2026, 11, 30));
        assertThat(result.to()).isEqualTo(LocalDate.of(2026, 12, 6));
    }

    @Test
    void theDayIsTheStatsZonesDay() {
        // 23:30 UTC on Sunday is already Monday in Stockholm.
        clock.set(Instant.parse("2026-12-13T23:30:00Z"));
        assertThat(service.sendLastWeek().to()).isEqualTo(LocalDate.of(2026, 12, 13));
    }

    @Test
    void withoutMailTheResultSaysNotSent() {
        configured = false;
        assertThat(service.sendLastWeek().sent()).isFalse();
    }
}
