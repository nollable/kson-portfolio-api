package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeStatus;

import java.time.Duration;
import java.util.List;

public final class HomelabWebMapper {

    private HomelabWebMapper() {
    }

    public static HomelabSummaryResponse toResponse(HomelabSummary summary) {
        List<HomelabSummaryResponse.Sensor> sensors = summary.sensors().stream()
                .map(s -> new HomelabSummaryResponse.Sensor(s.label(), s.value(), s.unit()))
                .toList();
        HomelabSummaryResponse.Cluster cluster = summary.cluster() == null ? null : new HomelabSummaryResponse.Cluster(
                summary.cluster().nodesReady(), summary.cluster().nodesTotal(),
                summary.cluster().podsRunning(), summary.cluster().cpuUsagePercent());
        List<HomelabSummaryResponse.Node> nodes = summary.nodes().stream()
                .map(HomelabWebMapper::toNode)
                .toList();
        return new HomelabSummaryResponse(summary.status().name(), summary.fetchedAt(), summary.stale(), sensors, cluster, nodes);
    }

    static HomelabSummaryResponse.Node toNode(NodeStatus node) {
        NodeMetrics m = node.metrics();
        if (m == null) {
            return new HomelabSummaryResponse.Node(node.id(), node.displayName(), node.role(), node.online(),
                    null, null, null, null, null, null, null, node.lastSeen());
        }
        return new HomelabSummaryResponse.Node(node.id(), node.displayName(), node.role(), node.online(),
                m.cpuPercent(), m.memPercent(), m.diskPercent(), m.tempC(), m.load1(),
                formatUptime(m.uptime()), m.containersRunning(), node.lastSeen());
    }

    /** {@code "7d 17h"}, under a day {@code "5h 12m"}, under an hour {@code "12m"}. Null gives null. */
    public static String formatUptime(Duration uptime) {
        if (uptime == null) {
            return null;
        }
        long days = uptime.toDays();
        if (days > 0) {
            return days + "d " + uptime.toHoursPart() + "h";
        }
        if (uptime.toHoursPart() > 0) {
            return uptime.toHoursPart() + "h " + uptime.toMinutesPart() + "m";
        }
        return uptime.toMinutesPart() + "m";
    }
}
