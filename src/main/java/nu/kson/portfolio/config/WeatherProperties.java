package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/** @param cacheTtl how long a forecast is used before SMHI is asked again */
@ConfigurationProperties("weather")
public record WeatherProperties(Duration cacheTtl) {

    public WeatherProperties {
        cacheTtl = cacheTtl == null ? Duration.ofMinutes(15) : cacheTtl;
    }
}
