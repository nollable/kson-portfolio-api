package nu.kson.portfolio.application.weather;

import nu.kson.portfolio.application.site.port.in.SiteQueryUseCase;
import nu.kson.portfolio.application.weather.port.in.GetWeatherUseCase;
import nu.kson.portfolio.application.weather.port.out.ForecastReader;
import nu.kson.portfolio.application.weather.port.out.ForecastUnavailableException;
import nu.kson.portfolio.domain.weather.Forecast;
import nu.kson.portfolio.domain.weather.WeatherReport;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * The weather, with a cache so that the source is asked at most once per {@code cacheTtl} however many visitors
 * there are. A failed read counts too, and so does a forecast without any weather for now. The last usable forecast is then used until it is too old, see {@link Forecast#at}.
 *
 * <p>Nothing is read while the weather is turned off in the published settings.
 */
public class WeatherService implements GetWeatherUseCase {

    private final ForecastReader reader;
    private final SiteQueryUseCase site;
    private final Clock clock;
    private final Duration cacheTtl;
    private final System.Logger log;

    private Forecast latest;  // guarded by this
    private Instant askedAt;  // guarded by this

    public WeatherService(ForecastReader reader, SiteQueryUseCase site, Clock clock, Duration cacheTtl) {
        this(reader, site, clock, cacheTtl, System.getLogger(WeatherService.class.getName()));
    }

    WeatherService(ForecastReader reader, SiteQueryUseCase site, Clock clock, Duration cacheTtl, System.Logger log) {
        this.reader = reader;
        this.site = site;
        this.clock = clock;
        this.cacheTtl = cacheTtl;
        this.log = log;
    }

    @Override
    public Optional<WeatherReport> current() {
        if (!site.published().weather().enabled()) {
            return Optional.empty();
        }
        return forecast().flatMap(forecast -> forecast.at(clock.instant()));
    }

    private synchronized Optional<Forecast> forecast() {
        Instant now = clock.instant();
        if (askedAt == null || !now.isBefore(askedAt.plus(cacheTtl))) {
            try {
                Forecast fresh = reader.read();
                if (fresh.at(now).isPresent()) {
                    latest = fresh;
                } else {
                    log.log(Level.WARNING, "The forecast that was read says nothing about the weather now");
                }
            } catch (ForecastUnavailableException e) {
                log.log(Level.WARNING, "Could not read the weather: {0}", e.getMessage());
            } catch (RuntimeException e) {
                log.log(Level.ERROR, "Unexpected error while reading the weather", e);
            }
            askedAt = now;
        }
        return Optional.ofNullable(latest);
    }
}
