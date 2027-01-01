package nu.kson.portfolio.support;

import nu.kson.portfolio.application.homelab.port.out.MetricStore;
import nu.kson.portfolio.domain.homelab.MetricSample;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

public class InMemoryMetricStore implements MetricStore {

    public final List<MetricSample> samples = new ArrayList<>();

    @Override
    public void record(long machineUid, MetricSample sample) {
        samples.add(sample);
    }

    @Override
    public List<MetricSample> since(Collection<String> nodeIds, Instant from) {
        return samples.stream().filter(s -> nodeIds.contains(s.nodeId()) && !s.at().isBefore(from)).toList();
    }

    @Override
    public void deleteBefore(Instant cutoff) {
        samples.removeIf(s -> s.at().isBefore(cutoff));
    }
}
