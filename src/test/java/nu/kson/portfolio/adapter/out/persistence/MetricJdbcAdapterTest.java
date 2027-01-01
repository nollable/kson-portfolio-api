package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.domain.homelab.MetricSample;
import nu.kson.portfolio.domain.homelab.UptimeSample;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Against Postgres in Testcontainers. Each test uses its own node id, since the database is shared. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MetricJdbcAdapterTest {

    private static final Instant NOON = Instant.parse("2003-05-01T12:00:00Z");

    private final MetricJdbcAdapter adapter;
    private final UptimeJdbcAdapter uptime;
    private final JdbcClient jdbc;

    @Autowired
    MetricJdbcAdapterTest(MetricJdbcAdapter adapter, UptimeJdbcAdapter uptime, JdbcClient jdbc) {
        this.adapter = adapter;
        this.uptime = uptime;
        this.jdbc = jdbc;
    }

    @BeforeEach
    void machines() {
        for (String id : List.of("metric-save", "metric-old")) {
            jdbc.sql("""
                    insert into machine (id, display_name, kind, address) values (:id, :id, 'PI', '192.0.2.20')
                    on conflict do nothing""").param("id", id).update();
        }
    }

    private long uid(String id) {
        return jdbc.sql("select uid from machine where id = :id").param("id", id).query(Long.class).single();
    }

    @Test
    void savesAndReadsSamplesWithAndWithoutTemperature() {
        MetricSample warm = new MetricSample("metric-save", NOON, 10.5, 20, 45.5);
        MetricSample noSensor = new MetricSample("metric-save", NOON.plusSeconds(300), 11, 21, null);
        adapter.record(uid("metric-save"), noSensor);
        adapter.record(uid("metric-save"), warm);

        assertThat(adapter.since(List.of("metric-save"), NOON)).containsExactly(warm, noSensor);
        assertThat(adapter.since(List.of("metric-save"), NOON.plusSeconds(1))).containsExactly(noSensor);
    }

    @Test
    void deletesOldSamples() {
        adapter.record(uid("metric-old"), new MetricSample("metric-old", NOON, 1, 1, null));
        adapter.record(uid("metric-old"), new MetricSample("metric-old", NOON.plusSeconds(600), 2, 2, null));

        adapter.deleteBefore(NOON.plusSeconds(1));

        assertThat(adapter.since(List.of("metric-old"), NOON)).extracting(MetricSample::cpuPercent).containsExactly(2.0);
    }

    /** A reading may be half a minute old, and must not bring back what a removal has just deleted. */
    @Test
    void nothingIsSavedForAMachineThatHasBeenRemoved() {
        jdbc.sql("insert into machine (id, display_name, kind, address) values ('metric-removed', 'x', 'PI', '192.0.2.20')").update();
        long removed = uid("metric-removed");
        jdbc.sql("delete from machine where id = 'metric-removed'").update();

        adapter.record(removed, new MetricSample("metric-removed", NOON, 1, 1, null));
        uptime.record(removed, new UptimeSample("metric-removed", NOON, true));

        assertThat(adapter.since(List.of("metric-removed"), NOON)).isEmpty();
        LocalDate day = LocalDate.of(2003, 5, 1);
        assertThat(uptime.daily(day, day, ZoneId.of("UTC"))).doesNotContainKey("metric-removed");
    }
}
