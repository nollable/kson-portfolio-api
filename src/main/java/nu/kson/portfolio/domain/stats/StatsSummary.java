package nu.kson.portfolio.domain.stats;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Statistics for the days from {@code from} to {@code to}, both included.
 * os, browsers, devices and referrers are counted over visits; clicks per target.
 */
public record StatsSummary(LocalDate from, LocalDate to, List<DailyCount> days, List<LabelCount> clicks,
                           List<LabelCount> os, List<LabelCount> browsers, List<LabelCount> devices,
                           List<LabelCount> referrers, StatsDetails details) {

    /** Label for visits without a referrer: typed address, bookmark or an app that hides it. */
    public static final String DIRECT = "direkt";

    public StatsSummary {
        days = List.copyOf(days);
        clicks = List.copyOf(clicks);
        os = List.copyOf(os);
        browsers = List.copyOf(browsers);
        devices = List.copyOf(devices);
        referrers = referrers == null ? List.of() : List.copyOf(referrers);
        details = details == null ? StatsDetails.EMPTY : details;
    }

    /** Without the details. */
    public StatsSummary(LocalDate from, LocalDate to, List<DailyCount> days, List<LabelCount> clicks,
                        List<LabelCount> os, List<LabelCount> browsers, List<LabelCount> devices,
                        List<LabelCount> referrers) {
        this(from, to, days, clicks, os, browsers, devices, referrers, StatsDetails.EMPTY);
    }

    /** Without referrers. */
    public StatsSummary(LocalDate from, LocalDate to, List<DailyCount> days, List<LabelCount> clicks,
                        List<LabelCount> os, List<LabelCount> browsers, List<LabelCount> devices) {
        this(from, to, days, clicks, os, browsers, devices, List.of());
    }

    public long totalVisits() {
        return days.stream().mapToLong(DailyCount::visits).sum();
    }

    public long totalClicks() {
        return days.stream().mapToLong(DailyCount::clicks).sum();
    }

    public StatsSummary withPrevious(PeriodTotals totals) {
        return new StatsSummary(from, to, days, clicks, os, browsers, devices, referrers, details.withPrevious(totals));
    }

    public StatsSummary withAreas(List<AreaStats> areas) {
        return new StatsSummary(from, to, days, clicks, os, browsers, devices, referrers, details.withAreas(areas));
    }

    /** The same summary with a zero row for every day without events, oldest first. */
    public StatsSummary withEmptyDaysFilled() {
        Map<LocalDate, DailyCount> byDay = days.stream()
                .collect(Collectors.toMap(DailyCount::day, Function.identity(), (a, b) -> a));
        List<DailyCount> all = new ArrayList<>();
        for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
            all.add(byDay.getOrDefault(day, new DailyCount(day, 0, 0)));
        }
        return new StatsSummary(from, to, all, clicks, os, browsers, devices, referrers, details);
    }
}
