package nu.kson.portfolio.domain.weather;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * A forecast from the weather service.
 *
 * @param createdAt when the weather service made it, not when it was read
 */
public record Forecast(Instant createdAt, List<WeatherReport> reports) {

    /** Older data than this is not used at all. */
    public static final Duration MAX_AGE = Duration.ofHours(3);

    public Forecast {
        reports = List.copyOf(reports);
    }

    /** The report closest to now. Empty when the forecast, or its closest report, is too far from now. */
    public Optional<WeatherReport> at(Instant now) {
        if (createdAt.isBefore(now.minus(MAX_AGE))) {
            return Optional.empty();
        }
        return reports.stream()
                .min(Comparator.comparing(report -> distance(report, now)))
                .filter(report -> distance(report, now).compareTo(MAX_AGE) <= 0);
    }

    private static Duration distance(WeatherReport report, Instant now) {
        return Duration.between(report.time(), now).abs();
    }
}
