package nu.kson.portfolio.domain.homelab;

import java.util.List;

/** What a machine answered when its address was tested. */
public sealed interface MachineTestResult {

    /** @param metrics without disk and temperature, since none has been chosen yet */
    record Answered(NodeMetrics metrics, List<Disk> disks, List<Sensor> sensors) implements MachineTestResult {

        public Answered {
            disks = List.copyOf(disks);
            sensors = List.copyOf(sensors);
        }
    }

    enum Failed implements MachineTestResult {
        /** Nothing answered in time. */
        UNREACHABLE,
        /** Something else than Glances answered. */
        NOT_GLANCES,
        /** Glances, but not version 4. */
        WRONG_VERSION
    }

    record Disk(String mount, long sizeBytes, double usedPercent) {
    }

    /** A temperature sensor. */
    record Sensor(String label, double tempC) {
    }
}
