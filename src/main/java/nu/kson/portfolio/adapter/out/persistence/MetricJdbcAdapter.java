package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.homelab.port.out.MetricStore;
import nu.kson.portfolio.domain.homelab.MetricSample;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Collection;
import java.util.List;

/** Table {@code node_metric_sample} from Flyway V31. One row per machine and sample. */
@Component
public class MetricJdbcAdapter implements MetricStore {

    private final JdbcClient jdbc;

    public MetricJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    /**
     * Only for the very machine that was read: a reading may be half a minute old, and must neither bring back the history
     * of one that was just removed nor give it to a new one with the same id. The lock makes a removal that is going on finish first.
     */
    @Override
    public void record(long machineUid, MetricSample sample) {
        jdbc.sql("""
                        insert into node_metric_sample (node_id, sampled_at, cpu, mem, temp)
                        select id, :at, :cpu, :mem, cast(:temp as double precision) from machine
                        where id = :node and uid = :uid for key share""")
                .param("node", sample.nodeId())
                .param("uid", machineUid)
                .param("at", Timestamp.from(sample.at()))
                .param("cpu", sample.cpuPercent())
                .param("mem", sample.memPercent())
                .param("temp", sample.tempC())
                .update();
    }

    @Override
    public List<MetricSample> since(Collection<String> nodeIds, Instant from) {
        if (nodeIds.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("""
                        select node_id, sampled_at, cpu, mem, temp from node_metric_sample
                        where node_id in (:nodes) and sampled_at >= :from order by sampled_at""")
                .param("nodes", nodeIds)
                .param("from", Timestamp.from(from))
                .query((rs, n) -> new MetricSample(rs.getString("node_id"), rs.getTimestamp("sampled_at").toInstant(),
                        rs.getDouble("cpu"), rs.getDouble("mem"), rs.getObject("temp", Double.class)))
                .list();
    }

    @Override
    public void deleteBefore(Instant cutoff) {
        jdbc.sql("delete from node_metric_sample where sampled_at < :cutoff").param("cutoff", Timestamp.from(cutoff)).update();
    }
}
