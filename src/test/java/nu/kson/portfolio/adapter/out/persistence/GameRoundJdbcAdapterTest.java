package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.application.stats.IdentifiedVisitor;
import nu.kson.portfolio.domain.stats.Game;
import nu.kson.portfolio.domain.stats.GameRound;
import nu.kson.portfolio.domain.stats.GameStats;
import nu.kson.portfolio.domain.stats.GameTotals;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.Location;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

import static nu.kson.portfolio.support.TestStatsEvents.CHROME_ANDROID;
import static nu.kson.portfolio.support.TestStatsEvents.visitor;
import static org.assertj.core.api.Assertions.assertThat;

/** The database is shared with other tests, so every test uses its own day far from today. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class GameRoundJdbcAdapterTest {

    private static final int NO_LIMIT = 1000;

    private final GameRoundJdbcAdapter adapter;

    @Autowired
    GameRoundJdbcAdapterTest(GameRoundJdbcAdapter adapter) {
        this.adapter = adapter;
    }

    private static IdentifiedVisitor on(LocalDate day, String hash) {
        return new IdentifiedVisitor(hash, CHROME_ANDROID, day, day.atTime(12, 0).toInstant(ZoneOffset.UTC), null, null,
                Location.of("SE", "Stockholm County", "Stockholm"));
    }

    private static GameRound kRace(UUID id, int seconds, boolean finished) {
        return new GameRound(id, Game.K_RACE, "skogen", "exc", seconds, finished);
    }

    private GameStats statsOf(LocalDate day) {
        return adapter.summarize(day, day, 10);
    }

    @Test
    void aRoundThatEndsUpdatesTheOneThatStarted() {
        LocalDate day = LocalDate.of(2007, 1, 1);
        UUID id = UUID.randomUUID();
        adapter.save(kRace(id, 0, false), on(day, visitor()), NO_LIMIT);
        adapter.save(kRace(id, 42, true), on(day, visitor()), NO_LIMIT);
        assertThat(statsOf(day).games()).containsExactly(new GameTotals(Game.K_RACE, 1, 1, 1, 42));
    }

    @Test
    void aLateStartDoesNotUndoTheEnd() {
        LocalDate day = LocalDate.of(2007, 1, 2);
        UUID id = UUID.randomUUID();
        adapter.save(kRace(id, 42, true), on(day, visitor()), NO_LIMIT);
        adapter.save(kRace(id, 0, false), on(day, visitor()), NO_LIMIT);
        assertThat(statsOf(day).recent()).singleElement().satisfies(played -> {
            assertThat(played.round()).isEqualTo(kRace(id, 42, true));
            assertThat(played.location().city()).isEqualTo("Stockholm");
            assertThat(played.device()).isEqualTo("mobile");
        });
    }

    @Test
    void countsEveryRoundButAPlayerOnce() {
        LocalDate day = LocalDate.of(2007, 1, 3);
        String player = visitor();
        adapter.save(kRace(UUID.randomUUID(), 40, true), on(day, player), NO_LIMIT);
        adapter.save(kRace(UUID.randomUUID(), 5, false), on(day, player), NO_LIMIT);
        adapter.save(new GameRound(UUID.randomUUID(), Game.SNAKE, null, null, 30, true), on(day, visitor()), NO_LIMIT);
        GameStats stats = statsOf(day);
        assertThat(stats.games()).containsExactly(
                new GameTotals(Game.K_RACE, 1, 2, 1, 45), new GameTotals(Game.SNAKE, 1, 1, 1, 30));
        assertThat(stats.tracks()).containsExactly(new LabelCount("skogen", 2));
        assertThat(stats.bikes()).containsExactly(new LabelCount("exc", 2));
    }

    @Test
    void aVisitorAtTheLimitGetsNoNewRoundsButCanEndAnOldOne() {
        LocalDate day = LocalDate.of(2007, 1, 4);
        String player = visitor();
        UUID first = UUID.randomUUID();
        adapter.save(kRace(first, 0, false), on(day, player), 1);
        adapter.save(kRace(UUID.randomUUID(), 0, false), on(day, player), 1);
        adapter.save(kRace(first, 20, true), on(day, player), 1);
        assertThat(statsOf(day).games()).containsExactly(new GameTotals(Game.K_RACE, 1, 1, 1, 20));
    }

    @Test
    void aDayWithoutRoundsIsEmpty() {
        assertThat(statsOf(LocalDate.of(2007, 1, 5)).games()).isEmpty();
    }
}
