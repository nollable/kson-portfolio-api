package nu.kson.portfolio.adapter.out.glances;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;

class GlancesNodeReaderTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    /** Nothing listens on port 1, so the connection is refused at once. */
    private static final URI DOWN = URI.create("http://localhost:1");

    // Shortened real Glances 4 responses.
    private static final String QUICKLOOK = """
            {"cpu":3.5,"mem":40.8,"swap":0.0,"cpu_name":"Cortex-A76","cpu_hz_current":2400000000}
            """;
    private static final String LOAD = """
            {"min1":0.09,"min5":0.12,"min15":0.1,"cpucore":4}
            """;
    private static final String FS = """
            [{"device_name":"/dev/sda2","fs_type":"ext4","mnt_point":"/etc/hostname","size":250000000000,
              "used":33000000000,"free":217000000000,"percent":13.2,"key":"mnt_point"}]
            """;
    private static final String UPTIME = """
            "7 days, 17:00:00"
            """;
    private static final String SENSORS = """
            [{"label":"cpu_thermal 0","value":50,"warning":null,"critical":null,"unit":"C","type":"temperature_core","key":"label"}]
            """;
    private static final String CONTAINERS = """
            [{"name":"portfolio-api","id":"a1","status":"running","engine":"docker"},
             {"name":"old-job","id":"b2","status":"exited","engine":"docker"}]
            """;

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

    private static GlancesProperties.Node node(String id, URI baseUrl) {
        return new GlancesProperties.Node(id, "Name " + id, "Role " + id, baseUrl, "/etc/hostname", "cpu_thermal 0");
    }

    private static GlancesNodeReader reader(GlancesProperties.Node... nodes) {
        return new GlancesNodeReader(new GlancesProperties(Duration.ofMillis(500), List.of(nodes)), CLOCK);
    }

    private void stub(String path, String json) {
        wireMock.stubFor(get(urlPathEqualTo(path)).willReturn(okJson(json)));
    }

    private void stubAll() {
        stub("/api/4/quicklook", QUICKLOOK);
        stub("/api/4/load", LOAD);
        stub("/api/4/fs", FS);
        stub("/api/4/uptime", UPTIME);
        stub("/api/4/sensors", SENSORS);
        stub("/api/4/containers", CONTAINERS);
    }

    @Test
    void answeringNodeIsOnlineWithMetrics() {
        stubAll();

        NodeStatus node = reader(node("homelab-pi5", baseUrl())).readNodes().get(0);

        assertThat(node.online()).isTrue();
        assertThat(node.metrics().cpuPercent()).isEqualTo(3.5);
        assertThat(node.metrics().memPercent()).isEqualTo(40.8);
        assertThat(node.metrics().diskPercent()).isEqualTo(13.2);
        assertThat(node.metrics().tempC()).isEqualTo(50.0);
        assertThat(node.metrics().load1()).isEqualTo(0.09);
        assertThat(node.metrics().uptime()).isEqualTo(Duration.ofDays(7).plusHours(17));
        assertThat(node.metrics().containersRunning()).isEqualTo(1);
    }

    @Test
    void onlineNodeGetsLastSeenFromTheClock() {
        stubAll();
        assertThat(reader(node("homelab-pi5", baseUrl())).readNodes().get(0).lastSeen()).isEqualTo(NOW);
    }

    @Test
    void idNameAndRoleComeFromConfig() {
        stubAll();

        NodeStatus node = reader(node("homelab-pi5", baseUrl())).readNodes().get(0);

        assertThat(node.id()).isEqualTo("homelab-pi5");
        assertThat(node.displayName()).isEqualTo("Name homelab-pi5");
        assertThat(node.role()).isEqualTo("Role homelab-pi5");
    }

    @Test
    void unreachableNodeIsOfflineWithoutMetrics() {
        NodeStatus node = reader(node("homelab-pi5", DOWN)).readNodes().get(0);

        assertThat(node.online()).isFalse();
        assertThat(node.metrics()).isNull();
        assertThat(node.lastSeen()).isNull();
        assertThat(node.displayName()).isEqualTo("Name homelab-pi5");
    }

    @Test
    void serverErrorOnQuicklookMakesTheNodeOffline() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/quicklook")).willReturn(serverError()));

        assertThat(reader(node("homelab-pi5", baseUrl())).readNodes().get(0).online()).isFalse();
    }

    @Test
    void oneNodeDownDoesNotAffectTheOther() {
        stubAll();

        List<NodeStatus> nodes = reader(node("homelab-pi5", baseUrl()), node("ha-pi4", DOWN)).readNodes();

        assertThat(nodes).extracting(NodeStatus::id).containsExactly("homelab-pi5", "ha-pi4");
        assertThat(nodes).extracting(NodeStatus::online).containsExactly(true, false);
    }

    @Test
    void missingContainersEndpointKeepsTheNodeOnline() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/containers")).willReturn(notFound()));

        NodeStatus node = reader(node("ha-pi4", baseUrl())).readNodes().get(0);

        assertThat(node.online()).isTrue();
        assertThat(node.metrics().containersRunning()).isNull();
    }

    @Test
    void failingSensorsEndpointKeepsTheNodeOnline() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/sensors")).willReturn(serverError()));

        NodeStatus node = reader(node("ha-pi4", baseUrl())).readNodes().get(0);

        assertThat(node.online()).isTrue();
        assertThat(node.metrics().tempC()).isNull();
    }

    @Test
    void enabledWhenNodesAreConfigured() {
        assertThat(reader(node("homelab-pi5", DOWN)).enabled()).isTrue();
    }

    @Test
    void disabledWithoutNodes() {
        GlancesNodeReader reader = new GlancesNodeReader(new GlancesProperties(null, null), CLOCK);
        assertThat(reader.enabled()).isFalse();
        assertThat(reader.readNodes()).isEmpty();
    }
}
