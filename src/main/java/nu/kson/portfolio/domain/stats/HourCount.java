package nu.kson.portfolio.domain.stats;

import java.util.List;

/**
 * Visits that started in one hour of one weekday, in the statistics time zone.
 *
 * @param weekday 1 = Monday to 7 = Sunday
 * @param hour    0 to 23
 * @param days    the days with visits in that hour, newest first. Their visits add up to count
 */
public record HourCount(int weekday, int hour, long count, List<DayVisits> days) {

    public HourCount {
        days = List.copyOf(days);
    }
}
