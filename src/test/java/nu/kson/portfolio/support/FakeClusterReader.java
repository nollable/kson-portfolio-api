package nu.kson.portfolio.support;

import nu.kson.portfolio.application.homelab.port.out.ClusterStatusReader;
import nu.kson.portfolio.domain.homelab.ClusterStatus;

/** Returns {@link #status}, or throws {@link #failure} if it is set. Counts the calls. */
public final class FakeClusterReader implements ClusterStatusReader {
    public volatile int calls;
    public volatile RuntimeException failure;
    public volatile ClusterStatus status = new ClusterStatus(2, 2, 17, 23.4);

    @Override
    public ClusterStatus readClusterStatus() {
        calls++;
        if (failure != null) {
            throw failure;
        }
        return status;
    }
}
