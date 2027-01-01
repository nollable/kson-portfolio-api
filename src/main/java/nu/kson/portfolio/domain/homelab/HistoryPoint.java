package nu.kson.portfolio.domain.homelab;

import java.time.Instant;

/** One quarter of an hour. The values are null when nothing was sampled, which is a gap and not zero. */
public record HistoryPoint(Instant at, Double cpuPercent, Double tempC, Double memPercent) {
}
