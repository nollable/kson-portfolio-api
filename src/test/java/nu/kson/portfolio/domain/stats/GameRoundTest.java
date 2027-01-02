package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GameRoundTest {

    private static GameRound round(String track, int seconds) {
        return new GameRound(UUID.randomUUID(), Game.K_RACE, track, "exc", seconds, true);
    }

    @Test
    void keepsTheTimeWithinAnHour() {
        assertThat(round("skogen", -5).seconds()).isZero();
        assertThat(round("skogen", 42).seconds()).isEqualTo(42);
        assertThat(round("skogen", 1_000_000).seconds()).isEqualTo(GameRound.MAX_SECONDS);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "Skogen", "sko gen", "<b>", "-skogen"})
    void rejectsATrackThatIsNotASlug(String track) {
        assertThatThrownBy(() -> round(track, 1)).isInstanceOf(DomainValidationException.class);
    }

    @Test
    void rejectsATrackThatIsTooLong() {
        assertThatThrownBy(() -> round("a".repeat(81), 1)).isInstanceOf(DomainValidationException.class);
    }

    @Test
    void rejectsAnUnknownGame() {
        assertThatThrownBy(() -> Game.of("tetris")).isInstanceOf(DomainValidationException.class);
        assertThatThrownBy(() -> Game.of(null)).isInstanceOf(DomainValidationException.class);
    }
}
