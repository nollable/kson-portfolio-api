package nu.kson.portfolio.domain.stats;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class StatsSummaryTest {

    private static final LocalDate FROM = LocalDate.of(2026, 12, 10);
    private static final LocalDate TO = LocalDate.of(2026, 12, 12);

    @Test
    void fillsDaysWithoutEventsWithZeros() {
        StatsSummary summary = new StatsSummary(FROM, TO, List.of(new DailyCount(TO, 3, 1)),
                List.of(), List.of(), List.of(), List.of()).withEmptyDaysFilled();

        assertThat(summary.days()).containsExactly(
                new DailyCount(FROM, 0, 0),
                new DailyCount(FROM.plusDays(1), 0, 0),
                new DailyCount(TO, 3, 1));
    }

    @Test
    void sumsVisitsAndClicks() {
        StatsSummary summary = new StatsSummary(FROM, TO,
                List.of(new DailyCount(FROM, 2, 5), new DailyCount(TO, 3, 1)),
                List.of(), List.of(), List.of(), List.of());

        assertThat(summary.totalVisits()).isEqualTo(5);
        assertThat(summary.totalClicks()).isEqualTo(6);
    }

    @Test
    void listsAreCopied() {
        List<DailyCount> days = new ArrayList<>();
        StatsSummary summary = new StatsSummary(FROM, TO, days, List.of(), List.of(), List.of(), List.of());
        days.add(new DailyCount(FROM, 1, 1));
        assertThat(summary.days()).isEmpty();
    }
}
