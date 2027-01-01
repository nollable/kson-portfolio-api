package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.out.ClusterStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.ClusterStatus;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import nu.kson.portfolio.domain.homelab.SensorReading;
import nu.kson.portfolio.support.FakeClusterReader;
import nu.kson.portfolio.support.FakeNodeReader;
import nu.kson.portfolio.support.FakeSensorReader;
import nu.kson.portfolio.support.MutableClock;
import nu.kson.portfolio.support.TestMachines;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import static nu.kson.portfolio.support.FakeNodeReader.offlineNode;
import static nu.kson.portfolio.support.FakeNodeReader.onlineNode;
import static org.assertj.core.api.Assertions.assertThat;

/** Glances nodes as the third source, and disabled sources. */
class HomelabSummaryServiceNodesTest {

    private static final Instant START = Instant.parse("2026-01-01T10:00:00Z");
    private static final Duration TTL = Duration.ofSeconds(30);

    private FakeSensorReader sensors;
    private FakeClusterReader cluster;
    private FakeNodeReader nodes;
    private MutableClock clock;
    private HomelabSummaryService service;

    @BeforeEach
    void setUp() {
        sensors = new FakeSensorReader();
        cluster = new FakeClusterReader();
        nodes = new FakeNodeReader();
        clock = new MutableClock(START);
        service = new HomelabSummaryService(sensors, cluster, nodes, clock, TTL);
    }

    private HomelabSummary readAgain() {
        clock.advance(TTL.plusSeconds(1));
        return service.getSummary();
    }

    @Test
    void nodeReaderFailureGivesDegradedWithoutNodes() {
        nodes.failure = new SourceUnavailableException("down", null);

        HomelabSummary result = service.getSummary();

        assertThat(result.status()).isEqualTo(HomelabStatus.DEGRADED);
        assertThat(result.nodes()).isEmpty();
        assertThat(result.sensors()).isNotEmpty();
    }

    @Test
    void oneOfflineNodeGivesDegraded() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), offlineNode("ha-pi4"));

        HomelabSummary result = service.getSummary();

        assertThat(result.status()).isEqualTo(HomelabStatus.DEGRADED);
        assertThat(result.nodes()).extracting(NodeStatus::online).containsExactly(true, false);
    }

    @Test
    void allNodesOfflineWhileOtherSourcesWorkGivesDegradedWithTheNodesListed() {
        nodes.nodes = List.of(offlineNode("homelab-pi5"), offlineNode("ha-pi4"));

        HomelabSummary result = service.getSummary();

        assertThat(result.status()).isEqualTo(HomelabStatus.DEGRADED);
        assertThat(result.nodes()).extracting(NodeStatus::id).containsExactly("homelab-pi5", "ha-pi4");
    }

    @Test
    void allNodesOfflineCountsAsFailedSource() {
        HomelabSummary first = service.getSummary();
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        nodes.nodes = List.of(offlineNode("homelab-pi5"));

        HomelabSummary result = readAgain();

        assertThat(result.stale()).isTrue();
        assertThat(result.nodes()).containsExactlyElementsOf(first.nodes());
    }

    @Test
    void emptyNodeListCountsAsFailedSource() {
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        nodes.nodes = List.of();

        assertThat(service.getSummary()).isEqualTo(HomelabSummary.offline(START));
    }

    @Test
    void offlineNodeKeepsMetricsAndLastSeenFromTheLastSuccessfulSummary() {
        service.getSummary();
        nodes.nodes = List.of(offlineNode("homelab-pi5"));

        NodeStatus node = readAgain().nodes().get(0);

        assertThat(node.online()).isFalse();
        assertThat(node.metrics()).isEqualTo(FakeNodeReader.METRICS);
        assertThat(node.lastSeen()).isEqualTo(START);
    }

    @Test
    void lastSeenSurvivesSeveralOfflineReads() {
        service.getSummary();
        nodes.nodes = List.of(offlineNode("homelab-pi5"));
        readAgain();

        NodeStatus node = readAgain().nodes().get(0);

        assertThat(node.lastSeen()).isEqualTo(START);
        assertThat(node.metrics()).isEqualTo(FakeNodeReader.METRICS);
    }

    @Test
    void nodeThatWasNeverSeenStaysWithoutMetrics() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), offlineNode("ha-pi4"));

        NodeStatus node = service.getSummary().nodes().get(1);

        assertThat(node.metrics()).isNull();
        assertThat(node.lastSeen()).isNull();
    }

    @Test
    void nodeThatComesBackUsesTheNewValues() {
        service.getSummary();
        nodes.nodes = List.of(offlineNode("homelab-pi5"));
        readAgain();
        Instant later = clock.instant().plusSeconds(31);
        nodes.nodes = List.of(onlineNode("homelab-pi5", later));

        NodeStatus node = readAgain().nodes().get(0);

        assertThat(node.online()).isTrue();
        assertThat(node.lastSeen()).isEqualTo(later);
    }

    @Test
    void disabledNodeReaderIsNeverCalledAndDoesNotAffectTheStatus() {
        nodes.enabled = false;

        HomelabSummary result = service.getSummary();

        assertThat(nodes.calls).isZero();
        assertThat(result.status()).isEqualTo(HomelabStatus.ONLINE);
        assertThat(result.nodes()).isEmpty();
    }

    @Test
    void disabledClusterReaderIsNeverCalledAndDoesNotAffectTheStatus() {
        ClusterStatusReader disabled = new ClusterStatusReader() {
            @Override
            public ClusterStatus readClusterStatus() {
                throw new AssertionError("a disabled source must not be called");
            }

            @Override
            public boolean enabled() {
                return false;
            }
        };
        service = new HomelabSummaryService(sensors, disabled, nodes, clock, TTL);

        HomelabSummary result = service.getSummary();

        assertThat(result.status()).isEqualTo(HomelabStatus.ONLINE);
        assertThat(result.cluster()).isNull();
    }

    @Test
    void disabledSensorReaderIsNeverCalledAndDoesNotAffectTheStatus() {
        SensorReader disabled = new SensorReader() {
            @Override
            public List<SensorReading> readSensors() {
                throw new AssertionError("a disabled source must not be called");
            }

            @Override
            public boolean enabled() {
                return false;
            }
        };
        service = new HomelabSummaryService(disabled, cluster, nodes, clock, TTL);

        HomelabSummary result = service.getSummary();

        assertThat(result.status()).isEqualTo(HomelabStatus.ONLINE);
        assertThat(result.sensors()).isEmpty();
    }

    @Test
    void allSourcesDisabledGivesOffline() {
        nodes.enabled = false;
        ClusterStatusReader noCluster = new ClusterStatusReader() {
            @Override
            public ClusterStatus readClusterStatus() {
                throw new AssertionError("a disabled source must not be called");
            }

            @Override
            public boolean enabled() {
                return false;
            }
        };
        SensorReader noSensors = new SensorReader() {
            @Override
            public List<SensorReading> readSensors() {
                throw new AssertionError("a disabled source must not be called");
            }

            @Override
            public boolean enabled() {
                return false;
            }
        };
        service = new HomelabSummaryService(noSensors, noCluster, nodes, clock, TTL);

        assertThat(service.getSummary()).isEqualTo(HomelabSummary.offline(START));
    }

    private static NodeStatus resting(String id) {
        return NodeStatus.silent(TestMachines.sleeper(id));
    }

    private void noOtherSourceAnswers() {
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
    }

    @Test
    void aRestingMachineIsNotAnOutage() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), resting("laptop"));

        assertThat(service.getSummary().status()).isEqualTo(HomelabStatus.ONLINE);
    }

    @Test
    void onlyRestingMachinesAreNotAFailedSource() {
        noOtherSourceAnswers();
        nodes.nodes = List.of(resting("laptop"));

        HomelabSummary result = service.getSummary();

        assertThat(result.stale()).isFalse();
        assertThat(result.nodes()).extracting(NodeStatus::id).containsExactly("laptop");
    }

    /** As before: it may be the network, so the machines are not said to be down. */
    @Test
    void aRestingMachineDoesNotHideThatTheOthersFailed() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), resting("laptop"));
        service.getSummary();
        noOtherSourceAnswers();
        nodes.nodes = List.of(offlineNode("homelab-pi5"), resting("laptop"));

        assertThat(readAgain().stale()).isTrue();
    }

    @Test
    void aRemovedMachineIsGoneEvenWhenNothingAnswers() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), onlineNode("ha-pi4", START));
        service.getSummary();
        noOtherSourceAnswers();
        nodes.nodes = List.of(offlineNode("ha-pi4"));

        assertThat(readAgain().nodes()).extracting(NodeStatus::id).containsExactly("ha-pi4");
    }

    @Test
    void theLastMachineIsGoneWhenItIsRemoved() {
        service.getSummary();
        noOtherSourceAnswers();
        nodes.enabled = false;

        assertThat(readAgain().nodes()).isEmpty();
    }

    @Test
    void aNewNameShowsEvenWhenNothingAnswers() {
        service.getSummary();
        noOtherSourceAnswers();
        nodes.nodes = List.of(TestMachines.offline("homelab-pi5", "New name", ""));

        NodeStatus node = readAgain().nodes().getFirst();

        assertThat(node.displayName()).isEqualTo("New name");
        assertThat(node.metrics()).isEqualTo(FakeNodeReader.METRICS);
    }

    @Test
    void theMachinesAreKeptWhenTheyCannotBeRead() {
        HomelabSummary first = service.getSummary();
        noOtherSourceAnswers();
        nodes.failure = new SourceUnavailableException("down", null);

        assertThat(readAgain().nodes()).isEqualTo(first.nodes());
    }

    private static NodeStatus hiddenOnline(String id) {
        return NodeStatus.answering(TestMachines.hidden(id), FakeNodeReader.METRICS, START);
    }

    private static NodeStatus hiddenOffline(String id) {
        return NodeStatus.silent(TestMachines.hidden(id));
    }

    @Test
    void aHiddenMachineIsInTheReadingsButNotInTheSummary() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), hiddenOnline("hidden"));

        assertThat(service.getSummary().nodes()).extracting(NodeStatus::id).containsExactly("homelab-pi5");
        assertThat(service.getNodeReadings().nodes()).extracting(NodeStatus::id).containsExactly("homelab-pi5", "hidden");
        assertThat(service.getNodeReadings().nodes().getLast().metrics()).isEqualTo(FakeNodeReader.METRICS);
        assertThat(nodes.calls).isEqualTo(1);
    }

    @Test
    void aHiddenMachineThatIsDownDoesNotChangeTheStatus() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), hiddenOffline("hidden"));

        assertThat(service.getSummary().status()).isEqualTo(HomelabStatus.ONLINE);
    }

    @Test
    void onlyHiddenMachinesIsTheSameAsNoMachines() {
        nodes.nodes = List.of(hiddenOffline("hidden"));

        assertThat(service.getSummary().status()).isEqualTo(HomelabStatus.ONLINE);
        assertThat(service.getSummary().nodes()).isEmpty();
    }

    @Test
    void aHiddenMachineThatAnswersDoesNotMakeTheSummaryOnline() {
        noOtherSourceAnswers();
        nodes.nodes = List.of(offlineNode("homelab-pi5"), hiddenOnline("hidden"));

        assertThat(service.getSummary()).isEqualTo(HomelabSummary.offline(START));
        assertThat(service.getNodeReadings().stale()).isFalse();
    }

    @Test
    void aHiddenMachineKeepsItsLastKnownMetrics() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), hiddenOnline("hidden"));
        service.getSummary();
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), hiddenOffline("hidden"));
        readAgain();

        NodeStatus hidden = service.getNodeReadings().nodes().getLast();

        assertThat(hidden.online()).isFalse();
        assertThat(hidden.metrics()).isEqualTo(FakeNodeReader.METRICS);
        assertThat(hidden.lastSeen()).isEqualTo(START);
    }

    @Test
    void aMachineThatHasBeenHiddenIsGoneEvenWhenNothingAnswers() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), onlineNode("hidden", START));
        service.getSummary();
        noOtherSourceAnswers();
        nodes.nodes = List.of(offlineNode("homelab-pi5"), hiddenOffline("hidden"));

        assertThat(readAgain().nodes()).extracting(NodeStatus::id).containsExactly("homelab-pi5");
    }

    @Test
    void aMachineThatHasBeenHiddenIsGoneEvenWhenTheMachinesCannotBeRead() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), onlineNode("hidden", START));
        service.getSummary();
        noOtherSourceAnswers();
        nodes.failure = new SourceUnavailableException("down", null);
        nodes.hidden = Set.of("hidden");

        assertThat(readAgain().nodes()).extracting(NodeStatus::id).containsExactly("homelab-pi5");
    }

    @Test
    void readingsAreStaleWhenTheMachinesCannotBeRead() {
        nodes.failure = new SourceUnavailableException("down", null);

        assertThat(service.getNodeReadings().stale()).isTrue();
    }

    @Test
    void readingsAreStaleWhenNothingAnswers() {
        noOtherSourceAnswers();
        nodes.nodes = List.of(offlineNode("homelab-pi5"));

        assertThat(service.getNodeReadings().stale()).isTrue();
    }

    /** The hidden one has been removed, and another machine has been given the same id. */
    @Test
    void whatAHiddenMachineMeasuredIsNotShownForAVisibleOneWithTheSameId() {
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), hiddenOnline("nas"));
        service.getSummary();
        nodes.nodes = List.of(onlineNode("homelab-pi5", START), offlineNode("nas"));

        NodeStatus nas = readAgain().nodes().getLast();

        assertThat(nas.id()).isEqualTo("nas");
        assertThat(nas.metrics()).isNull();
        assertThat(nas.lastSeen()).isNull();
    }
}
