package nu.kson.portfolio.domain.weather;

import java.time.Instant;

/**
 * The weather at one point in time.
 *
 * @param time        when it applies
 * @param temperature in degrees Celsius
 */
public record WeatherReport(Instant time, double temperature, WeatherType type) {
}
