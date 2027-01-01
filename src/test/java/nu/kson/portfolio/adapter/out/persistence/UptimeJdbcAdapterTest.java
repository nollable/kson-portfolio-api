package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.domain.homelab.UptimeDay;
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
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Against Postgres in Testcontainers. Each test uses its own node id, since the database is shared. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class UptimeJdbcAdapterTest {

    private static final ZoneId ZONE = ZoneId.of("Europe/Stockholm");

    private final UptimeJdbcAdapter adapter;

    private final JdbcClient jdbc;

    @Autowired
    UptimeJdbcAdapterTest(UptimeJdbcAdapter adapter, JdbcClient jdbc) {
        this.adapter = adapter;
        this.jdbc = jdbc;
    }

    /** Samples are only saved for machines that exist. */
    @BeforeEach
    void machines() {
        for (String id : List.of("test-days", "test-delete")) {
            jdbc.sql("""
                    insert into machine (id, display_name, kind, address) values (:id, :id, 'PI', '192.0.2.20')
                    on conflict do nothing""").param("id", id).update();
        }
    }

    private long uid(String id) {
        return jdbc.sql("select uid from machine where id = :id").param("id", id).query(Long.class).single();
    }

    @Test
    void groupsSamplesPerLocalDay() {
        List.of(
                // 23:30 UTC on the 1st is 00:30 on the 2nd in Stockholm.
                new UptimeSample("test-days", Instant.parse("2003-03-01T12:00:00Z"), true),
                new UptimeSample("test-days", Instant.parse("2003-03-01T23:30:00Z"), false),
                new UptimeSample("test-days", Instant.parse("2003-03-02T12:00:00Z"), true)).forEach(sample -> adapter.record(uid(sample.nodeId()), sample));

        Map<String, List<UptimeDay>> daily = adapter.daily(LocalDate.of(2003, 3, 1), LocalDate.of(2003, 3, 2), ZONE);

        assertThat(daily.get("test-days")).containsExactly(
                new UptimeDay(LocalDate.of(2003, 3, 1), 1, 1),
                new UptimeDay(LocalDate.of(2003, 3, 2), 1, 2));
    }

    @Test
    void deletesOldSamples() {
        List.of(
                new UptimeSample("test-delete", Instant.parse("2003-04-01T12:00:00Z"), true),
                new UptimeSample("test-delete", Instant.parse("2003-04-03T12:00:00Z"), true)).forEach(sample -> adapter.record(uid(sample.nodeId()), sample));

        adapter.deleteBefore(Instant.parse("2003-04-02T00:00:00Z"));

        assertThat(adapter.daily(LocalDate.of(2003, 4, 1), LocalDate.of(2003, 4, 3), ZONE).get("test-delete"))
                .extracting(UptimeDay::day).containsExactly(LocalDate.of(2003, 4, 3));
    }
}
