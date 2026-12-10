package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.NodeStatus;

import java.util.List;

/** Reads every configured node. A node that does not answer is returned offline, it is not an error. */
public interface NodeStatusReader {
    List<NodeStatus> readNodes();

    /** A disabled source is never called and does not affect the status. */
    default boolean enabled() {
        return true;
    }
}
