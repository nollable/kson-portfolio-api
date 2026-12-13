package nu.kson.portfolio.domain.stats;

/**
 * Visits that started in one hour of one weekday, in the statistics time zone.
 *
 * @param weekday 1 = Monday to 7 = Sunday
 * @param hour    0 to 23
 */
public record HourCount(int weekday, int hour, long count) {
}
