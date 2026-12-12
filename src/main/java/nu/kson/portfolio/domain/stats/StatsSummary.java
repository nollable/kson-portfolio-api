package nu.kson.portfolio.domain.stats;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Statistics for the days from {@code from} to {@code to}, both included.
 * os, browsers and devices are counted over visits; clicks per target.
 */
public record StatsSummary(LocalDate from, LocalDate to, List<DailyCount> days, List<LabelCount> clicks,
                           List<LabelCount> os, List<LabelCount> browsers, List<LabelCount> devices) {

    public StatsSummary {
        days = List.copyOf(days);
        clicks = List.copyOf(clicks);
        os = List.copyOf(os);
        browsers = List.copyOf(browsers);
        devices = List.copyOf(devices);
    }

    public long totalVisits() {
        return days.stream().mapToLong(DailyCount::visits).sum();
    }

    public long totalClicks() {
        return days.stream().mapToLong(DailyCount::clicks).sum();
    }

    /** The same summary with a zero row for every day without events, oldest first. */
    public StatsSummary withEmptyDaysFilled() {
        Map<LocalDate, DailyCount> byDay = days.stream()
                .collect(Collectors.toMap(DailyCount::day, Function.identity(), (a, b) -> a));
        List<DailyCount> all = new ArrayList<>();
        for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
            all.add(byDay.getOrDefault(day, new DailyCount(day, 0, 0)));
        }
        return new StatsSummary(from, to, all, clicks, os, browsers, devices);
    }
}
