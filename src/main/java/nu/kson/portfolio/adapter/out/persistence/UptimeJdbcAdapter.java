package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.homelab.port.out.UptimeStore;
import nu.kson.portfolio.domain.homelab.UptimeDay;
import nu.kson.portfolio.domain.homelab.UptimeSample;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;

/** Table {@code uptime_sample} from Flyway V7. One row per machine and sample. */
@Component
public class UptimeJdbcAdapter implements UptimeStore {

    private final JdbcClient jdbc;

    public UptimeJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    /** Only for a machine that still exists, as in {@link MetricJdbcAdapter#record}. */
    @Override
    public void record(List<UptimeSample> samples) {
        for (UptimeSample sample : samples) {
            jdbc.sql("""
                            insert into uptime_sample (node_id, sampled_at, online)
                            select id, :at, :online from machine where id = :node for key share""")
                    .param("node", sample.nodeId())
                    .param("at", Timestamp.from(sample.at()))
                    .param("online", sample.online())
                    .update();
        }
    }

    @Override
    public Map<String, List<UptimeDay>> daily(LocalDate from, LocalDate to, ZoneId zone) {
        Instant start = from.atStartOfDay(zone).toInstant();
        Instant end = to.plusDays(1).atStartOfDay(zone).toInstant();
        Map<String, List<UptimeDay>> result = new LinkedHashMap<>();
        jdbc.sql("""
                        select node_id, cast(sampled_at at time zone :zone as date) as day,
                               count(*) filter (where online) as online, count(*) as total
                        from uptime_sample where sampled_at >= :start and sampled_at < :end
                        group by node_id, day order by node_id, day""")
                .param("zone", zone.getId())
                .param("start", Timestamp.from(start))
                .param("end", Timestamp.from(end))
                .query((rs, n) -> {
                    result.computeIfAbsent(rs.getString("node_id"), k -> new ArrayList<>())
                            .add(new UptimeDay(rs.getObject("day", LocalDate.class), rs.getLong("online"), rs.getLong("total")));
                    return null;
                })
                .list();
        return result;
    }

    @Override
    public void deleteBefore(Instant cutoff) {
        jdbc.sql("delete from uptime_sample where sampled_at < :cutoff").param("cutoff", Timestamp.from(cutoff)).update();
    }
}
