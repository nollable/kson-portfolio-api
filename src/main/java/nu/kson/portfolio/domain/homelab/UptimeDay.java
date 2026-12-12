package nu.kson.portfolio.domain.homelab;

import java.time.LocalDate;
import java.util.Objects;

/** One machine's samples for one day. A day without samples has total 0: unknown, not down. */
public record UptimeDay(LocalDate day, long online, long total) {

    public UptimeDay {
        Objects.requireNonNull(day, "day cannot be null");
        if (online < 0 || total < 0 || online > total) {
            throw new IllegalArgumentException("need 0 <= online <= total");
        }
    }

    public static UptimeDay unknown(LocalDate day) {
        return new UptimeDay(day, 0, 0);
    }

    /** 0 to 100, or null when there are no samples. */
    public Double percent() {
        return total == 0 ? null : 100.0 * online / total;
    }
}
