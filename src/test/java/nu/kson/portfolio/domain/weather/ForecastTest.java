package nu.kson.portfolio.domain.weather;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ForecastTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private static WeatherReport report(Instant time, double temperature) {
        return new WeatherReport(time, temperature, WeatherType.CLOUDY);
    }

    @Test
    void usesTheReportClosestToNow() {
        Forecast forecast = new Forecast(NOW, List.of(report(NOW.minusSeconds(2400), 1), report(NOW.plusSeconds(1200), 2),
                report(NOW.plusSeconds(4800), 3)));
        assertThat(forecast.at(NOW)).map(WeatherReport::temperature).contains(2.0);
    }

    @Test
    void aForecastThatIsExactlyThreeHoursOldIsUsed() {
        assertThat(new Forecast(NOW.minus(Duration.ofHours(3)), List.of(report(NOW, 1))).at(NOW)).isPresent();
    }

    @Test
    void aForecastOlderThanThreeHoursIsNotUsed() {
        Instant tooOld = NOW.minus(Duration.ofHours(3)).minusSeconds(1);
        assertThat(new Forecast(tooOld, List.of(report(NOW, 1))).at(NOW)).isEmpty();
    }

    @Test
    void aReportMoreThanThreeHoursAwayIsNotUsed() {
        assertThat(new Forecast(NOW, List.of(report(NOW.plus(Duration.ofHours(4)), 1))).at(NOW)).isEmpty();
    }

    @Test
    void aForecastWithoutReportsIsEmpty() {
        assertThat(new Forecast(NOW, List.of()).at(NOW)).isEmpty();
    }
}
