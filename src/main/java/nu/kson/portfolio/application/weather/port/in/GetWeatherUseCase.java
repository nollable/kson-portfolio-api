package nu.kson.portfolio.application.weather.port.in;

import nu.kson.portfolio.domain.weather.WeatherReport;

import java.util.Optional;

public interface GetWeatherUseCase {

    /** The weather in Stockholm now. Empty when it is turned off, unknown or too old. */
    Optional<WeatherReport> current();
}
