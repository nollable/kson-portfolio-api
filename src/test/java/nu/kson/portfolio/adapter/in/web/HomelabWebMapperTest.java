package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.homelab.MachineKind;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeState;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class HomelabWebMapperTest {

    private static final Instant SEEN = Instant.parse("2026-01-01T10:00:00Z");

    @Test
    void uptimeOfDaysShowsDaysAndHours() {
        assertThat(HomelabWebMapper.formatUptime(Duration.ofDays(7).plusHours(17).plusMinutes(59))).isEqualTo("7d 17h");
    }

    @Test
    void uptimeOfExactlyOneDayShowsZeroHours() {
        assertThat(HomelabWebMapper.formatUptime(Duration.ofDays(1))).isEqualTo("1d 0h");
    }

    @Test
    void uptimeUnderOneDayShowsHoursAndMinutes() {
        assertThat(HomelabWebMapper.formatUptime(Duration.ofHours(5).plusMinutes(12).plusSeconds(30))).isEqualTo("5h 12m");
    }

    @Test
    void uptimeUnderOneHourShowsMinutes() {
        assertThat(HomelabWebMapper.formatUptime(Duration.ofMinutes(12))).isEqualTo("12m");
    }

    @Test
    void uptimeUnderOneMinuteShowsZeroMinutes() {
        assertThat(HomelabWebMapper.formatUptime(Duration.ofSeconds(40))).isEqualTo("0m");
    }

    @Test
    void nullUptimeGivesNull() {
        assertThat(HomelabWebMapper.formatUptime(null)).isNull();
    }

    @Test
    void offlineNodeWithLastKnownMetricsKeepsThem() {
        NodeStatus node = new NodeStatus("homelab-pi5", "Homelab Pi5", "", null, MachineKind.PI, NodeState.OFFLINE, 65, true, true,
                new NodeMetrics(3.5, 40.8, null, null, 0.09, null, null), SEEN);

        HomelabSummaryResponse.Node response = HomelabWebMapper.toNode(node);

        assertThat(response.online()).isFalse();
        assertThat(response.cpuPercent()).isEqualTo(3.5);
        assertThat(response.diskPercent()).isNull();
        assertThat(response.uptime()).isNull();
        assertThat(response.lastSeen()).isEqualTo(SEEN);
    }
}
