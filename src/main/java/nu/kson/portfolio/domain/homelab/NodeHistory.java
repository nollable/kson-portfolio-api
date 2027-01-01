package nu.kson.portfolio.domain.homelab;

import java.util.List;

/** The last 24 hours of one machine, oldest first. */
public record NodeHistory(String id, String displayName, List<HistoryPoint> points) {

    public NodeHistory {
        points = List.copyOf(points);
    }
}
