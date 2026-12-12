package nu.kson.portfolio.domain.homelab;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class UptimeDomainTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 1);

    @Test
    void aDayWithoutSamplesIsUnknownNotDown() {
        assertThat(UptimeDay.unknown(DAY).percent()).isNull();
        assertThat(new UptimeDay(DAY, 3, 4).percent()).isEqualTo(75.0);
    }

    @Test
    void onlineCannotExceedTotal() {
        assertThatThrownBy(() -> new UptimeDay(DAY, 5, 4)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void thePeriodIsWeightedBySamples() {
        NodeUptime node = new NodeUptime("pi", "Pi", List.of(
                new UptimeDay(DAY, 1, 1), new UptimeDay(DAY.plusDays(1), 0, 3), UptimeDay.unknown(DAY.plusDays(2))));

        assertThat(node.percent()).isEqualTo(25.0);
        assertThat(new NodeUptime("pi", "Pi", List.of(UptimeDay.unknown(DAY))).percent()).isNull();
    }
}
