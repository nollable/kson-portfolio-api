package nu.kson.portfolio.application.weather.port.out;

import nu.kson.portfolio.domain.weather.Forecast;

public interface ForecastReader {

    /** @throws ForecastUnavailableException when the source cannot be reached or its answer cannot be used */
    Forecast read();
}
