package nu.kson.portfolio.adapter.out.homeassistant;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.time.Duration;
import java.util.List;

/**
 * @param notifyService the notify service for tracked link notices, e.g. mobile_app_pixel_8.
 *                      Blank turns the notices off.
 */
@ConfigurationProperties("homelab.home-assistant")
public record HomeAssistantProperties(URI baseUrl, String token, Duration timeout, List<Sensor> sensors,
                                      String notifyService) {

    public HomeAssistantProperties {
        timeout = timeout == null ? Duration.ofSeconds(2) : timeout;
        sensors = sensors == null ? List.of() : List.copyOf(sensors);
        notifyService = notifyService == null ? "" : notifyService.strip();
    }

    public record Sensor(String entityId, String label) {
    }
}
