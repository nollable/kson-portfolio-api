package nu.kson.portfolio.adapter.out.glances;

import nu.kson.portfolio.domain.homelab.NodeMetrics;

/** Turns the Glances responses for one node into {@link NodeMetrics}. */
public final class GlancesMapper {

    private GlancesMapper() {
    }

    /**
     * @param fs         never null
     * @param sensors    null when /api/4/sensors could not be read
     * @param containers null when /api/4/containers could not be read
     */
    public static NodeMetrics toMetrics(GlancesProperties.Node node, GlancesQuicklook quicklook, GlancesLoad load,
                                        GlancesFs[] fs, String uptime, GlancesSensor[] sensors,
                                        GlancesContainer[] containers) {
        return new NodeMetrics(
                clampPercent(quicklook.cpu()),
                clampPercent(quicklook.mem()),
                diskPercent(fs, node.diskMountPoint()),
                tempC(sensors, node.tempSensorLabel()),
                Math.max(0, load.min1()),
                GlancesUptimeParser.parse(uptime),
                runningContainers(containers));
    }

    static double clampPercent(double value) {
        return Math.max(0, Math.min(100, value));
    }

    private static Double diskPercent(GlancesFs[] fs, String mountPoint) {
        for (GlancesFs f : fs) {
            if (f.mnt_point() != null && f.mnt_point().equals(mountPoint)) {
                return clampPercent(f.percent());
            }
        }
        return null;
    }

    private static Double tempC(GlancesSensor[] sensors, String label) {
        if (sensors == null) {
            return null;
        }
        for (GlancesSensor s : sensors) {
            if (s.label() != null && s.label().equals(label)) {
                return s.value();
            }
        }
        return null;
    }

    private static Integer runningContainers(GlancesContainer[] containers) {
        if (containers == null) {
            return null;
        }
        int running = 0;
        for (GlancesContainer c : containers) {
            if ("running".equalsIgnoreCase(c.status())) {
                running++;
            }
        }
        return running;
    }
}
