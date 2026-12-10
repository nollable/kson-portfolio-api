package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;
import java.util.List;

public record HomelabSummaryResponse(String status, Instant fetchedAt, boolean stale, List<Sensor> sensors, Cluster cluster,
                                     List<Node> nodes) {

    public record Sensor(String label, String value, String unit) {
    }

    public record Cluster(int nodesReady, int nodesTotal, int podsRunning, double cpuUsagePercent) {
    }

    /** Metric fields are null when the node has never been seen or the source lacks them. Never an address. */
    public record Node(String id, String displayName, String role, boolean online,
                       Double cpuPercent, Double memPercent, Double diskPercent, Double tempC, Double load1,
                       String uptime, Integer containersRunning, Instant lastSeen) {
    }
}
