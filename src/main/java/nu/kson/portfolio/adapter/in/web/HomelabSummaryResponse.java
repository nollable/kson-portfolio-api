package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;
import java.util.List;

public record HomelabSummaryResponse(String status, Instant fetchedAt, boolean stale, List<Sensor> sensors, Cluster cluster) {

    public record Sensor(String label, String value, String unit) {
    }

    public record Cluster(int nodesReady, int nodesTotal, int podsRunning, double cpuUsagePercent) {
    }
}
