package nu.kson.portfolio.adapter.out.glances;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.application.homelab.HomelabSummaryService;
import nu.kson.portfolio.application.homelab.port.out.MachineStore;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineKind;
import nu.kson.portfolio.domain.homelab.NodeState;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import nu.kson.portfolio.support.FakeClusterReader;
import nu.kson.portfolio.support.FakeSensorReader;
import nu.kson.portfolio.support.InMemoryMachineStore;
import nu.kson.portfolio.support.TestMachines;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;

class GlancesNodeReaderTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    /** WireMock is on this computer. The address rules have tests of their own, in MachineAddressTest. */
    private static final AllowedNetworks LOCAL = AllowedNetworks.parse(List.of("127.0.0.0/8"));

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

    private Machine node(String id) {
        return TestMachines.at(id, "127.0.0.1", wireMock.port());
    }

    /** Nothing listens on port 1024, so the connection is refused at once. */
    private static Machine down(String id) {
        return TestMachines.at(id, "127.0.0.1", 1024);
    }

    private static GlancesNodeReader reader(Machine... machines) {
        return reader(new InMemoryMachineStore(machines), LOCAL);
    }

    private static GlancesNodeReader reader(MachineStore store, AllowedNetworks networks) {
        return new GlancesNodeReader(store, networks, new GlancesProperties(Duration.ofMillis(500), null), CLOCK);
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

        NodeStatus node = reader(node("homelab-pi5")).readNodes().get(0);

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
        assertThat(reader(node("homelab-pi5")).readNodes().get(0).lastSeen()).isEqualTo(NOW);
    }

    @Test
    void idNameAndRoleComeFromTheMachine() {
        stubAll();

        NodeStatus node = reader(node("homelab-pi5")).readNodes().get(0);

        assertThat(node.id()).isEqualTo("homelab-pi5");
        assertThat(node.displayName()).isEqualTo("Name homelab-pi5");
        assertThat(node.role()).isEqualTo("Role homelab-pi5");
    }

    @Test
    void unreachableNodeIsOfflineWithoutMetrics() {
        NodeStatus node = reader(down("homelab-pi5")).readNodes().get(0);

        assertThat(node.online()).isFalse();
        assertThat(node.metrics()).isNull();
        assertThat(node.lastSeen()).isNull();
        assertThat(node.displayName()).isEqualTo("Name homelab-pi5");
    }

    @Test
    void serverErrorOnQuicklookMakesTheNodeOffline() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/quicklook")).willReturn(serverError()));

        assertThat(reader(node("homelab-pi5")).readNodes().get(0).online()).isFalse();
    }

    @Test
    void oneNodeDownDoesNotAffectTheOther() {
        stubAll();

        List<NodeStatus> nodes = reader(node("homelab-pi5"), down("ha-pi4")).readNodes();

        assertThat(nodes).extracting(NodeStatus::id).containsExactly("homelab-pi5", "ha-pi4");
        assertThat(nodes).extracting(NodeStatus::online).containsExactly(true, false);
    }

    @Test
    void missingContainersEndpointKeepsTheNodeOnline() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/containers")).willReturn(notFound()));

        NodeStatus node = reader(node("ha-pi4")).readNodes().get(0);

        assertThat(node.online()).isTrue();
        assertThat(node.metrics().containersRunning()).isNull();
    }

    @Test
    void failingSensorsEndpointKeepsTheNodeOnline() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/sensors")).willReturn(serverError()));

        NodeStatus node = reader(node("ha-pi4")).readNodes().get(0);

        assertThat(node.online()).isTrue();
        assertThat(node.metrics().tempC()).isNull();
    }

    @Test
    void enabledWhenNodesAreConfigured() {
        assertThat(reader(down("homelab-pi5")).enabled()).isTrue();
    }

    @Test
    void disabledWithoutNodes() {
        GlancesNodeReader reader = reader();
        assertThat(reader.enabled()).isFalse();
        assertThat(reader.readNodes()).isEmpty();
    }

    @Test
    void aMachineAddedWhileRunningIsReadTheNextTime() {
        stubAll();
        InMemoryMachineStore store = new InMemoryMachineStore(node("homelab-pi5"));
        GlancesNodeReader reader = reader(store, LOCAL);
        reader.readNodes();

        store.machines.add(node("new-pi"));

        assertThat(reader.readNodes()).extracting(NodeStatus::id).containsExactly("homelab-pi5", "new-pi");
    }

    @Test
    void aMachineThatHasMovedIsReadAtItsNewAddress() {
        stubAll();
        InMemoryMachineStore store = new InMemoryMachineStore(down("homelab-pi5"));
        GlancesNodeReader reader = reader(store, LOCAL);
        assertThat(reader.readNodes().getFirst().online()).isFalse();

        store.machines.set(0, node("homelab-pi5"));

        assertThat(reader.readNodes().getFirst().online()).isTrue();
    }

    @Test
    void aHiddenMachineIsReadLikeTheOthers() {
        stubAll();
        Machine hidden = TestMachines.create("hidden", "Hidden", "", MachineKind.PI, "127.0.0.1", wireMock.port(), false, false, 0);

        NodeStatus node = reader(hidden).readNodes().getFirst();

        assertThat(node.online()).isTrue();
        assertThat(node.visible()).isFalse();
    }

    @Test
    void onlyAMachineThatIsThereAndNotHiddenIsVisible() {
        GlancesNodeReader reader = reader(TestMachines.machine("homelab-pi5"), TestMachines.hidden("hidden"));

        assertThat(reader.isVisible("homelab-pi5")).isTrue();
        assertThat(reader.isVisible("hidden")).isFalse();
        assertThat(reader.isVisible("removed")).isFalse();
    }

    @Test
    void aMachineThatMayBeOffIsRestingWhenItDoesNotAnswer() {
        Machine laptop = TestMachines.create("laptop", "Laptop", "", MachineKind.LAPTOP, "127.0.0.1", 1024, true, true, 0);

        assertThat(reader(laptop).readNodes().getFirst().state()).isEqualTo(NodeState.RESTING);
    }

    @Test
    void aDatabaseThatDoesNotAnswerDoesNotStopTheSummary() {
        GlancesNodeReader reader = reader(new MachineStore() {
            @Override
            public List<Machine> all() {
                throw new IllegalStateException("the database is down");
            }

            @Override
            public boolean imported() {
                return true;
            }

            @Override
            public void importAll(List<Machine> machines, Instant at) {
            }
        }, LOCAL);

        assertThat(reader.enabled()).isTrue();
        assertThat(reader.isVisible("homelab-pi5")).isFalse();
    }

    @Test
    void aMachineOutsideTheAllowedNetworksIsNeverCalled() {
        stubAll();
        AllowedNetworks home = AllowedNetworks.parse(List.of("192.0.2.0/24"));

        NodeStatus node = reader(new InMemoryMachineStore(node("homelab-pi5")), home).readNodes().getFirst();

        assertThat(node.online()).isFalse();
        assertThat(wireMock.getAllServeEvents()).isEmpty();
    }

    @Test
    void aRedirectIsNotFollowed() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/elsewhere")).willReturn(okJson(QUICKLOOK)));
        wireMock.stubFor(get(urlPathEqualTo("/api/4/quicklook")).willReturn(temporaryRedirect("/elsewhere")));

        assertThat(reader(node("homelab-pi5")).readNodes().getFirst().online()).isFalse();
        wireMock.verify(0, getRequestedFor(urlPathEqualTo("/elsewhere")));
    }

    /** The body of the redirect is what Glances would have answered. */
    @Test
    void aRedirectWithABodyIsNotAnAnswer() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/quicklook"))
                .willReturn(okJson(QUICKLOOK).withStatus(302).withHeader("Location", "/elsewhere")));

        assertThat(reader(node("homelab-pi5")).readNodes().getFirst().online()).isFalse();
    }

    @Test
    void aTooLargeAnswerIsRefused() {
        stubAll();
        String padded = "{\"cpu\":3.5,\"mem\":40.8,\"x\":\"" + "x".repeat(GlancesClient.MAX_BYTES) + "\"}";
        stub("/api/4/quicklook", padded);

        assertThat(reader(node("homelab-pi5")).readNodes().getFirst().online()).isFalse();
    }

    @Test
    void anAnswerThatIsNotJsonMakesTheNodeOffline() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/quicklook")).willReturn(ok("<html>A router</html>")));

        assertThat(reader(node("homelab-pi5")).readNodes().getFirst().online()).isFalse();
    }

    @Test
    void aSlowAnswerMakesTheNodeOffline() {
        stubAll();
        wireMock.stubFor(get(urlPathEqualTo("/api/4/quicklook"))
                .willReturn(okJson(QUICKLOOK).withChunkedDribbleDelay(10, 5_000)));

        assertThat(reader(node("homelab-pi5")).readNodes().getFirst().online()).isFalse();
    }

    /** Every answer comes within its own time limit, but all of them together take longer than the summary waits. */
    private static WireMockServer slowGlances() {
        WireMockServer slow = new WireMockServer(options().dynamicPort());
        slow.start();
        Map.of("quicklook", QUICKLOOK, "load", LOAD, "fs", FS, "uptime", UPTIME, "sensors", SENSORS, "containers", CONTAINERS)
                .forEach((path, json) -> slow.stubFor(get(urlPathEqualTo("/api/4/" + path)).willReturn(okJson(json).withFixedDelay(500))));
        return slow;
    }

    private static HomelabSummaryService summaries(Machine... machines) {
        GlancesNodeReader reader = new GlancesNodeReader(new InMemoryMachineStore(machines), LOCAL,
                new GlancesProperties(Duration.ofSeconds(1), null), CLOCK);
        return new HomelabSummaryService(new FakeSensorReader(), new FakeClusterReader(), reader, CLOCK,
                Duration.ofSeconds(30), Duration.ofMillis(2_500));
    }

    /** It got past the first answers, so it was slow and not just silent. */
    private static void assertAnsweredSlowly(WireMockServer slow) {
        slow.verify(getRequestedFor(urlPathEqualTo("/api/4/fs")));
    }

    @Test
    void aSlowMachineOnlyAffectsItself() {
        stubAll();
        WireMockServer slow = slowGlances();
        try (HomelabSummaryService service = summaries(TestMachines.at("slow", "127.0.0.1", slow.port()), node("homelab-pi5"))) {
            HomelabSummary summary = service.getSummary();

            assertThat(summary.nodes()).extracting(NodeStatus::id).containsExactly("slow", "homelab-pi5");
            assertThat(summary.nodes()).extracting(NodeStatus::online).containsExactly(false, true);
            assertThat(service.getNodeReadings().stale()).isFalse();
            assertAnsweredSlowly(slow);
        } finally {
            slow.stop();
        }
    }

    @Test
    void aSlowHiddenMachineIsNotNoticedByVisitors() {
        stubAll();
        WireMockServer slow = slowGlances();
        Machine hidden = TestMachines.create("hidden", "Hidden", "", MachineKind.PI, "127.0.0.1", slow.port(), false, false, 0);
        try (HomelabSummaryService service = summaries(hidden, node("homelab-pi5"))) {
            HomelabSummary summary = service.getSummary();

            assertThat(summary.status()).isEqualTo(HomelabStatus.ONLINE);
            assertThat(summary.nodes()).extracting(NodeStatus::id).containsExactly("homelab-pi5");
            assertThat(summary.nodes().getFirst().online()).isTrue();
            assertThat(service.getNodeReadings().stale()).isFalse();
            assertAnsweredSlowly(slow);
        } finally {
            slow.stop();
        }
    }

    @Test
    void anEmptyPlaceInTheAnswersDoesNotStopTheReading() {
        stubAll();
        stub("/api/4/fs", "[null," + FS.strip().substring(1));
        stub("/api/4/sensors", "[null," + SENSORS.strip().substring(1));

        NodeStatus node = reader(node("homelab-pi5")).readNodes().getFirst();

        assertThat(node.metrics().diskPercent()).isEqualTo(13.2);
        assertThat(node.metrics().tempC()).isEqualTo(50.0);
    }
}
