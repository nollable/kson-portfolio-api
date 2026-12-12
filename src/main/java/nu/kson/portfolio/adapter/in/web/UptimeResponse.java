package nu.kson.portfolio.adapter.in.web;

import java.time.LocalDate;
import java.util.List;

/** percent is 0 to 100, or null when there are no samples (before the history started, or the API was down). */
public record UptimeResponse(List<Node> nodes) {

    public record Node(String id, String displayName, Double percent, List<Day> days) {
    }

    public record Day(LocalDate day, Double percent) {
    }
}
