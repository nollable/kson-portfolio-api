package nu.kson.portfolio.adapter.out.smhi;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.time.Duration;

/** @param timeout for connecting and for reading, each */
@ConfigurationProperties("weather.smhi")
public record SmhiProperties(URI baseUrl, Duration timeout) {

    public SmhiProperties {
        baseUrl = baseUrl == null ? URI.create("https://opendata-download-metfcst.smhi.se") : baseUrl;
        timeout = timeout == null ? Duration.ofSeconds(3) : timeout;
    }
}
