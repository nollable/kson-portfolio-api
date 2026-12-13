package nu.kson.portfolio.adapter.out.homeassistant;

import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.SensorReading;
import com.github.tomakehurst.wiremock.WireMockServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;
import java.util.List;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class HomeAssistantSensorReaderTest {

    private WireMockServer wireMock;

    @BeforeEach
    void startWireMock() {
        wireMock = new WireMockServer(options().dynamicPort());
        wireMock.start();
    }

    @AfterEach
    void stopWireMock() {
        wireMock.stop();
    }

    private URI baseUrl() {
        return URI.create("http://localhost:" + wireMock.port());
    }

    private HomeAssistantSensorReader reader(HomeAssistantProperties.Sensor... sensors) {
        return new HomeAssistantSensorReader(new HomeAssistantProperties(baseUrl(), "test-token", Duration.ofMillis(500), List.of(sensors), null));
    }

    private void stubState(String entityId, String json) {
        wireMock.stubFor(get(urlPathEqualTo("/api/states/" + entityId)).willReturn(okJson(json)));
    }


    // Example JSON: {"entity_id":"sensor.temp","state":"21.5","attributes":{"unit_of_measurement":"C","friendly_name":"Temp"}}

    @Test
    void mapsStateAndUnitWithLabelFromConfig() {
        stubState("sensor.temp", """
                {"entity_id":"sensor.temp","state":"21.5","attributes":{"unit_of_measurement":"C","friendly_name":"Temp"}}
                """);
        
        List<SensorReading> result = reader(new HomeAssistantProperties.Sensor("sensor.temp", "Kontor")).readSensors();
        
        assertThat(result).hasSize(1);
        assertThat(result.get(0).entityId()).isEqualTo("sensor.temp");
        assertThat(result.get(0).label()).isEqualTo("Kontor");
        assertThat(result.get(0).value()).isEqualTo("21.5");
        assertThat(result.get(0).unit()).isEqualTo("C");
    }

    @Test
    void sendsBearerToken() {
        stubState("sensor.temp", """
                {"entity_id":"sensor.temp","state":"21.5","attributes":{"unit_of_measurement":"C"}}
                """);
        
        reader(new HomeAssistantProperties.Sensor("sensor.temp", "Kontor")).readSensors();
        
        wireMock.verify(getRequestedFor(urlPathEqualTo("/api/states/sensor.temp"))
                .withHeader("Authorization", equalTo("Bearer test-token")));
    }

    @Test
    void missingUnitGivesEmptyUnit() {
        stubState("sensor.temp", """
                {"entity_id":"sensor.temp","state":"21.5","attributes":{}}
                """);
        
        List<SensorReading> result = reader(new HomeAssistantProperties.Sensor("sensor.temp", "Kontor")).readSensors();
        
        assertThat(result).hasSize(1);
        assertThat(result.get(0).unit()).isEqualTo("");
    }

    @Test
    void notFoundSensorIsSkipped() {
        wireMock.stubFor(get(urlPathEqualTo("/api/states/sensor.a")).willReturn(notFound()));
        stubState("sensor.b", """
                {"entity_id":"sensor.b","state":"25.0","attributes":{"unit_of_measurement":"C"}}
                """);
        
        List<SensorReading> result = reader(
                new HomeAssistantProperties.Sensor("sensor.a", "Sensor A"),
                new HomeAssistantProperties.Sensor("sensor.b", "Sensor B")
        ).readSensors();
        
        assertThat(result).hasSize(1);
        assertThat(result.get(0).entityId()).isEqualTo("sensor.b");
    }

    @Test
    void serverErrorThrowsSourceUnavailable() {
        wireMock.stubFor(get(urlPathEqualTo("/api/states/sensor.temp"))
                .willReturn(aResponse().withStatus(500).withBody("")));
        
        assertThatThrownBy(() -> reader(new HomeAssistantProperties.Sensor("sensor.temp", "Temp")).readSensors())
                .isInstanceOf(SourceUnavailableException.class);
    }

    @Test
    void slowResponseThrowsSourceUnavailable() {
        wireMock.stubFor(get(urlPathEqualTo("/api/states/sensor.temp"))
                .willReturn(aResponse().withStatus(200).withBody("""
                        {"entity_id":"sensor.temp","state":"21.5","attributes":{"unit_of_measurement":"C"}}
                        """).withFixedDelay(2000)));
        
        assertThatThrownBy(() -> reader(new HomeAssistantProperties.Sensor("sensor.temp", "Temp")).readSensors())
                .isInstanceOf(SourceUnavailableException.class);
    }

    @Test
    void noSensorsGivesEmptyListWithoutRequests() {
        List<SensorReading> result = reader().readSensors();
        
        assertThat(result).isEmpty();
        assertThat(wireMock.getAllServeEvents()).isEmpty();
    }

    @Test
    void emptyResponseBodyThrowsSourceUnavailable() {
        wireMock.stubFor(get(urlPathEqualTo("/api/states/sensor.temp"))
                .willReturn(aResponse().withStatus(200).withHeader("Content-Type", "application/json")));

        assertThatThrownBy(() -> reader(new HomeAssistantProperties.Sensor("sensor.temp", "Temp")).readSensors())
                .isInstanceOf(SourceUnavailableException.class);
    }

    @Test
    void unavailableAndUnknownSensorsAreSkipped() {
        stubState("sensor.a", """
                {"entity_id":"sensor.a","state":"unavailable","attributes":{}}
                """);
        stubState("sensor.b", """
                {"entity_id":"sensor.b","state":"unknown","attributes":{}}
                """);
        stubState("sensor.c", """
                {"entity_id":"sensor.c","state":"21.5","attributes":{"unit_of_measurement":"C"}}
                """);

        List<SensorReading> result = reader(
                new HomeAssistantProperties.Sensor("sensor.a", "Sensor A"),
                new HomeAssistantProperties.Sensor("sensor.b", "Sensor B"),
                new HomeAssistantProperties.Sensor("sensor.c", "Sensor C")
        ).readSensors();

        assertThat(result).extracting(SensorReading::entityId).containsExactly("sensor.c");
    }

    @Test
    void blankTokenThrowsSourceUnavailableWithoutRequests() {
        HomeAssistantProperties.Sensor sensor = new HomeAssistantProperties.Sensor("sensor.temp", "Temp");
        HomeAssistantSensorReader reader = new HomeAssistantSensorReader(
                new HomeAssistantProperties(baseUrl(), " ", Duration.ofMillis(500), List.of(sensor), null));

        assertThatThrownBy(reader::readSensors).isInstanceOf(SourceUnavailableException.class);
        assertThat(wireMock.getAllServeEvents()).isEmpty();
    }

    @Test
    void nullTokenThrowsSourceUnavailableWithoutRequests() {
        HomeAssistantProperties.Sensor sensor = new HomeAssistantProperties.Sensor("sensor.temp", "Temp");
        HomeAssistantSensorReader reader = new HomeAssistantSensorReader(
                new HomeAssistantProperties(baseUrl(), null, Duration.ofMillis(500), List.of(sensor), null));

        assertThatThrownBy(reader::readSensors).isInstanceOf(SourceUnavailableException.class);
        assertThat(wireMock.getAllServeEvents()).isEmpty();
    }
}
