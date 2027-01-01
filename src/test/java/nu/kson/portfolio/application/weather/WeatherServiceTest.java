package nu.kson.portfolio.application.weather;

import nu.kson.portfolio.application.weather.port.out.ForecastUnavailableException;
import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.Weather;
import nu.kson.portfolio.domain.weather.Forecast;
import nu.kson.portfolio.domain.weather.WeatherReport;
import nu.kson.portfolio.domain.weather.WeatherType;
import nu.kson.portfolio.support.MutableClock;
import nu.kson.portfolio.support.RecordingLogger;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class WeatherServiceTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");
    private static final Duration TTL = Duration.ofMinutes(15);

    private final MutableClock clock = new MutableClock(NOW);
    private final RecordingLogger log = new RecordingLogger();
    private boolean enabled = true;
    private RuntimeException failure;
    private Forecast answer;
    private int reads;

    private final WeatherService service = new WeatherService(this::read, this::settings, clock, TTL, log);

    /** One report an hour, where the temperature is the number of hours from NOW. */
    private Forecast read() {
        reads++;
        if (failure != null) {
            throw failure;
        }
        if (answer != null) {
            return answer;
        }
        return new Forecast(clock.instant(), IntStream.range(0, 24)
                .mapToObj(hour -> new WeatherReport(NOW.plus(Duration.ofHours(hour)), hour, WeatherType.RAIN)).toList());
    }

    private SiteSettings settings() {
        return new SiteSettings(null, null, null, null, null, null, null, new Weather(enabled), null, null);
    }

    @Test
    void returnsTheWeatherNow() {
        assertThat(service.current()).contains(new WeatherReport(NOW, 0, WeatherType.RAIN));
    }

    @Test
    void asksTheSourceOnceInFifteenMinutes() {
        service.current();
        clock.advance(TTL.minusSeconds(1));
        service.current();
        assertThat(reads).isEqualTo(1);
    }

    @Test
    void asksAgainAfterFifteenMinutes() {
        service.current();
        clock.advance(TTL);
        service.current();
        assertThat(reads).isEqualTo(2);
    }

    @Test
    void neverAsksTheSourceWhenTheWeatherIsTurnedOff() {
        enabled = false;
        assertThat(service.current()).isEmpty();
        assertThat(reads).isZero();
    }

    @Test
    void turningTheWeatherOffHidesWhatIsAlreadyCached() {
        service.current();
        enabled = false;
        assertThat(service.current()).isEmpty();
    }

    @Test
    void usesTheLastForecastWhenTheSourceFails() {
        service.current();
        failure = new ForecastUnavailableException("down", null);
        clock.advance(Duration.ofHours(2));
        assertThat(service.current()).map(WeatherReport::temperature).contains(2.0);
        assertThat(log.at(System.Logger.Level.WARNING)).hasSize(1);
    }

    @Test
    void keepsTheLastForecastWhenANewOneIsEmpty() {
        service.current();
        clock.advance(Duration.ofHours(2));
        answer = new Forecast(clock.instant(), List.of());
        assertThat(service.current()).map(WeatherReport::temperature).contains(2.0);
        assertThat(log.at(System.Logger.Level.WARNING)).hasSize(1);
    }

    @Test
    void keepsTheLastForecastWhenANewOneIsAlreadyTooOld() {
        service.current();
        clock.advance(Duration.ofHours(2));
        answer = new Forecast(NOW.minus(Duration.ofHours(2)), List.of(new WeatherReport(clock.instant(), 30, WeatherType.CLEAR)));
        assertThat(service.current()).map(WeatherReport::temperature).contains(2.0);
    }

    @Test
    void doesNotUseAForecastOlderThanThreeHours() {
        service.current();
        failure = new ForecastUnavailableException("down", null);
        clock.advance(Duration.ofHours(3).plusSeconds(1));
        assertThat(service.current()).isEmpty();
    }

    @Test
    void aFailedReadIsNotRepeatedForEveryVisitor() {
        failure = new ForecastUnavailableException("down", null);
        assertThat(service.current()).isEmpty();
        assertThat(service.current()).isEmpty();
        assertThat(reads).isEqualTo(1);
    }

    @Test
    void anUnexpectedErrorIsLoggedAndHidden() {
        failure = new IllegalStateException("bug");
        assertThat(service.current()).isEmpty();
        assertThat(log.at(System.Logger.Level.ERROR)).hasSize(1);
    }
}
