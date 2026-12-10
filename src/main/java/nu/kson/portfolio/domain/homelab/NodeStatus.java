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
        Objects.requireNonNull(id, "id cannot be null");
        if (id.isBlank()) {
            throw new IllegalArgumentException("id cannot be blank");
        }
        Objects.requireNonNull(displayName, "displayName cannot be null");
        if (displayName.isBlank()) {
            throw new IllegalArgumentException("displayName cannot be blank");
        }
        if (online && (metrics == null || lastSeen == null)) {
            throw new IllegalArgumentException("an online node needs metrics and lastSeen");
        }
        role = Objects.requireNonNullElse(role, "");
    }

    /** online = true with the given metrics and lastSeen. */
    public static NodeStatus online(String id, String displayName, String role, NodeMetrics metrics, Instant lastSeen) {
        return new NodeStatus(id, displayName, role, true, metrics, lastSeen);
    }

    /** online = false, metrics null, lastSeen null. */
    public static NodeStatus offline(String id, String displayName, String role) {
        return new NodeStatus(id, displayName, role, false, null, null);
    }

    /**
     * For an offline node: a new NodeStatus with the same id, displayName and role, online false,
     * and previous.metrics() and previous.lastSeen().
     * Return {@code this} when this node is online, previous is null, previous.metrics() is null
     * or previous has another id.
     */
    public NodeStatus keepingLastKnown(NodeStatus previous) {
        if (online || previous == null || previous.metrics() == null || !previous.id().equals(id)) {
            return this;
        }
        return new NodeStatus(id, displayName, role, false, previous.metrics(), previous.lastSeen());
    }
}
