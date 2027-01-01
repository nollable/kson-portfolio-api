package nu.kson.portfolio.domain.homelab;

import java.time.Instant;
import java.util.Objects;

/**
 * Status of one homelab node, without its address, disk and sensor. An online node always has metrics and lastSeen.
 * A node that does not answer may keep the last known metrics and lastSeen.
 *
 * @param roleEn  null when the machine has no English role
 * @param visible false for a hidden machine, which only admin may see
 * @param machineUid {@link Machine#uid()} of the machine that was read. Two readings are from the same machine only when
 *                   it is the same, since a new machine can have the id of a removed one
 */
public record NodeStatus(String id, String displayName, String role, String roleEn, MachineKind kind, NodeState state,
                         int tempWarn, boolean onMap, boolean visible, NodeMetrics metrics, Instant lastSeen, long machineUid) {

    public NodeStatus {
        Objects.requireNonNull(id, "id cannot be null");
        if (id.isBlank()) {
            throw new IllegalArgumentException("id cannot be blank");
        }
        Objects.requireNonNull(displayName, "displayName cannot be null");
        if (displayName.isBlank()) {
            throw new IllegalArgumentException("displayName cannot be blank");
        }
        Objects.requireNonNull(kind, "kind cannot be null");
        Objects.requireNonNull(state, "state cannot be null");
        if (state == NodeState.ONLINE && (metrics == null || lastSeen == null)) {
            throw new IllegalArgumentException("an online node needs metrics and lastSeen");
        }
        role = Objects.requireNonNullElse(role, "");
    }

    /** Of a machine that is not saved. */
    public NodeStatus(String id, String displayName, String role, String roleEn, MachineKind kind, NodeState state,
                      int tempWarn, boolean onMap, boolean visible, NodeMetrics metrics, Instant lastSeen) {
        this(id, displayName, role, roleEn, kind, state, tempWarn, onMap, visible, metrics, lastSeen, 0);
    }

    public static NodeStatus answering(Machine machine, NodeMetrics metrics, Instant lastSeen) {
        return of(machine, NodeState.ONLINE, metrics, lastSeen);
    }

    /** RESTING when the machine may be turned off, otherwise OFFLINE. Without metrics and lastSeen. */
    public static NodeStatus silent(Machine machine) {
        return of(machine, machine.maySleep() ? NodeState.RESTING : NodeState.OFFLINE, null, null);
    }

    private static NodeStatus of(Machine machine, NodeState state, NodeMetrics metrics, Instant lastSeen) {
        return new NodeStatus(machine.id(), machine.displayName(), machine.role(), machine.roleEn(), machine.kind(),
                state, machine.tempWarn(), machine.onMap(), machine.visible(), metrics, lastSeen, machine.uid());
    }

    public boolean online() {
        return state == NodeState.ONLINE;
    }

    /**
     * For a node that does not answer: the same node with previous.metrics() and previous.lastSeen().
     * Returns {@code this} when this node is online, previous is null, previous.metrics() is null
     * or previous is another machine. Also when previous was hidden and this node is not: what was measured while
     * a machine was hidden is not shown as its last known values.
     */
    public NodeStatus keepingLastKnown(NodeStatus previous) {
        if (online() || previous == null || previous.metrics() == null || !isSameMachineAs(previous)
                || (visible && !previous.visible())) {
            return this;
        }
        return with(state, previous.metrics(), previous.lastSeen());
    }

    /** What is set up in admin comes from this node, and what was measured from previous. {@code this} for another machine. */
    public NodeStatus asMeasuredIn(NodeStatus previous) {
        if (!isSameMachineAs(previous)) {
            return this;
        }
        return with(previous.online() ? NodeState.ONLINE : state, previous.metrics(), previous.lastSeen());
    }

    private boolean isSameMachineAs(NodeStatus other) {
        return id.equals(other.id) && machineUid == other.machineUid;
    }

    private NodeStatus with(NodeState state, NodeMetrics metrics, Instant lastSeen) {
        return new NodeStatus(id, displayName, role, roleEn, kind, state, tempWarn, onMap, visible,
                metrics, lastSeen, machineUid);
    }
}
