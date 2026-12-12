package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.domain.stats.DailyCount;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.StatsSummary;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.LocalDate;
import java.time.ZoneOffset;

import static nu.kson.portfolio.support.TestStatsEvents.CHROME_ANDROID;
import static nu.kson.portfolio.support.TestStatsEvents.FIREFOX_LINUX;
import static nu.kson.portfolio.support.TestStatsEvents.click;
import static nu.kson.portfolio.support.TestStatsEvents.visit;
import static nu.kson.portfolio.support.TestStatsEvents.visitor;
import static org.assertj.core.api.Assertions.assertThat;

/**
 * Against Postgres in Testcontainers. The database is shared with other tests, so every test
 * uses its own days far from today, and the salt tests run in order of their days.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class StatsJdbcAdapterTest {

    private final StatsJdbcAdapter adapter;

    @Autowired
    StatsJdbcAdapterTest(StatsJdbcAdapter adapter) {
        this.adapter = adapter;
    }

    @Test
    void theSameClickIsStoredOncePerDay() {
        LocalDate day = LocalDate.of(2001, 1, 1);
        String visitor = visitor();
        assertThat(adapter.record(click("contact:github", visitor, day))).isTrue();
        assertThat(adapter.record(click("contact:github", visitor, day))).isFalse();
        assertThat(adapter.record(click("contact:linkedin", visitor, day))).isTrue();
        assertThat(adapter.record(click("contact:github", visitor, day.plusDays(1)))).isTrue();
    }

    @Test
    void summarizesDaysTargetsAndClients() {
        LocalDate first = LocalDate.of(2002, 3, 1);
        LocalDate second = first.plusDays(1);
        String a = visitor();
        String b = visitor();
        adapter.record(visit(a, first, FIREFOX_LINUX));
        adapter.record(visit(b, first, CHROME_ANDROID));
        adapter.record(visit(a, second, FIREFOX_LINUX));
        adapter.record(click("contact:github", a, first));
        adapter.record(click("contact:github", b, first));
        adapter.record(click("hero:projects", a, second));
        adapter.record(visit(visitor(), second.plusDays(1), FIREFOX_LINUX));

        StatsSummary summary = adapter.summarize(first, second);

        assertThat(summary.days()).containsExactly(new DailyCount(first, 2, 2), new DailyCount(second, 1, 1));
        assertThat(summary.clicks()).containsExactly(new LabelCount("contact:github", 2), new LabelCount("hero:projects", 1));
        assertThat(summary.os()).containsExactly(new LabelCount("Linux", 2), new LabelCount("Android", 1));
        assertThat(summary.browsers()).containsExactly(new LabelCount("Firefox", 2), new LabelCount("Chrome", 1));
        assertThat(summary.devices()).containsExactly(new LabelCount("desktop", 2), new LabelCount("mobile", 1));
    }

    @Test
    void anEmptyPeriodGivesEmptyLists() {
        LocalDate day = LocalDate.of(1999, 6, 1);
        StatsSummary summary = adapter.summarize(day, day);
        assertThat(summary.days()).isEmpty();
        assertThat(summary.clicks()).isEmpty();
        assertThat(summary.os()).isEmpty();
    }

    @Test
    void theSaltIsKeptForTheDayAndDroppedTheNextDay() {
        LocalDate day = LocalDate.of(2099, 1, 1);
        byte[] stored = adapter.saltFor(day, new byte[]{1, 2, 3});
        assertThat(stored).containsExactly(1, 2, 3);
        assertThat(adapter.saltFor(day, new byte[]{9, 9, 9})).containsExactly(1, 2, 3);

        assertThat(adapter.saltFor(day.plusDays(1), new byte[]{4, 5, 6})).containsExactly(4, 5, 6);
        assertThat(adapter.saltFor(day, new byte[]{7, 7, 7}))
                .as("the old day's salt is gone, so it gets a new one")
                .containsExactly(7, 7, 7);
    }

    @Test
    void countsVisitsPerReferrerWithDirectForTheRest() {
        LocalDate day = LocalDate.of(2004, 5, 1);
        adapter.record(visitFrom("linkedin.com", day));
        adapter.record(visitFrom("linkedin.com", day));
        adapter.record(visitFrom("github.com", day));
        adapter.record(visit(visitor(), day, FIREFOX_LINUX));

        assertThat(adapter.summarize(day, day).referrers()).containsExactly(
                new LabelCount("linkedin.com", 2), new LabelCount("direkt", 1), new LabelCount("github.com", 1));
    }

    private static StatsEvent visitFrom(String referrer, LocalDate day) {
        return new StatsEvent(EventType.VISIT, EventTarget.SITE, visitor(), FIREFOX_LINUX, day,
                day.atStartOfDay().toInstant(ZoneOffset.UTC), referrer);
    }
}
