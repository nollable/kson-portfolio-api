package nu.kson.portfolio.domain.homelab;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

public record HomelabSummary(HomelabStatus status, List<SensorReading> sensors, ClusterStatus cluster, List<NodeStatus> nodes, Instant fetchedAt, boolean stale) {
    
    public HomelabSummary {
        Objects.requireNonNull(status, "status cannot be null");
        Objects.requireNonNull(fetchedAt, "fetchedAt cannot be null");
        sensors = sensors == null ? List.of() : List.copyOf(sensors);
        nodes = nodes == null ? List.of() : List.copyOf(nodes);
    }
    
    public static HomelabSummary offline(Instant now) {
        return new HomelabSummary(HomelabStatus.OFFLINE, List.of(), null, List.of(), now, false);
    }
    
    public HomelabSummary withNodes(List<NodeStatus> nodes) {
        return new HomelabSummary(status, sensors, cluster, nodes, fetchedAt, stale);
    }

    public HomelabSummary asStale() {
        return new HomelabSummary(HomelabStatus.OFFLINE, this.sensors, this.cluster, this.nodes, this.fetchedAt, true);
    }
}
