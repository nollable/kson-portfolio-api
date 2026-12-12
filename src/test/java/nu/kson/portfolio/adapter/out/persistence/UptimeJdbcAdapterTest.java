package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.domain.homelab.UptimeDay;
import nu.kson.portfolio.domain.homelab.UptimeSample;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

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

    @Autowired
    UptimeJdbcAdapterTest(UptimeJdbcAdapter adapter) {
        this.adapter = adapter;
    }

    @Test
    void groupsSamplesPerLocalDay() {
        adapter.record(List.of(
                // 23:30 UTC on the 1st is 00:30 on the 2nd in Stockholm.
                new UptimeSample("test-days", Instant.parse("2003-03-01T12:00:00Z"), true),
                new UptimeSample("test-days", Instant.parse("2003-03-01T23:30:00Z"), false),
                new UptimeSample("test-days", Instant.parse("2003-03-02T12:00:00Z"), true)));

        Map<String, List<UptimeDay>> daily = adapter.daily(LocalDate.of(2003, 3, 1), LocalDate.of(2003, 3, 2), ZONE);

        assertThat(daily.get("test-days")).containsExactly(
                new UptimeDay(LocalDate.of(2003, 3, 1), 1, 1),
                new UptimeDay(LocalDate.of(2003, 3, 2), 1, 2));
    }

    @Test
    void deletesOldSamples() {
        adapter.record(List.of(
                new UptimeSample("test-delete", Instant.parse("2003-04-01T12:00:00Z"), true),
                new UptimeSample("test-delete", Instant.parse("2003-04-03T12:00:00Z"), true)));

        adapter.deleteBefore(Instant.parse("2003-04-02T00:00:00Z"));

        assertThat(adapter.daily(LocalDate.of(2003, 4, 1), LocalDate.of(2003, 4, 3), ZONE).get("test-delete"))
                .extracting(UptimeDay::day).containsExactly(LocalDate.of(2003, 4, 3));
    }
}
