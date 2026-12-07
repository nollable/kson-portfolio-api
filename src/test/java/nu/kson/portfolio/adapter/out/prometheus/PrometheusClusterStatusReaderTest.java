package nu.kson.portfolio.adapter.out.prometheus;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.ClusterStatus;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PrometheusClusterStatusReaderTest {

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

    private PrometheusClusterStatusReader reader(String nodesReady, String nodesTotal, String pods, String cpu) {
        return new PrometheusClusterStatusReader(new PrometheusProperties(
                URI.create("http://localhost:" + wireMock.port()), Duration.ofMillis(500),
                new PrometheusProperties.Queries(nodesReady, nodesTotal, pods, cpu)));
    }

    private PrometheusClusterStatusReader defaultReader() {
        return reader("ready", "total", "pods", "cpu");
    }

    private static String vector(String value) {
        return "{\"status\":\"success\",\"data\":{\"resultType\":\"vector\",\"result\":[{\"metric\":{},\"value\":[1767261600,\"" + value + "\"]}]}}";
    }

    private void stubQuery(String query, String value) {
        wireMock.stubFor(get(urlPathEqualTo("/api/v1/query")).withQueryParam("query", equalTo(query))
                .willReturn(okJson(vector(value))));
    }

    /** The reader always asks all four queries, so every test must stub all four. */
    private void stubAll(String ready, String total, String pods, String cpu) {
        stubQuery("ready", ready);
        stubQuery("total", total);
        stubQuery("pods", pods);
        stubQuery("cpu", cpu);
    }

    @Test
    void mapsAllFourQueries() {
        stubAll("2", "2", "17", "23.4");

        assertThat(defaultReader().readClusterStatus()).isEqualTo(new ClusterStatus(2, 2, 17, 23.4));
    }

    @Test
    void queryWithBracesAndQuotesIsSentCorrectly() {
        String braces = "count(up{job=\"node\"})";
        stubQuery("ready", "3");
        stubQuery(braces, "3");
        stubQuery("pods", "17");
        stubQuery("cpu", "10");

        ClusterStatus status = reader("ready", braces, "pods", "cpu").readClusterStatus();

        assertThat(status.nodesTotal()).isEqualTo(3);
    }

    @Test
    void emptyResultGivesZero() {
        stubAll("2", "2", "17", "23.4");
        wireMock.stubFor(get(urlPathEqualTo("/api/v1/query")).withQueryParam("query", equalTo("pods"))
                .willReturn(okJson("{\"status\":\"success\",\"data\":{\"resultType\":\"vector\",\"result\":[]}}")));

        assertThat(defaultReader().readClusterStatus().podsRunning()).isZero();
    }

    @Test
    void valuesAreClamped() {
        stubAll("3", "2", "17", "130");

        ClusterStatus status = defaultReader().readClusterStatus();

        assertThat(status.cpuUsagePercent()).isEqualTo(100.0);
        assertThat(status.nodesReady()).isEqualTo(2);
        assertThat(status.nodesTotal()).isEqualTo(2);
    }

    @Test
    void errorStatusThrowsSourceUnavailable() {
        stubAll("2", "2", "17", "23.4");
        wireMock.stubFor(get(urlPathEqualTo("/api/v1/query")).withQueryParam("query", equalTo("ready"))
                .willReturn(okJson("{\"status\":\"error\"}")));

        assertThatThrownBy(() -> defaultReader().readClusterStatus()).isInstanceOf(SourceUnavailableException.class);
    }

    @Test
    void http503ThrowsSourceUnavailable() {
        wireMock.stubFor(get(urlPathEqualTo("/api/v1/query")).willReturn(aResponse().withStatus(503)));

        assertThatThrownBy(() -> defaultReader().readClusterStatus()).isInstanceOf(SourceUnavailableException.class);
    }

    @Test
    void slowResponseThrowsSourceUnavailable() {
        wireMock.stubFor(get(urlPathEqualTo("/api/v1/query")).willReturn(okJson(vector("2")).withFixedDelay(2000)));

        assertThatThrownBy(() -> defaultReader().readClusterStatus()).isInstanceOf(SourceUnavailableException.class);
    }

    @Test
    void nanValueThrowsSourceUnavailable() {
        stubAll("2", "2", "17", "NaN");

        assertThatThrownBy(() -> defaultReader().readClusterStatus()).isInstanceOf(SourceUnavailableException.class);
    }

    @Test
    void infiniteValueThrowsSourceUnavailable() {
        stubAll("2", "+Inf", "17", "23.4");

        assertThatThrownBy(() -> defaultReader().readClusterStatus()).isInstanceOf(SourceUnavailableException.class);
    }
}
