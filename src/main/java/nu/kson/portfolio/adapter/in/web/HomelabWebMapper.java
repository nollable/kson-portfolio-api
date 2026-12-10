package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.NodeStatus;

import java.time.Duration;
import java.time.Instant;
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

    public static HomelabSummaryResponse.Node toNode(NodeStatus node) {
        if (!node.online() && node.metrics() == null) {
            return new HomelabSummaryResponse.Node(
                    node.id(),
                    node.displayName(),
                    node.role(),
                    node.online(),
                    null, null, null, null, null, null, null,
                    node.lastSeen()
            );
        }
        
        var metrics = node.metrics();
        return new HomelabSummaryResponse.Node(
                node.id(),
                node.displayName(),
                node.role(),
                node.online(),
                metrics.cpuPercent(),
                metrics.memPercent(),
                metrics.diskPercent(),
                metrics.tempC(),
                metrics.load1(),
                formatUptime(metrics.uptime()),
                metrics.containersRunning(),
                node.lastSeen()
        );
    }

    public static String formatUptime(Duration uptime) {
        if (uptime == null) {
            return null;
        }
        
        long days = uptime.toDays();
        long hours = uptime.toHours() % 24;
        long minutes = uptime.toMinutes() % 60;
        
        if (days > 0) {
            return days + "d " + hours + "h";
        } else if (hours > 0) {
            return hours + "h " + minutes + "m";
        } else {
            return minutes + "m";
        }
    }
}
