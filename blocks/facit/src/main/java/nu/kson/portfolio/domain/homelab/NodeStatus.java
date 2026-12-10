package nu.kson.portfolio.domain.homelab;

import java.time.Instant;
import java.util.Objects;

/**
 * Status of one homelab node. An online node always has metrics and lastSeen.
 * An offline node may keep the last known metrics and lastSeen.
 */
public record NodeStatus(String id, String displayName, String role, boolean online,
                         NodeMetrics metrics, Instant lastSeen) {

    public NodeStatus {
        if (Objects.requireNonNull(id, "id cannot be null").isBlank()) {
            throw new IllegalArgumentException("id cannot be blank");
        }
        if (Objects.requireNonNull(displayName, "displayName cannot be null").isBlank()) {
            throw new IllegalArgumentException("displayName cannot be blank");
        }
        role = role == null ? "" : role;
        if (online && (metrics == null || lastSeen == null)) {
            throw new IllegalArgumentException("an online node needs metrics and lastSeen");
        }
    }

    public static NodeStatus online(String id, String displayName, String role, NodeMetrics metrics, Instant lastSeen) {
        return new NodeStatus(id, displayName, role, true, metrics, lastSeen);
    }

    public static NodeStatus offline(String id, String displayName, String role) {
        return new NodeStatus(id, displayName, role, false, null, null);
    }

    /**
     * For an offline node: the same node, still offline, with the metrics and lastSeen of {@code previous}.
     * Returns {@code this} when this node is online, when previous is null, has another id or has no metrics.
     */
    public NodeStatus keepingLastKnown(NodeStatus previous) {
        if (online || previous == null || previous.metrics() == null || !id.equals(previous.id())) {
            return this;
        }
        return new NodeStatus(id, displayName, role, false, previous.metrics(), previous.lastSeen());
    }
}
