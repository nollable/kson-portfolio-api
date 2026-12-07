package nu.kson.portfolio.adapter.out.homeassistant;

import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.SensorReading;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.ArrayList;
import java.util.List;

@Component
public class HomeAssistantSensorReader implements SensorReader {

    private final HomeAssistantProperties properties;
    private final RestClient restClient;

    public HomeAssistantSensorReader(HomeAssistantProperties properties) {
        this.properties = properties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.timeout());
        factory.setReadTimeout(properties.timeout());
        this.restClient = RestClient.builder()
                .baseUrl(String.valueOf(properties.baseUrl()))
                .requestFactory(factory)
                .defaultHeader("Authorization", "Bearer " + properties.token())
                .build();
    }

    @Override
    public List<SensorReading> readSensors() {
        List<SensorReading> result = new ArrayList<>();
        
        for (HomeAssistantProperties.Sensor sensor : properties.sensors()) {
            try {
                HaStateResponse response = restClient.get()
                        .uri("/api/states/{id}", sensor.entityId())
                        .retrieve()
                        .body(HaStateResponse.class);
                
                String unit = "";
                if (response.attributes() != null) {
                    Object unitObj = response.attributes().get("unit_of_measurement");
                    if (unitObj != null) {
                        unit = unitObj.toString();
                    }
                }
                
                result.add(new SensorReading(sensor.entityId(), sensor.label(), response.state(), unit));
            } catch (HttpClientErrorException.NotFound e) {
                // Skip this sensor
                continue;
            } catch (RestClientException e) {
                throw new SourceUnavailableException("Failed to read sensor " + sensor.entityId(), e);
            }
        }
        
        return result;
    }
}
