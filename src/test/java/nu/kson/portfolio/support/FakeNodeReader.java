package nu.kson.portfolio.support;

import nu.kson.portfolio.application.homelab.port.out.NodeStatusReader;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeStatus;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;

/** Returns {@link #nodes}, or throws {@link #failure} if it is set. Counts the calls. */
public final class FakeNodeReader implements NodeStatusReader {

    public static final NodeMetrics METRICS = new NodeMetrics(3.5, 40.8, 13.2, 50.0, 0.09, Duration.ofHours(185), 5);

    public volatile int calls;
    public volatile RuntimeException failure;
    public volatile boolean enabled = true;
    /** Hidden in admin since the nodes were read. */
    public volatile Set<String> hidden = Set.of();
    public volatile List<NodeStatus> nodes = List.of(onlineNode("homelab-pi5", Instant.parse("2026-01-01T10:00:00Z")));

    public static NodeStatus onlineNode(String id, Instant lastSeen) {
        return TestMachines.online(id, "Name " + id, "Role " + id, METRICS, lastSeen);
    }

    public static NodeStatus offlineNode(String id) {
        return TestMachines.offline(id, "Name " + id, "Role " + id);
    }

    @Override
    public List<NodeStatus> readNodes() {
        calls++;
        if (failure != null) {
            throw failure;
        }
        return nodes;
    }

    @Override
    public boolean isVisible(String id) {
        return !hidden.contains(id);
    }

    @Override
    public boolean enabled() {
        return enabled;
    }
}
