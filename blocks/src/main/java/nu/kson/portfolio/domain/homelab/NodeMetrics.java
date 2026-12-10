package nu.kson.portfolio.domain.homelab;

import java.time.Duration;

/**
 * Measurements from one node. The boxed fields may be null when the source does not have them.
 */
public record NodeMetrics(double cpuPercent, double memPercent, Double diskPercent, Double tempC,
                          double load1, Duration uptime, Integer containersRunning) {

    public NodeMetrics {
        // TODO(loop): validate, in this order, with IllegalArgumentException and exactly these messages:
        //   cpuPercent: requirePercent(cpuPercent, "cpuPercent")
        //   memPercent: requirePercent(memPercent, "memPercent")
        //   diskPercent: only when not null, requirePercent(diskPercent, "diskPercent")
        //   tempC: when not null and not finite -> "tempC must be a finite number"
        //   load1: not finite or < 0 -> "load1 must be >= 0"
        //   uptime: when not null and negative -> "uptime cannot be negative"
        //   containersRunning: when not null and < 0 -> "containersRunning must be >= 0"
    }

    /** Throws IllegalArgumentException(field + " must be between 0 and 100") unless value is finite and 0..100. */
    private static void requirePercent(double value, String field) {
        throw new UnsupportedOperationException("TODO(loop)");
    }
}
