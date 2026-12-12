package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.LocalDate;

import static nu.kson.portfolio.support.TestStatsEvents.FIREFOX_LINUX;
import static nu.kson.portfolio.support.TestStatsEvents.visit;
import static nu.kson.portfolio.support.TestStatsEvents.visitor;
import static org.assertj.core.api.Assertions.assertThat;

/** Runs against Postgres in Testcontainers, so the V4 and V5 migrations and the SQL are tested for real. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class VisitorCounterJdbcAdapterTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 12);

    private final VisitorCounterJdbcAdapter counter;

    @Autowired
    VisitorCounterJdbcAdapterTest(VisitorCounterJdbcAdapter counter) {
        this.counter = counter;
    }

    @Test
    void theFirstVisitAddsOneAndReturnsTheNewTotal() {
        long before = counter.current();
        assertThat(counter.incrementIfFirstVisit(visit(visitor(), DAY, FIREFOX_LINUX))).isEqualTo(before + 1);
        assertThat(counter.current()).isEqualTo(before + 1);
    }

    @Test
    void aRepeatVisitTheSameDayReturnsTheTotalWithoutCounting() {
        String visitor = visitor();
        long first = counter.incrementIfFirstVisit(visit(visitor, DAY, FIREFOX_LINUX));
        assertThat(counter.incrementIfFirstVisit(visit(visitor, DAY, FIREFOX_LINUX))).isEqualTo(first);
    }

    @Test
    void theSameVisitorCountsAgainAnotherDay() {
        String visitor = visitor();
        long first = counter.incrementIfFirstVisit(visit(visitor, DAY, FIREFOX_LINUX));
        assertThat(counter.incrementIfFirstVisit(visit(visitor, DAY.plusDays(1), FIREFOX_LINUX))).isEqualTo(first + 1);
    }

    @Test
    void currentDoesNotCount() {
        long before = counter.current();
        counter.current();
        assertThat(counter.current()).isEqualTo(before);
    }
}
