package nu.kson.portfolio.adapter.out.glances;

import com.github.tomakehurst.wiremock.WireMockServer;
import com.github.tomakehurst.wiremock.http.Fault;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineTestResult;
import nu.kson.portfolio.domain.homelab.MachineTestResult.Answered;
import nu.kson.portfolio.domain.homelab.MachineTestResult.Disk;
import nu.kson.portfolio.domain.homelab.MachineTestResult.Failed;
import nu.kson.portfolio.domain.homelab.MachineTestResult.Sensor;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The answers are shortened ones from Glances 3.4.0.5, 4.3.1 and 5.0.1. */
class GlancesMachineTesterTest {

    private static final String QUICKLOOK = """
            {"cpu":9.0,"mem":21.5,"swap":0.0,"cpu_name":"Cortex-A76"}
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

    private void stub(String path, String json) {
        wireMock.stubFor(get(urlPathEqualTo(path)).willReturn(okJson(json)));
    }

    private void glances4() {
        stub("/api/4/quicklook", QUICKLOOK);
        stub("/api/4/load", """
                {"min1":0.38,"min5":0.12,"min15":0.04,"cpucore":4}
                """);
        stub("/api/4/fs", """
                [{"device_name":"/dev/sda2","mnt_point":"/","size":32000000000,"used":1,"free":1,"percent":41.0,"key":"mnt_point"},
                 {"device_name":"/dev/sdb1","mnt_point":"/data","size":118000000000,"used":1,"free":1,"percent":12.5,"key":"mnt_point"}]
                """);
        stub("/api/4/uptime", "\"7 days, 17:00:00\"");
        stub("/api/4/sensors", """
                [{"label":"cpu_thermal 0","value":44,"unit":"C","type":"temperature_core"},
                 {"label":"asleep","value":null,"unit":"C","type":"temperature_hdd"},
                 {"label":"fan1","value":1200,"unit":"R","type":"fan_speed"},
                 {"label":"BAT","value":80,"unit":"%","type":"battery"}]
                """);
        stub("/api/4/containers", """
                [{"name":"a","status":"running"},{"name":"b","status":"exited"}]
                """);
    }

    private MachineTestResult test() {
        return test(wireMock.port(), "127.0.0.0/8");
    }

    private static MachineTestResult test(int port, String network) {
        return new GlancesMachineTester(AllowedNetworks.parse(List.of(network)), new GlancesProperties(Duration.ofMillis(500), null))
                .test(new MachineAddress("127.0.0.1", port));
    }

    @Test
    void anAnswerHasTheMetricsAndWhatCanBeChosen() {
        glances4();

        assertThat(test()).isEqualTo(new Answered(
                new NodeMetrics(9.0, 21.5, null, null, 0.38, Duration.ofDays(7).plusHours(17), 1),
                List.of(new Disk("/", 32_000_000_000L, 41.0), new Disk("/data", 118_000_000_000L, 12.5)),
                List.of(new Sensor("cpu_thermal 0", 44.0))));
    }

    @Test
    void aMachineWithoutSensorsAndContainersIsStillGlances() {
        glances4();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/sensors")).willReturn(notFound()));
        stub("/api/4/containers", "{}"); // what Glances 4.3.1 answers without Docker

        assertThat(test()).isInstanceOfSatisfying(Answered.class, answer -> {
            assertThat(answer.sensors()).isEmpty();
            assertThat(answer.metrics().containersRunning()).isNull();
        });
    }

    /** Nothing listens on port 1024. */
    @Test
    void noContactIsUnreachable() {
        assertThat(test(1024, "127.0.0.0/8")).isEqualTo(Failed.UNREACHABLE);
    }

    @Test
    void aSlowAnswerIsUnreachable() {
        glances4();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/quicklook")).willReturn(okJson(QUICKLOOK).withChunkedDribbleDelay(10, 5_000)));
        assertThat(test()).isEqualTo(Failed.UNREACHABLE);
    }

    /** A page for every address, as many routers have, and JSON from something else. */
    @ParameterizedTest
    @ValueSource(strings = {"<html>A router</html>", "{}", "[]", "null", "\"ok\"", "{\"status\":\"ok\",\"version\":\"5\"}"})
    void anotherServiceIsNotGlances(String body) {
        wireMock.stubFor(get(anyUrl()).willReturn(ok(body)));
        assertThat(test()).isEqualTo(Failed.NOT_GLANCES);
    }

    @Test
    void aServerWithoutTheApiIsNotGlances() {
        assertThat(test()).isEqualTo(Failed.NOT_GLANCES);
    }

    /** SSH says who it is as soon as someone connects. */
    @Test
    void aServiceThatDoesNotSpeakHttpIsNotGlances() throws IOException {
        try (ServerSocket ssh = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"))) {
            Thread.ofVirtual().start(() -> {
                while (!ssh.isClosed()) {
                    try (Socket connection = ssh.accept()) {
                        connection.getOutputStream().write("SSH-2.0-OpenSSH_9.6\r\n".getBytes(StandardCharsets.US_ASCII));
                        connection.getInputStream().readAllBytes();
                    } catch (IOException e) {
                        // the client hung up, or the test is over
                    }
                }
            });
            assertThat(test(ssh.getLocalPort(), "127.0.0.0/8")).isEqualTo(Failed.NOT_GLANCES);
        }
    }

    /** For example a container that is still starting. */
    @Test
    void aConnectionThatIsClosedWithoutAnAnswerIsUnreachable() {
        wireMock.stubFor(get(anyUrl()).willReturn(aResponse().withFault(Fault.EMPTY_RESPONSE)));
        assertThat(test()).isEqualTo(Failed.UNREACHABLE);
    }

    @Test
    void glances5IsTheWrongVersion() {
        stub("/status", """
                {"status":"ok","version":"5","glances_version":"5.0.1","history":true}
                """);
        stub("/api/5/quicklook", QUICKLOOK);
        assertThat(test()).isEqualTo(Failed.WRONG_VERSION);
    }

    @Test
    void glances3IsTheWrongVersion() {
        stub("/api/3/quicklook", QUICKLOOK);
        assertThat(test()).isEqualTo(Failed.WRONG_VERSION);
    }

    /** The body of the redirect, and what it leads to, are both what Glances would have answered. */
    @Test
    void aRedirectIsNotFollowed() {
        glances4();
        stub("/elsewhere", QUICKLOOK);
        wireMock.stubFor(get(urlPathEqualTo("/api/4/quicklook"))
                .willReturn(okJson(QUICKLOOK).withStatus(302).withHeader("Location", "/elsewhere")));

        assertThat(test()).isEqualTo(Failed.NOT_GLANCES);
        wireMock.verify(0, getRequestedFor(urlPathEqualTo("/elsewhere")));
    }

    @Test
    void aTooLargeAnswerIsNotGlances() {
        glances4();
        stub("/api/4/quicklook", "{\"cpu\":9.0,\"mem\":21.5,\"x\":\"" + "x".repeat(GlancesClient.MAX_BYTES) + "\"}");
        assertThat(test()).isEqualTo(Failed.NOT_GLANCES);
    }

    @Test
    void emptyElementsInTheListsAreSkipped() {
        glances4();
        stub("/api/4/fs", "[null]");
        stub("/api/4/sensors", "[null]");
        stub("/api/4/containers", "[null]");

        assertThat(test()).isInstanceOfSatisfying(Answered.class, answer -> assertThat(answer.disks()).isEmpty());
    }

    @Test
    void anAddressOutsideTheAllowedNetworksIsNeverCalled() {
        glances4();
        assertThatThrownBy(() -> test(wireMock.port(), "192.0.2.0/24")).isInstanceOf(DomainValidationException.class);
        assertThat(wireMock.getAllServeEvents()).isEmpty();
    }
}
