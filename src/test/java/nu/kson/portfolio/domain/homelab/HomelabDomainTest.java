package nu.kson.portfolio.domain.homelab;

import nu.kson.portfolio.support.TestMachines;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

public class HomelabDomainTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");
    
    @Test
    public void sensorReading_rejectsBlankEntityId() {
        assertThatThrownBy(() -> new SensorReading("", "label", "value", "unit"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("entityId cannot be blank");
    }
    
    @Test
    public void sensorReading_rejectsBlankLabel() {
        assertThatThrownBy(() -> new SensorReading("entity", "", "value", "unit"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("label cannot be blank");
    }
    
    @Test
    public void sensorReading_handlesNullValue() {
        SensorReading reading = new SensorReading("entity", "label", null, "unit");
        assertThat(reading.value()).isEqualTo("unknown");
    }
    
    @Test
    public void sensorReading_handlesNullUnit() {
        SensorReading reading = new SensorReading("entity", "label", "value", null);
        assertThat(reading.unit()).isEqualTo("");
    }
    
    @Test
    public void clusterStatus_rejectsNegativeNumbers() {
        assertThatThrownBy(() -> new ClusterStatus(-1, 2, 3, 50.0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("All numbers must be >= 0");
    }
    
    @Test
    public void clusterStatus_rejectsNodesReadyExceedingTotal() {
        assertThatThrownBy(() -> new ClusterStatus(3, 2, 3, 50.0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("nodesReady cannot exceed nodesTotal");
    }
    
    @Test
    public void clusterStatus_rejectsInvalidCpuUsage() {
        assertThatThrownBy(() -> new ClusterStatus(1, 2, 3, 100.5))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("cpuUsagePercent must be between 0 and 100");
    }
    
    @Test
    public void homelabSummary_handlesNullSensors() {
        HomelabSummary summary = new HomelabSummary(HomelabStatus.ONLINE, null, null, null, NOW, false);
        assertThat(summary.sensors()).isEmpty();
    }
    
    @Test
    public void homelabSummary_sensorsAreUnmodifiable() {
        List<SensorReading> sensors = List.of(new SensorReading("entity", "label", "value", "unit"));
        HomelabSummary summary = new HomelabSummary(HomelabStatus.ONLINE, sensors, null, List.of(), NOW, false);
        
        assertThatThrownBy(() -> summary.sensors().add(new SensorReading("entity2", "label2", "value2", "unit2")))
                .isInstanceOf(UnsupportedOperationException.class);
    }
    
    @Test
    public void homelabSummary_clusterMayBeNull() {
        HomelabSummary summary = new HomelabSummary(HomelabStatus.ONLINE, List.of(), null, List.of(), NOW, false);
        assertThat(summary.cluster()).isNull();
    }
    
    @Test
    public void homelabSummary_offlineCreatesCorrectInstance() {
        Instant now = NOW;
        HomelabSummary summary = HomelabSummary.offline(now);
        
        assertThat(summary.status()).isEqualTo(HomelabStatus.OFFLINE);
        assertThat(summary.sensors()).isEmpty();
        assertThat(summary.cluster()).isNull();
        assertThat(summary.nodes()).isEmpty();
        assertThat(summary.fetchedAt()).isEqualTo(now);
        assertThat(summary.stale()).isFalse();
    }
    
    @Test
    public void homelabSummary_asStale() {
        Instant now = NOW;
        List<SensorReading> sensors = List.of(new SensorReading("entity", "label", "value", "unit"));
        ClusterStatus cluster = new ClusterStatus(1, 2, 3, 50.0);
        
        List<NodeStatus> nodes = List.of(TestMachines.offline("homelab-pi5", "Homelab Pi5", ""));
        
        HomelabSummary original = new HomelabSummary(HomelabStatus.ONLINE, sensors, cluster, nodes, now, false);
        HomelabSummary stale = original.asStale();
        
        assertThat(stale.status()).isEqualTo(HomelabStatus.OFFLINE);
        assertThat(stale.sensors()).containsExactlyElementsOf(sensors);
        assertThat(stale.cluster()).isEqualTo(cluster);
        assertThat(stale.nodes()).containsExactlyElementsOf(nodes);
        assertThat(stale.fetchedAt()).isEqualTo(now);
        assertThat(stale.stale()).isTrue();
    }

    @Test
    public void clusterStatus_rejectsNanCpuUsage() {
        assertThatThrownBy(() -> new ClusterStatus(1, 2, 3, Double.NaN))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    public void clusterStatus_rejectsInfiniteCpuUsage() {
        assertThatThrownBy(() -> new ClusterStatus(1, 2, 3, Double.POSITIVE_INFINITY))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    public void homelabSummary_handlesNullNodes() {
        HomelabSummary summary = new HomelabSummary(HomelabStatus.ONLINE, null, null, null, NOW, false);
        assertThat(summary.nodes()).isEmpty();
    }

    @Test
    public void homelabSummary_nodesAreUnmodifiable() {
        List<NodeStatus> nodes = List.of(TestMachines.offline("homelab-pi5", "Homelab Pi5", ""));
        HomelabSummary summary = new HomelabSummary(HomelabStatus.ONLINE, null, null, nodes, NOW, false);

        assertThatThrownBy(() -> summary.nodes().add(TestMachines.offline("ha-pi4", "HA Pi4", "")))
                .isInstanceOf(UnsupportedOperationException.class);
    }
}
