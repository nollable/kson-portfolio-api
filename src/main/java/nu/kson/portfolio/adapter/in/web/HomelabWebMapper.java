package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.homelab.HomelabSummary;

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
        return new HomelabSummaryResponse(summary.status().name(), summary.fetchedAt(), summary.stale(), sensors, cluster);
    }
}
