package nu.kson.portfolio.domain.homelab;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class MetricHistoryTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:07:00Z");

    private static MetricSample sample(String at, double cpu, Double temp) {
        return new MetricSample("pi", Instant.parse(at), cpu, cpu / 2, temp);
    }

    @Test
    void thereAreNinetySixQuartersOldestFirstEndingWithTheCurrentOne() {
        List<HistoryPoint> points = MetricHistory.points(List.of(), NOW);

        assertThat(points).hasSize(96);
        assertThat(points.getFirst().at()).isEqualTo(Instant.parse("2025-12-31T10:15:00Z"));
        assertThat(points.getLast().at()).isEqualTo(Instant.parse("2026-01-01T10:00:00Z"));
    }

    @Test
    void theSamplesOfAQuarterAreAveraged() {
        HistoryPoint last = MetricHistory.points(List.of(
                sample("2026-01-01T10:00:00Z", 10, 40.0),
                sample("2026-01-01T10:05:00Z", 21, null)), NOW).getLast();

        assertThat(last.cpuPercent()).isEqualTo(15.5);
        assertThat(last.memPercent()).isEqualTo(7.8);
        assertThat(last.tempC()).isEqualTo(40.0);
    }

    @Test
    void aGapIsNullAndNotZero() {
        List<HistoryPoint> points = MetricHistory.points(List.of(
                sample("2026-01-01T09:30:00Z", 10, 40.0),
                sample("2026-01-01T10:00:00Z", 10, 40.0)), NOW);

        HistoryPoint gap = points.get(94);
        assertThat(gap.at()).isEqualTo(Instant.parse("2026-01-01T09:45:00Z"));
        assertThat(gap.cpuPercent()).isNull();
        assertThat(gap.memPercent()).isNull();
        assertThat(gap.tempC()).isNull();
        assertThat(points.get(93).cpuPercent()).isEqualTo(10.0);
    }

    @Test
    void olderSamplesAreLeftOut() {
        List<HistoryPoint> points = MetricHistory.points(List.of(sample("2025-12-31T10:14:59Z", 99, null)), NOW);

        assertThat(points).allSatisfy(point -> assertThat(point.cpuPercent()).isNull());
    }
}
