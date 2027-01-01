package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;
import java.util.List;

/**
 * The last 24 hours for every visible machine, at most 96 points each, oldest first. Hidden machines are sampled too,
 * but are never here.
 */
public record HomelabHistoryResponse(List<Node> nodes) {

    public record Node(String id, String displayName, List<Point> points) {
    }

    /** Values are null where there are no samples, which is a gap and not zero. */
    public record Point(Instant at, Double cpuPercent, Double tempC, Double memPercent) {
    }
}
