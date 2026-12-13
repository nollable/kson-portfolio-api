package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.domain.stats.DailyCount;
import nu.kson.portfolio.domain.stats.DayVisits;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.HourCount;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.PeriodTotals;
import nu.kson.portfolio.domain.stats.RecentVisit;
import nu.kson.portfolio.domain.stats.StatsDetails;
import nu.kson.portfolio.domain.stats.StatsSummary;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import javax.sql.DataSource;

import java.time.Instant;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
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
    private final VisitorCounterJdbcAdapter counter;
    private final JdbcClient jdbc;

    @Autowired
    StatsJdbcAdapterTest(StatsJdbcAdapter adapter, VisitorCounterJdbcAdapter counter, DataSource dataSource) {
        this.adapter = adapter;
        this.counter = counter;
        this.jdbc = JdbcClient.create(dataSource);
    }

    private void contactMessage(String receivedAt) {
        jdbc.sql("""
                        insert into contact_message (name, email, subject, message, received_at)
                        values ('Test', 'test@example.com', 'Hej', 'Meddelande', :at)""")
                .param("at", Timestamp.from(Instant.parse(receivedAt)))
                .update();
    }

    @Test
    void totalsCountContactMessagesOnTheirDayInTheStatsZone() {
        LocalDate day = LocalDate.of(2008, 6, 10);
        contactMessage("2008-06-10T21:30:00Z"); // 23:30 i Stockholm, samma dag
        contactMessage("2008-06-10T22:30:00Z"); // 00:30 i Stockholm, nästa dag
        assertThat(adapter.totals(day, day).messages()).isEqualTo(1);
        assertThat(adapter.totals(day.plusDays(1), day.plusDays(1)).messages()).isEqualTo(1);
        assertThat(adapter.totals(day, day.plusDays(1)).messages()).isEqualTo(2);
    }

    @Test
    void theBestDayIsTheDayWithTheMostVisitorsEver() {
        LocalDate day = LocalDate.of(2009, 7, 7);
        for (int i = 0; i < 60; i++) {
            adapter.record(visit(visitor(), day, FIREFOX_LINUX));
        }
        assertThat(adapter.summarize(day, day).details().bestDay()).isEqualTo(new DayVisits(day, 60));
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

    private static final Location STOCKHOLM = Location.of("SE", "Stockholm County", "Stockholm");
    private static final Location OSLO = Location.of("NO", "Oslo", "Oslo");

    private static StatsEvent event(EventType type, String target, String visitor, LocalDate day, int hourUtc,
                                    String campaign, Location location) {
        return new StatsEvent(type, type == EventType.VISIT ? EventTarget.SITE : EventTarget.of(target), visitor,
                FIREFOX_LINUX, day, day.atTime(hourUtc, 0).toInstant(ZoneOffset.UTC), null, campaign, location);
    }

    @Test
    void summarizesPagesSectionsPlacesAndHours() {
        LocalDate day = LocalDate.of(2005, 3, 7); // a Monday
        String a = visitor();
        String b = visitor();
        adapter.record(event(EventType.VISIT, null, a, day, 8, null, STOCKHOLM));
        adapter.record(event(EventType.VISIT, null, b, day, 8, null, OSLO));
        adapter.record(event(EventType.PAGEVIEW, "page:home", a, day, 8, null, STOCKHOLM));
        adapter.record(event(EventType.PAGEVIEW, "page:home", b, day, 8, null, OSLO));
        adapter.record(event(EventType.PAGEVIEW, "page:projects:kson-rental", a, day, 8, null, STOCKHOLM));
        adapter.record(event(EventType.SECTION, "section:kontakt", a, day, 8, null, STOCKHOLM));
        adapter.record(event(EventType.CLICK, "contact:cv", a, day, 9, null, STOCKHOLM));

        StatsDetails details = adapter.summarize(day, day).details();

        assertThat(details.pages()).containsExactly(new LabelCount("page:home", 2), new LabelCount("page:projects:kson-rental", 1));
        assertThat(details.sections()).containsExactly(new LabelCount("section:kontakt", 1));
        assertThat(details.countries()).containsExactly(new LabelCount("NO", 1), new LabelCount("SE", 1));
        assertThat(details.cities()).containsExactly(new LabelCount("Oslo, NO", 1), new LabelCount("Stockholm, SE", 1));
        assertThat(details.hours()).as("08:00 UTC is 09:00 in Stockholm in March")
                .containsExactly(new HourCount(1, 9, 2));
        assertThat(details.current()).isEqualTo(new PeriodTotals(2, 1, 1));
        assertThat(details.lastSeen()).isNotNull();
    }

    @Test
    void totalsCountVisitorsWhoClickedOncePerDay() {
        LocalDate day = LocalDate.of(2006, 4, 1);
        String a = visitor();
        adapter.record(visit(a, day, FIREFOX_LINUX));
        adapter.record(visit(visitor(), day, FIREFOX_LINUX));
        adapter.record(click("contact:github", a, day));
        adapter.record(click("contact:cv", a, day));
        assertThat(adapter.totals(day, day)).isEqualTo(new PeriodTotals(2, 2, 1));
    }

    @Test
    void groupsATrackedLinkWithWhatItsVisitorsClicked() {
        LocalDate day = LocalDate.of(2007, 5, 2);
        String a = visitor();
        String code = "test-" + a.substring(0, 8);
        adapter.record(event(EventType.VISIT, null, a, day, 10, code, STOCKHOLM));
        adapter.record(event(EventType.CLICK, "contact:cv", a, day, 10, null, STOCKHOLM));
        adapter.record(event(EventType.CLICK, "contact:github", visitor(), day, 10, null, STOCKHOLM));

        assertThat(adapter.summarize(day, day).details().campaigns()).singleElement().satisfies(c -> {
            assertThat(c.code()).isEqualTo(code);
            assertThat(c.visits()).isEqualTo(1);
            assertThat(c.places()).containsExactly("Stockholm");
            assertThat(c.clicks()).containsExactly(new LabelCount("contact:cv", 1));
        });
    }

    @Test
    void aTrackedLinkOpenedAfterAnUntrackedVisitStillCounts() {
        LocalDate day = LocalDate.of(2008, 6, 3);
        String a = visitor();
        counter.incrementIfFirstVisit(event(EventType.VISIT, null, a, day, 10, null, STOCKHOLM));
        counter.incrementIfFirstVisit(event(EventType.VISIT, null, a, day, 11, "tracked", STOCKHOLM));
        counter.incrementIfFirstVisit(event(EventType.VISIT, null, a, day, 12, "other", STOCKHOLM));

        assertThat(adapter.summarize(day, day).details().campaigns())
                .as("the first code wins").extracting(c -> c.code()).containsExactly("tracked");
    }

    @Test
    void recentVisitsGroupOneVisitorsDayNewestFirst() {
        LocalDate day = LocalDate.of(2098, 7, 4);
        String early = visitor();
        String late = visitor();
        adapter.record(event(EventType.VISIT, null, early, day, 8, null, OSLO));
        adapter.record(event(EventType.VISIT, null, late, day, 9, "volvo", STOCKHOLM));
        adapter.record(event(EventType.PAGEVIEW, "page:home", late, day, 9, null, STOCKHOLM));
        adapter.record(event(EventType.SECTION, "section:kontakt", late, day, 10, null, STOCKHOLM));
        adapter.record(event(EventType.CLICK, "contact:cv", late, day, 11, null, STOCKHOLM));

        List<RecentVisit> recent = adapter.recent(day, 2);

        assertThat(recent).hasSize(2);
        RecentVisit first = recent.get(0);
        assertThat(first.campaign()).isEqualTo("volvo");
        assertThat(first.location().city()).isEqualTo("Stockholm");
        assertThat(first.firstSeen()).isEqualTo(Instant.parse("2098-07-04T09:00:00Z"));
        assertThat(first.lastSeen()).isEqualTo(Instant.parse("2098-07-04T11:00:00Z"));
        assertThat(first.pages()).containsExactly("page:home");
        assertThat(first.sections()).containsExactly("section:kontakt");
        assertThat(first.clicks()).containsExactly("contact:cv");
        assertThat(recent.get(1).location().country()).isEqualTo("NO");
        assertThat(recent.get(1).clicks()).isEmpty();
    }
}
