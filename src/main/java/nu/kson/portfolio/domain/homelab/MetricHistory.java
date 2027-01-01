package nu.kson.portfolio.domain.homelab;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * Puts samples together into the last 24 hours: {@value #POINTS} quarters of an hour on the clock, the one that is
 * going on included, each with the average of its samples.
 */
public final class MetricHistory {

    public static final int POINTS = 96;
    public static final Duration STEP = Duration.ofMinutes(15);

    private MetricHistory() {
    }

    /** Where the oldest quarter starts. */
    public static Instant start(Instant now) {
        long step = STEP.toSeconds();
        long current = Math.floorDiv(now.getEpochSecond(), step) * step;
        return Instant.ofEpochSecond(current - (POINTS - 1) * step);
    }

    /** @param samples of one machine, in any order */
    public static List<HistoryPoint> points(List<MetricSample> samples, Instant now) {
        Instant start = start(now);
        Map<Long, List<MetricSample>> quarters = samples.stream()
                .filter(sample -> !sample.at().isBefore(start))
                .collect(Collectors.groupingBy(sample -> Duration.between(start, sample.at()).dividedBy(STEP)));
        List<HistoryPoint> points = new ArrayList<>(POINTS);
        for (long i = 0; i < POINTS; i++) {
            List<MetricSample> quarter = quarters.getOrDefault(i, List.of());
            points.add(new HistoryPoint(start.plus(STEP.multipliedBy(i)),
                    average(quarter.stream().map(MetricSample::cpuPercent).toList()),
                    average(quarter.stream().map(MetricSample::tempC).filter(Objects::nonNull).toList()),
                    average(quarter.stream().map(MetricSample::memPercent).toList())));
        }
        return points;
    }

    /** With one decimal, or null without any values. */
    private static Double average(List<Double> values) {
        if (values.isEmpty()) {
            return null;
        }
        double sum = values.stream().mapToDouble(Double::doubleValue).sum();
        return Math.round(sum / values.size() * 10) / 10.0;
    }
}
