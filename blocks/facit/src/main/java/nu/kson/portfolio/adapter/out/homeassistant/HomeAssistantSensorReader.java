package nu.kson.portfolio.adapter.out.homeassistant;

import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.SensorReading;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Component
public class HomeAssistantSensorReader implements SensorReader {

    private static final Logger log = LoggerFactory.getLogger(HomeAssistantSensorReader.class);

    /** States Home Assistant uses when it has no value. They are not measurements. */
    private static final Set<String> NO_VALUE_STATES = Set.of("unavailable", "unknown");

    private final HomeAssistantProperties properties;
    private final boolean hasToken;
    private final RestClient restClient;

    public HomeAssistantSensorReader(HomeAssistantProperties properties) {
        this.properties = properties;
        this.hasToken = properties.token() != null && !properties.token().isBlank();
        if (!hasToken) {
            log.warn("Home Assistant token is not configured; sensors will be reported as unavailable");
        }
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.timeout());
        factory.setReadTimeout(properties.timeout());
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(String.valueOf(properties.baseUrl()))
                .requestFactory(factory);
        if (hasToken) {
            builder.defaultHeader("Authorization", "Bearer " + properties.token());
        }
        this.restClient = builder.build();
    }

    /** Disabled when base-url is missing or blank. */
    @Override
    public boolean enabled() {
        return properties.baseUrl() != null && !properties.baseUrl().toString().isBlank();
    }

    @Override
    public List<SensorReading> readSensors() {
        if (!hasToken) {
            throw new SourceUnavailableException("Home Assistant token is not configured", null);
        }
        List<SensorReading> result = new ArrayList<>();
        for (HomeAssistantProperties.Sensor sensor : properties.sensors()) {
            HaStateResponse response;
            try {
                response = restClient.get()
                        .uri("/api/states/{id}", sensor.entityId())
                        .retrieve()
                        .body(HaStateResponse.class);
            } catch (HttpClientErrorException.NotFound e) {
                continue; // sensor does not exist in Home Assistant: skip it
            } catch (RestClientException e) {
                throw new SourceUnavailableException("Failed to read sensor " + sensor.entityId(), e);
            }
            if (response == null) {
                throw new SourceUnavailableException("Empty response for sensor " + sensor.entityId(), null);
            }
            if (NO_VALUE_STATES.contains(response.state())) {
                continue;
            }
            result.add(new SensorReading(sensor.entityId(), sensor.label(), response.state(), unitOf(response)));
        }
        return result;
    }

    private static String unitOf(HaStateResponse response) {
        if (response.attributes() == null) {
            return "";
        }
        Object unit = response.attributes().get("unit_of_measurement");
        return unit == null ? "" : unit.toString();
    }
}
