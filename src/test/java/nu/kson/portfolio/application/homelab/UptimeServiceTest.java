package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.out.UptimeStore;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.MetricSample;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeReadings;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import nu.kson.portfolio.domain.homelab.NodeUptime;
import nu.kson.portfolio.domain.homelab.UptimeDay;
import nu.kson.portfolio.domain.homelab.UptimeSample;
import nu.kson.portfolio.support.InMemoryMetricStore;
import nu.kson.portfolio.support.MutableClock;
import nu.kson.portfolio.support.TestMachines;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class UptimeServiceTest {

    private static final ZoneId ZONE = ZoneId.of("Europe/Stockholm");

    /** Keeps the samples in a list and groups them by local day like the SQL does. */
    private static final class InMemoryUptimeStore implements UptimeStore {
        final List<UptimeSample> samples = new ArrayList<>();

        public void record(long machineUid, UptimeSample s) { samples.add(s); }

        public Map<String, List<UptimeDay>> daily(LocalDate from, LocalDate to, ZoneId zone) {
            return samples.stream()
                    .filter(s -> !LocalDate.ofInstant(s.at(), zone).isBefore(from) && !LocalDate.ofInstant(s.at(), zone).isAfter(to))
                    .collect(Collectors.groupingBy(UptimeSample::nodeId, Collectors.collectingAndThen(Collectors.toList(), list ->
                            list.stream().collect(Collectors.groupingBy(s -> LocalDate.ofInstant(s.at(), zone)))
                                    .entrySet().stream()
                                    .map(e -> new UptimeDay(e.getKey(), e.getValue().stream().filter(UptimeSample::online).count(), e.getValue().size()))
                                    .toList())));
        }

        public void deleteBefore(Instant cutoff) { samples.removeIf(s -> s.at().isBefore(cutoff)); }
    }

    private InMemoryUptimeStore store;
    private InMemoryMetricStore metrics;
    private MutableClock clock;
    private HomelabSummary summary;
    private List<NodeStatus> hidden;
    private UptimeService service;

    private static NodeStatus online(String id) {
        return TestMachines.online(id, id.toUpperCase(), "", new NodeMetrics(10.0, 20.0, 30.0, 40.0, 0.1, Duration.ofDays(1), 3), Instant.EPOCH);
    }

    private NodeReadings readings() {
        return new NodeReadings(Stream.concat(summary.nodes().stream(), hidden.stream()).toList(), summary.stale());
    }

    @BeforeEach
    void setUp() {
        hidden = List.of();
        store = new InMemoryUptimeStore();
        clock = new MutableClock(Instant.parse("2026-12-12T10:00:00Z"));
        summary = new HomelabSummary(HomelabStatus.ONLINE, List.of(), null,
                List.of(online("pi5"), TestMachines.offline("pi4", "PI4", "")), clock.instant(), false);
        metrics = new InMemoryMetricStore();
        service = new UptimeService(() -> summary, this::readings, store, clock, ZONE, Duration.ofDays(90), 90,
                metrics, Duration.ofDays(7));
    }

    @Test
    void recordsOneSamplePerMachine() {
        service.recordSample();

        assertThat(store.samples).extracting(UptimeSample::nodeId, UptimeSample::online)
                .containsExactly(org.assertj.core.groups.Tuple.tuple("pi5", true), org.assertj.core.groups.Tuple.tuple("pi4", false));
    }

    @Test
    void aStaleSummaryIsNotRecorded() {
        summary = summary.asStale();
        service.recordSample();

        assertThat(store.samples).isEmpty();
    }

    @Test
    void oldSamplesAreDropped() {
        store.record(0, new UptimeSample("pi5", clock.instant().minus(Duration.ofDays(91)), true));
        service.recordSample();

        assertThat(store.samples).hasSize(2);
    }

    @Test
    void everyDayIsListedOldestFirstAndDaysWithoutSamplesAreUnknown() {
        service.recordSample();
        clock.advance(Duration.ofDays(1));
        summary = new HomelabSummary(HomelabStatus.ONLINE, List.of(), null,
                List.of(online("pi5"), online("pi4")), clock.instant(), false);
        service.recordSample();

        List<NodeUptime> result = service.uptime(3);

        assertThat(result).extracting(NodeUptime::id).containsExactly("pi5", "pi4");
        NodeUptime pi4 = result.get(1);
        assertThat(pi4.displayName()).isEqualTo("PI4");
        assertThat(pi4.days()).extracting(UptimeDay::day)
                .containsExactly(LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 12), LocalDate.of(2026, 12, 13));
        assertThat(pi4.days()).extracting(UptimeDay::percent).containsExactly(null, 0.0, 100.0);
        assertThat(pi4.percent()).isEqualTo(50.0);
    }

    @Test
    void daysAreClampedToTheMax() {
        assertThat(service.uptime(500).getFirst().days()).hasSize(90);
        assertThat(service.uptime(0).getFirst().days()).hasSize(1);
    }

    private static NodeStatus resting() {
        return NodeStatus.silent(TestMachines.sleeper("laptop"));
    }

    private void only(NodeStatus node) {
        summary = new HomelabSummary(HomelabStatus.ONLINE, List.of(), null, List.of(node), clock.instant(), false);
    }

    @Test
    void aHiddenMachineIsSampledButNotShown() {
        only(online("pi5"));
        hidden = List.of(online("hidden"));
        service.recordSample();

        assertThat(store.samples).extracting(UptimeSample::nodeId).containsExactly("pi5", "hidden");
        assertThat(service.uptime(1)).extracting(NodeUptime::id).containsExactly("pi5");
    }

    @Test
    void aRestingMachineGetsNoSample() {
        only(resting());
        service.recordSample();

        assertThat(store.samples).isEmpty();
    }

    @Test
    void restDoesNotLowerTheUptime() {
        only(online("laptop"));
        service.recordSample();
        clock.advance(Duration.ofDays(1));
        only(resting());
        service.recordSample();

        NodeUptime laptop = service.uptime(2).getFirst();

        assertThat(laptop.percent()).isEqualTo(100.0);
        assertThat(laptop.days()).extracting(UptimeDay::percent).containsExactly(100.0, null);
    }

    @Test
    void aMachineWithoutAnySamplesHasNoPercent() {
        only(resting());
        service.recordSample();

        assertThat(service.uptime(30).getFirst().percent()).isNull();
    }

    @Test
    void theMetricsAreSampledAtTheSameTimeAsTheUptimeForTheMachinesThatAnswer() {
        hidden = List.of(online("hidden"));
        service.recordSample();

        assertThat(metrics.samples).containsExactly(
                new MetricSample("pi5", clock.instant(), 10.0, 20.0, 40.0),
                new MetricSample("hidden", clock.instant(), 10.0, 20.0, 40.0));
    }

    @Test
    void aStaleReadingGivesNoMetrics() {
        summary = summary.asStale();
        service.recordSample();

        assertThat(metrics.samples).isEmpty();
    }

    @Test
    void metricsOlderThanSevenDaysAreDropped() {
        List.of(
                new MetricSample("pi5", clock.instant().minus(Duration.ofDays(7)).minusSeconds(1), 1, 1, null),
                new MetricSample("pi5", clock.instant().minus(Duration.ofDays(6)), 2, 2, null)).forEach(sample -> metrics.record(0, sample));
        service.recordSample();

        assertThat(metrics.samples).extracting(MetricSample::cpuPercent).containsExactly(2.0, 10.0);
    }
}
