package nu.kson.portfolio.domain.homelab;

import java.time.Instant;
import java.util.Objects;

/** Whether a machine answered at one point in time. */
public record UptimeSample(String nodeId, Instant at, boolean online) {

    public UptimeSample {
        Objects.requireNonNull(nodeId, "nodeId cannot be null");
        Objects.requireNonNull(at, "at cannot be null");
    }
}
