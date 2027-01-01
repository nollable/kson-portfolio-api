package nu.kson.portfolio.domain.homelab;

import java.time.Instant;
import java.util.Objects;

/** What one machine measured at one point in time. tempC is null when the machine has no sensor. */
public record MetricSample(String nodeId, Instant at, double cpuPercent, double memPercent, Double tempC) {

    public MetricSample {
        Objects.requireNonNull(nodeId, "nodeId cannot be null");
        Objects.requireNonNull(at, "at cannot be null");
    }
}
