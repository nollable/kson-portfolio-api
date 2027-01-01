package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;
import java.util.List;

/** What visitors get. The address, the disk and the sensor of a machine are only in {@link MachineResponse}, for admin. */
public record HomelabSummaryResponse(String status, Instant fetchedAt, boolean stale, List<Sensor> sensors, Cluster cluster, List<Node> nodes) {

    public record Sensor(String label, String value, String unit) {
    }

    public record Cluster(int nodesReady, int nodesTotal, int podsRunning, double cpuUsagePercent) {
    }

    /**
     * @param roleEn null when the machine has no English role
     * @param kind   PI, LAPTOP or SERVER
     * @param state  ONLINE, OFFLINE or RESTING. online is true only for ONLINE
     */
    public record Node(String id, String displayName, String role, String roleEn, String kind, String state, int tempWarn,
                       boolean onMap, boolean online, Double cpuPercent, Double memPercent, Double diskPercent, Double tempC, Double load1, String uptime,
                       Integer containersRunning, Instant lastSeen) {
    }
}
