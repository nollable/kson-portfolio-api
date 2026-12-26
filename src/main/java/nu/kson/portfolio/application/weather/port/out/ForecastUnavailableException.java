package nu.kson.portfolio.application.weather.port.out;

public class ForecastUnavailableException extends RuntimeException {
    public ForecastUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
