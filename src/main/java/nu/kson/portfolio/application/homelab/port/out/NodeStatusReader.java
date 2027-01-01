package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.NodeStatus;

import java.util.List;

/** Reads every node, hidden ones included. A node that does not answer is returned offline, it is not an error. */
public interface NodeStatusReader {
    List<NodeStatus> readNodes();

    /** Whether visitors may see the node right now. Asked when the nodes could not be read and old values are shown. */
    default boolean isVisible(String id) {
        return true;
    }

    /** A disabled source is never called and does not affect the status. */
    default boolean enabled() {
        return true;
    }
}
