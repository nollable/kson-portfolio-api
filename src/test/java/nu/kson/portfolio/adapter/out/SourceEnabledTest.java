package nu.kson.portfolio.adapter.out;

import nu.kson.portfolio.adapter.out.homeassistant.HomeAssistantProperties;
import nu.kson.portfolio.adapter.out.homeassistant.HomeAssistantSensorReader;
import nu.kson.portfolio.adapter.out.prometheus.PrometheusClusterStatusReader;
import nu.kson.portfolio.adapter.out.prometheus.PrometheusProperties;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** A source without base-url is disabled. */
class SourceEnabledTest {

    private static final URI URL = URI.create("http://localhost:1");

    private static HomeAssistantSensorReader homeAssistant(URI baseUrl) {
        return new HomeAssistantSensorReader(new HomeAssistantProperties(baseUrl, "token", null, List.of(), null));
    }

    private static PrometheusClusterStatusReader prometheus(URI baseUrl) {
        return new PrometheusClusterStatusReader(new PrometheusProperties(baseUrl, null, null));
    }

    @Test
    void homeAssistantWithBaseUrlIsEnabled() {
        assertThat(homeAssistant(URL).enabled()).isTrue();
    }

    @Test
    void homeAssistantWithoutBaseUrlIsDisabled() {
        assertThat(homeAssistant(null).enabled()).isFalse();
    }

    @Test
    void homeAssistantWithEmptyBaseUrlIsDisabled() {
        assertThat(homeAssistant(URI.create("")).enabled()).isFalse();
    }

    @Test
    void prometheusWithBaseUrlIsEnabled() {
        assertThat(prometheus(URL).enabled()).isTrue();
    }

    @Test
    void prometheusWithoutBaseUrlIsDisabled() {
        assertThat(prometheus(null).enabled()).isFalse();
    }

    @Test
    void prometheusWithEmptyBaseUrlIsDisabled() {
        assertThat(prometheus(URI.create("")).enabled()).isFalse();
    }
}
