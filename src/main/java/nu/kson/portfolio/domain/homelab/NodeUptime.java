package nu.kson.portfolio.domain.homelab;

import java.util.List;
import java.util.Objects;

/** One machine's days, oldest first. */
public record NodeUptime(String id, String displayName, List<UptimeDay> days) {

    public NodeUptime {
        Objects.requireNonNull(id, "id cannot be null");
        Objects.requireNonNull(displayName, "displayName cannot be null");
        days = days == null ? List.of() : List.copyOf(days);
    }

    /** Over all samples in the period, so a day with few samples weighs less. Null when there are none. */
    public Double percent() {
        long online = days.stream().mapToLong(UptimeDay::online).sum();
        long total = days.stream().mapToLong(UptimeDay::total).sum();
        return total == 0 ? null : 100.0 * online / total;
    }
}
