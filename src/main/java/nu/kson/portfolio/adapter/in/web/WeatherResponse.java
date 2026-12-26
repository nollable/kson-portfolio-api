package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.weather.WeatherReport;
import nu.kson.portfolio.domain.weather.WeatherType;

import java.time.Instant;

/** The other fields are null when {@code available} is false. */
public record WeatherResponse(boolean available, Double temperature, WeatherType type, Instant time) {

    static final WeatherResponse UNAVAILABLE = new WeatherResponse(false, null, null, null);

    static WeatherResponse of(WeatherReport report) {
        return new WeatherResponse(true, report.temperature(), report.type(), report.time());
    }
}
