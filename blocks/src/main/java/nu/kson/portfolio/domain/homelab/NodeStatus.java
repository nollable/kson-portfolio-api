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
        // TODO(loop): validate with exactly these messages:
        //   id: Objects.requireNonNull(id, "id cannot be null"); blank -> IllegalArgumentException("id cannot be blank")
        //   displayName: Objects.requireNonNull(displayName, "displayName cannot be null");
        //                blank -> IllegalArgumentException("displayName cannot be blank")
        //   role: null becomes ""
        //   online && (metrics == null || lastSeen == null) -> IllegalArgumentException("an online node needs metrics and lastSeen")
    }

    /** online = true with the given metrics and lastSeen. */
    public static NodeStatus online(String id, String displayName, String role, NodeMetrics metrics, Instant lastSeen) {
        throw new UnsupportedOperationException("TODO(loop)");
    }

    /** online = false, metrics null, lastSeen null. */
    public static NodeStatus offline(String id, String displayName, String role) {
        throw new UnsupportedOperationException("TODO(loop)");
    }

    /**
     * For an offline node: a new NodeStatus with the same id, displayName and role, online false,
     * and previous.metrics() and previous.lastSeen().
     * Return {@code this} when this node is online, previous is null, previous.metrics() is null
     * or previous has another id.
     */
    public NodeStatus keepingLastKnown(NodeStatus previous) {
        throw new UnsupportedOperationException("TODO(loop)");
    }
}
