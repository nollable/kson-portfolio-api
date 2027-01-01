package nu.kson.portfolio.adapter.in.web;

import java.util.List;

/**
 * What a machine answered, in our own words: never its raw answer or its error message.
 *
 * @param error   null when it worked, otherwise UNREACHABLE, NOT_GLANCES or WRONG_VERSION. Then the rest is null
 * @param disks   what can be chosen as diskMount
 * @param sensors what can be chosen as tempSensor
 */
public record MachineTestResponse(String error, Metrics metrics, List<Disk> disks, List<Sensor> sensors) {

    /** uptime is text, such as "7d 17h". It and containersRunning can be null. */
    public record Metrics(double cpuPercent, double memPercent, double load1, String uptime, Integer containersRunning) {
    }

    public record Disk(String mount, long sizeBytes, double usedPercent) {
    }

    public record Sensor(String label, double tempC) {
    }
}
