package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.in.GetHomelabSummaryUseCase;
import nu.kson.portfolio.application.homelab.port.in.GetNodeReadingsUseCase;
import nu.kson.portfolio.application.homelab.port.in.GetUptimeUseCase;
import nu.kson.portfolio.application.homelab.port.in.RecordUptimeUseCase;
import nu.kson.portfolio.application.homelab.port.out.MetricStore;
import nu.kson.portfolio.application.homelab.port.out.UptimeStore;
import nu.kson.portfolio.domain.homelab.MetricSample;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeReadings;
import nu.kson.portfolio.domain.homelab.NodeState;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import nu.kson.portfolio.domain.homelab.NodeUptime;
import nu.kson.portfolio.domain.homelab.UptimeDay;
import nu.kson.portfolio.domain.homelab.UptimeSample;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Uptime and metric history for the machines. A scheduler calls {@link #recordSample()} every few minutes; the
 * machines are the same as in the homelab summary, so a new machine in admin shows up by itself.
 * A machine that is resting gets no sample: it may be turned off, so that is neither uptime nor an outage.
 * Hidden machines are sampled too, but only the visible ones are shown.
 * The metrics come from the same reading, for the machines that answer.
 * Stale readings (the sources could not be read at all) are not recorded: then we do not know, rather than down.
 */
public class UptimeService implements RecordUptimeUseCase, GetUptimeUseCase {

    private final GetHomelabSummaryUseCase summaries;
    private final GetNodeReadingsUseCase readings;
    private final UptimeStore store;
    private final MetricStore metrics;
    private final Clock clock;
    private final ZoneId zone;
    private final Duration retention;
    private final int maxDays;
    private final Duration metricRetention;

    public UptimeService(GetHomelabSummaryUseCase summaries, GetNodeReadingsUseCase readings, UptimeStore store,
                         Clock clock, ZoneId zone, Duration retention, int maxDays,
                         MetricStore metrics, Duration metricRetention) {
        this.summaries = summaries;
        this.readings = readings;
        this.store = store;
        this.clock = clock;
        this.zone = zone;
        this.retention = retention;
        this.maxDays = Math.max(1, maxDays);
        this.metrics = metrics;
        this.metricRetention = metricRetention;
    }

    @Override
    public void recordSample() {
        NodeReadings current = readings.getNodeReadings();
        Instant now = clock.instant();
        if (!current.stale()) {
            store.record(current.nodes().stream()
                    .filter(n -> n.state() != NodeState.RESTING)
                    .map(n -> new UptimeSample(n.id(), now, n.online()))
                    .toList());
            metrics.record(current.nodes().stream()
                    .filter(NodeStatus::online) // a silent machine may still carry its last known values
                    .map(n -> sample(n.id(), now, n.metrics()))
                    .toList());
        }
        store.deleteBefore(now.minus(retention));
        metrics.deleteBefore(now.minus(metricRetention));
    }

    private static MetricSample sample(String nodeId, Instant at, NodeMetrics measured) {
        return new MetricSample(nodeId, at, measured.cpuPercent(), measured.memPercent(), measured.tempC());
    }

    @Override
    public List<NodeUptime> uptime(int days) {
        int span = Math.max(1, Math.min(maxDays, days));
        LocalDate to = LocalDate.ofInstant(clock.instant(), zone);
        LocalDate from = to.minusDays(span - 1L);
        Map<String, List<UptimeDay>> stored = store.daily(from, to, zone);
        List<NodeUptime> result = new ArrayList<>();
        for (NodeStatus node : summaries.getSummary().nodes()) {
            Map<LocalDate, UptimeDay> byDay = stored.getOrDefault(node.id(), List.of()).stream()
                    .collect(Collectors.toMap(UptimeDay::day, Function.identity(), (a, b) -> a));
            List<UptimeDay> filled = new ArrayList<>();
            for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
                filled.add(byDay.getOrDefault(day, UptimeDay.unknown(day)));
            }
            result.add(new NodeUptime(node.id(), node.displayName(), filled));
        }
        return result;
    }
}
