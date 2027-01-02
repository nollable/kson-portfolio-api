package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.application.stats.port.out.GameRoundStore;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.Game;
import nu.kson.portfolio.domain.stats.GameRound;
import nu.kson.portfolio.domain.stats.GameStats;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.support.InMemorySaltStore;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static nu.kson.portfolio.support.TestUserAgents.FIREFOX_LINUX;
import static nu.kson.portfolio.support.TestUserAgents.GOOGLEBOT;
import static org.assertj.core.api.Assertions.assertThat;

class GameStatsServiceTest {

    private static final ZoneId STOCKHOLM = ZoneId.of("Europe/Stockholm");
    private static final GameRound ROUND = new GameRound(UUID.randomUUID(), Game.K_RACE, "skogen", "exc", 42, true);

    private final List<GameRound> saved = new ArrayList<>();
    private final List<LocalDate> period = new ArrayList<>();
    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-12T23:30:00Z"));
    private final GameStatsService service = new GameStatsService(
            new VisitorIdentifier(new InMemorySaltStore(), clock, STOCKHOLM), new GameRoundStore() {
        @Override
        public void save(GameRound round, IdentifiedVisitor visitor, int maxPerDay) {
            saved.add(round);
        }

        @Override
        public GameStats summarize(LocalDate from, LocalDate to, int recent) {
            period.addAll(List.of(from, to));
            return new GameStats(List.of(), List.of(), List.of(), List.of());
        }
    }, clock, STOCKHOLM, 90);

    @Test
    void storesAVisitorsRound() {
        service.record(ROUND, new ClientRequest("203.0.113.7", FIREFOX_LINUX));
        assertThat(saved).containsExactly(ROUND);
    }

    @Test
    void ignoresBots() {
        service.record(ROUND, new ClientRequest("203.0.113.7", GOOGLEBOT));
        assertThat(saved).isEmpty();
    }

    @Test
    void ignoresTheSiteOwner() {
        service.record(ROUND, new ClientRequest("203.0.113.7", FIREFOX_LINUX, null, null, Location.UNKNOWN, true));
        assertThat(saved).isEmpty();
    }

    @Test
    void thePeriodEndsTodayInTheStatsZone() {
        service.games(7);
        assertThat(period).containsExactly(LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 13));
    }

    @Test
    void thePeriodIsNeverLongerThanTheLimit() {
        service.games(5000);
        assertThat(period).containsExactly(LocalDate.of(2026, 12, 13).minusDays(89), LocalDate.of(2026, 12, 13));
    }
}
