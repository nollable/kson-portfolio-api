package nu.kson.portfolio.domain.stats;

import java.time.LocalDate;

public record DailyCount(LocalDate day, long visits, long clicks) {
}
