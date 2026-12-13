package nu.kson.portfolio.domain.stats;

import java.time.LocalDate;

/**
 * The statistics for one week, Monday to Sunday, for the Monday mail.
 *
 * @param summary       the week, with the week before as previous totals
 * @param allTimeVisits the visitor counter in the footer, when the report was made
 */
public record WeeklyReport(LocalDate from, LocalDate to, StatsSummary summary, long allTimeVisits) {
}
