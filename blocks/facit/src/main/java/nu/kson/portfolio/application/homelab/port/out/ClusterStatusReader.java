package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.ClusterStatus;

public interface ClusterStatusReader {
    ClusterStatus readClusterStatus();

    /** A disabled source is never called and does not affect the status. */
    default boolean enabled() {
        return true;
    }
}
