package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.support.InMemorySaltStore;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import static nu.kson.portfolio.support.TestUserAgents.CHROME_ANDROID;
import static nu.kson.portfolio.support.TestUserAgents.FIREFOX_LINUX;
import static nu.kson.portfolio.support.TestUserAgents.GOOGLEBOT;
import static org.assertj.core.api.Assertions.assertThat;

class VisitorIdentifierTest {

    private static final ZoneId STOCKHOLM = ZoneId.of("Europe/Stockholm");
    /** 11:00 in Stockholm. */
    private static final Instant NOON = Instant.parse("2026-12-12T10:00:00Z");

    private final InMemorySaltStore salts = new InMemorySaltStore();
    private final MutableClock clock = new MutableClock(NOON);
    private final VisitorIdentifier identifier = new VisitorIdentifier(salts, clock, STOCKHOLM);

    private IdentifiedVisitor identify(String ip) {
        return identifier.identify(new ClientRequest(ip, FIREFOX_LINUX)).orElseThrow();
    }

    @Test
    void theSameIpGetsTheSameHashAllDay() {
        String morning = identify("203.0.113.7").hash();
        clock.advance(Duration.ofHours(5));
        assertThat(identify("203.0.113.7").hash()).isEqualTo(morning);
    }

    @Test
    void differentIpsGetDifferentHashes() {
        assertThat(identify("203.0.113.7").hash()).isNotEqualTo(identify("203.0.113.8").hash());
    }

    /** A fixed salt: with a random one, about 1 hash in 70 contains "203" by chance. */
    @Test
    void theHashIsNotTheIpAndHas64HexCharacters() {
        salts.salts.put(LocalDate.of(2026, 12, 12), new byte[32]);
        String hash = identify("203.0.113.7").hash();
        assertThat(hash).matches("[0-9a-f]{64}").doesNotContain("203");
    }

    @Test
    void theNextDayGivesANewHashAndDropsTheOldSalt() {
        String today = identify("203.0.113.7").hash();
        clock.advance(Duration.ofDays(1));
        assertThat(identify("203.0.113.7").hash()).isNotEqualTo(today);
        assertThat(salts.salts).containsOnlyKeys(LocalDate.of(2026, 12, 13));
    }

    @Test
    void theDayFollowsTheConfiguredZone() {
        clock.set(Instant.parse("2026-12-12T23:30:00Z"));
        assertThat(identify("203.0.113.7").day()).isEqualTo(LocalDate.of(2026, 12, 13));
    }

    @Test
    void aRestartKeepsTheHashBecauseTheSaltIsStored() {
        String before = identify("203.0.113.7").hash();
        VisitorIdentifier afterRestart = new VisitorIdentifier(salts, clock, STOCKHOLM);
        assertThat(afterRestart.identify(new ClientRequest("203.0.113.7", FIREFOX_LINUX)).orElseThrow().hash())
                .isEqualTo(before);
    }

    @Test
    void theSaltIsReadOncePerDay() {
        identify("203.0.113.7");
        identify("203.0.113.8");
        identify("203.0.113.9");
        assertThat(salts.calls).isEqualTo(1);
    }

    @Test
    void theClientIsReducedToOsBrowserAndDevice() {
        IdentifiedVisitor visitor = identifier.identify(new ClientRequest("203.0.113.7", CHROME_ANDROID)).orElseThrow();
        assertThat(visitor.client().os()).isEqualTo("Android");
        assertThat(visitor.client().device()).isEqualTo("mobile");
        assertThat(visitor.at()).isEqualTo(NOON);
    }

    @Test
    void botsAreNotIdentified() {
        assertThat(identifier.identify(new ClientRequest("203.0.113.7", GOOGLEBOT))).isEmpty();
        assertThat(identifier.identify(new ClientRequest("203.0.113.7", null))).isEmpty();
        assertThat(salts.calls).isZero();
    }
}
