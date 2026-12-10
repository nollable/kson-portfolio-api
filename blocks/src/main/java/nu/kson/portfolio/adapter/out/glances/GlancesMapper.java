package nu.kson.portfolio.adapter.out.glances;

import nu.kson.portfolio.domain.homelab.NodeMetrics;

/** Turns the Glances responses for one node into {@link NodeMetrics}. */
public final class GlancesMapper {

    private GlancesMapper() {
    }

    /**
     * new NodeMetrics(
     *   clampPercent(quicklook.cpu()), clampPercent(quicklook.mem()),
     *   diskPercent(fs, node.diskMountPoint()), tempC(sensors, node.tempSensorLabel()),
     *   Math.max(0, load.min1()), GlancesUptimeParser.parse(uptime), runningContainers(containers))
     *
     * @param fs         never null
     * @param sensors    null when /api/4/sensors could not be read
     * @param containers null when /api/4/containers could not be read
     */
    public static NodeMetrics toMetrics(GlancesProperties.Node node, GlancesQuicklook quicklook, GlancesLoad load,
                                        GlancesFs[] fs, String uptime, GlancesSensor[] sensors,
                                        GlancesContainer[] containers) {
        throw new UnsupportedOperationException("TODO(loop)");
    }

    /** Math.max(0, Math.min(100, value)). */
    static double clampPercent(double value) {
        throw new UnsupportedOperationException("TODO(loop)");
    }

    /** clampPercent(percent) of the first element whose mnt_point equals mountPoint, otherwise null. */
    private static Double diskPercent(GlancesFs[] fs, String mountPoint) {
        throw new UnsupportedOperationException("TODO(loop)");
    }

    /** null when sensors is null. Otherwise value() of the first sensor whose label equals label, or null. */
    private static Double tempC(GlancesSensor[] sensors, String label) {
        throw new UnsupportedOperationException("TODO(loop)");
    }

    /** null when containers is null. Otherwise the number whose status is "running", ignoring case. */
    private static Integer runningContainers(GlancesContainer[] containers) {
        throw new UnsupportedOperationException("TODO(loop)");
    }
}
