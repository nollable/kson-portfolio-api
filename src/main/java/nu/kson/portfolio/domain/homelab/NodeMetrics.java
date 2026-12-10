package nu.kson.portfolio.domain.homelab;

import java.time.Duration;

/**
 * Measurements from one node. The boxed fields may be null when the source does not have them.
 */
public record NodeMetrics(double cpuPercent, double memPercent, Double diskPercent, Double tempC,
                          double load1, Duration uptime, Integer containersRunning) {

    public NodeMetrics {
        requirePercent(cpuPercent, "cpuPercent");
        requirePercent(memPercent, "memPercent");
        if (diskPercent != null) {
            requirePercent(diskPercent, "diskPercent");
        }
        if (tempC != null && !Double.isFinite(tempC)) {
            throw new IllegalArgumentException("tempC must be a finite number");
        }
        if (!Double.isFinite(load1) || load1 < 0) {
            throw new IllegalArgumentException("load1 must be >= 0");
        }
        if (uptime != null && uptime.isNegative()) {
            throw new IllegalArgumentException("uptime cannot be negative");
        }
        if (containersRunning != null && containersRunning < 0) {
            throw new IllegalArgumentException("containersRunning must be >= 0");
        }
    }

    /** Throws IllegalArgumentException(field + " must be between 0 and 100") unless value is finite and 0..100. */
    private static void requirePercent(double value, String field) {
        if (!Double.isFinite(value) || value < 0 || value > 100) {
            throw new IllegalArgumentException(field + " must be between 0 and 100");
        }
    }
}
