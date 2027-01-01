package nu.kson.portfolio.domain.homelab;

import nu.kson.portfolio.support.TestMachines;
import nu.kson.portfolio.support.FakeNodeReader;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class NodeDomainTest {

    private static final Instant SEEN = Instant.parse("2026-01-01T10:00:00Z");

    private static NodeMetrics metrics() {
        return new NodeMetrics(3.5, 40.8, 13.2, 50.0, 0.09, Duration.ofHours(185), 5);
    }

    @Test
    void metricsKeepTheirValues() {
        NodeMetrics m = metrics();
        assertThat(m.cpuPercent()).isEqualTo(3.5);
        assertThat(m.memPercent()).isEqualTo(40.8);
        assertThat(m.diskPercent()).isEqualTo(13.2);
        assertThat(m.tempC()).isEqualTo(50.0);
        assertThat(m.load1()).isEqualTo(0.09);
        assertThat(m.uptime()).isEqualTo(Duration.ofHours(185));
        assertThat(m.containersRunning()).isEqualTo(5);
    }

    @Test
    void metricsAllowNullForOptionalFields() {
        NodeMetrics m = new NodeMetrics(0, 100, null, null, 0, null, null);
        assertThat(m.diskPercent()).isNull();
        assertThat(m.tempC()).isNull();
        assertThat(m.uptime()).isNull();
        assertThat(m.containersRunning()).isNull();
    }

    @Test
    void metricsRejectCpuAbove100() {
        assertThatThrownBy(() -> new NodeMetrics(100.1, 40, null, null, 0, null, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("cpuPercent must be between 0 and 100");
    }

    @Test
    void metricsRejectNegativeMem() {
        assertThatThrownBy(() -> new NodeMetrics(3, -1, null, null, 0, null, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("memPercent must be between 0 and 100");
    }

    @Test
    void metricsRejectNanDisk() {
        assertThatThrownBy(() -> new NodeMetrics(3, 40, Double.NaN, null, 0, null, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("diskPercent must be between 0 and 100");
    }

    @Test
    void metricsRejectInfiniteTemp() {
        assertThatThrownBy(() -> new NodeMetrics(3, 40, null, Double.POSITIVE_INFINITY, 0, null, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("tempC must be a finite number");
    }

    @Test
    void metricsRejectNegativeLoad() {
        assertThatThrownBy(() -> new NodeMetrics(3, 40, null, null, -0.1, null, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("load1 must be >= 0");
    }

    @Test
    void metricsRejectNegativeUptime() {
        assertThatThrownBy(() -> new NodeMetrics(3, 40, null, null, 0, Duration.ofSeconds(-1), null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("uptime cannot be negative");
    }

    @Test
    void metricsRejectNegativeContainerCount() {
        assertThatThrownBy(() -> new NodeMetrics(3, 40, null, null, 0, null, -1))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("containersRunning must be >= 0");
    }

    @Test
    void onlineNodeHasMetricsAndLastSeen() {
        NodeStatus node = TestMachines.online("homelab-pi5", "Homelab Pi5", "Docker host", metrics(), SEEN);
        assertThat(node.online()).isTrue();
        assertThat(node.metrics()).isEqualTo(metrics());
        assertThat(node.lastSeen()).isEqualTo(SEEN);
    }

    @Test
    void offlineNodeHasNoMetricsAndNoLastSeen() {
        NodeStatus node = TestMachines.offline("homelab-pi5", "Homelab Pi5", "Docker host");
        assertThat(node.online()).isFalse();
        assertThat(node.metrics()).isNull();
        assertThat(node.lastSeen()).isNull();
    }

    @Test
    void nodeRejectsBlankId() {
        assertThatThrownBy(() -> TestMachines.offline(" ", "Homelab Pi5", "Docker host"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("id cannot be blank");
    }

    @Test
    void nodeRejectsBlankDisplayName() {
        assertThatThrownBy(() -> TestMachines.offline("homelab-pi5", "", "Docker host"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("displayName cannot be blank");
    }

    @Test
    void nullRoleBecomesEmpty() {
        assertThat(TestMachines.offline("homelab-pi5", "Homelab Pi5", null).role()).isEqualTo("");
    }

    @Test
    void onlineNodeWithoutMetricsIsRejected() {
        assertThatThrownBy(() -> new NodeStatus("homelab-pi5", "Homelab Pi5", "", null, MachineKind.PI, NodeState.ONLINE, 65, true, true,
                null, SEEN))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("an online node needs metrics and lastSeen");
    }

    @Test
    void onlineNodeWithoutLastSeenIsRejected() {
        assertThatThrownBy(() -> new NodeStatus("homelab-pi5", "Homelab Pi5", "", null, MachineKind.PI, NodeState.ONLINE, 65, true, true,
                metrics(), null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("an online node needs metrics and lastSeen");
    }

    @Test
    void offlineNodeKeepsLastKnownMetricsAndLastSeen() {
        NodeStatus previous = TestMachines.online("homelab-pi5", "Homelab Pi5", "Docker host", metrics(), SEEN);
        NodeStatus now = TestMachines.offline("homelab-pi5", "Homelab Pi5", "Docker host").keepingLastKnown(previous);

        assertThat(now.online()).isFalse();
        assertThat(now.metrics()).isEqualTo(metrics());
        assertThat(now.lastSeen()).isEqualTo(SEEN);
    }

    @Test
    void onlineNodeIgnoresPrevious() {
        NodeStatus previous = TestMachines.online("homelab-pi5", "Homelab Pi5", "", metrics(), SEEN);
        NodeStatus current = TestMachines.online("homelab-pi5", "Homelab Pi5", "",
                new NodeMetrics(1, 1, null, null, 0, null, null), SEEN.plusSeconds(30));

        assertThat(current.keepingLastKnown(previous)).isSameAs(current);
    }

    @Test
    void keepingLastKnownWithNullPreviousReturnsThis() {
        NodeStatus node = TestMachines.offline("homelab-pi5", "Homelab Pi5", "");
        assertThat(node.keepingLastKnown(null)).isSameAs(node);
    }

    @Test
    void keepingLastKnownIgnoresAnotherNode() {
        NodeStatus other = TestMachines.online("ha-pi4", "HA Pi4", "", metrics(), SEEN);
        NodeStatus node = TestMachines.offline("homelab-pi5", "Homelab Pi5", "");
        assertThat(node.keepingLastKnown(other)).isSameAs(node);
    }

    @Test
    void aMachineThatMayBeOffIsRestingWhenItDoesNotAnswer() {
        NodeStatus node = NodeStatus.silent(TestMachines.sleeper("laptop"));
        assertThat(node.state()).isEqualTo(NodeState.RESTING);
        assertThat(node.online()).isFalse();
    }

    @Test
    void aMachineThatMayNotBeOffIsOfflineWhenItDoesNotAnswer() {
        assertThat(NodeStatus.silent(TestMachines.machine("pi")).state()).isEqualTo(NodeState.OFFLINE);
    }

    @Test
    void aRestingMachineThatAnswersIsOnline() {
        assertThat(NodeStatus.answering(TestMachines.sleeper("laptop"), metrics(), SEEN).state()).isEqualTo(NodeState.ONLINE);
    }

    @Test
    void aRestingNodeKeepsLastKnownMetricsAndStaysResting() {
        NodeStatus previous = NodeStatus.answering(TestMachines.sleeper("laptop"), metrics(), SEEN);

        NodeStatus now = NodeStatus.silent(TestMachines.sleeper("laptop")).keepingLastKnown(previous);

        assertThat(now.state()).isEqualTo(NodeState.RESTING);
        assertThat(now.metrics()).isEqualTo(metrics());
        assertThat(now.lastSeen()).isEqualTo(SEEN);
    }

    /** A machine that was removed, and a new one that has been given its id. */
    @Test
    void nothingIsCarriedOverFromAnotherMachineWithTheSameId() {
        NodeStatus removed = NodeStatus.answering(TestMachines.saved(TestMachines.machine("nas"), 1), FakeNodeReader.METRICS,
                Instant.parse("2026-01-01T10:00:00Z"));
        NodeStatus added = NodeStatus.silent(TestMachines.saved(TestMachines.machine("nas"), 2));

        assertThat(added.keepingLastKnown(removed)).isEqualTo(added);
        assertThat(added.asMeasuredIn(removed)).isEqualTo(added);
    }
}
