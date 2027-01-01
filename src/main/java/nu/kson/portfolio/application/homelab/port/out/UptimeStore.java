package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.UptimeDay;
import nu.kson.portfolio.domain.homelab.UptimeSample;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

public interface UptimeStore {
    /** Only for the machine that was read, as in {@link MetricStore#record}. */
    void record(long machineUid, UptimeSample sample);

    /** Days with samples per node id, from and to inclusive, days counted in {@code zone}. Days without samples are left out. */
    Map<String, List<UptimeDay>> daily(LocalDate from, LocalDate to, ZoneId zone);

    void deleteBefore(Instant cutoff);
}
