package nu.kson.portfolio.adapter.out.glances;

import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.NodeMetrics;

/** Turns the Glances responses for one node into {@link NodeMetrics}. */
public final class GlancesMapper {

    private GlancesMapper() {
    }

    /**
     * new NodeMetrics(
     *   clampPercent(quicklook.cpu()), clampPercent(quicklook.mem()),
     *   diskPercent(fs, machine.diskMount()), tempC(sensors, machine.tempSensor()),
     *   Math.max(0, load.min1()), GlancesUptimeParser.parse(uptime), runningContainers(containers))
     *
     * @param fs         never null
     * @param sensors    null when /api/4/sensors could not be read
     * @param containers null when /api/4/containers could not be read
     */
    public static NodeMetrics toMetrics(Machine machine, GlancesQuicklook quicklook, GlancesLoad load,
                                        GlancesFs[] fs, String uptime, GlancesSensor[] sensors,
                                        GlancesContainer[] containers) {
        return new NodeMetrics(
                clampPercent(quicklook.cpu()),
                clampPercent(quicklook.mem()),
                diskPercent(fs, machine.diskMount()),
                tempC(sensors, machine.tempSensor()),
                Math.max(0, load.min1()),
                GlancesUptimeParser.parse(uptime),
                runningContainers(containers)
        );
    }

    /** Math.max(0, Math.min(100, value)). */
    static double clampPercent(double value) {
        return Math.max(0, Math.min(100, value));
    }

    /** clampPercent(percent) of the first element whose mnt_point equals mountPoint, otherwise null. */
    private static Double diskPercent(GlancesFs[] fs, String mountPoint) {
        for (GlancesFs fsEntry : fs) {
            if (fsEntry != null && fsEntry.mnt_point() != null && fsEntry.mnt_point().equals(mountPoint)) {
                return clampPercent(fsEntry.percent());
            }
        }
        return null;
    }

    /** null when sensors is null. Otherwise value() of the first sensor whose label equals label, or null. */
    private static Double tempC(GlancesSensor[] sensors, String label) {
        if (sensors == null) {
            return null;
        }
        for (GlancesSensor sensor : sensors) {
            if (sensor != null && sensor.label() != null && sensor.label().equals(label)) {
                return sensor.value();
            }
        }
        return null;
    }

    /** null when containers is null. Otherwise the number whose status is "running", ignoring case. */
    static Integer runningContainers(GlancesContainer[] containers) {
        if (containers == null) {
            return null;
        }
        int count = 0;
        for (GlancesContainer container : containers) {
            if (container != null && "running".equalsIgnoreCase(container.status())) {
                count++;
            }
        }
        return count;
    }
}
