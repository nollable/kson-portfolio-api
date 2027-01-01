package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.MetricSample;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface MetricStore {
    /** Samples of machines that have been removed are dropped. */
    void record(List<MetricSample> samples);

    /** The samples of these machines from {@code from} and on, oldest first. */
    List<MetricSample> since(Collection<String> nodeIds, Instant from);

    void deleteBefore(Instant cutoff);
}
