package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.MetricSample;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface MetricStore {
    /**
     * Saves the sample if the machine that was read still exists. It is dropped when that machine has been removed, also
     * when a new one has been given its id.
     *
     * @param machineUid {@code Machine.uid()} of the machine that was read
     */
    void record(long machineUid, MetricSample sample);

    /** The samples of these machines from {@code from} and on, oldest first. */
    List<MetricSample> since(Collection<String> nodeIds, Instant from);

    void deleteBefore(Instant cutoff);
}
