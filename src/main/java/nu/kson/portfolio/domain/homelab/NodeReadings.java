package nu.kson.portfolio.domain.homelab;

import java.util.List;

/**
 * What every machine last answered, hidden ones included. Only for admin and the history: visitors get
 * {@link HomelabSummary}, which never has the hidden ones.
 *
 * @param stale true when nothing at all could be read. Then we do not know, rather than that the machines are down
 */
public record NodeReadings(List<NodeStatus> nodes, boolean stale) {

    public NodeReadings {
        nodes = List.copyOf(nodes);
    }
}
