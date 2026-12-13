package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.DayVisits;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.TrackedLink;
import nu.kson.portfolio.domain.stats.TrackedLinkStats;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

import static nu.kson.portfolio.support.TestStatsEvents.FIREFOX_LINUX;
import static nu.kson.portfolio.support.TestStatsEvents.visitor;
import static org.assertj.core.api.Assertions.assertThat;

/** Against Postgres in Testcontainers. Every test uses its own codes, since the database is shared. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class TrackedLinkJdbcAdapterTest {

    private static final LocalDate DAY = LocalDate.of(2011, 2, 3);
    private static final Instant AT = DAY.atTime(10, 0).toInstant(ZoneOffset.UTC);
    private static final Location STOCKHOLM = Location.of("SE", null, "Stockholm");

    private final TrackedLinkJdbcAdapter links;
    private final StatsJdbcAdapter events;

    @Autowired
    TrackedLinkJdbcAdapterTest(TrackedLinkJdbcAdapter links, StatsJdbcAdapter events) {
        this.links = links;
        this.events = events;
    }

    private static String code() {
        return "t-" + visitor().substring(0, 12);
    }

    private TrackedLinkStats find(String code) {
        return links.listWithStats().stream().filter(s -> s.link().code().equals(code)).findFirst().orElse(null);
    }

    private void visitAndClick(String code, String target) {
        String v = visitor();
        events.record(new StatsEvent(EventType.VISIT, EventTarget.SITE, v, FIREFOX_LINUX, DAY, AT, null, null, STOCKHOLM));
        events.record(open(code, v, DAY, AT, null));
        events.record(new StatsEvent(EventType.CLICK, EventTarget.of(target), v, FIREFOX_LINUX, DAY, AT, null, null, STOCKHOLM));
    }

    private static StatsEvent open(String code, String visitor, LocalDate day, Instant at, String session) {
        return new StatsEvent(EventType.LINK_OPEN, EventTarget.of("link:" + code), visitor, FIREFOX_LINUX, day, at,
                null, code, STOCKHOLM, session);
    }

    @Test
    void aSavedLinkIsListedWithoutVisits() {
        String code = code();
        links.save(new TrackedLink(code, "SEB", "Backend", DAY, AT));
        TrackedLinkStats s = find(code);
        assertThat(s.link().company()).isEqualTo("SEB");
        assertThat(s.link().sentOn()).isEqualTo(DAY);
        assertThat(s.visits()).isZero();
        assertThat(s.lastVisit()).isNull();
    }

    @Test
    void savingAgainReplacesTheNotesButKeepsCreatedAt() {
        String code = code();
        links.save(new TrackedLink(code, "SEB", null, null, AT));
        links.save(new TrackedLink(code, "SEB Tech", "AI", null, AT.plusSeconds(3600)));
        TrackedLinkStats s = find(code);
        assertThat(s.link().company()).isEqualTo("SEB Tech");
        assertThat(s.link().createdAt()).isEqualTo(AT);
    }

    @Test
    void listsVisitsPlacesAndClicks() {
        String code = code();
        links.save(new TrackedLink(code, "Volvo", null, null, AT));
        visitAndClick(code, "contact:cv");
        TrackedLinkStats s = find(code);
        assertThat(s.visits()).isEqualTo(1);
        assertThat(s.places()).containsExactly("Stockholm");
        assertThat(s.clicks()).containsExactly(new LabelCount("contact:cv", 1));
    }

    @Test
    void listsTheVisitsPerDaySoAReturnShows() {
        String code = code();
        links.save(new TrackedLink(code, "Ericsson", null, DAY, AT));
        visitAndClick(code, "contact:cv");
        visitAndClick(code, "contact:github");
        String later = visitor();
        events.record(open(code, later, DAY.plusDays(3), AT.plusSeconds(3 * 86_400), null));
        assertThat(find(code).days()).containsExactly(new DayVisits(DAY, 2), new DayVisits(DAY.plusDays(3), 1));
    }

    @Test
    void theLastVisitIsWhenTheLinkWasOpenedAndOnlyThatTabsLaterClicksCount() {
        String code = code();
        String home = visitor();
        String mine = UUID.randomUUID().toString();
        String hers = UUID.randomUUID().toString();
        links.save(new TrackedLink(code, "Codento", null, DAY, AT));
        events.record(new StatsEvent(EventType.VISIT, EventTarget.SITE, home, FIREFOX_LINUX, DAY, AT, null, null,
                STOCKHOLM, mine));
        events.record(new StatsEvent(EventType.CLICK, EventTarget.of("contact:terminal"), home, FIREFOX_LINUX, DAY,
                AT.plusSeconds(60), null, null, STOCKHOLM, mine));
        Instant opened = AT.plusSeconds(6 * 3600);
        events.record(open(code, home, DAY, opened, hers));
        TrackedLinkStats s = find(code);
        assertThat(s.visits()).isEqualTo(1);
        assertThat(s.lastVisit()).isEqualTo(opened);
        assertThat(s.clicks()).isEmpty();
    }

    @Test
    void markOpenedCreatesTheLinkAndAnswersOncePerDay() {
        String code = code();
        assertThat(links.markOpened(code, DAY, AT)).isPresent();
        assertThat(links.markOpened(code, DAY, AT)).isEmpty();
        assertThat(links.markOpened(code, DAY.plusDays(1), AT)).isPresent();
        assertThat(find(code).link().company()).isNull();
    }

    @Test
    void deleteRemovesTheLinkAndTakesTheCodeOffTheVisits() {
        String code = code();
        links.save(new TrackedLink(code, "Tre", null, null, AT));
        visitAndClick(code, "contact:github");
        links.delete(code);
        assertThat(find(code)).isNull();
        assertThat(events.summarize(DAY, DAY).details().campaigns()).noneMatch(c -> c.code().equals(code));
    }
}
