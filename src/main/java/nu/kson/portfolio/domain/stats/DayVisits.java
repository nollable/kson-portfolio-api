package nu.kson.portfolio.domain.stats;

import java.time.LocalDate;

/** Visitors on one day, counted once per visitor. */
public record DayVisits(LocalDate day, long visits) {
}
